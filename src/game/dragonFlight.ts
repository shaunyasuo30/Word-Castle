import { FIELD, FINAL_WALL_HIT_DURATION, WALL_HIT_DURATION } from './config'
import type { GameEngine } from './GameEngine'

const colors = ['#29c6a4','#ed694d','#7796ff','#b585ed','#f2b34e']
export const FLIGHT_START = 55
export const FLIGHT_END = FIELD.wallY - 90
export const DEFEAT_TIME = 1.15
export const HIT_TIME = .22

// One logical path drives the engine and the 3D actors.
export function flightPosition(x: number, distance: number) {
  const progress = Math.min(1, Math.max(0, (distance - FLIGHT_START) / (FLIGHT_END - FLIGHT_START)))
  return { x, y: 230 + progress * 179, progress }
}

export function dragonPose(engine: GameEngine, reduced: boolean) {
  const { state, word, wordNumber, transitionTimer, lives } = engine
  if (!word || (state !== 'PLAYING' && state !== 'WORD_REVEALED' && state !== 'WALL_HIT')) return null
  const { x, y, progress } = engine.getTargetPoint()
  const hit = reduced ? 0 : engine.hitTimer / HIT_TIME
  const defeat = state === 'WORD_REVEALED' ? 1 - transitionTimer / DEFEAT_TIME : 0
  const retreat = state === 'WALL_HIT'
    ? 1 - transitionTimer / (lives === 0 ? FINAL_WALL_HIT_DURATION : WALL_HIT_DURATION) : 0
  const exit = Math.max(0, (retreat - .5) / .5)
  const boss = wordNumber>0 && wordNumber===engine.total
  const size = (78 + 32 * progress) * (1 - defeat ** 4) * (1 - .63 * exit)
  return {
    x: x + (reduced ? 0 : (x < 500 ? -1 : 1) * exit * 720),
    y: y - hit * 9 + (reduced ? 0 : 36 * defeat ** 2 - 340 * exit - 46*Math.min(1,retreat*6)),
    progress, size, hit, defeat, retreat, wordNumber, boss,
    color: boss ? '#8c47dc' : colors[(wordNumber-1)%colors.length],
    tilt: reduced ? 0 : hit * .15 - defeat ** 2 * 1.45 - .5 * exit,
  }
}

export type DragonPose = ReturnType<typeof dragonPose>
