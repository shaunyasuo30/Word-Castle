// @vitest-environment jsdom
import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { SoundEffects } from './soundEffects'
import { GameEngine } from '../game/GameEngine'
import type { GameConfig } from '../game/types'
import { setAudioVolume } from './audioVolume'

class AudioParamMock {
  value = 0
  peak = 0
  setValueAtTime(value: number): void { this.value = value }
  exponentialRampToValueAtTime(value: number): void { this.value = value; this.peak = Math.max(this.peak, value) }
  linearRampToValueAtTime(value: number): void { this.value = value; this.peak = Math.max(this.peak, value) }
  setTargetAtTime(value: number): void { this.value = value }
  cancelScheduledValues(): void {}
}

class NodeMock {
  connect(): this { return this }
  disconnect(): void {}
}

class SourceMock extends NodeMock {
  frequency = new AudioParamMock()
  buffer: unknown
  type = 'sine'
  onended: (() => void) | null = null
  constructor(private context: AudioContextMock) { super() }
  start(_at?: number, _offset?: number, duration?: number): void {
    if (this.buffer && duration !== undefined) this.context.recordingDurations.push(duration)
  }
  stop(at: number): void { this.context.stopTimes.push(at) }
}

class AudioContextMock {
  static latest: AudioContextMock
  currentTime = 0
  state = 'running'
  sampleRate = 1000
  destination = new NodeMock()
  stopTimes: number[] = []
  recordingDurations: number[] = []
  oscillatorCount = 0
  gains: Array<{ gain: AudioParamMock }> = []
  filters: Array<{ type: string; frequency: AudioParamMock }> = []
  constructor() { AudioContextMock.latest = this }
  createGain() {
    const node = Object.assign(new NodeMock(), { gain: new AudioParamMock() })
    this.gains.push(node)
    return node
  }
  createOscillator() { this.oscillatorCount++; return new SourceMock(this) }
  createBufferSource() { return new SourceMock(this) }
  createBiquadFilter() {
    const filter = Object.assign(new NodeMock(), { frequency: new AudioParamMock(), type: 'lowpass' })
    this.filters.push(filter)
    return filter
  }
  createBuffer() { return { getChannelData: () => new Float32Array(1000) } }
  decodeAudioData() { return Promise.resolve({ duration: 3 }) }
  resume() { return Promise.resolve() }
}

beforeEach(() => {
  localStorage.clear()
  Object.defineProperty(window, 'AudioContext', { configurable: true, value: AudioContextMock })
})
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); delete (window as Window & { AudioContext?: unknown }).AudioContext })

it('plays distinct long opening and ending cues, with the opening finished before pronunciation', () => {
  for (const [cue, minimum] of [['start', 2.3], ['victory', 3.2], ['game-over', 3]] as const) {
    const sound = new SoundEffects()
    sound.play(cue)
    const lastSound = Math.max(...AudioContextMock.latest.stopTimes)
    expect(lastSound).toBeGreaterThan(minimum)
    if (cue === 'start') expect(lastSound).toBeLessThan(3.6)
  }
})

it('fades and stops an ending cue when effects are muted', () => {
  const sound = new SoundEffects()
  sound.play('victory')
  const context = AudioContextMock.latest
  sound.setMuted(true)
  expect(sound.isMuted()).toBe(true)
  expect(context.gains[0].gain.value).toBe(0)
  expect(context.stopTimes).toContain(0.15)
})

it('uses the saved volume and preserves it when effects are muted and unmuted', () => {
  setAudioVolume(40)
  const sound = new SoundEffects()
  sound.unlock()
  const master = AudioContextMock.latest.gains[0].gain
  expect(master.value).toBe(0.4)
  sound.setMuted(true)
  sound.applyVolume(60)
  expect(master.value).toBe(0)
  setAudioVolume(60)
  sound.setMuted(false)
  expect(master.value).toBe(0.6)
})

it('plays a short button cue and respects the effects mute setting', () => {
  const sound = new SoundEffects()
  sound.play('button')
  const context = AudioContextMock.latest
  expect(context.oscillatorCount).toBe(2)
  expect(Math.max(...context.stopTimes)).toBeLessThan(0.2)
  sound.setMuted(true)
  sound.play('button')
  expect(context.oscillatorCount).toBe(2)
})

it('plays a clear, short shot at moderate volume and keeps recorded explosions', async () => {
  const fetchRecording = vi.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })
  vi.stubGlobal('fetch', fetchRecording)
  const sound = new SoundEffects()
  await sound.preload()
  const context = AudioContextMock.latest
  expect(fetchRecording).toHaveBeenCalledTimes(10)
  expect(fetchRecording.mock.calls[0][0]).toMatch(/\/sfx\/bomb_blast\.mp3$/)
  sound.play('shoot')
  expect(context.recordingDurations).toHaveLength(1)
  expect(context.recordingDurations[0]).toBeLessThan(.55)
  const first = context.gains.at(-3)!.gain.peak
  sound.play('shoot')
  expect(context.recordingDurations[1]).toBeLessThan(.35)
  expect(context.gains.at(-3)!.gain.peak).toBeLessThan(first)
  sound.play('explode')
  sound.play('roar',-.25)
  sound.play('breath',-.62)
  sound.play('wall',-.62)
  expect(context.recordingDurations).toHaveLength(8)
  expect(context.recordingDurations.slice(2,4)).toEqual([1.4,1.3])
  expect(Math.max(...context.gains.map(node=>node.gain.peak))).toBeLessThan(.4)
  const layers = context.oscillatorCount
  sound.setMuted(true)
  sound.play('shoot')
  expect(context.oscillatorCount).toBe(layers)
})

it('plays spoken announcements over the opening and ending music', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }))
  const sound = new SoundEffects()
  await sound.preload()
  const context = AudioContextMock.latest
  sound.play('start')
  sound.play('go')
  sound.play('victory')
  sound.play('game-over')
  expect(context.recordingDurations).toEqual([0.86, 1.75, 2.05])
})

it('layers a short impact on a successful hit without replaying the blast', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }))
  const sound = new SoundEffects()
  await sound.preload()
  const context = AudioContextMock.latest
  const config: GameConfig = { fallingSpeed: 0, bulletSpeed: 1200, startingLives: 3, baseScore: 100 }
  const engine = new GameEngine([{ id: '1', word: 'ab', meaning: 'thử' }], config)
  engine.onSound = event => sound.play(event)
  engine.begin()
  for (let i = 0; i < 74; i++) engine.update(0.05)
  context.recordingDurations.length = 0
  engine.shoot('a')
  for (let i = 0; i < 9; i++) engine.update(0.05)

  expect(context.recordingDurations).toHaveLength(1)
  expect(context.oscillatorCount).toBe(3)
  expect(context.gains.at(-1)?.gain.peak).toBeLessThan(0.1)
})

it('reduces effects during speech independently of the saved player volume and mute', () => {
  const sound = new SoundEffects()
  sound.setSpeaking(true)
  sound.unlock()
  const [master, speechBus] = AudioContextMock.latest.gains
  expect(speechBus.gain.value).toBeCloseTo(.14)
  sound.applyVolume(57)
  expect(master.gain.value).toBeCloseTo(.57)
  sound.setMuted(true)
  sound.setSpeaking(false)
  expect(master.gain.value).toBe(0)
  expect(speechBus.gain.value).toBe(1)
})
