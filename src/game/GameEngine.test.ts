import { describe, expect, it } from 'vitest'
import { GameEngine } from './GameEngine'
import { dragonPose } from './dragonFlight'
import type { GameConfig, GameSoundEvent } from './types'

const config: GameConfig = { fallingSpeed: 0, bulletSpeed: 1200, startingLives: 3, baseScore: 100 }
const words = [{ id: '1', word: 'ab', meaning: 'thử' }]

function advance(engine: GameEngine, seconds: number): void {
  if (!engine.started) engine.begin()
  for (let i = 0; i < Math.ceil(seconds / 0.05); i++) engine.update(0.05)
}

describe('GameEngine', () => {
  it('uses the original final word for the crowned dragon even in a one-word round',()=>{
    const engine=new GameEngine(words,config)
    const speech:string[]=[]
    engine.onWord=word=>speech.push(word)
    advance(engine,3.7)
    expect(speech).toEqual(['ab'])
    expect(dragonPose(engine,true)).toMatchObject({boss:true,wordNumber:1})
    expect(engine.dragonHealth).toBe(2)
    engine.shoot('a')
    engine.shoot('x')
    advance(engine,.55)
    expect(engine.dragonHealth).toBe(1)
    expect(engine.state).toBe('PLAYING')
    engine.shoot('b')
    advance(engine,.3)
    expect(engine.state).toBe('WORD_REVEALED')
    expect(dragonPose(engine,false)?.boss).toBe(true)
    advance(engine,3)
    expect(engine.state).toBe('VICTORY')
    expect(speech).toEqual(['ab'])
  })
  it('spawns one dragon per word and only defeats it with the last correct letter', () => {
    const pair = [...words, { id: '2', word: 'cat', meaning: 'mèo' }]
    const engine = new GameEngine(pair, config)
    engine.queue.splice(0, pair.length, ...pair)
    expect(dragonPose(engine, false)).toBeNull()
    advance(engine, 3.7)
    expect(dragonPose(engine, false)).toMatchObject({wordNumber:1,boss:false})
    expect(engine.dragonHealth).toBe(2)
    engine.shoot('a')
    advance(engine, .25)
    expect(engine.dragonHealth).toBe(1)
    expect(engine.hitTimer).toBeGreaterThan(0)
    expect(engine.impacts.at(-1)).toMatchObject({correct:true,final:false})
    engine.shoot('x')
    advance(engine, .3)
    expect(engine.impacts.at(-1)).toMatchObject({correct:false,final:false})
    expect(engine.dragonHealth).toBe(1)
    expect(engine.destroyed).toBe(0)
    expect(engine.state).toBe('PLAYING')
    engine.shoot('b')
    engine.shoot('c')
    advance(engine, .4)
    expect(engine.impacts.at(-1)).toMatchObject({correct:true,final:true})
    expect(engine.dragonHealth).toBe(0)
    expect(engine.destroyed).toBe(1)
    expect(dragonPose(engine, false)?.defeat).toBeGreaterThan(0)
    advance(engine, 1.2)
    expect(engine.impacts).toHaveLength(0)
    expect(dragonPose(engine, false)).toBeNull()
    advance(engine, 1.5)
    expect(dragonPose(engine, false)).toMatchObject({wordNumber:2,boss:true})
    expect(engine.dragonHealth).toBe(3)
    expect(engine.bullet).toBeNull()
    expect(engine.pendingKeys).toEqual([])
  })

  it('lets an unfinished dragon hit the wall once and retreat alive', () => {
    const engine = new GameEngine(words, config)
    advance(engine, 3.7)
    const before = dragonPose(engine, false)!
    engine.shoot('a')
    advance(engine, .4)
    engine.setFallingSpeed(48)
    advance(engine, 8.1)
    const after = dragonPose(engine, false)!
    expect(after.size).toBeGreaterThan(before.size)
    expect(after.retreat).toBeGreaterThan(0)
    expect(after.defeat).toBe(0)
    expect(engine.dragonHealth).toBe(1)
    expect(engine.lives).toBe(2)
    expect(engine.destroyed).toBe(0)
    expect(engine.shoot('b')).toBe(false)
    advance(engine, 2)
    expect(engine.lives).toBe(2)
    expect(dragonPose(engine, false)).toBeNull()
  })
  it('announces GO once before the first word appears', () => {
    const engine = new GameEngine(words, config)
    const sounds: GameSoundEvent[] = []
    engine.onSound = cue => sounds.push(cue)
    advance(engine, 2.8)
    expect(engine.snapshot.countdown).toBe('GO!')
    expect(sounds.filter(cue => cue === 'go')).toHaveLength(1)
    advance(engine, 1)
    expect(engine.state).toBe('PLAYING')
  })

  it('keeps targeting the same dragon after a correct letter', () => {
    const engine = new GameEngine(words, config)
    advance(engine, 3.7)
    engine.wordX = 428
    advance(engine, 0.4)
    const first = engine.getTargetPoint()
    const firstAngle = engine.aimAngle
    expect(first.x).toBe(engine.wordX)
    expect(firstAngle).toBeLessThan(0)
    engine.shoot('a')
    advance(engine, 0.4)
    expect(engine.letterIndex).toBe(1)
    expect(engine.getTargetPoint()).toEqual(first)
    advance(engine, 0.4)
    expect(engine.aimAngle).toBeCloseTo(firstAngle, 2)
  })

  it('keeps rapid letters in order while one projectile is in flight', () => {
    const engine = new GameEngine(words, config)
    advance(engine, 3.7)
    expect(engine.shoot('a')).toBe(true)
    expect(engine.shoot('b')).toBe(true)
    expect(engine.correctKeys).toBe(0)
    advance(engine, 1)
    expect(engine.correctKeys).toBe(2)
    expect(engine.wrongKeys).toBe(0)
    expect(engine.state).toBe('WORD_REVEALED')
  })

  it('shows the completed spelling before exploding and moving on', () => {
    const engine = new GameEngine([{ id: 'a', word: 'a', meaning: 'một' }], config)
    advance(engine, 3.7)
    engine.shoot('a')
    advance(engine, 0.5)
    expect(engine.state).toBe('WORD_REVEALED')
    expect(engine.letterIndex).toBe(1)
    expect(engine.word?.meaning).toBe('một')
    advance(engine, 1.25)
    expect(engine.state).toBe('WORD_DESTROYED')
    expect(engine.word?.word).toBe('a')
    expect(engine.particles.length).toBeGreaterThanOrEqual(72)
    advance(engine, 1.5)
    expect(engine.state).toBe('VICTORY')
  })

  it('judges a key only after its bullet arrives, then completes the word', () => {
    const engine = new GameEngine(words, config)
    advance(engine, 3.7)
    expect(engine.state).toBe('PLAYING')
    expect(engine.shoot('x')).toBe(true)
    expect(engine.wrongKeys).toBe(0)
    advance(engine, 0.45)
    expect(engine.wrongKeys).toBe(1)
    expect(engine.letterIndex).toBe(0)
    expect(engine.shoot('a')).toBe(true)
    advance(engine, 0.45)
    expect(engine.letterIndex).toBe(1)
    expect(engine.shoot('b')).toBe(true)
    advance(engine, 0.45)
    expect(engine.state).toBe('WORD_REVEALED')
    expect(engine.score).toBe(105)
    advance(engine, 2.75)
    expect(engine.state).toBe('VICTORY')
  })

  it('wins with two lives even when the last word was missed', () => {
    const engine = new GameEngine(words, { ...config, fallingSpeed: 1000 })
    advance(engine, 3.7)
    advance(engine, 1)
    expect(engine.state).toBe('WALL_HIT')
    expect(engine.lives).toBe(2)
    expect(engine.missed).toBe(1)
    advance(engine, 0.9)
    expect(engine.state).toBe('VICTORY')
    expect(engine.lives).toBe(2)
    advance(engine, 2)
    expect(engine.missed).toBe(1)
  })

  it('lets a final bullet win a same-frame wall race', () => {
    const engine = new GameEngine([{ id: 'a', word: 'a', meaning: 'một' }], {
      ...config, fallingSpeed: 100, bulletSpeed: 20000,
    })
    advance(engine, 3.7)
    engine.wordY = 434
    engine.shoot('a')
    engine.update(0.05)
    expect(engine.state).toBe('WORD_REVEALED')
    expect(engine.lives).toBe(3)
    expect(engine.missed).toBe(0)
  })

  it('wins with one life when two dragons reach the wall', () => {
    const engine = new GameEngine([...words, {...words[0], id:'other'}],{...config,fallingSpeed:1000})
    const cues: GameSoundEvent[] = []
    engine.onSound = cue => cues.push(cue)
    advance(engine,8)
    expect(engine.lives).toBe(1)
    expect(engine.state).toBe('VICTORY')
    expect(cues.filter(cue=>cue==='roar')).toHaveLength(2)
    expect(cues.at(-1)).toBe('victory')
  })

  it('reaches zero lives after three separate missed words', () => {
    const three = ['cat', 'dog', 'fox'].map((word, index) => ({ id: String(index), word, meaning: word }))
    const engine = new GameEngine(three, { ...config, fallingSpeed: 1000 })
    advance(engine, 3.7)
    advance(engine, 5)
    expect(engine.lives).toBe(0)
    expect(engine.missed).toBe(3)
    expect(engine.state).toBe('GAME_OVER')
  })

  it('changes fall speed during play without changing the shared configuration', () => {
    const engine = new GameEngine(words, config)
    advance(engine, 3.7)
    const firstY = engine.wordY
    engine.setFallingSpeed(40)
    engine.update(0.05)
    expect(engine.wordY - firstY).toBeCloseTo(2)
    expect(config.fallingSpeed).toBe(0)
    engine.setFallingSpeed(500)
    expect(engine.config.fallingSpeed).toBe(48)
  })

  it('emits distinct shot, impact, wall explosion, and ending sounds', () => {
    const engine = new GameEngine(words, config)
    const sounds: GameSoundEvent[] = []
    engine.onSound = cue => sounds.push(cue)
    advance(engine, 3.7)
    engine.shoot('x')
    advance(engine, 0.6)
    expect(sounds).toContain('shoot')
    expect(sounds).toContain('wrong')
    engine.setFallingSpeed(48)
    engine.wordY = 433
    advance(engine, 0.1)
    expect(sounds).toContain('breath')
    expect(engine.breaches).toHaveLength(0)
    engine.pause()
    advance(engine,.5)
    expect(sounds).not.toContain('wall')
    engine.resume()
    advance(engine,.35)
    expect(engine.breaches).toEqual([engine.attackColumn])
    expect(engine.shake).toBeGreaterThan(0)
    expect(sounds.filter(event => event === 'wall')).toHaveLength(1)
    expect(engine.snapshot.activeWord?.word).toBe('ab')
    advance(engine, 1.2)
    expect(sounds).toContain('victory')
  })

  it('freezes the countdown, projectile, time and letter input while paused', () => {
    const engine = new GameEngine(words, config)
    engine.begin()
    engine.update(0.05)
    const countdown = engine.countdownTimer
    engine.pause()
    advance(engine, 1)
    expect(engine.countdownTimer).toBe(countdown)
    engine.resume()
    advance(engine, 3.7)
    engine.shoot('a')
    const bullet = { ...engine.bullet! }
    const elapsed = engine.elapsed
    engine.pause()
    expect(engine.shoot('b')).toBe(false)
    advance(engine, 1)
    expect(engine.bullet).toEqual(bullet)
    expect(engine.elapsed).toBe(elapsed)
    engine.resume()
    advance(engine, 0.4)
    expect(engine.correctKeys).toBe(1)
  })

  it('tracks combo, awards a capped bonus and records each word result', () => {
    const engine = new GameEngine(words, config)
    advance(engine, 3.7)
    engine.shoot('a')
    engine.shoot('b')
    advance(engine, 1)
    expect(engine.combo).toBe(2)
    expect(engine.score).toBe(105)
    expect(engine.wordResults[0]).toMatchObject({ outcome: 'perfect', correctLetters: 2, wrongLetters: 0, score: 105 })
    expect(engine.feedback.some(item => item.text === 'Perfect!')).toBe(true)
  })
})
