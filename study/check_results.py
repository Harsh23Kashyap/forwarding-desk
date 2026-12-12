"""Independent total-memory-order enumeration, DFS relations and action replay.
Does not import the primary engine, runner or analyzer.
"""
import hashlib,itertools,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def encode(rf,x,y):return json.dumps([list(rf),list(x),list(y)],separators=(',',':'))
def evs(threads):
    return [(t,p,op[0],op[1]) for t,thread in enumerate(threads) for p,op in enumerate(thread)]
def mo_oracle(events):
    n=len(events);out=set();required=[(a,b) for a,e in enumerate(events) for b,f in enumerate(events) if e[0]==f[0] and e[1]<f[1] and (e[2]=='R' or f[2]=='W')]
    for order in itertools.permutations(range(n)):
        ranks={e:i for i,e in enumerate(order)}
        if any(ranks[a]>ranks[b] for a,b in required):continue
        writes={loc:[e for e in order if events[e][2:] == ('W',loc)] for loc in ['x','y']};rf=[]
        for r,e in enumerate(events):
            if e[2]!='R':continue
            possible=[w for w in writes[e[3]] if ranks[w]<ranks[r] or events[w][0]==e[0] and events[w][1]<e[1]]
            source=max(possible,key=lambda w:ranks[w]) if possible else -1 if e[3]=='x' else -2;rf.append(source)
        out.add(encode(rf,writes['x'],writes['y']))
    return out

def dag(edges,n):
    children=[[] for _ in range(n)];mark=[0]*n
    for a,b in edges:children[a].append(b)
    def visit(a):
        if mark[a]==1:return False
        if mark[a]==2:return True
        mark[a]=1
        if not all(visit(b) for b in children[a]):return False
        mark[a]=2;return True
    return all(visit(a) for a in range(n))

def graph_checks(events,rf,x,y):
    n=len(events);events=events+[(-1,-1,'W','x'),(-1,-1,'W','y')];index=lambda e: n if e==-1 else n+1 if e==-2 else e
    po={(a,b) for a,e in enumerate(events[:n]) for b,f in enumerate(events[:n]) if e[0]==f[0] and e[1]<f[1]}
    same={(a,b) for a,b in po if events[a][3]==events[b][3]};preserved={(a,b) for a,b in po if events[a][2]=='R' or events[b][2]=='W'}
    writes=set()
    for sequence in [[n]+list(x),[n+1]+list(y)]:
        writes.update((sequence[i],sequence[j]) for i in range(len(sequence)) for j in range(i+1,len(sequence)))
    reads=[a for a,e in enumerate(events[:n]) if e[2]=='R'];readmap={(index(w),r) for r,w in zip(reads,rf)};external={(w,r) for w,r in readmap if events[w][0]!=events[r][0]};after={(r,b) for w,r in readmap for a,b in writes if a==w}
    local_ok=dag(same|readmap|writes|after,n+2)
    return {'literal':local_ok and dag(preserved|readmap|writes|after,n+2),'external':local_ok and dag(preserved|external|writes|after,n+2),'sc':dag(po|readmap|writes|after,n+2)}

def all_graph_sets(events):
    writes={l:[i for i,e in enumerate(events) if e[2:] == ('W',l)] for l in ['x','y']};reads=[e for e in events if e[2]=='R'];result={m:set() for m in ['literal','external','sc']};count=0
    for x in itertools.permutations(writes['x']):
        for y in itertools.permutations(writes['y']):
            choices=[([-1] if e[3]=='x' else [-2])+writes[e[3]] for e in reads]
            for rf in itertools.product(*choices):
                count+=1;checks=graph_checks(events,rf,x,y);key=encode(rf,x,y)
                for m,ok in checks.items():
                    if ok:result[m].add(key)
    return result,count

def replay(events,threads,certificate):
    issued=[0,0];buffers=[[],[]];memory={'x':-1,'y':-2};reads={};co={'x':[],'y':[]}
    for step in certificate['actions']:
        tid=step['thread'];eid=step['event'];e=events[eid];assert e[0]==tid
        if step['action']=='flush':
            assert buffers[tid] and buffers[tid][0]==eid;buffers[tid].pop(0);memory[e[3]]=eid;co[e[3]].append(eid)
        else:
            assert e[1]==issued[tid];issued[tid]+=1
            if step['action']=='issue_write':assert e[2]=='W';buffers[tid].append(eid)
            else:
                assert step['action']=='read' and e[2]=='R';pending=[w for w in buffers[tid] if events[w][3]==e[3]];source=pending[-1] if pending else memory[e[3]];assert source==step['source'];assert bool(pending)==step['from_buffer'];reads[eid]=source
    assert issued==list(map(len,threads)) and buffers==[[],[]]
    key=encode([reads[i] for i,e in enumerate(events) if e[2]=='R'],co['x'],co['y']);assert json.loads(key)==certificate['graph'];return key

def main():
    for name in ['RUN_FREEZE.json','FIRST_RESULTS.json','ANALYSIS_SEAL.json']:
        for file,h in json.loads((ROOT/name).read_text()).items():assert hashlib.sha256((ROOT/file).read_bytes()).hexdigest()==h,(name,file)
    inputs=json.loads((ROOT/'data/programs.json').read_text());lines=(ROOT/'results/first-census.jsonl').read_text().splitlines();assert len(inputs)==len(lines)==7056
    total={'programs':0,'candidate_graphs':0,'operational_graphs':0,'machine_states':0,'models':{m:{'accepted_graphs':0,'false_rejects':0,'false_accepts':0,'mismatch_programs':0} for m in ['literal','external','sc']}};certificates=0
    for i,(case,line) in enumerate(zip(inputs,lines)):
        row=json.loads(line);assert all(row[k]==v for k,v in case.items());events=evs(case['threads']);oracle=mo_oracle(events);actual={k:set(v) for k,v in row['graph_sets'].items()};assert all(len(v)==len(set(v)) for v in row['graph_sets'].values());assert actual['operational']==oracle,case['id']
        expected,count=all_graph_sets(events);assert count==row['candidate_graphs']
        for m,values in expected.items():
            assert values==actual[m],(case['id'],m)
            compare={'false_rejects':len(oracle-values),'false_accepts':len(values-oracle),'matches':oracle==values};assert compare==row['comparisons'][m]
            for key,value in [('accepted_graphs',len(values)),('false_rejects',compare['false_rejects']),('false_accepts',compare['false_accepts']),('mismatch_programs',not compare['matches'])]:total['models'][m][key]+=value
        expected_certificates=sorted(oracle-expected['literal'])[:4];assert len(row['literal_rejection_witnesses'])==len(expected_certificates)
        for certificate,key in zip(row['literal_rejection_witnesses'],expected_certificates):assert replay(events,case['threads'],certificate)==key;certificates+=1
        total['programs']+=1;total['candidate_graphs']+=count;total['operational_graphs']+=len(oracle);total['machine_states']+=row['machine_states']
        if (i+1)%500==0:print(i+1,'independently checked',flush=True)
    summary=json.loads((ROOT/'results/summary.json').read_text())
    for k,v in total.items():assert summary[k]==v,k
    # Machine-state counts are only summed, not independently reproduced by memory-order enumeration.
    result={'passed':True,'programs':7056,'operational_graphs_independently_reconstructed':total['operational_graphs'],'candidate_graphs_independently_checked':total['candidate_graphs'],'operational_certificates_replayed':certificates,'machine_state_count_independent':False,'method':'Independent total memory-order enumeration, DFS cycle checks and explicit action replay; no primary-code imports'}
    (ROOT/'results/verification.json').write_text(json.dumps(result,indent=2)+'\n');print(result,flush=True)
if __name__=='__main__':main()
