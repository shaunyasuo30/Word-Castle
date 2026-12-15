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

function impact(draw:Draw, hit:GameEngine['impacts'][number], depth:number, crowded:boolean) {
  const {x,y,age,correct,final}=hit
  const t=age/(correct ? .42 : .31)
  if (t>=1) return
  const fade=1-t
  const reach=(correct?62:36)*(1-fade**3)
  if (final) {
    burst(draw,x,y,depth,t,84,true)
    return
  }
  if (!correct) {
    draw('wave','#ff355d',x,y,depth,reach,reach,reach,0,.26)
    for(let i=0;i<6;i++) {
      const a=(i-3)*.29
      draw('core',i%2?'#ff4767':'#ff9988',x+reach*(1+i*.19),y+reach*Math.sin(a)+24*t*t,
        depth-.08,10*fade,2*fade,2*fade,a+t*.45)
    }
    return
  }
  if (t<.55 && !crowded) draw('wave','#ffdb60',x,y,depth,reach*.64,reach*.64,reach*.64,.4,.85)
  draw('glow','#ffaf23',x,y,depth,39*fade,32*fade,23*fade)
  for(let i=0;i<(crowded?5:10);i++) {
    const a=i*2.4
    const d=reach*(.72+(i%4)*.17)
    draw('core',i%2?'#ffb624':'#fff8aa',x+Math.cos(a)*d,y+Math.sin(a)*d+25*t*t,
      depth+.2*Math.cos(i),15*fade*fade,2.3*fade,2.3*fade,a)
  }
}

function scatter(draw:Draw, pose:NonNullable<DragonPose>, depth:number, density:number) {
  for(let i=0;i<64*density;i++) {
    const t=(pose.defeat-.38-(i%9)*.038)/.32
    if (t<=0 || t>=1) continue
    const side=i%2?1:-1
    const span=pose.size*(.26+(i%7)*.18)
    const x=pose.x+side*(span+t*(30+i%5*16))
    const y=pose.y+span*.44+Math.cos(i*8)*32-t*(65+i%6*14)
    const size=Math.sin(t*Math.PI)*(2+i%5)
    const z=depth*(.85+.09*Math.cos(i*2))
    draw('core',i%3?'#ffe489':pose.color,x,y,z,size,size*1.6,size*.43,i+t*5,t*4)
    if (i%4===0) draw('glow','#ffc14b',x,y,z,3*size,3*size,2*size)
  }
}

export function drawMagic(draw:Draw, game:GameEngine, pose:DragonPose, time:number, reduced:boolean, mouth?:{x:number;y:number}, density=1) {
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
        if (Math.floor(i*density)===Math.floor((i-1)*density)) continue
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
  if (pose && pose.defeat>.38) scatter(draw,pose,depth,density)
  // Reserve capacity for the most recent shot and any incoming wall strike.
  for (let n=Math.max(0,game.plumes.length-3);n<game.plumes.length;n++) {
    const {angle,age}=game.plumes[n]
    const t = age/.65, dx = Math.sin(angle), dy = -Math.cos(angle)
    const x = FIELD.cannonX+dx*69, y = FIELD.cannonY+dy*69
    const flash = Math.max(0,1-age/.15)
    draw('glow','#ff8c28',x,y,3,51*flash,51*flash,38*flash)
    for (let i=0;i<11;i++) {
      if (Math.floor((i+1)*density)===Math.floor(i*density)) continue
      const a = angle+(i-5)*.2, d = (18+i%4*6)*flash
      draw('core',flame[i%3],x+d*Math.sin(a)*.54,y-d*Math.cos(a)*.54,
        3.07+i*.009,7*flash,d,6*flash,a)
      if (n!==game.plumes.length-1 && i%3!==0) continue
      const drift = (8+t*30)*Math.sin(i*5)
      const height = 6+i*1.4+t*(20+i*3)
      const r = (6+24*t)*(1-t**2)*(1+.24*Math.cos(i))
      draw('smoke',t<.17?'#ff9b37':t<.38?'#d89d7b':ash[i%3],x+dx*height+drift+16*t*t,y+dy*height-29*t*t,
        3.18+.13*Math.cos(i*3),r,r,r,i+t*2,t*4)
      const spark = Math.max(0,1-age/.27)
      draw('core','#ffc849',x+Math.sin(a)*(18+age*220),y-Math.cos(a)*(18+age*220),
        3,2*spark,9*spark,2*spark,a)
    }
  }
  for (let n=Math.max(0,game.impacts.length-5);n<game.impacts.length;n++) {
    const hit=game.impacts[n]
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
    impact(draw,hit,depth*.76,game.impacts.length>2)
  }

  if (game.state === 'WORD_DESTROYED') {
    const t = (EXPLOSION_DURATION-game.transitionTimer)/.78
    if (t < 1) {
      const fade=1-t
      const radius=42+116*(1-fade**3)
      const y=target.y+36
      draw('glow','#ffd860',target.x,y,depth*.76,112*fade,92*fade,36*fade)
      if(t<.42) draw('wave','#ffe7a3',target.x,y,depth*.81,radius,radius,radius,.1,1.23)
      for(let i=0;i<26*density;i++) {
        const a=i*2.4+t*.32, d=radius*(.42+.11*(i%6))
        const x=target.x+d*Math.cos(a), py=y+.68*d*Math.sin(a)-t*42
        const r=fade*(2+i%5)
        draw('core',i%3?'#ffdc73':'#baffeb',x,py,depth*.77,r*.48,r*1.85,r*.55,a+t*3)
        if (i%3===0) draw('glow','#ffae2b',x,py,depth*.78,r*5,r*5,r*2)
      }
    }
  }
  if (pose && game.state === 'WALL_HIT') {
    const age = game.attackAge
    const x = 500+86*game.attackColumn, y = 507
    const origin = mouth ?? { x:pose.x, y:pose.y+21 }
    const angle = Math.atan2(y-origin.y,x-origin.x)
    if (age<.56) {
      const r=18+6*Math.sin(time*28)
      draw('glow','#ff661c',origin.x,origin.y,3.96,r*1.6,r,r,angle)
    }
    // Extend the front first, then let the last tongues of flame leave the jaw.
    const front = Math.min(1,age/BREACH_DELAY)
    const back = Math.max(0,(age-.39)/.17)
    for (let i=0; i<=38 && back<front; i++) {
      const t = back+(front-back)*i/38
      const sway = t*(3+9*t)*Math.sin(i*2.4-time*35)
      const px = origin.x+(x-origin.x)*t-Math.sin(angle)*sway
      const py = origin.y+(y-origin.y)*t+Math.cos(angle)*sway-12*Math.sin(t*3.14)
      const r = (6+t*14)*(1+.22*Math.sin(i+time*62))
      draw('core',flame[2+i%3],px,py,3.98+t*.35,1.7*r,r,r,angle)
      draw('core',flame[i%2],px,py,3.78+t*.35,1.4*r,r*.55,r*.55,angle)
      if (i%4===0) {
        const drift=Math.sin(i*3.6+time*9)*t*24
        draw('core','#ffe589',px+drift,py-14*t,3.65,5,1.6,1.6,angle+.45*Math.sin(i))
      }
      if (i%5===0) draw('glow','#ff6015',px,py,3.8,r*2.5,r*2,r*2,angle)
    }
    const elapsed = age-BREACH_DELAY
    if (elapsed >= 0) {
      const fade = Math.min(1,game.transitionTimer*4)
      const floor = y+55*Math.min(1,elapsed*4)
      if (elapsed < .38) burst(draw,x,y,3.64,elapsed/.38,68,true)
      // Heavy coping stones clear the notch first. Small chips follow on faster arcs.
      for(let i=0;i<6;i++) {
        const t=elapsed-i*.016
        if(t<0) continue
        const side=i%2?1:-1
        const px=x+side*(9+t*(104+i*24))
        const py=y-(236+47*i)*t+790*t*t
        const size=(23-i)*fade
        if (py<655) draw('brick',i%2?'#e5b483':'#b37c59',px,py,4.7-.64*t,
          size*1.58,size*.85,size,side*(.18+t*(4+i)),t*(5+i))
      }
      for (let i=0;i<24*density;i++) {
        const t = elapsed-(i%4)*.023
        if (t<0) continue
        const dx = Math.sin(i*7.19)*(95+47*(i%6))
        const dy = 1100*t*t-(180+67*(i%7))*t
        const size = (5+i%5*2)*fade
        if (dy<150) draw('brick',['#714e47','#f3cc97','#a27765','#d9a875'][i%4],
          x+dx*t,y+dy,5.9-t*(i%5+.4),size*1.6,size,size,i+t*dx*.05,t*12)
      }
      for (let i=0;i<20*density;i++) {
        const life=elapsed-.045-(i%5)*.047
        if (life<=0) continue
        const t=Math.min(1,life*(1.1+(i%3)*.24))
        const px = x+Math.sin(i*7+elapsed*4)*(30+t*24)
        const r = (8+27*t)*fade*Math.min(1,elapsed*10)*(1-t**4)
        draw('smoke',t<.16?'#f39849':t<.36?'#bc846a':i%3?'#665868':'#c7b1a8',px+32*t,floor-128*t,4.8+.36*Math.sin(i),r,r,r,i,time)
        const ember=fade*(1-t)
        draw('core',t<.43?'#ffdf79':'#ff641c',px,floor-155*t,3.8,3*ember,9*ember,3*ember,Math.sin(i))
        if (i<9) {
          const h=(15+16*Math.sin(i*5+time*17)**2)*fade
          const lean=.27*Math.sin(time*10+i)
          const fx=x+Math.sin(i*2)*31
          draw('core','#ff6021',fx,floor+7-h*.5,4.4,9*fade,h,9*fade,lean)
          draw('core','#ffb62e',fx,floor+8-h*.35,4.25,7*fade,h*.76,7*fade,lean)
          draw('core','#fff08a',fx,floor+9-h*.23,4.12,4*fade,h*.43,4*fade,lean)
        }
      }
      draw('glow','#ff6e11',x,floor,4.3,83*fade,63*fade,55*fade)
    }
  }
  for(let i=Math.max(0,game.particles.length-88);i<game.particles.length;i++) {
    if (Math.floor((i+1)*density)===Math.floor(i*density)) continue
    const p=game.particles[i]
    const t = 1-p.life/p.maxLife, r = p.size*(1-t)
    if (game.state==='WORD_DESTROYED') {
      draw('core',p.color,p.x,p.y,3.8+Math.sin(p.vx)*t,r*.52,r*1.25,r*.38,p.vx+t*9,t*8)
      continue
    }
    draw('shard',p.color,p.x,p.y,3.8+Math.sin(p.vx)*t,r,r*1.65,r,p.vx+t*9,t*8)
  }
}
