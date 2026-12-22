"""Display the paired-world comparison, keeping the original panels separate."""
from compare import OUT,p,STAGES

data=p.read(OUT/'report.json')


def line(fields):
    return '| '+' | '.join(map(str,fields))+' |'


def pct(n,d):
    return f'{100*n/d:.1f}%' if d else '—'


def outcomes():
    for kind,title in [('blank','Blank copies of replies'),('social','Social openings')]:
        yield '## '+title
        yield ''
        columns=['Run','STOP first','Rejected','Asked','Distinct questions','Board','Scored','Reply only','No effect']
        yield line(columns)
        yield line(['---']+['---:']*(len(columns)-1))
        for mode in p.MODES:
            for arm in STAGES:
                for seed in p.SEEDS:
                    name=f'{mode}-{arm}-{seed}'
                    rec=data['models'][name]['outcomes'][kind]
                    c=rec['outcome']
                    yield line([name,rec['firstStop'],c.get('rejected',0),c.get('asked',0),len(rec['questions']),
                                c.get('board',0),c.get('scored',0),c.get('replyOnly',0),c.get('noEffect',0)])
        yield ''


def transition():
    yield '## Direction changes on confirmed replies'
    yield ''
    columns=['Run','Pole','Total','Scored by both','Old right','New right','Fixed','Lost','Both missed']
    yield line(columns)
    yield line(['---','---']+['---:']*(len(columns)-2))
    for name,model in data['pairs'].items():
        for key in ('high','low'):
            m=model['movements'][key]
            good=lambda a,b:sum(q[b]=='right' for q in a if q['pole']==key)
            yield line([name,key,m['total'],m['both'],good(model['scored'],'old'),
                        good(model['scored'],'new'),m['improved'],m['worsened'],m.get('missingToMissing',0)])
    yield ''
    yield '## Calls in the 144 active replies'
    yield ''
    yield line(['Run','Turns with trained role','Calls with role','Changed turns','Later operation changed'])
    yield line(['---']+['---:']*4)
    for name,model in data['pairs'].items():
        c=model['byPanel']['active']
        yield line([name,c['exposed'],c['trainedCalls'],c['changed'],c['laterOperationChanged']])
    yield ''


def tables():
    yield from transition()
    yield from outcomes()
    groups={
        'Same reply in two worlds':['Close first active','Close first blank','Both','Active only',
             'Blank only','Neither','Blank rejected','Blank asked','Blank scored','Blank changed board'],
        'Opening an interview and keeping it coherent':['Questions / 18','Greeting / 6','Interview / 6',
             'Story / 6','Scored','Board changed','Closed / 144','Asked without closing / 144','Node / 6'],
        'Direction on the asked axis':['Right','Opposite','Neutral','Missed','Precision','Coverage',
             'Unsupported / 13','Triple / 12'],
        'Drawing and Knowledge controls':['Draw / 300','Asked','Profile changed','Knowledge raw / 215',
             'With evidence','Asked','Profile changed']
    }
    for index,(title,columns) in enumerate(groups.items()):
        yield '## '+title
        yield ''
        yield line(['Run']+columns)
        yield line(['---']+['---:']*len(columns))
        for mode in p.MODES:
            for arm in STAGES:
                for seed in p.SEEDS:
                    name=f'{mode}-{arm}-{seed}'
                    prior=arm=='domain'
                    item=data['models'][name]
                    t=item['totals']
                    pair=item['pair']['total']
                    if index==0:
                        values=[pair[k] for k in ('activeCloseFirst','blankCloseFirst','closeBoth',
                            'closeOnlyActive','closeOnlyBlank','neither','blankRejected','blankQuestion',
                            'blankScored','blankBoardChanged')]
                    elif index==1:
                        counts=item['effects']
                        cat=[t.get(k+'Opened',0) for k in ('greeting','interview','story')]
                        duplicates=pair['activeQuestionWithoutClosing']
                        values=[t['opened'],*cat,counts['scored'],counts['boardChanged'],counts['closed'],
                                duplicates,t['exactDrawing']]
                    elif index==2:
                        values=[t['right'],t['opposite'],t['neutral'],t['missed'],pct(t['right'],t['scored']),
                                pct(t['scored'],t['supported']),t['unsupported'],t['exactTriple']]
                    else:
                        d,k=item['controls']['drawing'],item['controls']['knowledge']
                        values=[d['pass'],d['asked'],d['profileChanged'],k['rawExact'],k['withEvidence'],k['asked'],k['profileChanged']]
                    link=('../profile36/' if prior else '')+name+('-controls' if index==3 else '')+'.jsonl'
                    yield line([f'[{name}]({link})',*values])
        yield ''


if __name__=='__main__':
    print('\n'.join(tables()).rstrip())
