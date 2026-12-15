import type { GameEngine } from './GameEngine'
import type { Theme } from '../theme'
import { dragonPose, type DragonPose } from './dragonFlight'

export type SceneFrame = {
  time: number
  pose: DragonPose
  engine: GameEngine
  reduced: boolean
  cacheBackground: boolean
}

export type DrawScene = (frame: SceneFrame) => void

export function runSession(engine: GameEngine,
  theme: { current: Theme }, scene: { current: DrawScene | null }, onFailure: () => void) {
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  let frame = 0
  let previous: number | undefined
  let seconds = 0
  let lastTheme: Theme | undefined
  let lastScene: DrawScene | null = null
  let lastLives = -1
  let lastDraw = -Infinity
  let slowFrames = 0
  let drawInterval = 0
  let framePressure = 0
  let staticScene = false
  let lastHit = 0
  let lastRecoil = 0
  let lastState = engine.state
  let wasPaused = false
  const tick = (now: number) => {
    const dt = previous == null || wasPaused ? 0 : (now - previous) / 1000
    previous = now
    if (scene.current && !engine.paused && dt > 0) {
      engine.update(dt)
      seconds += Math.min(dt, 0.05)
    }
    const reduced = motion?.matches ?? false
    const time = reduced ? 0 : seconds
    // The scene owns its own resize redraw. Keep the frozen foreground until a change.
    if (!wasPaused || !engine.paused || lastTheme !== theme.current || lastScene !== scene.current) {
      const changed = lastTheme !== theme.current || lastScene !== scene.current || lastLives !== engine.lives
      if (lastScene !== scene.current) {
        slowFrames = 0
        drawInterval = 0
        framePressure = 0
        staticScene = false
      } else if (scene.current && !wasPaused && !staticScene && !reduced) {
        // Reuse the scenery on slow devices, but keep animating both characters.
        framePressure = Math.max(0, Math.min(12, framePressure + (dt > .035 ? 2 : -1)))
        if (framePressure >= 10) drawInterval = 1000 / 30
        if (framePressure === 0) drawInterval = 0
        slowFrames = dt > .085 ? slowFrames + 1 : Math.max(0, slowFrames - 1)
        staticScene = slowFrames >= 4
      }
      const pose = dragonPose(engine, reduced)
      const animate = !!pose || engine.state === 'WORD_DESTROYED' || (!reduced && !staticScene)
      const interval = staticScene ? 1000 / 20 : drawInterval
      if (scene.current && (changed || lastState !== engine.state || engine.hitTimer > lastHit ||
        engine.recoil > lastRecoil || (lastRecoil > 0 && !engine.recoil) ||
        (animate && now - lastDraw >= interval))) {
        try {
          scene.current({ time, pose, engine, reduced, cacheBackground: staticScene })
          lastRecoil = engine.recoil
          lastDraw = now
        } catch {
          onFailure()
        }
      }
      lastHit = engine.hitTimer
      lastState = engine.state
      lastTheme = theme.current
      lastScene = scene.current
      lastLives = engine.lives
    }
    wasPaused = engine.paused
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(frame)
}
