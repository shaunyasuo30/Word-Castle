import { BATTLEMENTS } from '../game/config'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, NoToneMapping, WebGLRenderTarget, type Group } from 'three'
import type { SceneProps } from '../components/SceneViewport'
import RoyalCastle from './RoyalCastle'
import Actors, { type ActorFrame } from './Actors'
import type { DrawScene } from '../game/sessionLoop'
import Battle from './Battle'

function Starlight() {
  const positions = useMemo(() => {
    const stars = []
    for (let i = 1; i <= 180; i++) {
      stars.push(23 * Math.sin(i * 751), 3.3 + 7.2 * ((i * .618034) % 1), -13)
    }
    return new Float32Array(stars)
  }, [])
  return <points>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[positions, 3]} />
    </bufferGeometry>
    <shaderMaterial transparent depthWrite={false} blending={AdditiveBlending}
      vertexShader={`
        void main() {
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          gl_PointSize = 3. + 6. * fract(position.x * 37.);
        }
      `}
      fragmentShader={`
        void main() {
          float r = length(gl_PointCoord - .5);
          float a = exp(-r*r*22.) * .35 + exp(-r*r*130.);
          gl_FragColor = vec4(.94, .88, 1., a);
        }
      `} />
  </points>
}

function Firelight({ side, night }: { side: number; night: boolean }) {
  const uniforms = useMemo(() => ({time:{value:0}, strength:{value:night ? 1 : .6}}), [night])
  useFrame(({ clock }) => { uniforms.time.value = clock.elapsedTime + side*3 })
  return <mesh position={[0,.76,.16]}>
    <planeGeometry args={[1.65,1.65]} />
    <shaderMaterial uniforms={uniforms} blending={AdditiveBlending} transparent depthWrite={false}
      vertexShader={`varying vec2 vUv;
        void main(){
          vUv=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`}
      fragmentShader={`varying vec2 vUv;
        uniform float time, strength;
        void main() {
          vec2 p = vUv-vec2(.5,.39);
          float pulse=.93+.06*sin(time*11.)+.08*cos(time*8.);
          float light=exp(-21.*dot(p,p))*.56*pulse;
          for (int i=1;i<=7;i++) {
            float id=float(i);
            float phase=fract(time*(.6+.03*id)+id*.39);
            vec2 mote=vec2(.11*sin(id*12.+time*2.)*(phase+.3),phase*.58);
            light+=exp(-11000.*dot(p-mote,p-mote))*(1.-phase)*2.;
          }
          gl_FragColor=vec4(vec3(1.,.46,.11)*strength*light,1.);
        }`} />
  </mesh>
}

function Scene({ theme, connect, onFailure }: SceneProps) {
  const { gl, advance, size, scene, camera } = useThree()
  const frame = useRef<ActorFrame>({time:0,pose:null,recoil:0,aim:0})
  const terrain = useRef<Group>(null)
  const actors = useRef<Group>(null)
  const cache = useRef<WebGLRenderTarget | null>(null)
  const dirty = useRef(true)
  const damage = useRef<Group>(null)


  useLayoutEffect(() => {
    const canvas = gl.domElement
    canvas.addEventListener('webglcontextlost', onFailure)
    const draw: DrawScene = ({ time, pose, engine, reduced, cacheBackground }) => {
      const { aimAngle: aim } = engine
      frame.current = { time, pose, recoil: reduced ? 0 : engine.recoil/.16, aim, engine, reduced }
      damage.current?.children.forEach((item, i) => {
        const broken = engine.breaches.includes(BATTLEMENTS[i])
        item.children[0].visible = !broken
        item.children[1].visible = broken
      })
      const kick = reduced ? 0 : engine.shake ** 2
      canvas.style.transform = kick ? `translate(${22*kick*Math.sin(time*96)}px,${16*kick*Math.cos(time*73)}px) scale(${1+.07*kick})` : ''
      if (terrain.current && actors.current) {
        if (cacheBackground && (dirty.current || !cache.current)) {
          const {width, height} = canvas
          cache.current ??= new WebGLRenderTarget(width, height)
          cache.current.setSize(width, height)
          terrain.current.visible = true
          actors.current.visible = false
          scene.background = null
          gl.setRenderTarget(cache.current)
          gl.render(scene, camera)
          gl.setRenderTarget(null)
          dirty.current = false
        }
        scene.background = cacheBackground && cache.current ? cache.current.texture : null
        terrain.current.visible = !cacheBackground
        actors.current.visible = true
      }
      advance(time, false)
    }
    advance(0, false)
    connect(draw)
    return () => {
      canvas.removeEventListener('webglcontextlost', onFailure)
      scene.background = null
      cache.current?.dispose()
      cache.current = null
      connect(null)
    }
  }, [gl, advance, connect, onFailure, camera, scene])

  useLayoutEffect(() => {
    dirty.current = true
    scene.background = null
    if (terrain.current) terrain.current.visible = true
    advance(frame.current.time, false)
  }, [advance, scene, size, theme])

  return <>
    <group ref={terrain}>
    <RoyalCastle day={theme === 'day'} />
    {theme === 'night' && <Starlight />}
    {[-1, 1].map(side => <group key={side} position={[side * 3.4, 1, 5]}>
      <Firelight side={side} night={theme === 'night'} />
      <mesh position-y={.17}><cylinderGeometry args={[.055, .09, .36, 8]} /><meshLambertMaterial color="#3d2a43" /></mesh>
      <mesh position-y={.35}><cylinderGeometry args={[.2, .1, .19, 8]} /><meshLambertMaterial color="#d79542" /></mesh>
      <mesh position-y={.56} scale={[.13, .25, .13]}><octahedronGeometry /><meshBasicMaterial color="#ff9f40" /></mesh>
      <mesh position={[0,.52,.07]} scale={[.08, .17, .08]}><octahedronGeometry /><meshBasicMaterial color="#fff2ac" /></mesh>
      {theme === 'night' && <pointLight position={[0,.6,.48]} color="#ff9742" intensity={6} distance={3.6} />}
    </group>)}
    </group>
    <hemisphereLight args={[theme === 'day' ? '#fff8e0' : '#d9dcff', '#bc91b3', theme === 'day' ? 1.85 : 1.22]} />
    <directionalLight position={[-7,9,4]} intensity={theme === 'day' ? 2 : 1.25} color={theme === 'day' ? '#fff1cf' : '#f0cbff'} />
    <group ref={actors}>
    <group ref={damage}>
      {BATTLEMENTS.map(i => <group key={i} position={[i*.85,0,5]}>
        <group>
          <mesh position={[i*.05,.21,0]}><boxGeometry args={[.885,.37,.85]}/><meshLambertMaterial color={theme==='day'?'#ffe1bb':'#656895'}/></mesh>
          <mesh position={[i*.05,.47,0]}><boxGeometry args={[.9,.15,1]}/><meshLambertMaterial color={theme==='day'?'#fff1cb':'#c3b7d8'}/></mesh>
          <mesh position-y={.73}><boxGeometry args={[.49,.39,.78]} /><meshLambertMaterial color={theme==='day'?'#ffe1bb':'#656895'} /></mesh>
          <mesh position-y={.94}><boxGeometry args={[.54,.08,.84]} /><meshLambertMaterial color={theme==='day'?'#fff1cb':'#c3b7d8'} /></mesh>
        </group>
        <group visible={false}>
          {[-1,0,1].map(k => <mesh key={k} position={[k*.26+i*.05,.07,k*.12]} scale={[.23,k===1?.28:.14,.32]} rotation-z={k*.42}>
            <icosahedronGeometry args={[1,0]}/><meshLambertMaterial color={k===0?'#36283b':'#76616b'} flatShading />
          </mesh>)}
          <mesh position={[i*.05,.025,0]}><boxGeometry args={[.87,.05,.8]}/><meshLambertMaterial color="#563944"/></mesh>
          <mesh position={[.16,.17,.29]} rotation-z={.48}><boxGeometry args={[.37,.14,.3]}/><meshLambertMaterial color="#ad7562"/></mesh>
        </group>
      </group>)}
    </group>
    <Actors frame={frame} />
    <Battle frame={frame} />
    </group>
  </>
}

export default function GameScene(props: SceneProps) {
  return <Canvas frameloop="never" dpr={[1, 1.5]}
    camera={{ position: [0, 4, 12], rotation: [-Math.atan(1 / 6), 0, 0], fov: 45, near: .1, far: 60 }}
    gl={{ alpha: true, antialias: true, toneMapping: NoToneMapping }}
    fallback="Thiết bị không hỗ trợ Canvas">
    <Scene {...props} />
  </Canvas>
}
