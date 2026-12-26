import { describe, expect, it } from 'vitest'
import {
  bankTopicsFor,
  groupsForSubject,
  hasSubtopics,
  mainTopicFor,
  questionSubtopic,
  relatedProgressKeys,
  TOPIC_GROUPS,
  topicMatches,
} from './topic-groups'

describe('topic groups', () => {
  it('keeps Medicine I index on main topics and maps pulmonology subtopics', () => {
    expect(groupsForSubject('Medicine I').map((row) => row.topic)).toEqual([
      'Pulmonology',
      'Cardiology',
      'Gastroenterology',
      'Hepatology',
      'Rheumatology',
      'Dermatology',
      'Nutritional Medicine',
      'Environmental Medicine',
      'Clinical Immunology',
      'Clinical Genetics',
      'Medical Oncology',
    ])
    expect(mainTopicFor('Medicine I', 'Obstructive Lung Diseases')).toBe('Pulmonology')
    expect(questionSubtopic('Medicine I', 'Obstructive Lung Diseases')).toBe('Obstructive Lung Diseases')
    expect(questionSubtopic('Medicine I', 'Dermatology')).toBeNull()
    expect(topicMatches('Medicine I', 'Lung Cancer', 'Pulmonology')).toBe(true)
    expect(bankTopicsFor('Medicine I', 'Pulmonology')).toHaveLength(6)
    expect(hasSubtopics('Medicine I', 'Pulmonology')).toBe(true)
    expect(hasSubtopics('Medicine I', 'Dermatology')).toBe(false)
    expect(relatedProgressKeys('Medicine I', 'Diseases of the Esophagus')).toEqual([
      'Medicine I::Diseases of the Esophagus',
      'Medicine I::Gastroenterology',
    ])
    expect(relatedProgressKeys('Medicine I', 'Gastroenterology')).toContain('Medicine I::Diseases of the Esophagus')
  })

  it('uses Examination for the Gynaecology history chapter and keeps Paediatrics as main topics', () => {
    expect(mainTopicFor('Gynaecology', 'History and Examination')).toBe(
      'Genitourinary Disorders and Basic Gynecology',
    )
    expect(groupsForSubject('Paediatrics').every((row) => row.subtopics.length === 0)).toBe(true)
    expect(questionSubtopic('Paediatrics', 'Nutrition')).toBeNull()
  })

  it('lists every grouped bank topic once per module', () => {
    for (const [subject, groups] of Object.entries(TOPIC_GROUPS)) {
      const names = groups.flatMap((group) => (group.subtopics.length ? group.subtopics : [group.topic]))
      expect(new Set(names).size).toBe(names.length)
      expect(subject.length).toBeGreaterThan(0)
    }
  })
})
