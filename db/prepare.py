"""Convert a separately signed-off subset of editor drafts to a private import."""
import json,sys,csv,pathlib,re,hashlib
root=pathlib.Path(__file__).resolve().parents[1]
d=json.load(open(sys.argv[1]))
approval=json.load(open(sys.argv[2]))
master=root/'editorial/private/medbank_questions.csv'
if d['hash']!=hashlib.sha256(master.read_bytes()).hexdigest():raise ValueError('Master mismatch')
src={r['id']:r for r in csv.DictReader(master.open(encoding='utf-8-sig'))}
drafts={x['id']:x for x in d['drafts']}
rows=[]
for id,a in approval.items():
 x=drafts[id];s=src[id];o=x['options'];k=x['key']
 if not (a.get('clinical') is True and a.get('rights') is True and a.get('reviewer') and a.get('version',0)>0 and 3<=len(o)<=5 and len(set(v.strip().casefold() for v in o))==len(o) and all(v.strip() for v in [*o,x['why'],x['stem'],x['ref']]) and k in list('abcde'[:len(o)])):raise ValueError(id)
 rows.append([id+'-v'+str(int(a['version'])),s['book'],s['topic'],x['stem'],json.dumps(o),ord(k)-97,x['why'],x['ref'],a.get('demo') is True])
if not rows:raise ValueError('No approvals')
with (root/'db/approved.csv').open('w',newline='') as f:csv.writer(f).writerows(rows)
print(len(rows),'inactive items prepared')
