// Send only the original English and each slot's own prior answers to a local GPT-2 server.
import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const [input, output, portText] = process.argv.slice(2);
const port = Number(portText);
if (!input || !output || !Number.isInteger(port) || port < 1 || port > 65535)
    throw Error('Usage: node gpt2.mjs INPUT OUTPUT LOCAL_SERVER_PORT');

const bytes = await readFile(input);
const {cases} = JSON.parse(bytes);
const panelSha256 = createHash('sha256').update(bytes).digest('hex');
if (panelSha256 !== 'bb79286d8361bfb653945c8e9ff6a7df8ff6304d87a5bd44d67b355159616e22')
    throw Error('Changed ConvQuestions sample');

async function post(path, body) {
    const response = await fetch('http://127.0.0.1:' + port + '/' + path, {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(body), signal: AbortSignal.timeout(120000)
    });
    if (!response.ok) throw Error(path + ' returned ' + response.status);
    return response.json();
}

const slots = 4;
const cap = 48;
async function runSlot(slot) {
    const records = [];
    for (const {id, turns} of cases.filter((_, index) => index % slots === slot)) {
        const history = [];
        for (const [index, {question}] of turns.entries()) {
            const current = 'Q: ' + question + '\nA:';
            const {tokens: prompt} = await post('tokenize', {
                content: [...history, current].join('\n\n'), add_special: false, parse_special: false
            });
            if (prompt.length + cap > 1024) throw Error('Prompt exceeds the reserved context');
            const completion = await post('completion', {
                prompt, id_slot: slot, n_predict: cap, temperature: 0, top_k: 1,
                repeat_penalty: 1, stop: ['\n'], cache_prompt: true, stream: false
            });
            if (typeof completion.content !== 'string') throw Error('Invalid completion');
            const answer = completion.content.trim();
            records.push({id, turn: index + 1, answer, stop: completion.stop_type,
                tokens: completion.timings.predicted_n});
            history.push(current + ' ' + answer);
        }
    }
    return records;
}
const outcomes = (await Promise.all(Array.from({length: slots}, (_, i) => runSlot(i)))).flat();
if (outcomes.length !== 200 || new Set(outcomes.map(r => r.id + '/' + r.turn)).size !== 200)
    throw Error('Incomplete dialogue results');
await writeFile(output, JSON.stringify({
    host: 'GPT-2-XL-Q8_0', toolkit: 'llama.cpp-1579b025', panelSha256, outcomes
}), {flag: 'wx'});
