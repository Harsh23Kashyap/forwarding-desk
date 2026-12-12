"""Prospectively declared semantic controls, separate from the main enumeration."""
import json
from pathlib import Path
from engine import machine,candidates,key
R=Path(__file__).resolve().parents[1]
single,_=machine([['Wx','Rx'],[]]);assert set(single)=={key([0],[[0],[]])}
sb,_=machine([['Wx','Ry'],['Wy','Rx']]);target=key([-2,-1],[[0],[2]]);assert target in sb
allowed,_=candidates([['Wx','Ry'],['Wy','Rx']]);assert target not in allowed['sc'] and target in allowed['external']
rr,_=machine([['Rx','Rx'],['Wx','Wx']]);assert key([3,2],[[2,3],[]]) not in rr
(R/'results/controls.json').write_text(json.dumps({'passed':True,'own_buffer_forwarding':True,'store_buffering_allowed':True,'SC_store_buffering_forbidden':True,'read_read_order_preserved':True,'scope':'Declared semantic controls only'},indent=2)+'\n');print('Four semantic controls passed')
