"""Print the development tables without recalculating or changing predictions."""
from report import RESULT, read, MODES, STAGES, SEEDS

models = read(RESULT/'report.json')['models']


def pct(n,d):
    return f'{100*n/d:.1f}%' if d else '—'


def table():
    yield '| Policy | Right | Opposite | Missed | Precision | Coverage | Majority on covered | Unsupported / 13 | Exact triple / 12 | Asks / 18 | Draws / 6 | Refused / 168 |'
    yield '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |'
    for mode in MODES:
        for stage in STAGES:
            for seed in ([None] if stage=='baseline' else SEEDS):
                name=mode+'-'+stage+('-'+str(seed) if seed else '')
                t=models[name]['totals']
                assert t['neutral']==0 and (t['supported'],t['empty'],t['triples']) == (91,13,12)
                maj=max(t.get(k+'_right',0)+t.get(k+'_opposite',0) for k in ('high','low'))
                precision=pct(t['right'],t['scored'])
                coverage=pct(t['scored'],t['supported'])
                fields=[f'[{name}]({name}.jsonl)',t['right'],t['opposite'],t['missed'],
                        precision,coverage,pct(maj,t['scored']),t['unsupported'],
                        t['exactTriple'],t['opened'],t['exactDrawing'],t['rejected']]
                yield '| '+' | '.join(map(str,fields))+' |'


if __name__=='__main__':
    print('\n'.join(table()))
