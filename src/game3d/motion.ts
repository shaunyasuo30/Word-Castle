import { MathUtils, type BufferGeometry } from 'three'

const smooth = MathUtils.smoothstep

// Driven by game time only. Pausing or redrawing the same frame cannot advance the wings.
export function flightMotion(time:number, hit:number, defeat:number, retreat:number, progress:number, reduced=false) {
  const phase = time*5.45 + .24*Math.sin(time*2.1)
  const beat = phase - .27*Math.cos(phase)
  const glide = smooth(Math.cos(phase/4),.36,.91)*(1-smooth(progress,.73,1))
  const drive = reduced ? 0 : 1-glide*.94
  const fold = smooth(defeat,0,.62)
  const breath = smooth(progress,.91,1)*(1-smooth(retreat,.05,.21))
  const attack = smooth(retreat,0,.11)*(1-smooth(retreat,.36,.58))
  const lift = drive*Math.sin(beat)
  const recovery = drive*Math.max(0,Math.cos(beat))
  return {
    shoulder:.075+.35*lift-.71*fold+.13*hit,
    sweep:.09+.14*recovery-.1*attack+.26*fold,
    wrist:-.07+.37*drive*Math.sin(beat-.79)-.24*recovery-.48*fold,
    tip:.22*drive*Math.sin(beat-1.42)-.12*fold,
    tuck:.06+.32*recovery-.1*attack+.32*fold,
    bob:.047*drive*Math.sin(beat+1.3)+.034*breath,
    jaw:.11+.42*hit+.19*breath+.55*attack,
    attack, breath, fold, phase,
  }
}

type Motion = ReturnType<typeof flightMotion>

// Reuse rest coordinates rather than accumulating rotations from previous frames.
export function bendWing(mesh:BufferGeometry) {
  const p=mesh.attributes.position
  const base=p.array.slice()
  return ({wrist,tip,tuck}:Motion) => {
    const c=Math.cos(wrist), s=Math.sin(wrist)
    const cy=Math.cos(tuck), sy=Math.sin(tuck)
    for(let i=0;i<p.count;i++) {
      const x=base[3*i], y=base[3*i+1], z=base[3*i+2]
      const u=smooth(x,0,.48)
      const span=x*c-y*s
      const outer=Math.max(0,x-.54)
      p.setXYZ(i,x+u*(span*cy+z*sy-x),y+u*(x*s+y*c-y)+tip*outer*outer,z+u*(z*cy-span*sy-z))
    }
    p.needsUpdate=true
  }
}

export function bendTail(mesh:BufferGeometry) {
  const p=mesh.attributes.position
  const base=p.array.slice()
  return (time:number, phase:number, side:number) => {
    for(let i=0;i<p.count;i++) {
      const z=base[3*i+2], t=-z/2.29
      const swing=.21*Math.sin(time*2.55-3.8*t)
      const arc=t*(1.45+swing)
      p.setXYZ(i,base[3*i]+side*arc,base[3*i+1]-t*.69+t*.24*Math.sin(phase-3.6*t),z*.68)
    }
    p.needsUpdate=true
  }
}
