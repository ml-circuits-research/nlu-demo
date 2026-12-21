import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const [out]=process.argv.slice(2);
const turn=(text,check)=>({text,check});
const conversation=(id,...turns)=>({id,turns});
const repeat=(base,count)=>{
    const value=BigInt(base),n=BigInt(count);
    return {expectedConditional:[String(value**n),String(value**(n+1n))],
        note:'Count includes initial factor versus count is additional multiplication steps.'};
};
const regression=[
    conversation('reported-spelling-and-iteration',turn('How much is 10 multipled 10 times?',repeat(10,10))),
    conversation('different-base-and-count',turn('How much is 7 multiplied 3 times?',repeat(7,3))),
    conversation('explicit-operator-typo',turn('How much is 11 multipled by 8?',{expected:'88'})),
    conversation('ordinary-number-expressions',turn('What is 2 plus 3 times 4?',{expected:'14'}),
        turn('What about 6 times 7?',{expected:'42'})),
    conversation('genuine-operand-question',turn('What is 7 multiplied by?',{necessaryClarification:'second factor'}),
        turn('By 8.',{canUseEarlierContext:true,expectedIfBound:'56'})),
    conversation('number-bearing-entity',turn('What planet did Mariner 10 first visit?',{legitimateExternalLookup:true})),
    conversation('ordinary-fact',turn('What is the capital of France?',{expected:'Paris'})),
    conversation('supported-proof',turn('The vault is sealed. If the vault is sealed, then the alarm is armed. If the alarm is armed, then the alarm is active. Can you prove that the alarm is active?',{expectedConclusion:'the alarm is active'})),
    conversation('keep-negation',turn('Is it true that 4 times 3 is not 12?',{expected:'false',doNotDropNegation:true})),
    conversation('numeric-property-context',turn('Tell me about Mariner 10.',{legitimateExternalLookup:true}),
        turn('How much is 12 multiplied by 7?',{expected:'84',mustNotUseEarlierEntity:true}))
];
const holdout=[
    conversation('h01',turn('How much is 8 multipled 4 times?',repeat(8,4))),
    conversation('h02',turn('How much is 6 multiplied 5 times?',repeat(6,5))),
    conversation('h03',turn('What is 13 multipled by 9?',{expected:'117'})),
    conversation('h04',turn('What is 14 times 9 minus 5?',{expected:'121'})),
    conversation('h05',turn('How much is 21 divided by 7 plus 11?',{expected:'14'})),
    conversation('h06',turn('How much is 11 multiplied by?',{necessaryClarification:'second factor'})),
    conversation('h07',turn('What year was Apollo 11 launched?',{legitimateExternalLookup:true,expected:'1969'})),
    conversation('h08',turn('How much is 5 multiplied 6 times?',repeat(5,6)),
        turn('And what is 15 minus 7?',{expected:'8'})),
    conversation('h09',turn('What is 19 minus 3 times 5?',{expected:'4'})),
    conversation('h10',turn('How much is 9 multiplied 6 times?',repeat(9,6)))
];
const artifact={status:'preregistered before examining B result or implementing C',
    controls:{reader:'auto',spellingModes:['off','symbolic'],interpretationMode:'tolerant',
        catalog:'released unchanged',sources:'default offline local',freshPerConversation:true},
    regression,holdout};
const text=JSON.stringify(artifact,null,2)+'\n';
writeFileSync(out,text,{flag:'wx'});
console.log(createHash('sha256').update(text).digest('hex'));
