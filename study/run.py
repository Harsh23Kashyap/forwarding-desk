"""Append-only main enumeration; every authored program retained."""
import hashlib,json,sys
from pathlib import Path
from engine import machine,candidates,events
R=Path(__file__).resolve().parents[1]
def main():
    out=Path(sys.argv[1]) if len(sys.argv)>1 else R/'results/first-census.jsonl'
    assert not out.exists(),'Refuse output overwrite'
    cases=json.loads((R/'data/programs.json').read_text())
    with out.open('x') as stream:
        for i,case in enumerate(cases):
            oracle,states=machine(case['threads']);allowed,candidate_count=candidates(case['threads']);sets={name:sorted(values) for name,values in allowed.items()};sets['operational']=sorted(oracle)
            comparisons={name:{'false_rejects':len(set(oracle)-values),'false_accepts':len(values-set(oracle)),'matches':values==set(oracle)} for name,values in allowed.items()}
            examples=[]
            for graph in sorted(set(oracle)-allowed['literal'])[:4]:examples.append({'graph':json.loads(graph),'actions':oracle[graph]})
            row={**case,'events':events(case['threads']),'machine_states':states,'candidate_graphs':candidate_count,'graph_sets':sets,'comparisons':comparisons,'literal_rejection_witnesses':examples}
            stream.write(json.dumps(row,separators=(',',':'))+'\n');stream.flush()
            if (i+1)%100==0:print(f'{i+1} / {len(cases)} complete',flush=True)
    print('Terminal complete:7056programs',flush=True)
if __name__=='__main__':main()
