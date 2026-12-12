import fs from 'node:fs';
import assert from 'node:assert/strict';
import {inspect,replay} from '../website/engine.mjs';
const rows=fs.readFileSync(new URL('../results/first-census.jsonl',import.meta.url),'utf8').trim().split('\n').map(JSON.parse);
let graphs=0,certificates=0,checkpoints=0;
for(const row of rows){
  const accepted=Object.fromEntries(Object.entries(row.graph_sets).map(([name,keys])=>[name,new Set(keys)]));
  for(const key of accepted.operational){
    const graph=JSON.parse(key);
    for(const rule of ['literal','external','sc'])assert.equal(inspect(row.events,graph,rule).passes,accepted[rule].has(key),`${row.id}/${rule}`);
    graphs++;
  }
  for(const witness of row.literal_rejection_witnesses){
    for(let c=0;c<=witness.actions.length;c++){const state=replay(row.events,witness.actions,c);assert.equal(state.issued.length,witness.actions.slice(0,c).filter(a=>a.action!=='flush').length);checkpoints++;}
    const state=replay(row.events,witness.actions,witness.actions.length);assert.deepEqual(state.buffers,[[],[]]);const rf=state.reads.toSorted((a,b)=>a.event-b.event).map(a=>a.source);assert.deepEqual(rf,witness.graph[0]);
    const rejection=inspect(row.events,witness.graph,'literal');assert(!rejection.passes&&rejection.globalCycle);assert(inspect(row.events,witness.graph,'external').passes);certificates++;
  }
}
console.log(JSON.stringify({passed:true,operational_graphs_checked:graphs,three_rule_checks:graphs*3,witnesses:certificates,checkpoints}));
