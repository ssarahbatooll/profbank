-- Reviewed MedAI showcase (no live API). Opening these does not consume student credits.

begin;

insert into public.pb_medai_examples (question_id, category, title, body)
values
  (
    'demo-med1-01',
    'clinical_reasoning',
  'Example · Clinical reasoning',
  'The inferior ST elevation pattern points to right coronary territory in most patients. The key is matching the ECG territory to the occluded vessel before choosing reperfusion strategy. (Stored example — not a live AI response.)'
  ),
  (
    'demo-med1-02',
    'incorrect_option',
  'Example · Why other options fail',
  'Peak flow helps asthma monitoring but does not diagnose pneumothorax. Sputum culture is not first-line when you need urgent confirmation of absent breath sounds. (Stored example.)'
  ),
  (
    'demo-med1-03',
    'exam_takeaway',
  'Example · High-yield takeaway',
  'Remember: ACE inhibitors/ARBs are renal-protective in proteinuric chronic kidney disease when blood pressure allows. (Stored example.)'
  )
;

commit;