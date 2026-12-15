import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AdditiveBlending, Color, DynamicDrawUsage, Group, IcosahedronGeometry, InstancedMesh, MeshBasicMaterial,
  MeshLambertMaterial, Object3D, PerspectiveCamera, TorusGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { FIELD } from '../game/config'
import type { ActorFrame } from './Actors'
import { drawBoard } from './board'
import { drawMagic } from './magic'

function batch(geometry: IcosahedronGeometry | TorusGeometry | RoundedBoxGeometry,
  material: MeshBasicMaterial | MeshLambertMaterial, count: number) {
  const mesh = new InstancedMesh(geometry,material,count)
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.count = 0
  return mesh
}

function createBatches() {
  const light = new MeshBasicMaterial()
  const glow = new MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.6,blending:AdditiveBlending})
  glow.onBeforeCompile = shader => {
    shader.vertexShader = 'varying float falloff;\n'+shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      mat3 basis=mat3(modelViewMatrix*instanceMatrix);
      vec3 ray=vec3(normalize(basis[0]).z,normalize(basis[1]).z,normalize(basis[2]).z);
      falloff=pow(max(0.,dot(position,ray)),4.);
    `)
    shader.fragmentShader = 'varying float falloff;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', `
      diffuseColor.a *= falloff;
      #include <opaque_fragment>
    `)
  }
  const glass = (opacity:number) => new MeshLambertMaterial({transparent:true,depthWrite:false,opacity,flatShading:true})
  return {
    tile: batch(new RoundedBoxGeometry(1,1,1,1,.16),light,200),
    stroke: batch(new RoundedBoxGeometry(1,1,1,1,.28),light,1200),
    core: batch(new IcosahedronGeometry(1,1),light,420),
    smoke: batch(new IcosahedronGeometry(1,1),glass(.32),200),
    brick: batch(new RoundedBoxGeometry(1,1,1,1,.08),new MeshLambertMaterial({flatShading:true}),64),
    shard: batch(new IcosahedronGeometry(1,0),new MeshLambertMaterial({flatShading:true}),512),
    wave: batch(new TorusGeometry(1,.035,6,48),light,32),
    glow: batch(new IcosahedronGeometry(1,2),glow,96),
  }
}

export type Draw = (kind:keyof ReturnType<typeof createBatches>, color:string, x:number, y:number,
  depth:number, width:number, height:number, thickness:number, rotation?:number, tilt?:number) => void

export default function Battle({frame}: { frame: RefObject<ActorFrame> }) {
  const root = useRef<Group>(null)
  const batches = useMemo(createBatches,[])
  const meshes = useMemo(() => Object.values(batches),[batches])
  const holder = useMemo(() => new Object3D(),[])
  const tint = useMemo(() => new Color(),[])
  useEffect(() => () => {
    for (const mesh of meshes) {
      mesh.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  },[meshes])

  useFrame(({camera}) => {
    if (!root.current || !(camera instanceof PerspectiveCamera)) return
    const {engine, pose, reduced, time} = frame.current
    root.current.visible = !!engine && engine.state!=='READY'
    if (!engine || !root.current.visible) return
    for (const mesh of meshes) mesh.count = 0
    root.current.position.copy(camera.position)
    root.current.quaternion.copy(camera.quaternion)
    const unit = 2*Math.tan(camera.fov*Math.PI/360)/FIELD.height
    const fit = Math.min(1,camera.aspect*FIELD.height/FIELD.width)
    // Project each instance at its own depth along the same rays as the actors.
    const draw: Draw = (kind,color,x,y,depth,w,h,z,rotation=0,tilt=0) => {
      const mesh = batches[kind]
      if (mesh.count >= mesh.instanceMatrix.count || w <= 0 || h <= 0) return
      const scale = unit*depth
      holder.position.set((x-500)*scale*fit,(310-y)*scale,-depth)
      holder.rotation.set(tilt,0,-rotation,'ZXY')
      holder.scale.set(w*scale*fit,h*scale,z*scale)
      holder.updateMatrix()
      mesh.setMatrixAt(mesh.count,holder.matrix)
      mesh.setColorAt(mesh.count++,tint.set(color))
    }
    // Undo the off-axis camera shift for text only, including feedback and health.
    const sx = camera.projectionMatrix.elements[8]*310*camera.aspect/fit
    const sy = -camera.projectionMatrix.elements[9]*310
    drawBoard((kind,color,x,y,...args)=>draw(kind,color,x+sx,y+sy,...args),engine,time,!!reduced)
    drawMagic(draw,engine,pose,time,!!reduced,frame.current.mouth,frame.current.density)
    for (const mesh of meshes) {
      // The capacity covers worst-case bursts. Upload only the occupied prefix.
      mesh.visible = mesh.count>0
      if (!mesh.visible) continue
      for (const attr of [mesh.instanceMatrix,mesh.instanceColor]) {
        if (!attr) continue
        attr.clearUpdateRanges()
        attr.addUpdateRange(0,mesh.count*attr.itemSize)
        attr.needsUpdate=true
      }
    }
  })
  return <group ref={root} visible={false}>
    {meshes.map(mesh => <primitive object={mesh} key={mesh.uuid} />)}
  </group>
}
