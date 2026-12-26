export type TopicGroup = {
  topic: string
  subtopics: string[]
}

/** Book index order. Bank `topic` values are the subtopics, or the main topic when a chapter has none. */
export const TOPIC_GROUPS: Record<string, TopicGroup[]> = {
  'Medicine I': [
    {
      topic: 'Pulmonology',
      subtopics: [
        'Obstructive Lung Diseases',
        'Restrictive Lung Diseases',
        'Upper Airway',
        'Pulmonary Infections',
        'Critical Pulmonary Care',
        'Lung Cancer',
      ],
    },
    {
      topic: 'Cardiology',
      subtopics: [
        'Coronary Artery Diseases',
        'Congestive Heart Failure',
        'Diseases of the Pericardium',
        'Diseases of the Myocardium',
        'Diseases of Endocardium',
        'Valvular Heart Diseases',
        'Congenital Heart Diseases',
        'Systemic Hypertension',
        'Cardiac Arrhythmias',
        'Diseases of Aorta and Peripheral Arteries',
      ],
    },
    {
      topic: 'Gastroenterology',
      subtopics: [
        'Diseases of the Esophagus',
        'Gastrointestinal Bleeding',
        'Diseases of Stomach & Duodenum',
        'Malabsorption Syndromes',
        'Abdominal Infections',
        'Diseases of the Small Intestine',
        'Diseases of the Large Intestine',
        'Gastrointestinal Malignancies',
        'Diseases of the Pancreas',
      ],
    },
    {
      topic: 'Hepatology',
      subtopics: [
        'Jaundice & Acute Liver Failure',
        'Infectious Diseases of the Liver',
        'Chronic Liver Diseases',
        'Cirrhosis Complications',
        'Other Hepatobiliary Diseases',
      ],
    },
    {
      topic: 'Rheumatology',
      subtopics: [
        'Non-inflammatory Arthritis',
        'Crystal-induced Arthritis',
        'Inflammatory Arthritis',
        'Spondyloarthropathies',
        'Connective Tissue Diseases',
        'Vasculitis',
        'Diseases of Bone',
      ],
    },
    { topic: 'Dermatology', subtopics: [] },
    { topic: 'Nutritional Medicine', subtopics: [] },
    { topic: 'Environmental Medicine', subtopics: [] },
    { topic: 'Clinical Immunology', subtopics: [] },
    { topic: 'Clinical Genetics', subtopics: [] },
    { topic: 'Medical Oncology', subtopics: [] },
  ],
  'Medicine II': [
    {
      topic: 'Neurology',
      subtopics: [
        'Seizures and Headache',
        'Neuro-inflammatory Diseases',
        'Neurodegenerative Diseases',
        'Infections of the Nervous System',
        'Disorders of Spinal Cord',
        'Diseases of the Peripheral Nerves',
        'Diseases of the Neuromuscular Junction',
        'Raised ICP, Brain Tumors, Dementia',
        'Stroke Medicine',
      ],
    },
    {
      topic: 'Endocrinology',
      subtopics: [
        'Thyroid Disorders',
        'Parathyroid Disorders',
        'Adrenal Disorders',
        'Hypothalamic & Pituitary Disorders',
        'Reproductive Endocrinology',
        'Hypoglycemia',
        'Diabetes Mellitus',
        'Complications of Diabetes Mellitus',
      ],
    },
    {
      topic: 'Infectious Diseases',
      subtopics: [
        'Fever and Sepsis',
        'Viral Infections',
        'Bacterial Infections',
        'Protozoal Infections',
        'Parasitic Infestation',
        'HIV and AIDS',
        'Sexually Transmitted Infections',
      ],
    },
    {
      topic: 'Hematology',
      subtopics: [
        'Red Blood Cell Disorders',
        'Hematological Malignancies',
        'Bleeding and Thrombotic Disorders',
      ],
    },
    {
      topic: 'Nephrology',
      subtopics: [
        'Glomerular Diseases',
        'Urinary Tract Infections',
        'Genetic Renal Diseases',
        'Acute Kidney Injury',
        'Chronic Kidney Disease',
        'Tumors of Kidney and Urinary Tract',
      ],
    },
    {
      topic: 'Clinical Biochemistry',
      subtopics: ['Fluid and Electrolyte Disorders', 'Acid Base Disorders'],
    },
    { topic: 'Medical Psychiatry', subtopics: [] },
    { topic: 'Clinical Pharmacology', subtopics: [] },
    { topic: 'Poisoning', subtopics: [] },
    { topic: 'Metabolic Medicine', subtopics: [] },
  ],
  'Surgery I': [
    {
      topic: 'Basic Principles of Surgery',
      subtopics: [
        'Metabolic Response to Injury',
        'Shock and Blood Transfusions',
        'Wound, Healing and Tissue Repair',
        'Surgical Site Infections',
        'Tropical Infections and Infestations',
        'Principles of Pediatric Surgery',
        'Basic Principles of Surgery',
      ],
    },
    {
      topic: 'Perioperative Care',
      subtopics: [
        'Preoperative Care',
        'Anesthesia and Pain Relief',
        'Nutrition and Fluid Therapy',
        'Postoperative Care',
      ],
    },
    {
      topic: 'Trauma',
      subtopics: [
        'Early Assessment of Trauma',
        'Traumatic Brain Injury',
        'Torso Trauma',
        'Extremity Trauma',
        'Disaster Surgery',
      ],
    },
    {
      topic: 'Elective Orthopedics',
      subtopics: ['Extremity and Spine', 'Tumors and Infections', 'Pediatric Orthopedics'],
    },
    {
      topic: 'Skin and Subcutaneous Tissue',
      subtopics: ['The Skin and Subcutaneous Tissue', 'Burns', 'Plastic Surgery'],
    },
    {
      topic: 'Head and Neck',
      subtopics: ['Cranial Neurosurgery', 'Disorders of Salivary Glands', 'Ear, Nose, Throat'],
    },
    {
      topic: 'Breast and Endocrine',
      subtopics: ['Thyroid & Parathyroid', 'Breast'],
    },
    {
      topic: 'Vascular',
      subtopics: ['Arterial Disorders', 'Venous Disorders'],
    },
  ],
  'Surgery II': [
    { topic: 'Cardiothoracic Surgery', subtopics: ['Thorax'] },
    {
      topic: 'Abdominal Surgery',
      subtopics: [
        'Hernia',
        'The Peritoneum and Mesentery',
        'Esophagus',
        'Stomach and Duodenum',
        'The Liver',
        'The Spleen',
        'The Gallbladder and Bile Ducts',
        'The Pancreas',
        'The Small Intestine',
        'The Large Intestine',
        'Intestinal Obstruction',
        'The Vermiform Appendix',
        'The Rectum',
        'The Anus and Anal Canal',
      ],
    },
    {
      topic: 'Genitourinary Surgery',
      subtopics: [
        'Kidney and Ureter',
        'The Urinary Bladder',
        'The Prostate and Seminal Vesicles',
        'Urethra and Penis',
        'Testes and Scrotum',
      ],
    },
    {
      topic: 'Transplantation and Oncology',
      subtopics: ['Transplantation', 'Oncology'],
    },
  ],
  Obstetrics: [
    {
      topic: 'Antenatal Obstetrics',
      subtopics: [
        'Antenatal Care',
        'Antenatal Imaging',
        'Prenatal Diagnosis',
        'Antenatal Obstetric Complications of Pregnancy',
        'Fetal Growth Restriction',
        'Malpresentation',
        'Multiple Pregnancy',
        'Preterm Labor',
      ],
    },
    {
      topic: 'Maternal Medicine',
      subtopics: [
        'Hypertensive Disorders of Pregnancy',
        'Medical Complications of Pregnancy',
        'Diabetes in Pregnancy',
        'Perinatal Infections',
      ],
    },
    {
      topic: 'Labor and Intrapartum Care',
      subtopics: ['Anatomy of Pelvis', 'Normal Labor', 'Abnormal Labor', 'Induction of Labor'],
    },
    {
      topic: 'Obstetric Emergencies and Delivery',
      subtopics: ['Obstetric Emergencies', 'Instrumental Delivery', 'Operative Delivery'],
    },
    {
      topic: 'Postnatal Obstetrics',
      subtopics: ['Postpartum', 'Neonatology'],
    },
    {
      topic: 'Introduction of Obstetrics',
      subtopics: [
        'History and Physical Examination',
        'Normal Fetal Development',
        'Physiology of Pregnancy',
      ],
    },
    { topic: 'Safe Motherhood', subtopics: ['Safe Motherhood'] },
  ],
  Gynaecology: [
    {
      topic: 'Menstruation and Fertility',
      subtopics: [
        'Primary Amenorrhea',
        'Secondary Amenorrhea',
        'Reproductive Endocrinology',
        'Heavy Menstrual Bleeding',
        'Miscarriage and Abortion',
        'Ectopic Pregnancy',
        'Gestational Trophoblastic Diseases',
        'Contraception',
        'Subfertility',
        'Menopause',
      ],
    },
    {
      topic: 'Gynecological Malignancies',
      subtopics: ['Ovarian Tumors', 'Endometrial Tumors', 'Cervical Tumors', 'Vaginal/Vulval Tumors'],
    },
    {
      topic: 'Genitourinary Disorders and Basic Gynecology',
      subtopics: [
        'Genitourinary Infections',
        'Urogynecology',
        'Genital Prolapse',
        'Gynecological Procedures',
        'History and Examination',
        'Embryology',
        'Anatomy',
        'Physiology',
      ],
    },
  ],
  Paediatrics: [
    { topic: 'Nutrition', subtopics: [] },
    { topic: 'IMNCI', subtopics: [] },
    { topic: 'Immunization', subtopics: [] },
    { topic: 'Neonatology', subtopics: [] },
    { topic: 'Respiratory System', subtopics: [] },
    { topic: 'Heart', subtopics: [] },
    { topic: 'GIT and Liver', subtopics: [] },
    { topic: 'Musculoskeletal Disorders', subtopics: [] },
    { topic: 'Central Nervous System', subtopics: [] },
    { topic: 'Endocrine Disorders', subtopics: [] },
    { topic: 'Infectious Diseases', subtopics: [] },
    { topic: 'Blood', subtopics: [] },
    { topic: 'Urinary System', subtopics: [] },
    { topic: 'Skin', subtopics: [] },
    { topic: 'Psychiatry', subtopics: [] },
    { topic: 'Growth and Development', subtopics: [] },
    { topic: 'Genetic Disorders', subtopics: [] },
    { topic: 'Metabolic Disorders', subtopics: [] },
    { topic: 'Accidental Poisoning', subtopics: [] },
  ],
}

export function groupsForSubject(subject: string): TopicGroup[] {
  return TOPIC_GROUPS[subject] ?? []
}

export function bankTopicsFor(subject: string, mainTopic: string): string[] {
  const group = groupsForSubject(subject).find((row) => row.topic === mainTopic)
  if (!group) return [mainTopic]
  return group.subtopics.length ? group.subtopics : [group.topic]
}

export function hasSubtopics(subject: string, mainTopic: string): boolean {
  const names = bankTopicsFor(subject, mainTopic)
  return names.length > 1 || (names.length === 1 && names[0] !== mainTopic)
}

export function mainTopicFor(subject: string, bankTopic: string): string {
  const topic = String(bankTopic ?? '').trim()
  for (const group of groupsForSubject(subject)) {
    if (group.topic === topic) return group.topic
    if (group.subtopics.includes(topic)) return group.topic
  }
  return topic
}

export function questionSubtopic(subject: string, bankTopic: string): string | null {
  const topic = String(bankTopic ?? '').trim()
  const main = mainTopicFor(subject, topic)
  if (!topic || topic === main) return null
  return topic
}

export function topicMatches(subject: string, bankTopic: string, requested: string): boolean {
  const wanted = String(requested ?? '').trim()
  if (!wanted) return true
  if (bankTopic === wanted) return true
  return mainTopicFor(subject, bankTopic) === wanted
}

export function legacyTopicKeys(subject: string, mainTopic: string): string[] {
  return bankTopicsFor(subject, mainTopic)
    .filter((name) => name !== mainTopic)
    .map((name) => `${subject}::${name}`)
}

export function relatedProgressKeys(subject: string, topic?: string | null): string[] {
  const clean = String(topic ?? '').trim()
  if (!clean) return [subject]
  const main = mainTopicFor(subject, clean)
  const keys = new Set<string>([`${subject}::${clean}`, `${subject}::${main}`])
  if (clean === main) {
    for (const key of legacyTopicKeys(subject, main)) keys.add(key)
  }
  return [...keys]
}

export function sortIdsByBookOrder(
  subject: string,
  mainTopic: string,
  rows: { id: string; topic: string }[],
): string[] {
  const order = bankTopicsFor(subject, mainTopic)
  const rank = new Map(order.map((name, index) => [name, index]))
  return [...rows]
    .sort((a, b) => {
      const left = rank.get(a.topic) ?? order.length
      const right = rank.get(b.topic) ?? order.length
      if (left !== right) return left - right
      return a.id.localeCompare(b.id)
    })
    .map((row) => row.id)
}
