import { readMap } from '../game/maps'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Crown, Castle, Pause, Play } from 'lucide-react'
import { GameEngine } from '../game/GameEngine'
import { readQuality } from '../game/quality'
import { GAME_CONFIG } from '../game/config'
import type { DrawScene } from '../game/sessionLoop'
import type { Theme } from '../theme'
import SceneViewport from './SceneViewport'

export default function CastlePreview({theme}: {theme: Theme}) {
  const [mapId]=useState(readMap)
  const [failed,setFailed] = useState(false)
  const [paused,setPaused] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  const [draw,setDraw] = useState<DrawScene | null>(null)
  const connect = useCallback((next:DrawScene|null) => setDraw(() => next),[])
  const failure = useCallback(() => setFailed(true),[])
  const host = useRef<HTMLDivElement>(null)
  const [visible,setVisible]=useState(!document.hidden)
  const [aspect,setAspect]=useState(1.5)
  useEffect(()=>{
    const el=host.current
    if (!el) return
    let onscreen=true
    const refresh=()=>setVisible(onscreen && !document.hidden)
    const observer=typeof IntersectionObserver==='undefined' ? null : new IntersectionObserver(([entry])=>{
      onscreen=entry.isIntersecting
      refresh()
    })
    const resize=typeof ResizeObserver==='undefined' ? null : new ResizeObserver(([entry])=>{
      const {width,height}=entry.contentRect
      if(height) setAspect(width/height)
    })
    observer?.observe(el)
    resize?.observe(el)
    document.addEventListener('visibilitychange',refresh)
    return ()=>{
      observer?.disconnect()
      resize?.disconnect()
      document.removeEventListener('visibilitychange',refresh)
    }
  },[])
  const clock = useRef(0)
  useEffect(() => {
    if (!draw || failed || !visible) return
    const eco=readQuality()==='eco'
    const engine = new GameEngine([],GAME_CONFIG)
    let raf = 0, previous = 0
    const tick = (now:number) => {
      if (!previous || now-previous >= 1000/30-.5) {
        if (previous) clock.current += Math.min(.06,(now-previous)/1000)
        previous = now
        const time = clock.current, x = 530+24*Math.sin(time*.85)
        engine.aimAngle = Math.atan2(x-500,260)
        try {
          draw({time, engine, reduced:false, cacheBackground:true, dpr:eco?1:1.5,
            pose:{x,y:260+12*Math.sin(time*1.7),progress:.46,size:Math.min(151,aspect*87),hit:0,defeat:0,retreat:0,
              boss:false,wordNumber:1,color:'#1dd6aa',tilt:.055*Math.cos(time*.85)}})
        } catch { failure(); return }
      }
      if (!paused) raf = requestAnimationFrame(tick)
    }
    tick(performance.now())
    return () => cancelAnimationFrame(raf)
  },[draw,failed,failure,paused,theme,visible,aspect])
  return <div className="castle-portal">
    <div className="portal-crest" aria-hidden="true"><Crown size={24} strokeWidth={2.3}/></div>
    <div className="castle-preview" ref={host}>
      {!failed && <SceneViewport mapId={mapId} theme={theme} connect={connect} onFailure={failure}/>}
      {(!draw || failed) && <div className="preview-loading"><Castle size={60}/>{failed?'Cần WebGL 2 để xem cảnh 3D':'Đang dựng lâu đài…'}</div>}
      {draw && !failed && <button type="button" onClick={() => setPaused(old=>!old)}
      aria-label={paused?'Phát hoạt cảnh':'Dừng hoạt cảnh'}>{paused?<Play size={17}/>:<Pause size={17}/>}</button>}
    </div>
  </div>
}
