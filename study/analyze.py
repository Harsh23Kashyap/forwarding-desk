"""Exact finite counts, no statistical generalization."""
import json
from pathlib import Path
R=Path(__file__).resolve().parents[1]
def main():
    path=R/'results/summary.json';assert not path.exists(),'Refuse first summary overwrite'
    rows=[json.loads(s) for s in (R/'results/first-census.jsonl').read_text().splitlines()];assert len(rows)==7056
    summary={'scope':'Finite lock-free data-independent two-thread load/store model; not physical hardware or full predictive-race-analysis validation.','programs':len(rows),'machine_states':sum(r['machine_states'] for r in rows),'candidate_graphs':sum(r['candidate_graphs'] for r in rows),'operational_graphs':sum(len(r['graph_sets']['operational']) for r in rows),'models':{m:{'accepted_graphs':sum(len(r['graph_sets'][m]) for r in rows),'false_rejects':sum(r['comparisons'][m]['false_rejects'] for r in rows),'false_accepts':sum(r['comparisons'][m]['false_accepts'] for r in rows),'mismatch_programs':sum(not r['comparisons'][m]['matches'] for r in rows)} for m in ['literal','external','sc']},'first_literal_mismatch':next((r for r in rows if not r['comparisons']['literal']['matches']),None)}
    path.write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps({k:v for k,v in summary.items() if k!='first_literal_mismatch'},indent=2))
if __name__=='__main__':main()
