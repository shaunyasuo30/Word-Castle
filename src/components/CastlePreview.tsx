import { useCallback, useEffect, useRef, useState } from 'react'
import { Castle, Pause, Play } from 'lucide-react'
import { GameEngine } from '../game/GameEngine'
import { GAME_CONFIG } from '../game/config'
import type { DrawScene } from '../game/sessionLoop'
import type { Theme } from '../theme'
import SceneViewport from './SceneViewport'

export default function CastlePreview({theme}: {theme: Theme}) {
  const [failed,setFailed] = useState(false)
  const [paused,setPaused] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  const [draw,setDraw] = useState<DrawScene | null>(null)
  const connect = useCallback((next:DrawScene|null) => setDraw(() => next),[])
  const failure = useCallback(() => setFailed(true),[])
  const clock = useRef(0)
  useEffect(() => {
    if (!draw || failed) return
    const engine = new GameEngine([],GAME_CONFIG)
    let raf = 0, previous = 0
    const tick = (now:number) => {
      if (!previous || now-previous >= 1000/30) {
        if (previous) clock.current += Math.min(.06,(now-previous)/1000)
        previous = now
        const time = clock.current, x = 545+38*Math.sin(time*.85)
        engine.aimAngle = Math.atan2(x-500,260)
        try {
          draw({time, engine, reduced:paused, cacheBackground:true,
            pose:{x,y:244+14*Math.sin(time*1.7),progress:.46,size:151,hit:0,defeat:0,retreat:0,
              wordNumber:1,color:'#1dd6aa',tilt:.055*Math.cos(time*.85)}})
        } catch { failure(); return }
      }
      if (!paused) raf = requestAnimationFrame(tick)
    }
    tick(performance.now())
    return () => cancelAnimationFrame(raf)
  },[draw,failed,failure,paused,theme])
  return <div className="castle-preview">
    {!failed && <SceneViewport theme={theme} connect={connect} onFailure={failure}/>}
    {(!draw || failed) && <div className="preview-loading"><Castle size={60}/>{failed?'Cần WebGL 2 để xem cảnh 3D':'Đang dựng lâu đài…'}</div>}
    {draw && !failed && <button type="button" onClick={() => setPaused(old=>!old)}
      aria-label={paused?'Phát hoạt cảnh':'Dừng hoạt cảnh'}>{paused?<Play size={17}/>:<Pause size={17}/>}</button>}
  </div>
}
