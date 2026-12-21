/** Node-only intervention on the adjacent toolkit's symbolic executive. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {runAgent} from '../../../goal-to-tool/lib/engine.mjs';
import {loadCatalog} from '../../../goal-to-tool/lib/contracts.mjs';
import {serializeNativeFacts} from '../../../goal-to-tool/lib/native-facts.mjs';
import {makeSemanticToolObservation} from '../../../goal-to-tool/lib/observations.mjs';

function factSchema(concept, index) {
    return `
@f${index} fact.spec concept="${concept}" mode="state"
@key${index} fact.slot fact=$f${index} role="key" datatype="string" required=true
@identity${index} fact.key fact=$f${index} role="key" order=1
@quantity${index} fact.slot fact=$f${index} role="quantity" datatype="integer" required=true`;
}

function toolContract(stage, name, input, output) {
    const id = 't' + stage;
    return `
@${id} tool.spec name="${name}" handler="${name}" kind="pure" cost=1 retries=0 idempotent=true
@${id}k tool.param tool=$${id} name="key" variable=?key datatype="string" required=true
@${id}q tool.param tool=$${id} name="quantity" variable=?n datatype="integer" required=true
@${id}v tool.output tool=$${id} name="quantityNext" variable=?v datatype="integer"
@${id}a kb.pattern concept="${input}" key=?key quantity=?n
@${id}b kb.pattern concept="${output}" key=?key quantity=?v
@${id}n tool.need tool=$${id} order=1 pattern=$${id}a
@${id}p tool.provide tool=$${id} pattern=$${id}b
@${id}o tool.outcome tool=$${id} name="ok" action="continue" applied="none"
@${id}s tool.observe outcome=$${id}o pattern=$${id}b required=true`;
}

const arms = ['full', 'replace', 'observed', 'missing'];
const totals = Object.fromEntries(arms.map(arm => [arm, {solved: 0, blocked: 0, calls: 0}]));
const accumulated = stages => stages * (stages + 1) / 2;

for (let trial = 0; trial < 60; trial++) {
    const length = 2 + trial % 4;
    const initial = 7 + trial;
    const opaque = label => 'n' + createHash('sha256')
        .update('contract-transfer-v1/' + trial + '/' + label).digest('hex').slice(0, 12);
    const stages = Array.from({length: length + 1}, (_, i) => opaque('fact' + i));
    const key = opaque('key');
    const fact = (stage, quantity) => ({concept: stages[stage], key, quantity});
    const schema = stages.map(factSchema).join('\n');
    const wanted = `
@g goal.intent concept="resolve-sample"
@wanted kb.pattern concept="${stages[length]}" key=?theme
@w goal.want intent=$g order=1 pattern=$wanted`;
    const requestText = `@r semantic-goal.task concept="resolve-sample" agent=assistant theme="${key}"`;

    for (const arm of arms) {
        const implementations = new Map();
        const contracts = [];
        for (let stage = 1; stage <= length; stage++) {
            if (arm === 'missing' && stage === 1) continue;
            const name = opaque((arm === 'replace' ? 'substitute' : 'original') + stage);
            contracts.push(toolContract(stage, name, stages[stage - 1], stages[stage]));
            implementations.set(name, args => ({
                concept: stages[stage], key: args.key, quantity: args.quantity + stage
            }));
        }
        if (trial % 2 === 0 || arm === 'replace') contracts.reverse();
        const catalogText = [schema, wanted, ...contracts].join('\n');
        const catalog = loadCatalog(catalogText);
        const context = [fact(0, initial)];
        const observedStage = arm === 'observed' ? Math.floor(length / 2) : 0;
        if (observedStage) context.push(fact(observedStage, initial + accumulated(observedStage)));

        const result = await runAgent({
            catalogText, requestText, domainContextText: serializeNativeFacts(context),
            invoke({tool, args, operation}) {
                const observed = implementations.get(tool.name)(args);
                return makeSemanticToolObservation({
                    catalog, tool: tool.name, operation, outcome: 'ok', facts: [observed]
                });
            }
        });
        const last = result.facts.find(row => row.concept === stages[length] && row.key === key);
        const missing = arm === 'missing';
        assert.equal(result.status, missing ? 'blocked' : 'solved', JSON.stringify({trial, arm, detail: result.detail}));
        assert.equal(last?.quantity, missing ? undefined : initial + accumulated(length));
        assert.equal(result.calls.length, missing ? 0 : length - observedStage);
        totals[arm][result.status]++;
        totals[arm].calls += result.calls.length;
    }
}
console.table(totals);
