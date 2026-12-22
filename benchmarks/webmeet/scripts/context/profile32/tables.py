"""Render tables from the checked profile32 recount."""
from recount import p, OUT, STAGES

data = p.read(OUT/'report.json')['models']


def line(fields):
    return '| '+' | '.join(map(str, fields))+' |'


def table():
    sections = {
        'Profile and first turn': [
            'Fit / 42','Asks / 18','Greeting / 6','Interview / 6','Story / 6','Missing question',
            'Right','Opposite','Missed','Precision','Coverage','Unsupported / 13','Triple / 12','Node / 6'],
        'Other commands': [
            'Knowledge raw / 215','With evidence','Asked','Profile changed',
            'Draw / 300','Asked','Profile changed']
    }
    for index,(title,columns) in enumerate(sections.items()):
        yield '## '+title
        yield ''
        yield line(['Run']+columns)
        yield line(['---']+['---:']*len(columns))
        for mode in p.MODES:
            for stage in STAGES:
                for seed in p.SEEDS:
                    name = f'{mode}-{stage}-{seed}'
                    r = data[name]
                    if index==0:
                        t = r['totals']
                        assert t['neutral']==0 and t['supported']==91
                        opened = [t.get(k+'Opened',0) for k in ('greeting','interview','story')]
                        first = r['openingDiagnosis']['social']
                        good = r['trainFirstChoice'].get('social',{}).get('firstCorrect','—')
                        prec = f"{100*t['right']/t['scored']:.1f}%" if t['scored'] else '—'
                        coverage = f"{100*t['scored']/91:.1f}%"
                        values = [good,t['opened'],*opened,first['missingQuestion'],t['right'],t['opposite'],
                                  t['missed'],prec,coverage,t['unsupported'],t['exactTriple'],t['exactDrawing']]
                        file = name+'.jsonl'
                    else:
                        k,d = (r['controls'][key] for key in ('knowledge','drawing'))
                        values=[k['rawExact'],k['withEvidence'],k['asked'],k['profileChanged'],
                                d['pass'],d['asked'],d['profileChanged']]
                        file = name+'-controls.jsonl'
                    yield line([f'[{name}]({file})']+values)
        yield ''


if __name__=='__main__':
    print('\n'.join(table()))
