import { expect, it, vi } from 'vitest'
import { GameEngine } from '../game/GameEngine'
import { GAME_CONFIG } from '../game/config'
import { boots, cloak, dragonTail, plume, carriage, dais, dragonHead, dragonTorso, knight, royalCannon, wingFan, wingRoot } from './characters'
import { drawBoard } from './board'
import type { Draw } from './Battle'
import { masonry } from './masonry'

it('supplies every character vertex with its own finish and tint', () => {
  for (const build of [boots, cloak, dragonTail, plume, dragonHead, ()=>dragonHead(true), dragonTorso, wingFan, ()=>wingFan(true), wingRoot, knight, carriage, dais, royalCannon]) {
    const mesh = build()
    const { position, finishData, color } = mesh.attributes
    expect(finishData.itemSize).toBe(3)
    expect(finishData.count).toBe(position.count)
    expect(color.count).toBe(position.count)
    expect(finishData.array.every(n => n >= 0 && n <= 1)).toBe(true)
    mesh.dispose()
  }
})

it('keeps identical breakable walls in both lighting modes', () => {
  for (const column of [-2,-1,1,2]) {
    const day = masonry(column,true)
    const night = masonry(column,false)
    expect(day.attributes.position.array).toEqual(night.attributes.position.array)
    expect(day.attributes.color.array).not.toEqual(night.attributes.color.array)
    expect(day.attributes.color.count).toBe(day.attributes.position.count)
    day.dispose()
    night.dispose()
  }
})

it('marks a correct, pending and wrong letter with different shapes', () => {
  const game = new GameEngine([],GAME_CONFIG)
  game.state = 'PLAYING'
  game.word = {id:'test',word:'cat',meaning:''}
  game.letterIndex = 1
  const draw = vi.fn<Draw>()
  const center = 65 + game.getTargetPoint().progress*129
  const marks = () => draw.mock.calls.filter(call => call[0]==='stroke' && call[3]<center-20)
  drawBoard(draw,game,0,true)
  expect(marks()).toHaveLength(5)
  expect(marks().slice(-3).map(call=>call[5])).toEqual([16,10,4])
  draw.mockClear()
  game.wrongLetter = 'X'
  game.feedbackTimer = .25
  drawBoard(draw,game,0,true)
  expect(marks().slice(-2).map(call=>call[8])).toEqual([-.785,.785])
})
