// Publish one explicitly queued pair of commits after independent Node checks.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename, join, resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {setTimeout} from 'node:timers/promises';

const root = fileURLToPath(new URL('../', import.meta.url));
const workspace = resolve(root, '..');
const queue = resolve(process.argv[2]);
const remote = 'git@github.com:ml-circuits-research/nlu-demo.git';
const pages = 'https://ml-circuits-research.github.io/nlu-demo/';
const sha = data => createHash('sha256').update(data).digest('hex');
const commitId = value => typeof value === 'string' && /^[a-f0-9]{40}$/u.test(value);
const git = (cwd,...args) => execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
const run = (cwd,command,...args) => execFileSync(command,args,{cwd,stdio:'inherit'});

function snapshot(folder, name, revision, directory = name) {
    if (!commitId(revision)) throw Error('Invalid revision for '+name);
    const destination = join(folder,directory);
    run(folder,'git','clone','--quiet','--shared','--no-checkout',join(workspace,name),destination);
    run(destination,'git','checkout','--quiet','--detach',revision);
    return destination;
}

function validate(state) {
    if (!commitId(state.demo) || !commitId(state.toolkit)) throw Error('Expected full queue commit identifiers.');
    if (git(root,'branch','--show-current') !== 'main' || git(root,'status','--porcelain') ||
        git(root,'rev-parse','HEAD') !== state.demo) throw Error('Queue a clean, tested revision of the demo main branch.');
    git(join(workspace,'goal-to-tool'),'merge-base','--is-ancestor',state.toolkit,'origin/main');
}

async function build(folder,state) {
    const demo = snapshot(folder,'nlu-demo',state.demo);
    const toolkit = snapshot(folder,'goal-to-tool',state.toolkit);
    const manifest = await import(pathToFileURL(join(demo,'docs/build/manifest.mjs')).href);
    // Preserve published assets unless the queue explicitly pins a new reader.
    for (const [component, destination] of [['nlu','portableLib/dist'], ['spell','dist/browser']]) {
        const pack = manifest.default[component];
        const nextReader = component === 'nlu' && state.nlu;
        const checkout = snapshot(folder,pack.repo,nextReader || pack.revision);
        if (nextReader) {
            const portable = join(checkout,'portableLib');
            process.env.SOP_NLU_LOCAL_DATA ??= join(workspace,'local-data','soplang-nlu');
            run(portable,'npm','ci','--prefer-offline','--no-audit','--no-fund');
            run(portable,'npm','run','build');
            continue;
        }
        const target = join(checkout,destination);
        mkdirSync(target,{recursive:true});
        for (const [name,expected] of Object.entries(pack.files)) {
            const file = join(demo,'docs/build',component,name);
            if (basename(name) !== name || sha(readFileSync(file)) !== expected) throw Error('Changed input '+name);
            linkSync(file,join(target,name));
        }
    }
    // Upstream schema tests use the installed English lexicon and world-schema checker.
    process.env.SOP_NLU_LOCAL_DATA ??= join(workspace,'local-data','soplang-nlu');
    symlinkSync(join(workspace,'sop-knowledge-worlds'),join(folder,'sop-knowledge-worlds'),'dir');
    run(toolkit,'npm','ci','--prefer-offline','--no-audit','--no-fund');
    run(toolkit,'npm','run','verify');
    if (state.schemaChecker || state.nlu) {
        // Validate against the pinned schema source without replacing shipped reader assets.
        const checker = snapshot(folder,'soplang-nlu',state.schemaChecker ?? state.nlu,'schema-checker');
        run(toolkit,process.execPath,'scripts/verify-nlu.mjs',checker);
    } else run(toolkit,'npm','run','verify:nlu');
    run(toolkit,'npm','test');
    run(toolkit,'npm','run','build');
    run(demo,process.execPath,'scripts/sync.mjs');
    process.env.SOP_ARTICLE_TOOLKIT = toolkit;
    const tests = readdirSync(join(demo,'tests')).filter(name=>name.endsWith('.test.mjs')).sort();
    run(demo,process.execPath,'--test',...tests.map(name=>join('tests',name)));
    git(demo,'add','--','docs/build','docs/index.html','docs/guide.html','docs/specifications.html','docs/settings.html');
    if (git(demo,'diff','--cached','--name-only'))
        git(demo,'commit','-qm','Refresh static chat assets from tested server revisions');
    return demo;
}

async function verifyPages(demo, revision) {
    const paths = ['index.html','build/manifest.mjs'];
    for (let attempt=0; attempt<60; attempt++) {
        try {
            const matches = await Promise.all(paths.map(async name=>{
                const response = await fetch(pages+name+'?release='+revision+'&attempt='+attempt,
                    {signal:AbortSignal.timeout(10000)});
                return response.ok && sha(Buffer.from(await response.arrayBuffer())) === sha(readFileSync(join(demo,'docs',name)));
            }));
            if (matches.every(Boolean)) return;
        } catch (error) {
            if (attempt === 59) throw error;
        }
        await setTimeout(5000);
    }
    throw Error('Pages has not yet served the expected release.');
}

async function publish() {
    if (!existsSync(queue)) return;
    let original = readFileSync(queue,'utf8');
    const state = JSON.parse(original);
    if (Object.hasOwn(state,'nlu') && !commitId(state.nlu))
        throw Error('Expected a full nlu commit identifier.');
    if (Object.hasOwn(state,'schemaChecker') && !commitId(state.schemaChecker))
        throw Error('Expected a full schemaChecker commit identifier.');
    if (state.built) {
        if (!commitId(state.built)) throw Error('Invalid staged release revision.');
        git(root,'merge-base','--is-ancestor',state.built,'main');
    } else validate(state);
    if (process.argv.includes('--check')) {
        console.log('Release queue validated.');
        return;
    }
    const folder = mkdtempSync(join(tmpdir(),'nlu-demo-release-'));
    try {
        const demo = state.built ? snapshot(folder,'nlu-demo',state.built) : await build(folder,state);
        if (process.argv.includes('--test-build')) return;
        if (!state.built) {
            validate(state);
            if (readFileSync(queue,'utf8') !== original) throw Error('Release queue changed during build.');
            state.built = git(demo,'rev-parse','HEAD');
            git(root,'fetch','--no-tags',demo,state.built);
            run(root,'git','merge','--ff-only',state.built);
            original = JSON.stringify(state);
            writeFileSync(queue+'.next',original);
            renameSync(queue+'.next',queue);
        }
        // Pin the tested build now. The scheduled publish can proceed even if
        // local main has since advanced to another ordinary development commit.
        if (process.argv.includes('--prepare')) {
            console.log('Prepared static release '+state.built);
            return;
        }
        run(root,'git','push',remote,state.built+':refs/heads/main');
        run(root,'git','fetch','origin','main');
        await verifyPages(demo,state.built);
        if (readFileSync(queue,'utf8') === original) rmSync(queue);
    } finally { rmSync(folder,{recursive:true,force:true}); }
}
await publish();
