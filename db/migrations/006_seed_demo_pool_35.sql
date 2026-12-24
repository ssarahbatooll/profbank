-- 35 approved demo MCQs (5 per subject). Replace IDs via /admin/demo when editorial picks final items.
-- Does not modify editorial/private/medbank_questions.csv.

begin;

insert into public.pb_items (id, subject, topic, stem, choices, answer, why, ref, active, demo)
select * from (values
  ('demo-med1-01', 'Medicine I', 'Cardiology', 'A 58-year-old with crushing chest pain has ST elevation in leads II, III and aVF. Which vessel is most likely occluded?', array['Left anterior descending', 'Right coronary', 'Left circumflex'], 1, 'Inferior ST elevation suggests right coronary artery territory in most patients.', 'LockinDoc demo', true, true),
  ('demo-med1-02', 'Medicine I', 'Pulmonology', 'A young non-smoker presents with sudden dyspnoea and pleuritic pain. Breath sounds are reduced on one side. First investigation?', array['Peak flow', 'Chest X-ray', 'Sputum culture'], 1, 'Suspected pneumothorax needs urgent imaging.', 'LockinDoc demo', true, true),
  ('demo-med1-03', 'Medicine I', 'Nephrology', 'Chronic kidney disease with albuminuria. Which antihypertensive also slows progression?', array['Thiazide only', 'ACE inhibitor', 'Beta-blocker alone'], 1, 'ACE inhibitors/ARBs reduce intraglomerular pressure and proteinuria.', 'LockinDoc demo', true, true),
  ('demo-med1-04', 'Medicine I', 'Endocrinology', 'Type 1 diabetes presents with polyuria, weight loss and ketones. Immediate priority?', array['Oral metformin', 'IV fluids and insulin', 'Sulfonylurea'], 1, 'Diabetic ketoacidosis requires fluids and insulin.', 'LockinDoc demo', true, true),
  ('demo-med1-05', 'Medicine I', 'Infectious disease', 'Fever, neck stiffness and photophobia. Best initial test on CSF?', array['Protein only', 'Opening pressure and cell count', 'Serum glucose alone'], 1, 'Meningitis evaluation requires cell count, glucose and protein.', 'LockinDoc demo', true, true),

  ('demo-med2-01', 'Medicine II', 'Neurology', 'Sudden right-sided weakness and aphasia. Within the therapeutic window for thrombolysis you first confirm?', array['MRI spine', 'Non-contrast CT head', 'Lumbar puncture'], 1, 'Exclude haemorrhage before thrombolysis.', 'LockinDoc demo', true, true),
  ('demo-med2-02', 'Medicine II', 'Gastroenterology', 'Painful rectal bleeding in a 25-year-old. Most likely diagnosis?', array['Angiodysplasia', 'Haemorrhoids', 'Gastric ulcer'], 1, 'Young age and painful bleeding suggest haemorrhoids.', 'LockinDoc demo', true, true),
  ('demo-med2-03', 'Medicine II', 'Haematology', 'Microcytic anaemia with low ferritin. Next step?', array['Bone marrow biopsy immediately', 'Iron supplementation after cause review', 'Folate only'], 1, 'Iron deficiency warrants supplementation and source evaluation.', 'LockinDoc demo', true, true),
  ('demo-med2-04', 'Medicine II', 'Rheumatology', 'Morning stiffness >1 hour in small joints bilaterally. Likely diagnosis?', array['Osteoarthritis', 'Rheumatoid arthritis', 'Gout'], 1, 'Symmetric small-joint morning stiffness suggests RA.', 'LockinDoc demo', true, true),
  ('demo-med2-05', 'Medicine II', 'Dermatology', 'Target lesions after amoxicillin. Management emphasis?', array['Continue antibiotic', 'Stop culprit drug and supportive care', 'High-dose steroids for all'], 1, 'Drug reaction: withdraw trigger and monitor.', 'LockinDoc demo', true, true),

  ('demo-obst-01', 'Obstetrics', 'Antenatal', 'Gestation 36 weeks, BP 150/95 and proteinuria. Immediate concern?', array['Physiological oedema', 'Pre-eclampsia', 'Normal third trimester'], 1, 'Hypertension with proteinuria defines pre-eclampsia.', 'LockinDoc demo', true, true),
  ('demo-obst-02', 'Obstetrics', 'Labour', 'Primigravida, active labour, prolonged second stage. Appropriate action?', array['Immediate classical CS always', 'Assess descent/rotation and consider instrumental delivery', 'Discharge home'], 1, 'Prolonged second stage needs operative vaginal or caesarean assessment.', 'LockinDoc demo', true, true),
  ('demo-obst-03', 'Obstetrics', 'PPH', 'Postpartum heavy bleeding, uterus boggy. First-line medical step?', array['Oral iron only', 'Uterotonic agents', 'Hysterectomy'], 1, 'Atonic uterus: uterotonics first.', 'LockinDoc demo', true, true),
  ('demo-obst-04', 'Obstetrics', 'Fetal', 'Reduced fetal movements at term. Appropriate management?', array['Ignore if prior scan normal', 'Urgent assessment including CTG', 'Schedule routine visit in 2 weeks'], 1, 'Reduced movements need timely fetal evaluation.', 'LockinDoc demo', true, true),
  ('demo-obst-05', 'Obstetrics', 'Medical disorders', 'Pregnant patient on carbamazepine. Supplement often needed?', array['Vitamin K megadoses', 'Folic acid 5 mg daily', 'No supplementation'], 1, 'Higher folate doses recommended with some AEDs.', 'LockinDoc demo', true, true),

  ('demo-gyn-01', 'Gynaecology', 'Menstrual', 'Heavy regular bleeding without structural lesion on scan. First medical option?', array['Tranexamic acid or hormonal therapy', 'Immediate hysterectomy', 'No treatment needed'], 0, 'Medical therapy is first line for AUB without pathology.', 'LockinDoc demo', true, true),
  ('demo-gyn-02', 'Gynaecology', 'Oncology', 'Postmenopausal bleeding. Essential investigation?', array['Pap smear alone', 'Endometrial assessment', 'Observation'], 1, 'Exclude endometrial malignancy.', 'LockinDoc demo', true, true),
  ('demo-gyn-03', 'Gynaecology', 'Infertility', 'Anovulatory infertility with PCOS. First-line ovulation induction?', array['Clomiphene citrate', 'IVF immediately', 'Danazol'], 0, 'Clomiphene is typical first-line for anovulatory PCOS.', 'LockinDoc demo', true, true),
  ('demo-gyn-04', 'Gynaecology', 'Infection', 'Pelvic pain, cervical motion tenderness and fever. Likely diagnosis?', array['Uncomplicated cyst', 'Pelvic inflammatory disease', 'Appendicitis only'], 1, 'Classic PID features with cervical motion tenderness.', 'LockinDoc demo', true, true),
  ('demo-gyn-05', 'Gynaecology', 'Contraception', 'Combined oral contraceptive contraindicated in?', array['Migraine without aura', 'Migraine with aura', 'Mild acne'], 1, 'Migraine with aura is a UKMEC category 4 for combined pills.', 'LockinDoc demo', true, true),

  ('demo-paed-01', 'Paediatrics', 'Respiratory', '6-month-old with wheeze and feeding difficulty. Supportive care includes?', array['Routine antibiotics for all wheeze', 'Hydration and oxygen if needed', 'High-dose aspirin'], 1, 'Bronchiolitis is supportive including hydration and oxygen.', 'LockinDoc demo', true, true),
  ('demo-paed-02', 'Paediatrics', 'Growth', 'Weight below 3rd centile crossing downwards. Priority?', array['Reassure only', 'Assess feeding and red flags for failure to thrive', 'Start growth hormone'], 1, 'Faltering growth needs thorough assessment.', 'LockinDoc demo', true, true),
  ('demo-paed-03', 'Paediatrics', 'Immunization', 'Live vaccine contraindicated in?', array['Healthy term infant', 'Severe immunodeficiency', 'Mild URI without fever'], 1, 'Live vaccines avoided in severe immunosuppression.', 'LockinDoc demo', true, true),
  ('demo-paed-04', 'Paediatrics', 'Emergency', 'Febrile child, non-blanching rash and lethargy. Immediate action?', array['Oral paracetamol and home', 'Emergency meningococcal sepsis protocol', 'Topical steroid'], 1, 'Non-blanching rash with sepsis signs is emergency.', 'LockinDoc demo', true, true),
  ('demo-paed-05', 'Paediatrics', 'Neonatal', 'Day 3 jaundice with poor feeding. First test?', array['Serum bilirubin', 'CT head', 'ECG'], 0, 'Measure bilirubin to guide phototherapy thresholds.', 'LockinDoc demo', true, true),

  ('demo-surg1-01', 'Surgery I', 'Acute abdomen', 'Sudden epigastric pain radiating to back. Amylase markedly raised. Diagnosis?', array['Acute pancreatitis', 'Appendicitis', 'Cholecystitis alone'], 0, 'Typical epigastric radiation with raised amylase/lipase.', 'LockinDoc demo', true, true),
  ('demo-surg1-02', 'Surgery I', 'Trauma', 'Hypotensive trauma patient with rigid abdomen. Next step?', array['Oral fluids', 'Emergency laparotomy assessment', 'MRI pelvis'], 1, 'Unstable with peritonism needs urgent surgical evaluation.', 'LockinDoc demo', true, true),
  ('demo-surg1-03', 'Surgery I', 'Hernia', 'Painful groin lump not reducible with vomiting. Concern?', array['Inguinal strain', 'Strangulated hernia', 'Varicocele'], 1, 'Irreducible tender hernia with obstruction suggests strangulation.', 'LockinDoc demo', true, true),
  ('demo-surg1-04', 'Surgery I', 'Vascular', 'Painful pale pulseless limb. Time-critical diagnosis?', array['Cellulitis', 'Acute limb ischaemia', 'Deep vein thrombosis only'], 1, '6 Ps suggest acute limb ischaemia.', 'LockinDoc demo', true, true),
  ('demo-surg1-05', 'Surgery I', 'Breast', 'Mobile painless breast lump in young woman. First investigation?', array['Core biopsy always first', 'Triple assessment including imaging', 'No workup needed'], 1, 'Triple assessment is standard for breast lumps.', 'LockinDoc demo', true, true),

  ('demo-surg2-01', 'Surgery II', 'Orthopaedics', 'Elderly with hip pain unable to bear weight after fall. Likely injury?', array['Soft tissue sprain only', 'Neck of femur fracture', 'Knee meniscus tear'], 1, 'Unable to bear weight post-fall suggests hip fracture.', 'LockinDoc demo', true, true),
  ('demo-surg2-02', 'Surgery II', 'Urology', 'Renal colic with haematuria. Initial imaging?', array['CT KUB where available', 'Upper GI endoscopy', 'Mammography'], 0, 'CT KUB is sensitive for ureteric stones.', 'LockinDoc demo', true, true),
  ('demo-surg2-03', 'Surgery II', 'Endocrine surgery', 'Persistent hypercalcaemia with PTH elevated. Likely cause?', array['Primary hyperparathyroidism', 'Vitamin D deficiency alone', 'Hypoparathyroidism'], 0, 'Elevated PTH with hypercalcaemia suggests primary HPT.', 'LockinDoc demo', true, true),
  ('demo-surg2-04', 'Surgery II', 'Colorectal', 'Change in bowel habit and iron deficiency anaemia in 60-year-old. Priority?', array['Reassurance', 'Colorectal cancer pathway investigation', 'Antispasmodics only'], 1, 'Red-flag symptoms need colorectal investigation.', 'LockinDoc demo', true, true),
  ('demo-surg2-05', 'Surgery II', 'Perioperative', 'Day 5 post-laparotomy fever and tachycardia. Common cause?', array['Normal recovery', 'Anastomotic leak or wound infection', 'Benign positional vertigo'], 1, 'Post-op fever warrants surgical site/anastomotic complications.', 'LockinDoc demo', true, true)
) as v(id, subject, topic, stem, choices, answer, why, ref, active, demo)
on conflict (id) do nothing;

insert into public.pb_demo_pool (question_id, subject, slot, guest_visible, active)
select id, subject, row_number() over (partition by subject order by id), id in (
  'demo-med1-01','demo-med1-02','demo-med1-03'
), true
from public.pb_items
where id like 'demo-%'
on conflict (question_id) do nothing;

commit;