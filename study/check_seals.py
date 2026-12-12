"""Read-only verification of the frozen protocol and recorded evidence."""
import hashlib,json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
count=0
for name in ['RUN_FREEZE.json','FIRST_RESULTS.json','ANALYSIS_SEAL.json','EVIDENCE_SEAL.json']:
    for path,want in json.loads((root/name).read_text()).items():
        assert hashlib.sha256((root/path).read_bytes()).hexdigest()==want,(name,path)
        count+=1
print(f'{count} frozen file references unchanged')
