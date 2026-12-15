import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { DoubleSide, Group, Mesh, MeshLambertMaterial, PerspectiveCamera, type BufferGeometry } from 'three'
import type { GameEngine } from '../game/GameEngine'
import { FIELD } from '../game/config'
import type { DragonPose } from '../game/dragonFlight'
import { dragonHead, dragonTorso, tintScales, wingFan, wingRoot } from './characters'
import Cannon from './Cannon'

export type ActorFrame = { time: number; pose: DragonPose; recoil: number; aim: number; engine?: GameEngine; reduced?: boolean; mouth?: {x:number;y:number} }

// Camera-space placement keeps both actors registered to the centred gameplay layer.
function place(actor: Group, camera: PerspectiveCamera, x: number, y: number, depth: number, size: number) {
  const unit = 2 * depth * Math.tan(camera.fov * Math.PI / 360) / FIELD.height
  const scaleX = Math.min(1, camera.aspect * FIELD.height / FIELD.width)
  actor.position.set((x-FIELD.width/2)*unit*scaleX, (FIELD.height/2-y)*unit, -depth)
  camera.localToWorld(actor.position)
  actor.scale.setScalar(size*unit)
  actor.quaternion.copy(camera.quaternion)
}

export default function Actors({ frame }: { frame: RefObject<ActorFrame> }) {
  const dragon = useRef<Group>(null)
  const head = useRef<Group>(null)
  const jaw = useRef<Group>(null)
  const station = useRef<Group>(null)
  const tail = useRef<Group>(null)
  const wings = useRef<Group>(null)
  const parts = useMemo(() => ({
    head: dragonHead(), body: dragonTorso(), arm: wingRoot(), fan: wingFan(),
    skin: new MeshLambertMaterial({ vertexColors: true, flatShading: true, side: DoubleSide }),
  }), [])
  useEffect(() => () => Object.values(parts).forEach(p => p.dispose()), [parts])

  useFrame(({camera}) => {
    if (!(camera instanceof PerspectiveCamera) || !dragon.current || !station.current) return
    const { time, pose } = frame.current
    place(station.current,camera,FIELD.cannonX,FIELD.cannonY,3.2,1)
    const root = dragon.current
    root.visible = !!pose
    if (!pose || !wings.current || !head.current || !jaw.current || !tail.current) return
    const { size, x, y, progress, hit, defeat, retreat, tilt } = pose
    const phase = time * 5.45 + .22 * Math.sin(time * 2.1)
    const beat = phase + .31 * Math.sin(phase)
    const fold = Math.min(1,defeat*2)
    const bob = time === 0 ? 0 : .066 * Math.sin(beat - 1.35)
    place(root,camera,x,y - bob*size,8.8-progress*3.6,size)
    root.rotateZ(tilt + .042*Math.sin(time*2))
    const attacking = frame.current.engine?.state === 'WALL_HIT' && retreat < .5
    const turn = attacking ? Math.sign(frame.current.engine!.attackColumn)*.48 : x < 500 ? .32 : -.32
    root.rotateY(turn + .055*Math.sin(time*1.6))
    root.rotateX(.08 - hit*.24 + .35*fold)
    if (root.userData.tint !== pose.color) {
      root.traverse(node => {
        if (node instanceof Mesh && node.material === parts.skin)
          tintScales(node as Mesh<BufferGeometry, MeshLambertMaterial>, pose.color)
      })
      root.userData.tint = pose.color
    }
    parts.skin.emissive.set('#ffcf85').multiplyScalar(hit**2*1.5 + defeat**3*1.3)
    head.current.rotation.x = -.06*Math.sin(beat-.6) + .18*hit + .23*retreat
    jaw.current.rotation.x = .13 + .06*Math.sin(time*3) + .52*hit + (retreat>0 ? .44 : 0)
    if (attacking) {
      jaw.current.rotation.x = .68
      const mouth = jaw.current.localToWorld(jaw.current.position.clone().set(0,.04,.16)).project(camera)
      frame.current.mouth = { x:500+mouth.x*Math.max(500,310*camera.aspect), y:310-mouth.y*310 }
    }
    wings.current.children.forEach((wing,i) => {
      const stroke = beat + i*.06
      // Mirror the shoulder rotation around the body. The wrist inherits the mirror.
      const side = i === 0 ? -1 : 1
      wing.rotation.z = side * (.03 + .32*Math.sin(stroke) - .78*fold + hit*.12)
      wing.rotation.y = side * (.18 + .09*Math.cos(stroke))
      const wrist = wing.children[1]
      wrist.rotation.z = -.19 + .38*Math.sin(stroke-.85) - .52*fold
      wrist.rotation.y = .1 + .27*(1-Math.cos(stroke)) + .55*fold
    })
    tail.current.children.forEach((section,i) => {
      const t = i/8
      section.position.set(-t*(1.35+.28*Math.sin(time*3-t*4)), -.13-t*.67+t*.25*Math.sin(phase-t*3), -.75-t*.95)
    })
  })

  return <>
    <group ref={station}>
      <Cannon frame={frame} />
    </group>
    <group ref={dragon} visible={false}>
      <mesh geometry={parts.body} material={parts.skin} />
      <group ref={head} position={[0,.132,.56]}>
        <mesh geometry={parts.head} material={parts.skin} />
        <group ref={jaw} position={[0,-.22,.12]}>
          <mesh position={[0,-.045,.25]} scale={[.274,.08,.265]}>
            <icosahedronGeometry args={[1,1]} /><meshLambertMaterial color="#f4b859" />
          </mesh>
        </group>
      </group>
      <group ref={wings} position={[0,.082,-.14]}>
        {[-1,1].map(side => <group key={side} position-x={side*.27} scale-x={side}>
          <mesh geometry={parts.arm} material={parts.skin} />
          <group position={[.78,.28,0]}>
            <mesh geometry={parts.fan} material={parts.skin} />
          </group>
        </group>)}
      </group>
      <group ref={tail}>
        {Array.from({length:9},(_,i) => <mesh key={i} scale={.25-i*.012}>
          <icosahedronGeometry args={[1,0]} /><meshLambertMaterial color={i===8 ? '#ffbc45' : '#294868'} />
        </mesh>)}
      </group>
    </group>
  </>
}
