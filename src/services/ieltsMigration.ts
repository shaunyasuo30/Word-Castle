import { ieltsSets } from '../data/sampleSets'
import type { VocabularyItem } from '../types/vocabulary'

const topics = new Map(ieltsSets.flatMap(set => set.words.map(item =>
  [item.word, { setId: set.id, wordId: item.id, meaning: item.meaning }] as const,
)))

export function isLegacyIelts(id: string): boolean {
  return /^sample-ielts-(0[1-9]|[1-6][0-9])$/.test(id)
}

export function personalId(id: string): string {
  return `personal-${id}`
}

export function originalTopic(setId: string, item: VocabularyItem) {
  const topic = topics.get(item.word)
  if (item.id === `${setId}-${item.word}` && topic?.meaning === item.meaning) return topic
}
