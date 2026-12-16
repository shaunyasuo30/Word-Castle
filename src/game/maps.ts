export const maps = {castle:'Thung lũng', snow:'Đèo tuyết'} as const
export type MapId = keyof typeof maps
const key='word-castle:map:v1'

export function readMap():MapId {
  try { return localStorage.getItem(key)==='snow' ? 'snow' : 'castle' }
  catch { return 'castle' }
}

export function saveMap(id:MapId) {
  try { localStorage.setItem(key,id) } catch { /* Keep the current session playable. */ }
}
