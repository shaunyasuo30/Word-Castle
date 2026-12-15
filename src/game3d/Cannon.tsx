import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { Group, Mesh, MeshLambertMaterial, Vector3 } from 'three'
import type { ActorFrame } from './Actors'
import { carriage, dais, knight, royalCannon } from './characters'

const up = new Vector3(0,1,0)

function connect(link: Mesh, a: Vector3, b: Vector3, direction: Vector3) {
  link.position.lerpVectors(a,b,.5)
  link.scale.y = direction.subVectors(b,a).length()
  link.quaternion.setFromUnitVectors(up,direction.normalize())
}

// Work in the rotating carriage's local space so both hands stay on the grips.
function Arm({side, body}: {side: number; body: RefObject<Mesh | null>}) {
  const upper = useRef<Mesh>(null)
  const lower = useRef<Mesh>(null)
  const joint = useRef<Mesh>(null)
  const {hand, shoulder, direction} = useMemo(() => ({
    hand: new Vector3(-39,-side*11,side*19), shoulder: new Vector3(), direction: new Vector3(),
  }),[side])
  useFrame(() => {
    if (!body.current || !joint.current || !upper.current || !lower.current) return
    shoulder.set(side*16,0,0).applyMatrix4(body.current.matrix)
    const elbow = joint.current.position.lerpVectors(shoulder,hand,.48)
    elbow.y -= 12
    elbow.z += side*9
    connect(upper.current,shoulder,elbow,direction)
    connect(lower.current,elbow,hand,direction)
  })
  return <>
    <mesh ref={upper}><cylinderGeometry args={[6,7,1,8]} /><meshLambertMaterial color="#435783" /></mesh>
    <mesh ref={joint}><icosahedronGeometry args={[7,1]} /><meshLambertMaterial color="#ffb441" /></mesh>
    <mesh ref={lower}><cylinderGeometry args={[5,7,1,8]} /><meshLambertMaterial color="#c0d8ff" /></mesh>
    <mesh position={hand}><icosahedronGeometry args={[7,1]} /><meshLambertMaterial color="#263057" /></mesh>
  </>
}

export default function Cannon({frame}: {frame: RefObject<ActorFrame>}) {
  const pivot = useRef<Group>(null)
  const tube = useRef<Mesh>(null)
  const body = useRef<Mesh>(null)
  const parts = useMemo(() => ({
    base: dais(), wheel: carriage(), barrel: royalCannon(), knight: knight(),
    enamel: new MeshLambertMaterial({vertexColors:true,flatShading:true}),
    metal: new MeshLambertMaterial({vertexColors:true,flatShading:true}),
  }),[])
  useEffect(() => () => Object.values(parts).forEach(p => p.dispose()),[parts])
  useFrame(() => {
    if (!pivot.current || !tube.current || !body.current) return
    const {aim,recoil} = frame.current
    const kick = Math.min(1,(1-recoil)*5) * (1-(1-recoil)**2)
    pivot.current.rotation.z = -aim
    tube.current.position.y = -14*kick
    parts.metal.emissive.set('#ff852d').multiplyScalar(recoil**4)
    const guard = body.current
    guard.position.set(-71+aim*5,10-42*Math.sin(aim)-5*kick,3)
    guard.rotation.set(0,-.78-.45*aim,aim*.84-.1+.16*kick,'ZYX')
    guard.updateMatrix()
  },-1)

  return <>
    <mesh geometry={parts.base} material={parts.enamel} rotation-x={.3} />
    <group ref={pivot}>
      <mesh ref={tube} geometry={parts.barrel} material={parts.metal} />
      <mesh geometry={parts.wheel} material={parts.enamel} />
      <mesh ref={body} geometry={parts.knight} material={parts.enamel} scale={1.14} />
      <Arm side={-1} body={body} />
      <Arm side={1} body={body} />
    </group>
  </>
}
