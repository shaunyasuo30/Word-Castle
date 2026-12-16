// @vitest-environment jsdom
import { beforeEach, expect, it } from 'vitest'
import { ieltsSets, initialSets, MAX_WORDS_PER_SET, topicSets } from '../data/sampleSets'
import { vocabularyStorage } from './vocabularyStorage'

beforeEach(() => localStorage.clear())

it('starts with several playable, valid topic sets', () => {
  const sets = vocabularyStorage.load()
  expect(sets.slice(0, 6).map(set => set.name)).toEqual(['Basic English', 'Animals', 'Vehicles', 'Colors', 'Food', 'Nature'])
  expect(sets).toHaveLength(initialSets.length)
  for (const set of sets) {
    expect(set.words.length).toBeGreaterThan(0)
    expect(set.words.length).toBeLessThanOrEqual(MAX_WORDS_PER_SET)
    expect(new Set(set.words.map(item => item.word)).size).toBe(set.words.length)
    expect(set.words.every(item => /^[a-z]{1,14}$/.test(item.word) && item.meaning.length > 0)).toBe(true)
  }
})

it('adds new sample sets once without replacing previously saved words', () => {
  const custom = { id: 'mine', name: 'My Words', words: [{ id: 'one', word: 'hello', meaning: 'xin chào' }] }
  localStorage.setItem('word-castle:vocabulary:v1', JSON.stringify([custom]))
  const migrated = vocabularyStorage.load()
  expect(migrated[0]).toEqual(custom)
  expect(migrated).toHaveLength(1 + topicSets.length + ieltsSets.length)
  vocabularyStorage.save(migrated.filter(set => set.id !== topicSets[0].id))
  const loadedAgain = vocabularyStorage.load()
  expect(loadedAgain.some(set => set.id === topicSets[0].id)).toBe(false)
  expect(loadedAgain[0]).toEqual(custom)
})

it('ships all 1363 unique IELTS words in 69 playable sets', () => {
  const sets = vocabularyStorage.load().filter(set => set.id.startsWith('sample-ielts-'))
  expect(sets).toHaveLength(69)
  expect(sets.slice(0, 68).every(set => set.words.length === 20)).toBe(true)
  expect(sets[68].words).toHaveLength(3)
  expect(new Set(sets.map(set => set.id)).size).toBe(69)
  const words = sets.flatMap(set => set.words)
  expect(new Set(words.map(item => item.word)).size).toBe(1363)
  expect(words.every(item => item.meaning.length <= 100)).toBe(true)
  expect(words[0].word).toBe('forked')
  expect(words.at(-1)?.word).toBe('compression')
})

it('upgrades an existing library once without restoring deleted topics or overwriting edits', () => {
  const edited = { ...ieltsSets[0], name: 'Bài của tôi' }
  localStorage.setItem('word-castle:samples:v2', '1')
  localStorage.setItem('word-castle:vocabulary:v1', JSON.stringify([edited]))
  const sets = vocabularyStorage.load()
  expect(sets).toHaveLength(69)
  expect(sets[0]).toEqual(edited)
  expect(vocabularyStorage.load()).toEqual(sets)
  vocabularyStorage.save(sets.slice(1))
  expect(vocabularyStorage.load()).toEqual(sets.slice(1))
})
