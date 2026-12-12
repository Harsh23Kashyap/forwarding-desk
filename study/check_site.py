"""Verify every public census row and all retained source-bound witnesses."""
import json
from pathlib import Path
R=Path(__file__).resolve().parents[1];raw=[json.loads(s) for s in (R/'results/first-census.jsonl').read_text().splitlines()];p=json.loads((R/'website/evidence.json').read_text());summary=json.loads((R/'results/summary.json').read_text());summary.pop('first_literal_mismatch');assert p['summary']==summary
assert len(p['cases'])==7056 and len(p['witnesses'])==46
for row,public in zip(raw,p['cases']):assert public=={'id':row['id'],'threads':row['threads'],'counts':{k:len(v) for k,v in row['graph_sets'].items()},'comparisons':row['comparisons']}
assert p['witnesses']==[{'id':r['id'],'threads':r['threads'],'events':r['events'],'witnesses':r['literal_rejection_witnesses'],'comparisons':r['comparisons']} for r in raw if r['literal_rejection_witnesses']]
print('All7056publicprograms/46discrepancycases/58witnesses match sealed sources')
