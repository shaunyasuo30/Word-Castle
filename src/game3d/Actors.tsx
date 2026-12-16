import { dragonEffects, paintedMaterial } from './lighting'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { Group, Mesh, PerspectiveCamera } from 'three'
import type { GameEngine } from '../game/GameEngine'
import { FIELD } from '../game/config'
import type { DragonPose } from '../game/dragonFlight'
import { dragonHead, dragonTail, dragonTorso, tintScales, wingFan, wingRoot } from './characters'
import { bendTail, bendWing, flightMotion } from './motion'
import Cannon from './Cannon'

export type ActorFrame = { time: number; pose: DragonPose; recoil: number; aim: number; engine?: GameEngine; reduced?: boolean; density?: number; mouth?: {x:number;y:number} }

// Camera-space placement keeps both actors registered to the centred gameplay layer.
function place(actor: Group, camera: PerspectiveCamera, x: number, y: number, depth: number, size: number) {
  const unit = 2 * depth * Math.tan(camera.fov * Math.PI / 360) / FIELD.height
  const scaleX = Math.min(1, camera.aspect * FIELD.height / FIELD.width)
  actor.position.set((x-FIELD.width/2)*unit*scaleX, (FIELD.height/2-y)*unit, -depth)
  camera.localToWorld(actor.position)
  actor.scale.setScalar(size*unit)
  actor.quaternion.copy(camera.quaternion)
}

export default function Actors({ frame, night }: { frame: RefObject<ActorFrame>; night:boolean }) {
  const dragon = useRef<Group>(null)
  const head = useRef<Group>(null)
  const face = useRef<Mesh>(null)
  const fans = useRef<(Mesh|null)[]>([])
  const jaw = useRef<Group>(null)
  const station = useRef<Group>(null)
  const wings = useRef<Group>(null)
  const parts = useMemo(() => ({
    crown: dragonHead(true), torn: wingFan(true),
    head: dragonHead(), body: dragonTorso(), arm: wingRoot(), fan: wingFan(), tail: dragonTail(),
  }), [])
  const flexWing = useMemo(()=>bendWing(parts.fan),[parts])
  const flexTorn = useMemo(()=>bendWing(parts.torn),[parts])
  const flexTail = useMemo(()=>bendTail(parts.tail),[parts])
  const effects = useMemo(dragonEffects,[])
  const skin = useMemo(()=>paintedMaterial(night,effects),[night,effects])
  useEffect(()=>()=>skin.dispose(),[skin])
  useEffect(() => () => Object.values(parts).forEach(p => p.dispose()), [parts])

  useFrame(({camera}) => {
    if (!(camera instanceof PerspectiveCamera) || !dragon.current || !station.current) return
    const { time, pose } = frame.current
    place(station.current,camera,FIELD.cannonX,FIELD.cannonY,3.2,1)
    const root = dragon.current
    root.visible = !!pose
    if (!pose || !wings.current || !head.current || !jaw.current) return
    const { size, x, y, progress, hit, defeat, retreat, tilt } = pose
    const motion = flightMotion(time,hit,defeat,retreat,progress,frame.current.reduced)
    const { bob, fold, attack, breath } = motion
    place(root,camera,x,y-bob*size,8.8-progress*3.6,size)
    root.rotateZ(tilt + .039*Math.sin(time*2))
    const attacking = frame.current.engine?.state === 'WALL_HIT'
    const facing = x < 500 ? 1 : -1
    const turn = facing*.32
    const target = attacking ? Math.sign(frame.current.engine!.attackColumn)*.48 : turn
    root.rotateY(turn+(target*.45-turn)*attack+.055*Math.sin(time*1.6))
    root.rotateX(.08-hit*.24+.35*fold-.09*breath+.12*attack)
    if (parts.head.userData.color !== pose.color) {
      for (const geometry of Object.values(parts)) tintScales(geometry,pose.color)
    }
    const reduced = frame.current.reduced
    effects.center.value.copy(root.position).applyMatrix4(camera.matrixWorldInverse)
    effects.radius.value = Math.max(.0001,root.scale.x)
    effects.strike.value = reduced ? 0 : hit*hit
    effects.heat.value = attacking ? attack : .55*breath
    effects.dissolve.value = reduced ? 0 : Math.max(0,(defeat-.38)/.62)
    jaw.current.visible = effects.dissolve.value < .55
    head.current.position.z = .56-.09*hit
    head.current.position.y = .132-bob*.65+.042*breath
    head.current.rotation.y = target*.55*attack
    head.current.rotation.x = -.8*bob+.18*hit+.11*attack-.13*breath
    jaw.current.rotation.x = motion.jaw+.045*Math.sin(time*3)
    if (attacking) {
      const mouth = jaw.current.localToWorld(jaw.current.position.clone().set(0,.04,.16)).project(camera)
      frame.current.mouth = { x:500+(mouth.x+camera.projectionMatrix.elements[8])*Math.max(500,310*camera.aspect), y:310-(mouth.y+camera.projectionMatrix.elements[9])*310 }
    }
    wings.current.children.forEach((wing,i) => {
      const side = i===0 ? -1 : 1
      wing.rotation.z = side*motion.shoulder
      wing.rotation.y = side*motion.sweep
    })
    if (face.current) face.current.geometry=pose.boss ? parts.crown : parts.head
    for (const fan of fans.current) if (fan) fan.geometry=pose.boss ? parts.torn : parts.fan
    effects.pulse.value=pose.boss ? (reduced ? .48 : .53+.38*Math.sin(time*3)) : 0
    if (pose.boss) flexTorn(motion)
    else flexWing(motion)
    flexTail(time,motion.phase,-facing)
  })

  return <>
    <group ref={station}>
      <Cannon frame={frame} night={night} />
    </group>
    <group ref={dragon} visible={false}>
      <mesh geometry={parts.body} material={skin} />
      <group ref={head} position={[0,.132,.56]}>
        <mesh ref={face} geometry={parts.head} material={skin} />
        <group ref={jaw} position={[0,-.22,.12]}>
          <mesh position={[0,-.045,.25]} scale={[.274,.08,.265]}>
            <icosahedronGeometry args={[1,1]} /><meshLambertMaterial color="#f4b859" />
          </mesh>
        </group>
      </group>
      <group ref={wings} position={[0,.082,-.14]}>
        {[-1,1].map(side => <group key={side} position-x={side*.27} scale-x={side}>
          <mesh geometry={parts.arm} material={skin} />
          <group position={[.78,.28,0]}>
            <mesh ref={mesh=>{fans.current[side===1?1:0]=mesh}} frustumCulled={false} geometry={parts.fan} material={skin} />
          </group>
        </group>)}
      </group>
      <mesh frustumCulled={false} position={[0,-.1,-.75]} geometry={parts.tail} material={skin} />
    </group>
  </>
}
