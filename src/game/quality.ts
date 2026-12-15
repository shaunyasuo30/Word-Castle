export type QualityMode = 'auto' | 'eco' | 'high'
export const modes:Record<QualityMode,string> = {auto:'Tự động',eco:'Tiết kiệm',high:'Cao'}
const key = 'word-castle:quality:v1'

export function readQuality():QualityMode {
  try {
    const saved=localStorage.getItem(key)
    if (saved==='high' || saved==='eco') return saved
  } catch { /* Storage may be unavailable. */ }
  return 'auto'
}

export function saveQuality(mode:QualityMode) {
  try { localStorage.setItem(key,mode) } catch { /* Keep the in-session choice. */ }
}

const profiles = [
  { density:1, dpr:1.5, cacheBackground:false },
  { density:.65, dpr:1.5, cacheBackground:false },
  { density:.4, dpr:1, cacheBackground:false },
  { density:.4, dpr:1, cacheBackground:true },
] as const

// Use measured delivery time, including GPU backpressure, instead of guessing from GPU names.
export class QualityController {
  private level=0
  private pressure=0
  private stable=0
  constructor(readonly mode:QualityMode) {}
  get profile() {
    return profiles[this.mode==='eco'?3:this.mode==='high'?0:this.level]
  }
  sample(ms:number) {
    if (this.mode!=='auto' || ms<=0 || ms>500) return
    this.pressure=Math.max(0,this.pressure+(ms>24 ? ms : -ms*.7))
    this.stable=ms<=20 ? this.stable+ms : ms>32 ? 0 : Math.max(0,this.stable-100)
    if (this.pressure>=450) {
      this.level=Math.min(3,this.level+1)
      this.pressure=this.stable=0
    } else if (this.stable>=10000) {
      this.level=Math.max(0,this.level-1)
      this.pressure=this.stable=0
    }
  }
}
