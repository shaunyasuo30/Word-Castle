import { paintedMaterial } from './lighting'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { Group, Mesh, Vector3 } from 'three'
import type { ActorFrame } from './Actors'
import { boots, cloak, plume, carriage, dais, knight, royalCannon } from './characters'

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

export default function Cannon({frame,night}: {frame: RefObject<ActorFrame>; night:boolean}) {
  const pivot = useRef<Group>(null)
  const tube = useRef<Mesh>(null)
  const body = useRef<Mesh>(null)
  const cape = useRef<Mesh>(null)
  const crest = useRef<Mesh>(null)
  const parts = useMemo(() => ({
    base: dais(), wheel: carriage(), barrel: royalCannon(), knight: knight(), feet: boots(), cape: cloak(), crest: plume(),
  }),[])
  const enamel = useMemo(()=>paintedMaterial(night),[night])
  const metal = useMemo(()=>paintedMaterial(night),[night])
  useEffect(()=>()=>{enamel.dispose(); metal.dispose()},[enamel,metal])
  useEffect(() => () => Object.values(parts).forEach(p => p.dispose()),[parts])
  useFrame(() => {
    if (!pivot.current || !tube.current || !body.current) return
    const {aim,recoil,time} = frame.current
    const kick = Math.min(1,(1-recoil)*5) * (1-(1-recoil)**2)
    pivot.current.rotation.z = -aim
    tube.current.position.y = -14*kick
    metal.emissive.set('#ff852d').multiplyScalar(recoil**4)
    const guard = body.current
    // Cancel the carriage rotation at the hips. Boots stay planted on the centre slab.
    const x=-68+aim*4-3*kick, y=10-3*kick+.7*Math.sin(time*3)
    guard.position.set(x*Math.cos(aim)-y*Math.sin(aim),x*Math.sin(aim)+y*Math.cos(aim),3)
    guard.rotation.set(0,-.78-.29*aim,aim-.095+.12*kick,'ZYX')
    guard.updateMatrix()
    if (cape.current) cape.current.rotation.set(-.12-.09*Math.sin(time*4)-.22*kick,.1*Math.sin(time*3),-.08+.1*Math.sin(time*3.4))
    if (crest.current) crest.current.rotation.z=.1*Math.sin(time*5)-.31*kick
  },-1)

  return <>
    <mesh position={[-34,-34,-38]} renderOrder={-1}>
      <planeGeometry args={[232,52]}/>
      <shaderMaterial transparent depthWrite={false}
        vertexShader={`varying vec2 p;
          void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`varying vec2 p;
          void main(){
            vec2 base=(p-vec2(.64,.42))*vec2(3.9,4.5);
            vec2 feet=(p-vec2(.31,.61))*vec2(6.4,4.8);
            float shade=.64*exp(-dot(base,base))+.55*exp(-dot(feet,feet));
            gl_FragColor=vec4(.045,.023,.083,shade);
            #include <colorspace_fragment>
          }`}/>
    </mesh>
    <mesh geometry={parts.base} material={enamel} rotation-x={.3} />
    <mesh geometry={parts.feet} material={enamel} position={[-68,10,3]} rotation-y={-.78} scale={1.14} />
    <group ref={pivot}>
      <mesh ref={tube} geometry={parts.barrel} material={metal} />
      <mesh geometry={parts.wheel} material={enamel} />
      <mesh ref={body} geometry={parts.knight} material={enamel} scale={1.14}>
        <mesh ref={cape} position={[0,4,15]} geometry={parts.cape} material={enamel} />
        <mesh ref={crest} position={[0,34,1]} geometry={parts.crest} material={enamel} />
      </mesh>
      <Arm side={-1} body={body} />
      <Arm side={1} body={body} />
    </group>
  </>
}
