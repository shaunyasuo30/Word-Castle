// @vitest-environment jsdom
import { act,cleanup,fireEvent,render,screen } from '@testing-library/react'
import { afterEach,expect,it,vi } from 'vitest'
import CastlePreview from './CastlePreview'

const draw=vi.fn()
vi.mock('./SceneViewport',async()=>{
  const {useLayoutEffect}=await import('react')
  return {default:({connect}:import('./SceneViewport').SceneProps)=>{
    useLayoutEffect(()=>{connect(draw);return ()=>connect(null)},[connect])
    return null
  }}
})

afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals()})

it('stops drawing off screen and preserves pause across visibility changes',()=>{
  let intersect:(visible:boolean)=>void
  let raf:FrameRequestCallback|undefined
  vi.stubGlobal('IntersectionObserver',class {
    constructor(callback:(entries:{isIntersecting:boolean}[])=>void) {
      intersect=visible=>callback([{isIntersecting:visible}])
    }
    observe(){}
    disconnect(){}
  })
  vi.stubGlobal('requestAnimationFrame',(cb:FrameRequestCallback)=>{raf=cb;return 1})
  vi.stubGlobal('cancelAnimationFrame',()=>{raf=undefined})
  const hidden=vi.spyOn(document,'hidden','get').mockReturnValue(false)
  render(<CastlePreview theme="day"/>)
  expect(raf).toBeDefined()
  const start=performance.now()
  draw.mockClear()
  for(let i=1;i<=120;i++) raf?.(start+i*1000/120)
  expect(draw.mock.calls.length).toBeLessThanOrEqual(31)
  expect(draw.mock.calls.length).toBeGreaterThan(20)
  act(()=>intersect(false))
  expect(raf).toBeUndefined()
  act(()=>intersect(true))
  expect(raf).toBeDefined()
  hidden.mockReturnValue(true)
  fireEvent(document,new Event('visibilitychange'))
  expect(raf).toBeUndefined()
  hidden.mockReturnValue(false)
  fireEvent(document,new Event('visibilitychange'))
  expect(raf).toBeDefined()
  fireEvent.click(screen.getByRole('button',{name:'Dừng hoạt cảnh'}))
  act(()=>intersect(false))
  act(()=>intersect(true))
  expect(raf).toBeUndefined()
})
