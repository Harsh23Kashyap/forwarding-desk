"""Finite load/store graph predicates and a separate FIFO operational exploration."""
from collections import deque
import itertools,json

def events(threads):
    result=[]
    for tid,thread in enumerate(threads):
        for pos,op in enumerate(thread):result.append({'id':len(result),'thread':tid,'position':pos,'kind':op[0],'location':0 if op[1]=='x' else 1})
    return result

def key(rf,co):return json.dumps([list(rf),list(co[0]),list(co[1])],separators=(',',':'))

def machine(threads):
    ev=events(threads);by_thread=[[e['id'] for e in ev if e['thread']==t] for t in range(2)];reads=[e['id'] for e in ev if e['kind']=='R'];read_index={e:i for i,e in enumerate(reads)}
    # pc0,pc1,buffer0,buffer1,memory-x,memory-y,read-from,co-x,co-y
    start=(0,0,(),(),-1,-2,tuple(-99 for _ in reads),(),())
    queue=deque([(start,())]);seen={start};terminal={}
    def push(state,path):
        if state not in seen:
            seen.add(state)
            if len(seen)>1000000:raise RuntimeError('Registered machine-state guard exceeded')
            queue.append((state,path))
    while queue:
        state,path=queue.popleft()
        if state[0]==len(threads[0]) and state[1]==len(threads[1]) and not state[2] and not state[3]:
            terminal.setdefault(key(state[6],state[7:9]),path);continue
        for tid in range(2):
            pc=state[tid];buffer=state[2+tid]
            if pc<len(threads[tid]):
                eid=by_thread[tid][pc];event=ev[eid];new=list(state);new[tid]+=1
                if event['kind']=='W':
                    new[2+tid]=buffer+(eid,);action={'action':'issue_write','thread':tid,'event':eid}
                else:
                    location=event['location'];pending=[w for w in buffer if ev[w]['location']==location];source=pending[-1] if pending else state[4+location]
                    rf=list(state[6]);rf[read_index[eid]]=source;new[6]=tuple(rf);action={'action':'read','thread':tid,'event':eid,'source':source,'from_buffer':bool(pending)}
                push(tuple(new),path+(action,))
            if buffer:
                eid=buffer[0];location=ev[eid]['location'];new=list(state);new[2+tid]=buffer[1:];new[4+location]=eid;new[7+location]=state[7+location]+(eid,)
                push(tuple(new),path+({'action':'flush','thread':tid,'event':eid},))
    return terminal,len(seen)

def acyclic(edges,n):
    reach=[0]*n
    for a,b in edges:reach[a]|=1<<b
    for k in range(n):
        bit=1<<k
        for i in range(n):
            if reach[i]&bit:reach[i]|=reach[k]
    return all(not (reach[i]&(1<<i)) for i in range(n))

def predicates(ev,rf,co):
    n=len(ev);all_ev=ev+[{'id':-1,'thread':-1,'location':0,'kind':'W'},{'id':-2,'thread':-1,'location':1,'kind':'W'}];ids={e['id']:i for i,e in enumerate(all_ev)};read_events=[e for e in ev if e['kind']=='R'];lookup={e['id']:e for e in all_ev}
    po={(ids[a['id']],ids[b['id']]) for a in ev for b in ev if a['thread']==b['thread'] and a['position']<b['position']}
    local={(a,b) for a,b in po if all_ev[a]['location']==all_ev[b]['location']}
    ppo={(a,b) for a,b in po if not (all_ev[a]['kind']=='W' and all_ev[b]['kind']=='R')}
    rf_edges={(ids[w],ids[r['id']]) for w,r in zip(rf,read_events)}
    rfe={(ids[w],ids[r['id']]) for w,r in zip(rf,read_events) if lookup[w]['thread']!=r['thread']}
    co_edges=set()
    for loc,order in enumerate(co):
        sequence=(-1-loc,)+tuple(order)
        co_edges.update((ids[a],ids[b]) for i,a in enumerate(sequence) for b in sequence[i+1:])
    fr={(r,b) for w,r in rf_edges for a,b in co_edges if w==a};base=co_edges|fr
    loc_ok=acyclic(local|rf_edges|base,n+2)
    return {'literal':loc_ok and acyclic(ppo|rf_edges|base,n+2),'external':loc_ok and acyclic(ppo|rfe|base,n+2),'sc':acyclic(po|rf_edges|base,n+2)}

def candidates(threads):
    ev=events(threads);writes=[[e['id'] for e in ev if e['kind']=='W' and e['location']==loc] for loc in range(2)];reads=[e for e in ev if e['kind']=='R'];allowed={k:set() for k in ['literal','external','sc']};count=0
    for co in itertools.product(*(itertools.permutations(w) for w in writes)):
        for rf in itertools.product(*[[-1-e['location']]+writes[e['location']] for e in reads]):
            count+=1
            if count>1000000:raise RuntimeError('Registered candidate-graph guard exceeded')
            results=predicates(ev,rf,co);encoded=key(rf,co)
            for name,passes in results.items():
                if passes:allowed[name].add(encoded)
    return allowed,count
