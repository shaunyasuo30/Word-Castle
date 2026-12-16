import type { WebGLRenderer } from 'three'
import { runSession, type DrawScene } from '../game/sessionLoop'
import type { QualityMode } from '../game/quality'
import { GAME_CONFIG } from '../game/config'
import { GameEngine } from '../game/GameEngine'

// Run the real session loop against a silent ten-letter round. Reuse the renderer, as on replay.
export function benchmark(draw:DrawScene, renderer:{current:WebGLRenderer|null}, output:HTMLOutputElement,
  mode:QualityMode, night:boolean, fail:()=>void, boss=false) {
  const results:string[]=[]
  let samples:number[]=[]
  let start=0, previous=0, lastReport=0, rounds=0, updates=0, draws=0
  let stop:ReturnType<typeof runSession>
  let engine:GameEngine
  let raf=0
  let memory='', first='', profile=''
  const clock=(now:number)=>{
    const gl=renderer.current
    if (!gl) return
    if (!start) start=now+1500
    const elapsed=now-start
    if (previous && elapsed>=0) samples.push(now-previous)
    previous=now
    if (now-lastReport>500 || elapsed>=60000) {
      const {geometries,textures}=gl.info.memory
      memory=geometries+' hình học, '+textures+' texture'
      const size=gl.domElement.width+'×'+gl.domElement.height
      if (elapsed>=60000) {
        samples.sort((a,b)=>a-b)
        const p=(fraction:number)=>samples[Math.floor(samples.length*fraction)]
        results.push(size+' · '+Math.round(1000/p(.5))+' FPS · p95 '+p(.95).toFixed(1)+' ms · '+samples.length+' khung')
        samples=[]
        start=now
      }
      output.textContent=[...results,
        size+' · '+profile+' · '+Math.max(0,Math.floor(elapsed/1000))+' s · '+rounds+' ván · '+
        (updates+stop.metrics.updates)+' cập nhật · '+(draws+stop.metrics.draws)+' lần vẽ · '+(first?first+' → ':'')+memory].join('\n')
      lastReport=now
    }
  }
  const scene:DrawScene=frame=>{
    draw(frame)
    profile=Math.round((frame.density??1)*100)+'% hạt'+(frame.cacheBackground?' · nền lưu':' · nền động')
    clock(performance.now())
  }
  function restart(){
    const word={id:'bench',word:'watermelon',meaning:''}
    engine=new GameEngine(boss?[word]:[],GAME_CONFIG)
    engine.queue.length=0
    engine.state='PLAYING'
    engine.word=word
    engine.wordY=230
    engine.wordNumber=1
    engine.started=true
    for (const letter of engine.word.word) engine.shoot(letter)
    stop=runSession(engine,{current:night?'night':'day'},{current:scene},fail,{current:mode})
  }
  function check(){
    if (results.length===3) { stop(); return }
    if (engine.state==='VICTORY') {
      stop()
      updates+=stop.metrics.updates
      draws+=stop.metrics.draws
      rounds++
      if(rounds===1) first=memory
      restart()
    }
    raf=requestAnimationFrame(check)
  }
  restart()
  raf=requestAnimationFrame(check)
  return ()=>{stop();cancelAnimationFrame(raf)}
}
