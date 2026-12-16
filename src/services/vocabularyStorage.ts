import { isLegacyIelts, originalTopic, personalId } from './ieltsMigration'
import type { VocabularySet } from '../types/vocabulary'
import { basicSet, ieltsSets, initialSets, topicSets } from '../data/sampleSets'

const STORAGE_KEY = 'word-castle:vocabulary:v1'
const SAMPLE_MIGRATION_KEY = 'word-castle:samples:v2'
export const IELTS_MIGRATION_KEY = 'word-castle:ielts:v2'

export const demoSet = basicSet

export function isSet(value: unknown): value is VocabularySet {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<VocabularySet>
  return typeof item.id === 'string' && typeof item.name === 'string' &&
    Array.isArray(item.words) && item.words.every(word =>
      word && typeof word.id === 'string' && typeof word.word === 'string' &&
      /^[a-z]+$/i.test(word.word) && typeof word.meaning === 'string',
    )
}

export function upgradeIelts(sets: VocabularySet[]): VocabularySet[] {
  const retained = sets.flatMap(set => {
    if (!isLegacyIelts(set.id)) return [set]
    const words = set.words.filter(item => item.dictionary || !originalTopic(set.id, item))
    return words.length ? [{ id: personalId(set.id), name: `${set.name} · Từ cá nhân`, words }] : []
  })
  const ids = new Set(retained.map(set => set.id))
  return [...retained, ...ieltsSets.filter(set => !ids.has(set.id))]
}

export const vocabularyStorage = {
  load(): VocabularySet[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw === null) return initialSets
      const parsed: unknown = JSON.parse(raw)
      if (!Array.isArray(parsed)) return initialSets
      const saved = parsed.filter(isSet)
      const addTopics = localStorage.getItem(SAMPLE_MIGRATION_KEY) !== '1'
      const addIelts = localStorage.getItem(IELTS_MIGRATION_KEY) !== '1'
      if (!addTopics && !addIelts) return saved
      const savedIds = new Set(saved.map(set => set.id))
      const sets = addTopics ? [...saved, ...topicSets.filter(set => !savedIds.has(set.id))] : saved
      const merged = addIelts ? upgradeIelts(sets) : sets
      if (saved.length !== parsed.length) return merged
      try {
        vocabularyStorage.save(merged)
      } catch { /* Keep the merged sets for this session. */ }
      return merged
    } catch {
      return initialSets
    }
  },
  save(sets: VocabularySet[]): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sets))
    try {
      localStorage.setItem(SAMPLE_MIGRATION_KEY, '1')
      localStorage.setItem(IELTS_MIGRATION_KEY, '1')
    }
    catch { /* Saved sets remain available even if the marker cannot be written. */ }
  },
}
