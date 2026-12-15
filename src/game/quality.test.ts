import { it,expect } from 'vitest'
import { QualityController } from './quality'

it('reduces decoration before pixels and cache, then waits for sustained recovery',()=>{
  const controller=new QualityController('auto')
  const slow=()=>{for(let i=0;i<10;i++) controller.sample(45)}
  controller.sample(800)
  expect(controller.profile.density).toBe(1)
  slow()
  expect(controller.profile).toEqual({density:.65,dpr:1.5,cacheBackground:false})
  slow()
  expect(controller.profile).toEqual({density:.4,dpr:1,cacheBackground:false})
  slow()
  expect(controller.profile.cacheBackground).toBe(true)
  for(let i=0;i<600;i++) controller.sample(16)
  expect(controller.profile.cacheBackground).toBe(true)
  for(let i=0;i<25;i++) controller.sample(16)
  expect(controller.profile.cacheBackground).toBe(false)
  expect(controller.profile.dpr).toBe(1)
})

it('respects fixed quality choices',()=>{
  const high=new QualityController('high'), eco=new QualityController('eco')
  for(let i=0;i<1000;i++) { high.sample(120); eco.sample(16) }
  expect(high.profile.density).toBe(1)
  expect(eco.profile.cacheBackground).toBe(true)
})
