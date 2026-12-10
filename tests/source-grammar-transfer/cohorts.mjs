import {createHash} from 'node:crypto';

export const sha = value=>createHash('sha256').update(value).digest('hex');
const group = text=>sha(text.normalize('NFKC').trim().replace(/\s+/gu,' '));
const conversationIds = rows=>sha(rows.map(row=>row.id).join('\n'));
const limits = (story,questions)=>story.length>0 && story.length<=10000 && questions.length>=2 &&
    questions.every(turn=>turn.length>0 && turn.length<=4000);
const quacStory = text=>text.replace(/\s+CANNOTANSWER\s*$/u,'');
export const isNoAnswer = answer=>answer.trim()==='CANNOTANSWER';

export function coqaSample(data) {
    const rank = row=>sha('nlu-demo/coqa/conversation/v1/'+row.id);
    const rows = data.filter(row=>limits(row.story,row.questions.map(turn=>turn.input_text))).sort((a,b)=>rank(a).localeCompare(rank(b)));
    const prior = rows.slice(0,48);
    const known = [
        'a01f7b6112f472aab1aadffd86eda9e90f7f94dcb9f9c7a52d442e983df949dc',
        'd43feeeac722e86c66ce58bd0a0947451efcd2a2b30780e76fdf77ab6ac1d93e',
        '6fd351d06779aa45533fe972d856f2d1515564047bbebd24e534112dfef3791e',
    ];
    if (rows.length!==500 || known.some((digest,i)=>digest!==conversationIds(prior.slice(i*16,i*16+16))))
        throw Error('Earlier CoQA panels did not match');
    const altRank = row=>sha('conversation-reader/coqa-shadow/v1/'+row.source+'\n'+group(row.story)+'\n'+row.id);
    const otherGroups = new Set(prior.slice(0,32).map(row=>group(row.story))), other = [];
    for (const row of [...rows].sort((a,b)=>altRank(a).localeCompare(altRank(b)))) {
        const key = group(row.story);
        if (otherGroups.has(key)) continue;
        otherGroups.add(key);
        other.push(row);
        if (other.length===24) break;
    }
    if (conversationIds(other)!=='288d3ed5a1d2e7ca054d8a57b8ac8da3315d41e71fc342fe2e4180f3ad0e490f')
        throw Error('Earlier conversation-reader cohort did not match');
    const excluded = new Set([...prior,...other].map(row=>group(row.story))), selected = [];
    for (const row of rows.slice(48)) {
        const key = group(row.story);
        if (excluded.has(key)) continue;
        excluded.add(key);
        selected.push(row);
        if (selected.length===16) break;
    }
    return selected.map(row=>({id:row.id,story:row.story,domain:row.source,
        turns:row.questions.map((turn,i)=>({text:turn.input_text,references:[row.answers,...Object.values(row.additional_answers)]
            .map(set=>set[i].input_text)}))}));
}

export function quacSample(data) {
    const sets = data.flatMap(article=>article.paragraphs.map(section=>({article,section})))
        .filter(({section})=>limits(quacStory(section.context),section.qas.map(turn=>turn.question)));
    const rank = item=>sha('source-grammar/quac/val-v0.2/v1/'+item.section.id);
    const counts = [0,0], usedArticles = new Set(), usedStories = new Set(), selected = [];
    for (const {article,section} of sets.sort((a,b)=>rank(a).localeCompare(rank(b)))) {
        const story = quacStory(section.context);
        const stratum = Number(section.qas.slice(1).some(turn=>turn.answers.length>0 && turn.answers.every(answer=>isNoAnswer(answer.text))));
        const articleKey = article.title.normalize('NFKC').trim().toLowerCase(), storyKey = group(story);
        if (counts[stratum]===8 || usedArticles.has(articleKey) || usedStories.has(storyKey)) continue;
        usedArticles.add(articleKey);
        usedStories.add(storyKey);
        counts[stratum]++;
        selected.push({id:section.id,story,domain:stratum?'with unanimous negative':'without unanimous negative',
            turns:section.qas.map(turn=>({text:turn.question,references:turn.answers.map(answer=>answer.text)}))});
        if (selected.length===16) break;
    }
    return selected;
}

export function fingerprint(rows) {
    return {sampleSha256:conversationIds(rows),conversations:rows.length,turns:rows.reduce((sum,row)=>sum+row.turns.length,0)};
}
