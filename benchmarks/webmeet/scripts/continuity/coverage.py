"""Describe the opportunity to ask, using archived labels only. No inference or grades."""
from collections import Counter
import json
from run import generated,groups,PIN
from data import RESERVED
from sol import selected
from clarifications import types,ASK,GENERAL

def coverage(sessions,training=False):
    starts,source=Counter(),Counter()
    labels=Counter()
    for g in sessions:
        if training and (g[0]['source'] in PIN['weak_labels'] or any(RESERVED.search(r['calls']) for r in g)):continue
        for i,r in enumerate(g):
            if r.get('example')=='context':continue
            labels['requests']+=1
            ops=types(r)
            labels.update(ops)
            if ASK in ops:
                starts[r['text'].split()[0]]+=1
                source[r['source']]+=1
            if GENERAL in ops and i+1==len(g):labels['genericQuestionLast']+=1
    return {'labels':labels,'firstTokenForPersonalQuestions':starts,'personalQuestionSources':source}

print(json.dumps({'train':coverage(groups(['train']),True),'generated':coverage(generated()),
                  'sol':coverage(selected())},indent=2,sort_keys=True))
