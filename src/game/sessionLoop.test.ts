// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { GameEngine } from './GameEngine'
import { GAME_CONFIG } from './config'
import { runSession, type DrawScene } from './sessionLoop'

afterEach(() => vi.unstubAllGlobals())

function setup(draw: DrawScene, quality:{current:'eco'|'high'|'auto'}={current:'auto'}) {
  let tick: FrameRequestCallback
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { tick = cb; return 1 })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  const engine = new GameEngine([{ word: 'a', meaning: 'một', id: 'a' }], GAME_CONFIG)
  const scene: { current: DrawScene | null } = { current: draw }
  const theme = { current: 'night' as 'night' | 'day' }
  const stop = runSession(engine, theme, scene, () => {
    scene.current = null
    engine.pause()
  },quality)
  engine.begin()
  let now = 0
  const frames = (count: number, dt = 50) => {
    for (let i = 0; i < count; i++) tick(now += dt)
  }
  return { engine, frames, scene, theme, stop }
}

it('keeps the countdown on time with slow frames without advancing the first word', () => {
  const { engine, frames, stop } = setup(vi.fn())
  frames(15, 200)
  expect(engine.snapshot.countdown).toBe('GO!')
  frames(4, 200)
  expect(engine.state).toBe('PLAYING')
  expect(engine.wordY).toBe(55)
  stop()
})

it('caches slow scenery but keeps the 3D dragon, operator and hit effects live', () => {
  const draw = vi.fn()
  const { engine, frames, theme, stop } = setup(draw)
  frames(10, 150)
  frames(70)
  expect(draw.mock.lastCall?.[0].pose).toMatchObject({ wordNumber: 1 })
  expect(draw.mock.lastCall?.[0].cacheBackground).toBe(true)
  const calls = draw.mock.calls.length
  expect(engine.state).toBe('PLAYING')
  theme.current = 'day'
  frames(1)
  expect(draw).toHaveBeenCalledTimes(calls + 1)
  engine.shoot('a')
  const launch = engine.aimAngle
  frames(1)
  expect(draw.mock.lastCall?.[0].engine.recoil).toBeGreaterThan(0)
  expect(draw.mock.lastCall?.[0].engine.aimAngle).toBe(engine.aimAngle)
  expect(engine.plumes).toHaveLength(1)
  frames(4)
  expect(draw.mock.lastCall?.[0].engine.recoil).toBe(0)
  expect(engine.plumes[0].angle).toBe(launch)
  expect(draw.mock.lastCall?.[0].pose.hit).toBeGreaterThan(0)
  expect(draw.mock.lastCall?.[0].pose.defeat).toBeGreaterThan(0)
  frames(5)
  expect(engine.score).toBe(100)
  frames(25)
  expect(engine.plumes).toHaveLength(0)
  expect(draw.mock.lastCall?.[0].pose).toBeNull()
  stop()
})

it('can finish the same word once after the renderer fails during typing', () => {
  const draw = vi.fn()
  const { engine, frames, scene, stop } = setup(draw)
  engine.onFinish = vi.fn()
  frames(76)
  engine.shoot('a')
  draw.mockImplementationOnce(() => { throw Error('context lost') })
  frames(1)
  expect(engine.paused).toBe(true)
  expect(scene.current).toBeNull()
  expect(engine.bullet?.character).toBe('A')
  frames(10)
  expect(engine.impacts).toHaveLength(0)
  scene.current = draw
  frames(1)
  expect(draw.mock.lastCall?.[0].engine.bullet?.character).toBe('A')
  engine.resume()
  frames(80)
  expect(engine.state).toBe('VICTORY')
  expect(engine.onFinish).toHaveBeenCalledTimes(1)
  stop()
})

it('draws fewer frames without slowing the simulation or losing a paused quality change',()=>{
  const draw=vi.fn()
  const quality:{current:'eco'|'high'}={current:'eco'}
  const {engine,frames,stop}=setup(draw,quality)
  frames(240,1000/60)
  expect(engine.state).toBe('PLAYING')
  expect(stop.metrics.updates).toBe(239)
  expect(stop.metrics.draws).toBeLessThan(150)
  expect(draw.mock.lastCall?.[0]).toMatchObject({cacheBackground:true,density:.4,dpr:1})
  engine.pause()
  const y=engine.wordY
  quality.current='high'
  frames(2)
  expect(engine.wordY).toBe(y)
  expect(draw.mock.lastCall?.[0]).toMatchObject({cacheBackground:false,density:1,dpr:1.5})
  stop()
})

it('does not skip the next scheduled eco frame after an early hit',()=>{
  const draw=vi.fn()
  const {engine,frames,stop}=setup(draw,{current:'eco'})
  engine.state='PLAYING'
  engine.word={word:'cat',id:'cat',meaning:''}
  engine.wordNumber=1
  frames(1,8)
  engine.hitTimer=.2
  frames(1,8)
  expect(draw).toHaveBeenCalledTimes(2)
  frames(3,8)
  expect(draw).toHaveBeenCalledTimes(3)
  stop()
})
