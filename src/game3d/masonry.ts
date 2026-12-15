import { Color, Float32BufferAttribute, OctahedronGeometry, type BufferGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { lightRig } from './lighting'

// Bake bevels and occlusion once, including the blocks that can break away.
export function masonry(column:number, day:boolean) {
  const rig = day ? lightRig.day : lightRig.night
  const pieces:BufferGeometry[]=[]
  function add(shape:BufferGeometry, color:string, variation=1) {
    const tint = new Color(color)
    const points=shape.attributes.position
    const values=new Float32Array(points.count*3)
    shape.deleteAttribute('uv')
    shape.computeBoundingBox()
    const {min,max}=shape.boundingBox!
    for(let i=0;i<points.count;i++) {
      const height=(points.getY(i)-min.y)/(max.y-min.y)
      const shade=variation*(.61+.39*height)
      values[i*3]=shade*tint.r
      values[i*3+1]=shade*tint.g
      values[i*3+2]=(.12+shade*.88)*tint.b
    }
    shape.setAttribute('color',new Float32BufferAttribute(values,3))
    pieces.push(shape)
  }
  const shift=column*.05
  add(new RoundedBoxGeometry(.895,.38,.85,1,.035).translate(shift,.21,0),rig.stone,.93+.07*Math.sin(column*9))
  add(new RoundedBoxGeometry(.9,.15,1,1,.024).translate(shift,.47,0),rig.cap)
  if (column) {
    add(new RoundedBoxGeometry(.5,.39,.78,1,.042).translate(0,.73,0),rig.stone)
    add(new RoundedBoxGeometry(.506,.047,.79,1,.012).translate(0,.88,0),rig.seam)
    add(new RoundedBoxGeometry(.55,.092,.85,1,.022).translate(0,.95,0),rig.cap)
    if (Math.abs(column)%3===0) {
      add(new OctahedronGeometry(.115).scale(1,1.15,.45).translate(0,.718,.39),'#ca7b34')
      add(new OctahedronGeometry(.073).scale(1,1.15,.45).translate(0,.718,.423),'#ffe99c')
    }
  }
  return mergeGeometries(pieces)
}
