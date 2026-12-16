import {
  BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, IcosahedronGeometry,
  Quaternion, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Point = [number, number, number]
const up = new Vector3(0,1,0)
const armor = '#192044', gold = '#ffb441', ivory = '#ffebba'

// Bake each rigid part into one draw call. White scales are tinted per encounter.
function part() {
  const pieces: BufferGeometry[] = []
  const scales: number[] = []
  function add(geometry: BufferGeometry, color: string, membrane = false) {
    const shape = geometry.index ? geometry.toNonIndexed() : geometry
    shape.deleteAttribute('uv')
    shape.computeVertexNormals()
    const colors = new Float32Array(shape.attributes.position.count * 3)
    const tint = new Color(color === 'scale' ? '#ffffff' : color)
    for (let i=0; i<colors.length; i+=3) tint.toArray(colors, i)
    const finish = new Float32Array(colors.length)
    const roughness = color===gold || color==='#8598c9' ? .27 : color===armor || color==='#275284' ? .43 : .81
    const emission = color==='#ffca31' || color==='#40ecff' ? .85 : 0
    for (let i=0;i<finish.length;i+=3) {
      finish[i] = roughness
      finish[i+1] = emission
      finish[i+2] = membrane ? 1 : 0
    }
    shape.setAttribute('finishData', new Float32BufferAttribute(finish,3))
    shape.setAttribute('color', new Float32BufferAttribute(colors, 3))
    if (color === 'scale') {
      const offset = pieces.reduce((sum, p) => sum+p.attributes.position.count, 0)
      scales.push(offset, offset + shape.attributes.position.count)
    }
    pieces.push(shape)
  }
  function oval(at: Point, size: Point, color: string, roll=0) {
    add(new IcosahedronGeometry(1,1).scale(...size).rotateZ(roll).translate(...at), color)
  }
  function taper(from: Point, to: Point, base: number, tip: number, color: string) {
    const a = new Vector3(...from), b = new Vector3(...to)
    const vector = b.clone().sub(a)
    const shape = new CylinderGeometry(tip,base,vector.length(),8)
    shape.applyQuaternion(new Quaternion().setFromUnitVectors(up,vector.normalize()))
    const center = a.lerp(b,.5)
    add(shape.translate(center.x,center.y,center.z),color)
  }
  function triangle(a: Point,b: Point,c: Point,color: string,membrane=true) {
    const shape = new BufferGeometry()
    shape.setAttribute('position', new Float32BufferAttribute([...a,...b,...c],3))
    add(shape,color,membrane)
  }
  function finish() {
    const geometry = mergeGeometries(pieces)
    geometry.userData.scales = scales
    return geometry
  }
  return { oval,taper,triangle,finish }
}

export function tintScales(geometry: BufferGeometry, color: string) {
  if (geometry.userData.color === color) return
  const { attributes, userData } = geometry
  const tint = new Color(color)
  const ranges = userData.scales as number[]
  for (let j=0; j<ranges.length; j+=2) {
    for (let i=ranges[j]; i<ranges[j+1]; i++) attributes.color.setXYZ(i,tint.r,tint.g,tint.b)
  }
  attributes.color.needsUpdate = true
  geometry.userData.color = color
}

export function dragonHead(boss=false) {
  const { oval,taper,finish } = part()
  oval([0,.02,0],[.47,.36,.42],'scale')
  oval([0,-.105,.35],[.325,.172,.32],'scale')
  oval([0,-.215,.385],[.296,.088,.254],'#320f2d')
  oval([0,-.235,.44],[.22,.038,.185],'#ff5726')
  for (const s of [-1,1]) {
    // Swept crown horns and cheek blades.
    if (boss) {
      taper([s*.24,.19,-.1],[s*.57,.43,-.24],.165,.11,armor)
      taper([s*.57,.43,-.24],[s*.68,.69,-.26],.12,.065,gold)
      taper([s*.68,.69,-.26],[s*.62,.88,-.28],.067,0,ivory)
      taper([0,.29,.23],[s*.34,.32,.11],.1,.083,gold)
      taper([s*.22,.29,.16],[s*.34,.66,.04],.102,.017,gold)
      oval([s*.34,.66,.04],[.038,.054,.04],'#40ecff')
    } else {
      taper([s*.24,.19,-.1],[s*.47,.47,-.31],.152,.091,gold)
      taper([s*.47,.47,-.31],[s*.57,.73,-.64],.094,0,ivory)
    }
    taper([s*.29,.12,-.13],[s*.62,.36,-.43],.14,0,armor)
    taper([s*.31,-.1,.05],[s*.57,-.17,-.27],.14,0,'scale')
    taper([s*.29,-.14,.07],[s*.53,-.27,-.14],.085,0,gold)
    taper([s*.12,.15,.37],[s*.51,.31,.015],.074,.013,'scale')
    taper([s*.29,-.018,.315],[s*.5,.084,.04],.042,0,gold)
    oval([s*.227,.055,.315],[.19,.107,.076],armor,s*.39)
    oval([s*.22,.055,.354],[.148,.065,.062],'#ffca31',s*.39)
    oval([s*.205,.055,.408],[.021,.064,.015],'#170b27')
    oval([s*.175,.073,.415],[.018,.018,.014],'#ffffff')
    taper([s*.05,.088,.404],[s*.44,.255,.16],.052,.094,armor)
    taper([s*.055,.121,.407],[s*.46,.298,.155],.023,.044,gold)
    oval([s*.137,-.067,.605],[.058,.034,.038],armor,s*.42)
    taper([s*.2,-.174,.56],[s*.19,-.318,.56],.046,0,ivory)
    taper([s*.115,-.19,.614],[s*.11,-.267,.62],.028,0,ivory)
  }
  if (boss) {
    taper([0,.28,.21],[0,.77,.09],.155,.014,gold)
    oval([0,.47,.29],[.078,.126,.048],armor)
    oval([0,.47,.32],[.055,.099,.045],'#40ecff')
  } else taper([0,.2,0],[0,.54,-.3],.13,0,armor)
  oval([0,.226,.308],[.07,.125,.049],gold)
  oval([0,.226,.35],[.04,.09,.029],'#ffe698')
  return finish()
}

export function dragonTorso() {
  const { oval,taper,finish } = part()
  oval([0,0,-.28],[.465,.46,.94],'scale')
  oval([0,-.16,.075],[.368,.39,.49],armor)
  for(let i=0;i<4;i++) {
    oval([0,-.17-i*.092,.47-i*.065],[.29-i*.033,.102,.117],i%2 ? '#f9b355' : '#ffe7a9')
    taper([0,.29,-.36-i*.21],[0,.65-i*.055,-.63-i*.21],.125,0,gold)
  }
  for(const s of [-1,1]) {
    oval([s*.38,-.07,.042],[.19,.245,.248],armor,s*.46)
    taper([s*.43,.02,.075],[s*.69,.223,-.035],.085,0,gold)
    taper([s*.38,-.12,.15],[s*.49,-.462,.29],.127,.088,'scale')
    oval([s*.49,-.443,.29],[.134,.113,.153],'scale')
    for (const i of [-1,0,1]) {
      taper([s*.49+i*.068,-.46,.375],[s*.48+i*.083,-.615,.425],.041,0,ivory)
    }
  }
  return finish()
}

export function wingRoot() {
  const { triangle,taper,finish } = part()
  triangle([0,0,0],[.78,.28,0],[.78,-.28,-.52],'scale')
  triangle([0,0,0],[.78,-.28,-.52],[0,-.38,-.57],'#205572')
  taper([0,0,0],[.78,.28,0],.114,.077,armor)
  taper([0,.046,.066],[.78,.31,.048],.044,.024,gold)
  return finish()
}

export function wingFan(boss=false) {
  const { triangle,taper,oval,finish } = part()
  const wrist: Point = [0,0,0]
  const outline: Point[] = [
    [0,-.56,-.52],[.23,-.48,-.46],[.47,-.82,-.47],[.63,-.55,-.39],
    [.97,-.78,-.35],[1.09,-.43,-.29],[1.55,-.49,-.22],[1.14,-.07,-.095],[.53,.14,0],
  ]
  if (boss) {
    outline[2]=[.43,-.94,-.47]
    outline[4]=[1.02,-.93,-.35]
    outline[6]=[1.67,-.59,-.22]
  }
  for (let i=0;i<outline.length-1;i++) {
    if (boss && (i===2 || i===4)) {
      // Notches are part of the membrane and deform with the wrist.
      const [x,y,z]=outline[i]
      const cut:Point[]=[outline[i],[x+.065,y+.14,z],[x-.023,y+.46,z+.14],[x+.132,y+.24,z+.04],outline[i+1]]
      for(let k=1;k<cut.length;k++) {
        triangle(wrist,cut[k-1],cut[k],'#512580')
        taper(cut[k-1],cut[k],.014,.01,armor)
      }
      taper(wrist,outline[i],.043,.012,gold)
      continue
    }
    triangle(wrist,outline[i],outline[i+1],i%2 ? 'scale' : boss ? '#512580' : '#317189')
    if (i<6) taper(outline[i],outline[i+1],.019,.013,armor)
    if (i%2===0) taper(wrist,outline[i],.042,.009,armor)
  }
  for (let i=6;i<8;i++) taper(outline[i],outline[i+1],.027,.057,armor)
  taper(wrist,outline[8],.08,.055,armor)
  taper(wrist,[.53,.18,.05],.027,.011,gold)
  oval(wrist,[.104,.106,.087],gold)
  if (boss) taper(wrist,[.27,.36,-.1],.079,0,gold)
  taper(wrist,[.05,.29,-.08],.068,0,ivory)
  return finish()
}

export function dragonTail() {
  const { triangle,taper,finish } = part()
  // Local -Z runs along the spine. Shared rings keep the tail continuous when bent.
  function ring(i:number,j:number):Point {
    const angle = (j%8)*Math.PI/4
    const r = .245-.016*i
    return [r*Math.cos(angle),r*Math.sin(angle),-i*.154]
  }
  for(let i=0;i<12;i++) {
    for(let j=0;j<8;j++) {
      const a=ring(i,j), b=ring(i,j+1), c=ring(i+1,j), d=ring(i+1,j+1)
      const tint = j<4 ? 'scale' : j===5 || j===6 ? '#e39a45' : '#234568'
      triangle(a,c,b,tint,false)
      triangle(b,c,d,tint,false)
    }
    if (i%2===0) taper(ring(i,2),[0,.4-i*.019,-i*.154-.17],.075-i*.003,0,gold)
  }
  taper([0,0,-1.78],[0,0,-1.99],.06,.155,gold)
  taper([0,0,-1.99],[0,0,-2.29],.155,0,ivory)
  return finish()
}

export function boots() {
  const { oval,taper,finish } = part()
  for(const s of [-1,1]) {
    oval([s*13,-29,0],[10,8,12],armor)
    taper([s*13,-29,0],[s*7,-12,0],7,8,'#8598c9')
    taper([s*12,-26,0],[s*11,-23,0],8,8,gold)
  }
  return finish()
}

export function cloak() {
  const { triangle,finish } = part()
  for(const s of [-1,1]) {
    const a:Point=[0,0,0], b:Point=[s*14,0,-6], c:Point=[s*22,-28,3]
    const d:Point=[s*9,-31,9], e:Point=[0,-29,6]
    triangle(a,b,c,'#af1642',false)
    triangle(a,c,d,'#e32a51',false)
    triangle(a,d,e,'#881535',false)
    triangle([0,-5,2],[s*5,-10,4],[0,-18,6],gold,false)
  }
  return finish()
}

export function plume() {
  const { oval,taper,finish } = part()
  oval([-10,5,0],[17,7,6],'#ea3454',.19)
  taper([-21,3,0],[-32,-13,3],7,0,'#cc204c')
  return finish()
}

export function knight() {
  const { oval,taper,finish } = part()
  const steel = '#8598c9'
  const edge = '#d8e6ff'
  taper([0,-23,0],[0,7,0],14,19,armor)
  taper([0,-16,0],[0,-11,0],16,17,gold)
  oval([0,15,0],[20,19,18],steel)
  taper([0,4,0],[0,10,0],20,20,armor)
  taper([0,9,0],[0,12,0],21,21,gold)
  oval([0,23,0],[3,13,19],gold)
  oval([0,34,1],[6,5,6],armor)
  for (const s of [-1,1]) {
    oval([s*16,0,0],[11,10,12],gold)
    oval([s*16,3,0],[11,9,12],edge)
  }
  return finish()
}

export function royalCannon() {
  const { taper, oval, finish } = part()
  const enamel = '#275284'
  taper([0,-9,0],[0,64,0],21,13,enamel)
  oval([0,-7,0],[21,15,21],armor)
  for (const [y,r,h] of [[-7,23,8],[12,21,5],[43,17,5],[56,18,11]]) {
    taper([0,y,0],[0,y+h,0],r,r+1,gold)
    taper([0,y+h,0],[0,y+h+2,0],r+1,r,ivory)
  }
  taper([0,59,0],[0,64,0],19,20,armor)
  for (const s of [-1,1]) {
    taper([s*14,16,12],[s*10,55,10],2,1,gold)
    oval([s*9,27,17],[3,10,2],gold,-s*.6)
  }
  oval([0,28,18],[8,12,4],gold)
  oval([0,28,21],[5,9,3],'#40ecff')
  return finish()
}

export function carriage() {
  const { taper, oval, finish } = part()
  taper([-40,0,0],[31,0,0],7,7,armor)
  for (const s of [-1,1]) {
    const x = s*27
    taper([x-7,0,0],[x+7,0,0],21,21,'#83394a')
    for (const edge of [-6,6]) {
      taper([x+edge-2,0,0],[x+edge+2,0,0],22,22,gold)
    }
    oval([x,0,21],[5,6,3],ivory)
    oval([x+s*7,0,0],[6,10,10],gold)
  }
  taper([-39,-11,19],[-39,11,-19],4,4,gold)
  taper([-39,0,0],[-39,0,19],3,3,armor)
  return finish()
}

export function dais() {
  const { taper, finish } = part()
  // A cantilever keeps both boots supported when the left parapet falls away.
  taper([-59,-42,0],[-59,-35,0],33,39,armor)
  taper([-59,-35,0],[-59,-32,0],39,39,gold)
  taper([-59,-32,0],[-59,-30,0],39,36,'#485789')
  taper([0,-31,0],[0,-23,0],47,45,armor)
  taper([0,-24,0],[0,-21,0],46,46,gold)
  taper([0,-21,0],[0,-14,0],43,38,'#485789')
  return finish()
}
