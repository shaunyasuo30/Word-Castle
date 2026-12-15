import { expect, it, vi } from 'vitest'
import { GameEngine } from '../game/GameEngine'
import { GAME_CONFIG } from '../game/config'
import { dragonPose, FLIGHT_END } from '../game/dragonFlight'
import { drawMagic } from './magic'
import type { Draw } from './Battle'

function start() {
  const game = new GameEngine([{id:'a', word:'ab', meaning:'thử'}],GAME_CONFIG)
  game.begin()
  for (let i=0;i<78;i++) game.update(.05)
  return game
}

it('draws a trail at multiple depths, then smoke and a shockwave without changing the score', () => {
  const game = start()
  const draw = vi.fn<Draw>()
  game.shoot('a')
  game.update(.05)
  drawMagic(draw,game,dragonPose(game,false),.05,false)
  const trail = draw.mock.calls.filter(([kind,color]) => kind === 'glow' && color === '#ff6c12')
  expect(new Set(trail.map(call => call[4])).size).toBeGreaterThan(2)
  expect(draw.mock.calls.some(([kind]) => kind === 'smoke')).toBe(true)
  draw.mockClear()
  drawMagic(draw,game,dragonPose(game,true),0,true)
  expect(draw.mock.calls.every(([kind]) => kind !== 'smoke' && kind !== 'wave')).toBe(true)
  for (let i=0;i<4;i++) game.update(.05)
  drawMagic(draw,game,dragonPose(game,false),.25,false)
  expect(draw.mock.calls.some(([kind]) => kind === 'wave')).toBe(true)
  expect(game.dragonHealth).toBe(1)
  expect(game.score).toBe(0)
})

it('keeps a visible wake when the dragon is close enough for a one-frame hit', () => {
  const game = start()
  game.wordY = FLIGHT_END-5
  game.wordX = 500
  game.aimAngle = 0
  game.shoot('x')
  game.update(.05)
  expect(game.bullet).toBeNull()
  expect(game.impacts[0].correct).toBe(false)
  const draw = vi.fn<Draw>()
  drawMagic(draw,game,dragonPose(game,false),.05,false)
  expect(draw.mock.calls.some(([kind,,x,y]) => kind === 'core' && x === 500 && y > 414 && y < 450)).toBe(true)
  expect(game.dragonHealth).toBe(2)
})


it('extends fire from the jaw before dislodging blocks and respects reduced motion', () => {
  const game = start()
  game.wordY = FLIGHT_END
  game.update(.05)
  game.update(.05)
  const draw = vi.fn<Draw>()
  drawMagic(draw,game,dragonPose(game,false),.05,false,{x:413,y:405})
  expect(draw.mock.calls.some(([kind,,x,y])=>kind==='core' && x===413 && y===405)).toBe(true)
  expect(draw.mock.calls.some(([kind])=>kind==='brick')).toBe(false)
  for (let i=0; i<6; i++) game.update(.05)
  drawMagic(draw,game,dragonPose(game,false),.35,false)
  expect(draw.mock.calls.filter(([kind])=>kind==='brick')).toHaveLength(24)
  expect(draw.mock.calls.some(([kind])=>kind==='smoke')).toBe(true)
  draw.mockClear()
  drawMagic(draw,game,dragonPose(game,true),0,true)
  expect(draw).not.toHaveBeenCalled()
})
