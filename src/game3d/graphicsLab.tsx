import { maps, type MapId } from '../game/maps'
// Separate Vite entry. No speech, history, saved settings or real keyboard input.
import { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { WebGLRenderer } from 'three'
import { GameEngine } from '../game/GameEngine'
import { GAME_CONFIG, WALL_HIT_DURATION } from '../game/config'
import { dragonPose, FLIGHT_END } from '../game/dragonFlight'
import { modes, type QualityMode } from '../game/quality'
import { benchmark } from './benchmark'
import type { DrawScene } from '../game/sessionLoop'
import GameScene from './GameScene'

const scenes = ['Trang chủ','Rồng xa','14 chữ','Gõ nhanh','Hạ rồng','Phá thành','A đến N','O đến Z','Trái','Giữa','Phải','Trúng đòn','Tan biến','Vỡ tường','10 chữ']
function fixture(index:number,boss:boolean) {
  const word = {id:'sample',word:['dragon','cat','responsibility','castle','emerald','dragon','abcdefghijklmn','opqrstuvwxyz'][index] ?? 'dragon',meaning:''}
  const engine = new GameEngine(boss?[word]:[],GAME_CONFIG)
  engine.queue.length=0
  engine.word=word
  engine.state = 'PLAYING'
  engine.wordNumber = 1
  engine.wordX = [545,400,600,455,520,570,500,500][index]
  engine.wordY = [180,55,418,210,180,FLIGHT_END,270,270][index]
  engine.letterIndex = [0,0,8,2,7,0,14,12][index]
  if (index>=8 && index<=10) {
    engine.wordX=500+(index-9)*100
    engine.wordY=FLIGHT_END-2
    engine.letterIndex=2
    engine.lives=1
    engine.breaches.push(-1,-2)
  }
  if (index>=11) {
    engine.wordX=index===13 ? 568 : 500
    engine.wordY=index===13 ? FLIGHT_END : 230
    engine.letterIndex=0
    if(index===13) {
      engine.lives=2
      engine.breaches.push(-2)
    } else if(index===14) {
      engine.word.word='watermelon'
      for(const letter of engine.word.word) engine.shoot(letter)
    } else {
      engine.letterIndex=index===12 ? 5 : 1
      engine.shoot(index===12 ? 'n' : 'r')
    }
  }
  const {x,y} = engine.getTargetPoint()
  engine.aimAngle = Math.atan2(x-500,525-y)
  if (index===0) engine.state = 'READY'
  if (index===3) {
    engine.wrongLetter = 'X'
    engine.feedbackTimer = .25
    engine.shoot('s')
    engine.update(.05)
    engine.impacts.push({originX:500,originY:456,x,y,age:.19,correct:false,final:false})
  }
  if (index===4) {
    engine.state='WORD_REVEALED'
    engine.transitionTimer=.72
    engine.impacts.push({originX:500,originY:456,x,y,age:.16,correct:true,final:true})
  }
  if (index===5) {
    engine.state='WALL_HIT'
    engine.lives=1
    engine.attackColumn=2
    engine.transitionTimer=WALL_HIT_DURATION-.45
    engine.breaches.push(-2,2)
  }
  return engine
}

// Replay actual collisions and wall timers without starting speech or saving a game.
function step(engine:GameEngine, seconds:number) {
  for(let dt=seconds;dt>1e-7;dt-=1/60) engine.update(Math.min(dt,1/60))
}

function poseFor(index:number, engine:GameEngine, boss:boolean) {
  return index===0 ? {x:545,y:244,progress:.46,size:151,hit:0,defeat:0,retreat:0,
    boss,wordNumber:1,color:boss ? '#8c47dc' : '#1dd6aa',tilt:0} : dragonPose(engine,false)
}

function Lab() {
  const [mapId,setMapId]=useState<MapId>('castle')
  const [boss,setBoss]=useState(false)
  const [bench,setBench]=useState(false)
  const [quality,setQuality]=useState<QualityMode>('auto')
  const [index,choose] = useState(3)
  const [moment,seek] = useState(2.1)
  const [reduced,reduce] = useState(false)
  const [night,toggle] = useState(false)
  const [cached,cache] = useState(false)
  const [running,run] = useState(false)
  const [compare,show] = useState(false)
  const [error,fail] = useState(false)
  const output = useRef<HTMLOutputElement>(null)
  const renderer = useRef<WebGLRenderer|null>(null)
  const onRender = useCallback((gl:WebGLRenderer)=>{renderer.current=gl},[])
  const onFailure = useCallback(()=>fail(true),[])
  const [draw,setDraw] = useState<DrawScene|null>(null)
  const connect = useCallback((next:DrawScene|null)=>setDraw(()=>next),[])
  const key = 'graphics-'+mapId+'-'+boss+'-'+index+'-'+night+'-'+cached+'-'+moment+'-'+reduced
  const [saved,save] = useState('')
  useEffect(()=>{
    show(false)
    save(sessionStorage.getItem(key) ?? '')
    if (!draw) return
    if (bench && output.current) return benchmark(draw,renderer,output.current,quality,night,onFailure,boss)
    let engine = fixture(index,boss)
    let elapsed=0
    const start = performance.now()
    let raf=0, last=0, report=0
    const times:number[]=[]
    const tick = (now:number) => {
      const time = moment+(running?(now-start)/1000:0)
      if(index>=11) {
        const age=time%(index===13?1.15:index===14?3.5:2.6)
        if(age<elapsed) { engine=fixture(index,boss); elapsed=0 }
        step(engine,age-elapsed)
        elapsed=age
      }
      const pose = reduced && index!==0 ? dragonPose(engine,true) : poseFor(index,engine,boss)
      draw({time,engine,pose,reduced,cacheBackground:cached})
      if (last && now-start>1000 && times.length<3600) times.push(now-last)
      last=now
      const gl = renderer.current
      if (gl && output.current && (!report || now-report>500)) {
        report=now
        const sorted = [...times].sort((a,b)=>a-b)
        const count = sorted.length
        const stats = count ? Math.round(1000/sorted[Math.floor(count*.5)])+' FPS · p95 '+sorted[Math.floor(count*.95)].toFixed(1)+' ms · '+count+' mẫu' : 'Khung cố định'
        const {render,memory}=gl.info
        output.current.textContent = [gl.domElement.width+'×'+gl.domElement.height,stats,render.calls+' lần vẽ',render.triangles+' tam giác',memory.geometries+' hình học',memory.textures+' texture'].join(' · ')
      }
      if (running) raf=requestAnimationFrame(tick)
    }
    raf=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(raf)
  },[draw,key,index,cached,running,moment,reduced,bench,quality,onFailure,boss])
  function capture() {
    if (!renderer.current || !draw) return
    const engine=fixture(index,boss)
    if(index>=11) step(engine,moment%(index===13?1.15:index===14?3.5:2.6))
    const pose = reduced && index!==0 ? dragonPose(engine,true) : poseFor(index,engine,boss)
    draw({time:moment,engine,pose,reduced,cacheBackground:cached})
    const url=renderer.current.domElement.toDataURL('image/jpeg',.9)
    try { sessionStorage.setItem(key,url) } catch { window.alert('Bộ nhớ tạm đã đầy.') }
    save(url)
  }
  return <>
    <header>
      {!bench && <><select aria-label="Cảnh" value={index} onChange={e=>{
        const next=Number(e.target.value)
        choose(next)
        seek(next===11 ? .25:next===12?1:next===13 ? .4:2.1)
      }}>{scenes.map((s,i)=><option key={s} value={i}>{s}</option>)}</select>
      <button onClick={()=>toggle(!night)}>{night?'Chuyển ngày':'Chuyển đêm'}</button>
      <button onClick={()=>cache(!cached)}>{cached?'Vẽ nền liên tục':'Lưu nền'}</button>
      <button onClick={()=>run(!running)}>{running?'Dừng đo':'Đo FPS'}</button>
      <button disabled={running || !draw || compare} onClick={capture}>Lưu mốc</button>
      <button disabled={!saved || running} onClick={()=>show(!compare)}>{compare?'Xem hiện tại':'Xem mốc'}</button>
      <input aria-label="Thời điểm" type="range" min="0" max="5" step=".05" value={moment} disabled={running || compare} onChange={e=>seek(Number(e.target.value))}/>
      {moment.toFixed(2)} s
      <label><input type="checkbox" checked={reduced} onChange={e=>reduce(e.target.checked)}/>Giảm chuyển động</label>
      </>}
      <select aria-label="Bản đồ" disabled={bench} value={mapId} onChange={e=>setMapId(e.target.value as MapId)}>
        {Object.entries(maps).map(([id,name])=><option key={id} value={id}>{name}</option>)}
      </select>
      <label><input type="checkbox" disabled={bench} checked={boss} onChange={e=>setBoss(e.target.checked)}/>Rồng cuối</label>
      <select aria-label="Đồ họa khi đo" disabled={bench} value={quality} onChange={e=>setQuality(e.target.value as QualityMode)}>
        {Object.entries(modes).map(([id,name])=><option key={id} value={id}>{name}</option>)}
      </select>
      <button disabled={!draw} onClick={()=>{run(false);setBench(!bench)}}>{bench?'Thoát phép đo':'3 × 60 s'}</button>
      {error && 'Lỗi WebGL'}
    </header>
    <main style={bench?{width:1920/(quality==='eco'?1:Math.min(1.5,Math.max(1,devicePixelRatio))),maxHeight:'none'}:undefined}><GameScene mapId={mapId} theme={night?'night':'day'} connect={connect} onFailure={onFailure} onRender={onRender}/>
      {compare && <img src={saved} alt="Mốc trước thay đổi"/>}
    </main>
    <output style={bench?{position:'fixed',inset:'auto 0 0',background:'#10182e',whiteSpace:'pre-line'}:undefined} ref={output}/>
  </>
}
createRoot(document.getElementById('root')!).render(<Lab/>)
