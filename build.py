import csv,json,re,hashlib,collections
from pathlib import Path
root=Path(__file__).resolve().parent
master=root/'private/medbank_questions.csv'
digest=hashlib.sha256(master.read_bytes()).hexdigest()
assert digest==(root/'SHA256SUMS').read_text().split()[0]
rows=list(csv.DictReader(master.open(encoding='utf-8-sig',newline='')))
assert len(rows)==len({x['id'] for x in rows})==5410
def norm(v):return re.sub('[^a-z0-9]','',v.lower())
notes={
'MED1-0001':'Stem includes contents-page text. Key E refers to heart rate. Explanation points to D. Recheck the scan and rewrite the stem.',
'MED1-0002':'Review paediatric asthma options against GINA 2026 p.28. No inhaled corticosteroid option is provided.',
'MED1-0003':'Check route in option B. It reads FV while the explanation reads IV.',
'MED1-0025':'A is nitric oxide. The rationale discusses D. Verify the clinical scenario before rekeying.',
'MED1-0106':'C is ceftazidime. The explanation identifies E, vancomycin. Verify the negative wording and options.',
'MED1-0107':'The key gives A while the explanation explicitly identifies B. Check the original and rationale.',
'MED1-0245':'Key A and explanation B disagree. Assess whether the vignette supports a unique diagnosis.',
'MED1-0391':'Two scenarios appear together. Separate the questions and recover both explanations.',
'SUR1-0683':'Restore the preceding case before including in random tests.'}
out=[]
for x in rows:
 o=json.loads(x['options_json']);k=x['possible_key'];s=x['stem'].strip();e=x['explanation'].strip()
 hits=[a for a,v in o.items() if len(norm(v))>=8 and norm(e).startswith(norm(v))]
 hard={'Missing stem':not s,'Missing rationale':not e,'Check option count':not 3<=len(o)<=5,'Invalid single key':k not in o,'Check labels':set(o)!=set('abcde'[:len(o)]) or any(not v.strip() for v in o.values()),'Repeated option after normalization':len(set(map(norm,o.values())))<len(o)}
 soft={'Rationale opens with another option':bool(hits) and k not in hits,'Short stem':len(s)<25,'Check context or image':bool(re.search('above case|previous question|following image|shown in|figure below|above patient',s,re.I) and re.search(r'\b(?:above case|previous question|following image|shown in|figure below|above patient)\b',s,re.I)),'Source review flag':x['needs_review']=='yes'}
 flags=[a for a,b in {**hard,**soft}.items() if b]
 note=notes.get(x['id'],'')
 queue='Repair' if any(hard.values()) else 'Inspect' if flags or note else 'Clinical review'
 out.append(dict(id=x['id'],queue=queue,issues=flags,note=note,source=x,options=o,master_sha256=digest))
print(collections.Counter(v['queue'] for v in out),sum(bool(v['issues']) for v in out))
assert sum(bool(v['issues']) for v in out)==1778
(root/'private/records.js').write_text('const records='+json.dumps(out,ensure_ascii=True)+';')
with (root/'private/stage.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['id','queue','payload'])
 for v in out:w.writerow([v['id'],v['queue'],json.dumps(v,ensure_ascii=False)])
