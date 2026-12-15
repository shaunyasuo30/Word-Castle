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
  expect(draw.mock.calls.filter(([kind])=>kind==='brick')).toHaveLength(30)
  expect(draw.mock.calls.some(([kind])=>kind==='smoke')).toBe(true)
  draw.mockClear()
  drawMagic(draw,game,dragonPose(game,true),0,true)
  expect(draw).not.toHaveBeenCalled()
})

function game() {
  const engine=new GameEngine([],GAME_CONFIG)
  engine.state='PLAYING'
  engine.word={id:'test',word:'watermelon',meaning:''}
  engine.wordNumber=1
  engine.wordY=230
  return engine
}

function render(engine:GameEngine,reduced=false) {
  const draw=vi.fn<Draw>()
  drawMagic(draw,engine,dragonPose(engine,reduced),1,reduced)
  return draw.mock.calls
}

it('distinguishes a miss from a gold hit and never removes health on a miss',()=>{
  const engine=game()
  engine.shoot('x')
  for(let i=0;i<4;i++) engine.update(.03)
  expect(engine.dragonHealth).toBe(10)
  expect(render(engine).some(([kind])=>kind==='wave')).toBe(true)
  for(let i=0;i<18;i++) engine.update(.03)
  engine.shoot('w')
  for(let i=0;i<4;i++) engine.update(.03)
  expect(engine.dragonHealth).toBe(9)
  expect(render(engine).some(([,color])=>color==='#ffaf23')).toBe(true)
})

it('keeps ten queued letters within the instance budget through defeat',()=>{
  const engine=game()
  for(const letter of 'watermelon') engine.shoot(letter)
  let peak=0
  const health=new Set<number>()
  for(let frame=0;frame<95;frame++) {
    engine.update(.03)
    health.add(engine.dragonHealth)
    const calls=render(engine)
    peak=Math.max(peak,calls.filter(([kind])=>kind==='core').length)
    if(engine.dragonHealth>0) expect(engine.state).toBe('PLAYING')
  }
  expect(health.size).toBe(11)
  expect(engine.state).toBe('WORD_DESTROYED')
  expect(peak).toBeLessThan(420)
})

it('freezes a breath before impact, breaks one more wall once and respects reduced motion',()=>{
  const engine=game()
  engine.wordY=FLIGHT_END
  engine.breaches.push(-2)
  engine.update(.02)
  for(let i=0;i<4;i++) engine.update(.05)
  const before=render(engine)
  expect(before.some(([kind])=>kind==='brick')).toBe(false)
  engine.paused=true
  engine.update(.05)
  expect(render(engine)).toEqual(before)
  expect(engine.breaches).toEqual([-2])
  engine.paused=false
  for(let i=0;i<5;i++) engine.update(.05)
  expect(engine.breaches).toEqual([-2,2])
  expect(render(engine).some(([kind])=>kind==='brick')).toBe(true)
  expect(render(engine,true)).toEqual([])
  expect(dragonPose(engine,false)?.defeat).toBe(0)
})

it('keeps the flying letter and eliminates decorative work at lower density',()=>{
  const engine=game()
  engine.shoot('w')
  engine.update(.04)
  const high=render(engine)
  const draw=vi.fn<Draw>()
  drawMagic(draw,engine,dragonPose(engine,false),1,false,undefined,.4)
  const low=draw.mock.calls
  expect(low.length).toBeLessThan(high.length)
  const letters=low.filter(([kind])=>kind==='stroke')
  expect(letters.length).toBeGreaterThan(0)
  expect(letters).toEqual(high.filter(([kind])=>kind==='stroke'))
})
