import { lightRig } from './lighting'
import { masonry } from './masonry'
import { BATTLEMENTS } from '../game/config'
import { useEffect, useMemo } from 'react'
import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute,
  IcosahedronGeometry, Matrix4, OctahedronGeometry,
} from 'three'
import Atmosphere from './Atmosphere'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Bake the stationary scenery into a single vertex-coloured mesh.
function landscape(day:boolean,winter:boolean) {
  const parts: BufferGeometry[] = []
  const {stone,cap:trim} = day ? lightRig.day : lightRig.night
  const frost=day?'#effdff':'#b1dfff'
  const ice=day?'#8fc8eb':'#5785bb'
  const roof = winter ? '#184576' : day ? '#175580' : '#24224b'
  const gold = '#ffbf50'
  function add(shape: BufferGeometry, tint: string, x: number, y: number, z: number) {
    const geo = shape.index ? shape.toNonIndexed() : shape
    geo.deleteAttribute('uv')
    geo.computeVertexNormals()
    const color = new Color(tint)
    const values = new Float32Array(geo.attributes.position.count * 3)
    geo.computeBoundingBox()
    const { min, max } = geo.boundingBox!
    for (let i = 0; i < values.length; i += 3) {
      const height = (geo.attributes.position.getY(i/3)-min.y) / Math.max(.01,max.y-min.y)
      const shade = .62 + .43 * height
      values[i] = color.r * shade
      values[i+1] = color.g * shade
      values[i+2] = color.b * (.15 + .85*shade)
    }
    geo.setAttribute('color', new Float32BufferAttribute(values, 3))
    parts.push(geo.translate(x, y, z))
    return geo
  }
  function block(x: number, y: number, z: number, w: number, h: number, d: number, tint: string) {
    add(new BoxGeometry(w, h, d), tint, x, y, z)
  }
  function tower(x: number, z: number, h: number, r: number) {
    const ring = (y: number, width: number, height: number, color: string) =>
      add(new CylinderGeometry(width, width, height, 10), color, x, y, z)
    ring(h / 2 - 1, r, h + 2, stone)
    ring(h - .51, r * 1.035, .15, day ? '#bd957e' : '#42466c')
    ring(h - .36, r * 1.09, .16, trim)
    ring(h - .23, r * 1.1, .08, gold)
    ring(h, r * 1.16, .36, trim)
    for (const angle of [-.64, 0, .64]) {
      const dx = Math.sin(angle) * r
      const dz = Math.cos(angle) * r
      block(x + dx, h - 1.05, z + dz, .27, .65, .15, '#403354')
      block(x + dx, h - 1.05, z + dz + .04, .16, .52, .15, day ? '#39779d' : '#ffcf66')
      block(x + dx, h - 1.02, z + dz + .13, .026, .55, .04, '#48334a')
      block(x + dx, h - .95, z + dz + .13, .21, .035, .04, '#48334a')
      add(new OctahedronGeometry(.14).scale(1,1.6,.5), gold,x+dx,h-.74,z+dz+.08)
      block(x + dx, h - 1.36, z + dz + .07, .34, .07, .22, trim)
    }
    for (let k = 0; k < 3; k++) {
      const base = r * (1.38 - .46 * k)
      const top = k === 2 ? 0 : base - .55 * r
      add(new CylinderGeometry(top, base, .9 * r, 10), k === 1 ? (day ? '#3683a0' : '#454883') : roof,
        x, h + r * (.45 + k * .9) + .16, z)
      if (winter) {
        const fraction=k===2 ? .94 : .65
        const bottom=base+(top-base)*(1-fraction)
        add(new CylinderGeometry(top+.008,bottom+.026,.9*r*fraction,10),frost,
          x,h+.17+r*(k*.9+.9-.45*fraction),z)
        if(k===0) {
          for(let n=-3;n<=3;n++) {
            const a=n*Math.PI/10
            add(new ConeGeometry(.052,.19+.07*Math.cos(n*5),5).rotateZ(Math.PI),
              ice,x+Math.sin(a)*base,h+.09,z+Math.cos(a)*base)
          }
        }
      }
      for (let j=1;j<=2;j++) {
        const f = j/3
        const radius=base+(top-base)*f
        ring(h+r*(k+f)*.9+.16,radius+.006,.022,day?'#184069':'#202146')
      }
      ring(h + r * k * .9 + .16, base, .055, k === 0 ? gold : '#6591b5')
      ring(h + r * k * .9 + .1, base*.99, .07, '#19264a')
    }
    ring(h-1.91,r*1.035,.08,day?'#a87662':'#343258')
    ring(h - 1.8, r * 1.04, .12, trim)
    ring(h + 2.8 * r, .038, 1.55, gold)
    add(new OctahedronGeometry(.14), gold, x, h + 2.8 * r + .76, z)
    const direction = Math.sign(x)
    const banner = new BoxGeometry(1,.38,.035,16,2)
    const vertices = banner.attributes.position
    for (let i=0;i<vertices.count;i++) {
      const t = .5+direction*vertices.getX(i)
      const wave = .08*Math.sin(t*6.2)
      const inset = Math.max(0,1-Math.abs(vertices.getY(i))/.19)
      vertices.setXYZ(i,vertices.getX(i)-direction*.19*inset*t**5,
        vertices.getY(i)+wave,vertices.getZ(i)+wave)
    }
    add(banner, '#f23559', x+direction*.5,h+2.8*r+.39,z)
    add(new OctahedronGeometry(.103), '#ffed98', x+direction*.25,h+2.8*r+.46,z+.13)
  }
  for (let i = -8; i <= 8; i++) {
    const h = 3.9 + Math.sin(i * 7.7) + Math.abs(i) * .3
    add(new IcosahedronGeometry(1, 1).scale(4.5, h, 4), winter ? ice : day ? '#759f96' : '#4b5289',
      i * 2.6, -2.9, -14)
  }
  for (let i = -5; i <= 5; i++) {
    const h = (winter ? 6.15 : 4.7) + Math.abs(i) * .98 + 1.9 * Math.sin(i * 4.8)
    const mountain = new ConeGeometry(5.8,h,7).rotateY(i*.9)
    const snow = new ConeGeometry(1.8,h*.31,7).rotateY(i*.9)
    const lean = .22 * Math.sin(i*6.9)
    for (const shape of [mountain,snow]) shape.applyMatrix4(new Matrix4().makeShear(0,0,lean,0,0,0))
    add(mountain, winter ? (day?'#4777ae':'#254480') : day ? '#6885b5' : '#343571', i*4.3,h/2-3,-18)
    add(snow, winter ? frost : day ? '#fff3da' : '#c5acd8', i*4.3+lean*h*.345,h*.845-3,-18)
  }
  for (const side of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const z = -11 + k * 3
      const x = side * (9 - k * .87)
      add(new IcosahedronGeometry(1, 1).scale(6, 2.3, 3), winter ? frost : day ? '#82c383' : '#364b79', x, -1.55, z)
      for (let j = 0; j < 12; j++) {
        const tx = x + side * (j - 7) * .49
        const height = 1.05 + .47 * Math.sin(k * 4 + j * 8 + side)
        const tz = z + Math.cos(j*3)
        const base = .56 - .028*(tx-x)**2
        add(new CylinderGeometry(.06,.13,1.8,6),day ? '#7e4530' : '#30223f',tx,base-.58,tz)
        add(new IcosahedronGeometry(1,1).scale(.54*height,.13,.52*height),
          winter ? ice : day ? '#488459' : '#243455',tx+.09,base-.01,tz)
        const color = winter ? ['#123f5c','#267496',frost] : day ? ['#185563', '#258177', '#55ac7d'] : ['#122346','#19365a','#315479']
        for (let n = 0; n < 3; n++) {
          if(winter && n<2) add(new CylinderGeometry(.045*height,(.455-n*.105)*height,.14*height,7,1,true),
            frost,tx,base+.23+height*n*.37,tz)
          add(new ConeGeometry(height * (.49 - n * .105), height, 7), color[n],
            tx, base + .17 + height*(.5+n*.37), tz)
        }
        if (j < 4) add(new IcosahedronGeometry(.35 + .15*Math.sin(j*7),1),
          winter ? frost : day ? '#b9d85c' : '#32848e',tx-.62*side,-.11,z+.3)
      }
    }
    tower(side * 8.6, -6, 3.15, .9)
    tower(side * 6.7, -6.8, 2.05, .57)
    tower(side * 4.85, 3.25, 1.75, .75)
    tower(side * 7.55, 2.7, 1.86, .92)
    for (let i = 0; i < 8; i++) {
      block(side * (5 + i * .44), .87, 3, .3, .48, .52, trim)
    }
    block(side * 6.3, -.25, 3, 3.2, 1.9, .6, stone)
    // Gold-edged banners on the foreground parapet.
    for (const column of [3, 5, 7]) {
      const x = side * column * .85
      block(x, .04, 5.55, .55, .93, .04, gold)
      block(x, .04, 5.58, .49, .93, .04, '#ae294f')
      add(new OctahedronGeometry(.18).scale(.74, 1.4, .3), gold, x, .08, 5.62)
    }
  }
  // The aqueduct crosses the valley behind the treeline.
  for (let i=-3;i<=3;i++) {
    const x=i*2
    block(x,1.17,-9,2.01,.24,.63,trim)
    block(x+1,.03,-9,.32,2.4,.57,stone)
    for (let j=0;j<13;j++) {
      const a=(j+.5)*Math.PI/13
      add(new BoxGeometry(.26,.31,.56).rotateZ(a-Math.PI/2),j===6?trim:stone,
        x+.97*Math.cos(a),.17+.97*Math.sin(a),-9)
    }
  }
  block(0,-.54,5,22,1.11,.82,day?'#886454':'#393555')
  for (let row = 1; row < 4; row++) {
    for (let i = -12; i <= 12; i++) {
      block(i * .9 + row % 2 * .45, .21 - row * .38, 5, .885, .37, .85,
        (i + row) % 3 ? stone : day ? '#d8b28d' : '#8077a9')
    }
  }
  for (let i = -12; i <= 12; i++) {
    if (!BATTLEMENTS.includes(i)) parts.push(masonry(i,day).translate(i*.85,0,5))
  }
  return mergeGeometries(parts)
}

export default function RoyalCastle({ day,winter }: { day:boolean; winter:boolean }) {
  const rig = day ? lightRig.day : lightRig.night
  const scenery = useMemo(() => landscape(day,winter), [day,winter])
  useEffect(() => () => scenery.dispose(), [scenery])
  return <>
    <fog attach="fog" args={[winter ? (day ? "#bbe7ff" : "#728cc9") : rig.mist,rig.near,rig.far]} />
    <mesh>
      <primitive object={scenery} attach="geometry" />
      <meshLambertMaterial vertexColors flatShading />
    </mesh>
    <Atmosphere winter={winter} day={day} />
  </>
}
