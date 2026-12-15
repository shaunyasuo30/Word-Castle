import { expect, it, vi } from 'vitest'
import { GameEngine } from './GameEngine'
import { GAME_CONFIG } from './config'

it('preserves the reference session across pause, a wrong key and a miss', () => {
  const words = ['elephant', 'butterfly', 'responsibility'].map(word => ({ word, id: word, meaning: word }))
  const engine = new GameEngine(words, GAME_CONFIG)
  engine.queue.splice(0, words.length, ...words)
  const finish = vi.fn()
  engine.onFinish = finish
  const until = (done: () => boolean) => {
    for (let i = 0; i < 1000 && !done(); i++) engine.update(0.05)
    expect(done()).toBe(true)
  }
  engine.begin()
  until(() => engine.wordNumber === 1)
  engine.wordX = 500
  expect(engine.getTargetPoint()).toEqual({ x: 500, y: 230, progress: 0 })
  for (const key of 'xelephant') engine.shoot(key)
  engine.pause()
  const before = engine.snapshot
  engine.update(1)
  expect(engine.snapshot).toEqual(before)
  engine.resume()
  until(() => engine.wordNumber === 3)
  for (const key of words[2].word) engine.shoot(key)
  until(() => finish.mock.calls.length > 0)
  engine.update(0.05)
  expect(finish).toHaveBeenCalledTimes(1)
  expect(engine.snapshot).toMatchObject({ lives: 2, score: 285, wrongKeys: 1, correctKeys: 22,
    state: 'VICTORY', bestCombo: 14 })
  expect(engine.wordResults.map(r => r.outcome)).toEqual(['completed', 'missed', 'perfect'])
})
