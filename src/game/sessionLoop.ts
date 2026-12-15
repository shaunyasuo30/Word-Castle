import { QualityController, type QualityMode } from './quality'
import type { GameEngine } from './GameEngine'
import type { Theme } from '../theme'
import { dragonPose, type DragonPose } from './dragonFlight'

export type SceneFrame = {
  time: number
  pose: DragonPose
  engine: GameEngine
  reduced: boolean
  cacheBackground: boolean
  density?: number
  dpr?: number
}

export type DrawScene = (frame: SceneFrame) => void

export function runSession(engine: GameEngine,
  theme: { current: Theme }, scene: { current: DrawScene | null }, onFailure: () => void,
  quality: {current:QualityMode} = {current:'auto'}) {
  const metrics={updates:0,draws:0}
  let controller=new QualityController(quality.current)
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  let frame = 0
  let previous: number | undefined
  let seconds = 0
  let lastTheme: Theme | undefined
  let lastScene: DrawScene | null = null
  let lastLives = -1
  let nextDraw = 0
  let drawnLastTick=false
  let lastProfile=controller.profile
  let lastHit = 0
  let lastRecoil = 0
  let lastState = engine.state
  let wasPaused = false
  const tick = (now: number) => {
    const dt = previous == null || wasPaused ? 0 : (now - previous) / 1000
    previous = now
    if (scene.current && !engine.paused && dt > 0) {
      metrics.updates++
      engine.update(dt)
      seconds += Math.min(dt, 0.05)
    }
    const reduced = motion?.matches ?? false
    const time = reduced ? 0 : seconds
    // The scene owns its own resize redraw. Keep the frozen foreground until a change.
    const switched=quality.current!==controller.mode || lastScene!==scene.current
    if (switched) controller=new QualityController(quality.current)
    else if (drawnLastTick && !wasPaused && !engine.paused && !document.hidden) controller.sample(dt*1000)
    drawnLastTick=false
    const profile=controller.profile
    const changed=switched || lastProfile!==profile || lastTheme!==theme.current || lastLives!==engine.lives
    if (!wasPaused || !engine.paused || changed) {
      const pose = dragonPose(engine, reduced)
      const animate = !!pose || engine.state === 'WORD_DESTROYED' || (!reduced && !profile.cacheBackground)
      // Leave a little room for RAF quantization on displays above 60 Hz.
      const interval = quality.current==='eco' ? 1000/32 : 0
      const due=now+.5>=nextDraw
      if (scene.current && (changed || lastState !== engine.state || engine.hitTimer > lastHit ||
        engine.recoil > lastRecoil || (lastRecoil > 0 && !engine.recoil) ||
        (animate && due))) {
        try {
          scene.current({ time, pose, engine, reduced, ...profile })
          metrics.draws++
          drawnLastTick=true
          lastProfile=profile
          lastRecoil = engine.recoil
          // A priority draw between deadlines must not skip the next scheduled frame.
          if (changed || !interval || now-nextDraw>=interval) nextDraw=now+interval
          else if (due) nextDraw+=interval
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
  return Object.assign(() => cancelAnimationFrame(frame),{metrics})
}
