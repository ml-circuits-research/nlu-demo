"""Display the paired-world comparison, keeping the original panels separate."""
from compare import OUT,p,STAGES,OLD,read_lines

data=p.read(OUT/'report.json')


def line(fields):
    return '| '+' | '.join(map(str,fields))+' |'


def pct(n,d):
    return f'{100*n/d:.1f}%' if d else '—'


def tables():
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
            for arm in (STAGES if index==0 else ('parent',*STAGES)):
                for seed in p.SEEDS:
                    name=f'{mode}-{arm}-{seed}'
                    parent=arm=='parent'
                    item=data['parent' if parent else 'models'][name]
                    t=item['totals']
                    pair=None if parent else item['pair']['total']
                    if index==0:
                        values=[pair[k] for k in ('activeCloseFirst','blankCloseFirst','closeBoth',
                            'closeOnlyActive','closeOnlyBlank','neither','blankRejected','blankQuestion',
                            'blankScored','blankBoardChanged')]
                    elif index==1:
                        counts=item['effects']
                        cat=[t.get(k+'Opened',0) for k in ('greeting','interview','story')]
                        if parent:
                            duplicates=sum(bool(row.get('group') and row.get('valid') and row.get('question')
                                                and not row['closed']) for row in read_lines(OLD/(name+'.jsonl')))
                        else:
                            duplicates=pair['activeQuestionWithoutClosing']
                        values=[t['opened'],*cat,counts['scored'],counts['boardChanged'],counts['closed'],
                                duplicates,t['exactDrawing']]
                    elif index==2:
                        values=[t['right'],t['opposite'],t['neutral'],t['missed'],pct(t['right'],t['scored']),
                                pct(t['scored'],t['supported']),t['unsupported'],t['exactTriple']]
                    else:
                        d,k=item['controls']['drawing'],item['controls']['knowledge']
                        values=[d['pass'],d['asked'],d['profileChanged'],k['rawExact'],k['withEvidence'],k['asked'],k['profileChanged']]
                    link=('../profile33/' if parent else '')+name+('-controls' if index==3 else '')+'.jsonl'
                    yield line([f'[{name}]({link})',*values])
        yield ''


if __name__=='__main__':
    print('\n'.join(tables()).rstrip())
