export function relations(events,graph){
  const [rf,x,y]=graph,reads=events.filter(e=>e.kind==='R'),lookup=new Map(events.map(e=>[e.id,e]));lookup.set(-1,{id:-1,thread:-1,kind:'W',location:0});lookup.set(-2,{id:-2,thread:-1,kind:'W',location:1});
  const po=[];for(const a of events)for(const b of events)if(a.thread===b.thread&&a.position<b.position)po.push({from:a.id,to:b.id,label:'po'});
  const ppo=po.filter(e=>!(lookup.get(e.from).kind==='W'&&lookup.get(e.to).kind==='R')).map(e=>({...e,label:'ppo'}));
  const local=po.filter(e=>lookup.get(e.from).location===lookup.get(e.to).location).map(e=>({...e,label:'po-loc'}));
  const readEdges=reads.map((r,i)=>({from:rf[i],to:r.id,label:lookup.get(rf[i]).thread===r.thread?'rfi':'rfe'}));const co=[];
  [x,y].forEach((writes,loc)=>{const sequence=[-1-loc,...writes];sequence.forEach((a,i)=>sequence.slice(i+1).forEach(b=>co.push({from:a,to:b,label:'co'})));});
  const fr=[];for(const r of readEdges)for(const c of co)if(r.from===c.from)fr.push({from:r.to,to:c.to,label:'fr'});
  return{po,ppo,local,readEdges,co,fr};
}
export function cycle(edges){
  const nodes=[...new Set(edges.flatMap(e=>[e.from,e.to]))].sort((a,b)=>a-b),mark=new Map(),path=[];
  function visit(node){
    mark.set(node,1);
    for(const edge of edges.filter(e=>e.from===node)){
      if(mark.get(edge.to)===1){const start=path.findIndex(e=>e.from===edge.to);return [...(start<0?[]:path.slice(start)),edge];}
      if(!mark.get(edge.to)){path.push(edge);const found=visit(edge.to);if(found)return found;path.pop();}
    }mark.set(node,2);return null;
  }
  for(const node of nodes)if(!mark.get(node)){const found=visit(node);if(found)return found;}return null;
}
export function inspect(events,graph,rule){
  const r=relations(events,graph),base=[...r.co,...r.fr],localCycle=cycle([...r.local,...r.readEdges,...base]);
  const global=rule==='sc'?[...r.po,...r.readEdges,...base]:[...r.ppo,...r.readEdges.filter(e=>rule==='literal'||e.label==='rfe'),...base];
  const globalCycle=cycle(global);return{passes:!localCycle&&!globalCycle,localCycle,globalCycle,relations:r,globalEdges:global};
}
export function replay(events,actions,checkpoint){
  const state={buffers:[[],[]],memory:[-1,-2],reads:[],issued:[],last:null};
  for(const action of actions.slice(0,checkpoint)){
    const event=events.find(e=>e.id===action.event);
    if(action.action==='issue_write'){state.buffers[action.thread].push(action.event);state.issued.push(action.event);}
    else if(action.action==='flush'){if(state.buffers[action.thread][0]!==action.event)throw Error('Non-FIFO saved witness');state.buffers[action.thread].shift();state.memory[event.location]=action.event;}
    else{const pending=state.buffers[action.thread].filter(id=>events.find(e=>e.id===id).location===event.location);const source=pending.length?pending.at(-1):state.memory[event.location];if(source!==action.source)throw Error('Saved read source mismatch');state.reads.push({...action});state.issued.push(action.event);}
    state.last=action;
  }return state;
}
