import { expect, it } from 'vitest'
import { dragonTail, wingFan, tintScales } from './characters'
import { bendTail, bendWing, flightMotion } from './motion'

it('returns to the exact same geometry after a pause or seek', () => {
  const wing=wingFan(), tail=dragonTail()
  const flap=bendWing(wing), sway=bendTail(tail)
  const draw=(time:number) => {
    const motion=flightMotion(time,.2,0,0,.45)
    flap(motion)
    sway(time,motion.phase,-1)
    return [wing,tail].map(mesh=>mesh.attributes.position.array.slice())
  }
  const original=draw(1.8)
  draw(4)
  expect(draw(1.8)).toEqual(original)
  wing.dispose()
  tail.dispose()
})

it('keeps the inner wing attached through a full beat, hit and defeat', () => {
  const wing=wingFan()
  const flap=bendWing(wing)
  const p=wing.attributes.position
  const seam=p.array.slice(0,6)
  for(let i=0;i<40;i++) {
    flap(flightMotion(i/16,i===10?1:0,i>30?(i-30)/10:0,0,1))
    expect(p.array.slice(0,6)).toEqual(seam)
    expect(p.array.every(Number.isFinite)).toBe(true)
  }
  wing.dispose()
})

it('glides between beats, keeps flying after a hit and folds only on defeat', () => {
  const glide=flightMotion(0,0,0,0,.2)
  const hit=flightMotion(1.5,1,0,0,.2)
  expect(Math.abs(glide.bob)).toBeLessThan(.004)
  expect(hit.fold).toBe(0)
  expect(hit.shoulder).toBeGreaterThan(glide.shoulder)
  expect(flightMotion(1.5,0,.8,0,.2).fold).toBe(1)
  expect(flightMotion(1.5,0,0,.25,1).jaw).toBeGreaterThan(.6)
  expect(flightMotion(1.5,0,0,0,.2,true).bob).toBeCloseTo(0)
})

it('restores scale colour on replacement geometry and preserves the gold trim', () => {
  const a=wingFan(), b=wingFan()
  const trim=a.attributes.color.array.slice(-18)
  tintScales(a,'#29c6a4')
  tintScales(b,'#29c6a4')
  expect(a.attributes.color.array).toEqual(b.attributes.color.array)
  tintScales(b,'#ed694d')
  expect(a.attributes.color.array).not.toEqual(b.attributes.color.array)
  expect(b.attributes.color.array.slice(-18)).toEqual(trim)
  a.dispose()
  b.dispose()
})
