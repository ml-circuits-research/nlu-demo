"""Render tables from the checked experiment and count matched board transitions."""
from collections import Counter
from compare import OUT, p, read_lines, STAGES

report = p.read(OUT/'report.json')['models']


def line(values):
    return '| '+' | '.join(map(str,values))+' |'


def percentage(a,b):
    return f'{100*a/b:.1f}%' if b else '—'


def transitions(name,previous):
    # Match effects on the identical initial board and input. No messages enter training.
    new = read_lines(OUT/(name+'-controls.jsonl'))
    old = read_lines(OUT/(previous+'-controls.jsonl'))
    changes=Counter()
    for a,b in zip(new,old,strict=True):
        assert (a['type'],a['id'],a['before'],a['reader'])==(b['type'],b['id'],b['before'],b['reader'])
        if a['type']!='drawing':
            continue
        def passed(c):
            return bool(c['invoked'] and not c.get('error') and c['matches'] and not c['pending']
                        and not c['profileChanged'] and c['decisions']<=20)
        changes['gains']+=passed(a) and not passed(b)
        changes['losses']+=passed(b) and not passed(a)
        changes['extra']+=bool(a.get('question') and not b.get('question'))
        changes['avoided']+=bool(b.get('question') and not a.get('question'))
    da,db = [report[x]['controls']['drawing'] for x in [name,previous]]
    assert changes['gains']-changes['losses']==da['pass']-db['pass']
    assert changes['extra']-changes['avoided']==da['asked']-db['asked']
    return [changes[k] for k in ['gains','losses','extra','avoided']]


def tables():
    sections = {
        'Starting and continuing an interview': [
            'Asks / 18','Greetings / 6','Requests / 6','Stories / 6','Scored','Board changed',
            'Missing question','Closed / 144','Followed / 144','Node / 6'],
        'Scoring on an open question': [
            'Right','Opposite','Neutral','Missed','Precision','Coverage','Unsupported / 13','Triples / 12'],
        'Other commands': [
            'Draw / 300','Asked','Profile changed','Knowledge raw / 215','With evidence','Asked','Profile changed'],
        'Changes to the same drawings versus the preceding stage': [
            'Gains','Losses','Extra questions','Avoided questions']
    }
    for index,(title,columns) in enumerate(sections.items()):
        yield '## '+title
        yield ''
        yield line(['Run']+columns)
        yield line(['---']+['---:']*len(columns))
        for mode in p.MODES:
            for j,stage in enumerate(STAGES):
                for seed in p.SEEDS:
                    name=f'{mode}-{stage}-{seed}'
                    r=report[name]
                    t,e=r['totals'],r['effects']
                    assert (t['supported'],t['empty'],t['triples'])==(91,13,12)
                    if index==0:
                        by_cat=[t.get(k+'Opened',0) for k in ('greeting','interview','story')]
                        vals=[t['opened'],*by_cat,e['scored'],e['boardChanged'],
                              r['openingDiagnosis']['social']['missingQuestion'],e['closed'],e['followed'],t['exactDrawing']]
                    elif index==1:
                        vals=[t['right'],t['opposite'],t['neutral'],t['missed'],percentage(t['right'],t['scored']),
                              percentage(t['scored'],t['supported']),t['unsupported'],t['exactTriple']]
                    elif index==2:
                        d,k=r['controls']['drawing'],r['controls']['knowledge']
                        vals=[d['pass'],d['asked'],d['profileChanged'],k['rawExact'],k['withEvidence'],
                              k['asked'],k['profileChanged']]
                    else:
                        if j==0:
                            continue
                        vals=transitions(name,f'{mode}-{STAGES[j-1]}-{seed}')
                    link=name+('-controls' if index>=2 else '')+'.jsonl'
                    yield line([f'[{name}]({link})',*vals])
        yield ''


if __name__=='__main__':
    print('\n'.join(tables()).rstrip())
