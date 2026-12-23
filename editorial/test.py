from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile,csv,json
csv.field_size_limit(10000000)
r=list(csv.DictReader(open('private/stage.csv')))
assert len(r)==5410 and all(json.loads(x['payload'])['id']==x['id'] for x in r)
with sync_playwright() as p,tempfile.TemporaryDirectory() as tmp:
 b=p.chromium.launch(args=['--no-sandbox'])
 for width in [390,1366]:
  page=b.new_page(viewport={'width':width,'height':820})
  page.goto(Path('Review.html').resolve().as_uri())
  assert '5410' in page.inner_text('#count')
  page.fill('#find','MED1-0106')
  assert 'Vancomycin' in page.inner_text('#original')
  page.fill('#note','test draft')
  page.click('#save')
  with page.expect_download() as event:page.click('#export')
  path=tmp+'/test.json';event.value.save_as(path)
  page.reload();page.set_input_files('#load',path)
  page.wait_for_function("document.getElementById('status').textContent.startsWith('1 ')")
  page.select_option('#queue',label='Edited')
  assert page.input_value('#note')=='test draft'
  assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
  print(width,'passed')
 b.close()
