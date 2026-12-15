import { BREACH_DELAY, FIELD, EXPLOSION_DURATION } from '../game/config'
import type { DragonPose } from '../game/dragonFlight'
import type { GameEngine } from '../game/GameEngine'
import type { Draw } from './Battle'
import { label } from './board'

const flame = ['#fffacc','#ffe040','#ff9221','#ff5022','#cc3228']
const ash = ['#a49bac','#dcc4af','#92899e']

function burst(draw:Draw, x:number, y:number, depth:number, t:number, radius:number, correct:boolean) {
  const fade = 1-t
  const rim = correct ? '#ffae24' : '#ff4667'
  const reach = radius*(1-fade**3)
  const flash = radius*Math.max(0,1-3*t)
  draw('glow',rim,x,y,depth,flash*2,flash*2,flash)
  draw('core','#fff6be',x,y,depth,flash*.63,flash*.63,flash*.6)
  if (t < .62) {
    draw('wave',correct?'#ffeb87':'#ff758e',x,y,depth,reach,reach,reach,.2,.48)
    draw('wave',rim,x,y,depth,reach*.89,reach*.89,reach,-.7,-.83)
  }
  for (let i=0;i<16;i++) {
    const a = i*2.4
    const dx = Math.cos(a), dy = Math.sin(a)
    const d = reach*(.5+.15*(i%5))
    const z = depth*(1+.075*Math.sin(i*19)*t)
    draw('core',i%3?rim:'#fff7a6',x+dx*d,y+dy*d+32*t*t,z,
      radius*.32*fade**2,4*fade,4*fade,a)
    const r = radius*.29*fade**2
    draw('core',correct?flame[i%4]:rim,x+dx*d*.57,y+dy*d*.57,z,r,r,r,a,t*6)
    if (i%2) {
      const size = radius*.25*Math.sin(t*Math.PI)
      draw('smoke',ash[i%3],x+dx*d*.68,y+dy*d*.68-t*33,z+.1,size,size,size,a,t*4)
    }
  }
}

export function drawMagic(draw:Draw, game:GameEngine, pose:DragonPose, time:number, reduced:boolean, mouth?:{x:number;y:number}) {
  const target = game.getTargetPoint()
  const depth = 8.8-target.progress*3.6
  const bullet = game.bullet
  if (bullet) {
    const {x,y,originX,originY,character} = bullet
    const dx = x-originX, dy = y-originY
    const travel = Math.hypot(dx,dy)
    const length = Math.max(1,travel+Math.hypot(target.x-x,target.y-y))
    const z = 3.14+(depth*.79-3.14)*travel/length
    if (!reduced && travel > 0) {
      const angle = Math.atan2(dy,dx)
      for (let i=1;i<=21;i++) {
        const t = i/22, offset = Math.min(92,travel)*t
        const curl = Math.sin(time*43-i*.7)*t*7
        const tx = x-(dx*offset+dy*curl)/travel
        const ty = y-(dy*offset-dx*curl)/travel
        const tz = z-(z-3.14)*offset/travel
        const r = 12*(1-t)**.76
        draw('core',flame[Math.floor(t*5)],tx,ty,tz,1.5*r,r,r,angle)
        if (i%3 === 0) draw('glow','#ff6c12',tx,ty,tz,r*2,r*1.4,r*1.4,angle)
        if (i%2) draw('core','#ffcc50',tx+Math.sin(i*5)*15,ty,tz,4,1.6,1.6,angle)
      }
    }
    draw('core','#ff7421',x,y,z,16,16,16)
    draw('core','#fff7ad',x,y,z*.971,12,12,9)
    draw('glow','#ffac28',x,y,z,25,25,24)
    label(draw,character,x,y,13,z*.91,'#421836')
  }
  if (reduced) return
  for (const {angle,age} of game.plumes) {
    const t = age/.65, dx = Math.sin(angle), dy = -Math.cos(angle)
    const x = FIELD.cannonX+dx*69, y = FIELD.cannonY+dy*69
    const flash = Math.max(0,1-age/.15)
    draw('glow','#ff8c28',x,y,3,51*flash,51*flash,38*flash)
    for (let i=0;i<11;i++) {
      const a = angle+(i-5)*.2, d = (18+i%4*6)*flash
      draw('core',flame[i%3],x+d*Math.sin(a)*.54,y-d*Math.cos(a)*.54,
        3.07+i*.009,7*flash,d,6*flash,a)
      const drift = (8+t*30)*Math.sin(i*5)
      const height = 6+i*1.4+t*(20+i*3)
      const r = (6+24*t)*(1-t**2)*(1+.24*Math.cos(i))
      draw('smoke',ash[i%3],x+dx*height+drift+16*t*t,y+dy*height-29*t*t,
        3.18+.13*Math.cos(i*3),r,r,r,i+t*2,t*4)
      const spark = Math.max(0,1-age/.27)
      draw('core','#ffc849',x+Math.sin(a)*(18+age*220),y-Math.cos(a)*(18+age*220),
        3,2*spark,9*spark,2*spark,a)
    }
  }
  for (const hit of game.impacts) {
    // Even a short flight completed within one slow frame leaves a fading wake.
    if (hit.age < .085) {
      const dx = hit.x-hit.originX, dy = hit.y-hit.originY
      const length = Math.max(1,Math.hypot(dx,dy))
      const fade = 1-hit.age/.085
      for (let i=1;i<=12;i++) {
        const f = Math.min(1,90/length)*i/12*fade
        const r = (10-i*.65)*fade
        draw('core',flame[Math.floor(i/3)],hit.x-f*dx,hit.y-f*dy,
          3.14+(depth*.79-3.14)*(1-f),r+3,r,r,Math.atan2(dy,dx))
      }
    }
    burst(draw,hit.x,hit.y,depth*.76,hit.age/.48,hit.final?89:hit.correct?54:37,hit.correct)
  }

  if (game.state === 'WORD_DESTROYED') {
    const t = (EXPLOSION_DURATION-game.transitionTimer)/.78
    if (t < 1) burst(draw,target.x,target.y+36,depth*.75,t,130,true)
  }
  if (pose && game.state === 'WALL_HIT') {
    const age = game.attackAge
    const x = 500+86*game.attackColumn, y = 507
    const origin = mouth ?? { x:pose.x, y:pose.y+21 }
    const angle = Math.atan2(y-origin.y,x-origin.x)
    // Extend the front first, then let the last tongues of flame leave the jaw.
    const front = Math.min(1,age/BREACH_DELAY)
    const back = Math.max(0,(age-.39)/.17)
    for (let i=0; i<=38 && back<front; i++) {
      const t = back+(front-back)*i/38
      const sway = t*(4+12*t)*Math.sin(i*2.4-time*35)
      const px = origin.x+(x-origin.x)*t-Math.sin(angle)*sway
      const py = origin.y+(y-origin.y)*t+Math.cos(angle)*sway-12*Math.sin(t*3.14)
      const r = (6+t*14)*(1+.22*Math.sin(i+time*62))
      draw('core',flame[2+i%3],px,py,3.98+t*.35,1.7*r,r,r,angle)
      draw('core',flame[i%2],px,py,3.78+t*.35,1.4*r,r*.55,r*.55,angle)
      if (i%5===0) draw('glow','#ff6015',px,py,3.8,r*2.5,r*2,r*2,angle)
    }
    const elapsed = age-BREACH_DELAY
    if (elapsed >= 0) {
      const fade = Math.min(1,game.transitionTimer*4)
      const floor = y+55*Math.min(1,elapsed*4)
      if (elapsed < .57) burst(draw,x,y,3.64,elapsed/.57,84,true)
      for (let i=0;i<24;i++) {
        const t = elapsed-(i%4)*.023
        if (t<0) continue
        const dx = Math.sin(i*7.19)*(95+47*(i%6))
        const dy = 1100*t*t-(180+67*(i%7))*t
        const size = (8+i%5*3)*fade
        if (dy<150) draw('brick',['#714e47','#f3cc97','#a27765','#d9a875'][i%4],
          x+dx*t,y+dy,5.9-t*(i%5+.4),size*1.6,size,size,i+t*dx*.05,t*12)
      }
      for (let i=0;i<20;i++) {
        const t = (elapsed*1.23+i*.173)%1
        const px = x+Math.sin(i*7+elapsed*4)*(30+t*24)
        const r = (8+27*t)*fade*Math.min(1,elapsed*10)*(1-t**4)
        draw('smoke',i%3?'#584862':'#b79990',px+32*t,floor-128*t,4.8+.36*Math.sin(i),r,r,r,i,time)
        draw('core','#ffb433',px,floor-155*t,3.8,2*fade,6*fade,2*fade,Math.sin(i))
        const h = 12+18*Math.sin(i*5+time*17)**2
        draw('core',flame[i%4],x+Math.sin(i*2)*31,floor+9-h*.5,4.48-.07*(i%4),
          10*fade,h*fade,10*fade,.22*Math.sin(time*10+i))
      }
      draw('glow','#ff6e11',x,floor,4.3,83*fade,63*fade,55*fade)
    }
  }
  for (const p of game.particles) {
    const t = 1-p.life/p.maxLife, r = p.size*(1-t)
    draw('shard',p.color,p.x,p.y,3.8+Math.sin(p.vx)*t,r,r*1.65,r,p.vx+t*9,t*8)
  }
}
