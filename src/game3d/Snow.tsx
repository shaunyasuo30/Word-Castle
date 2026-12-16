import { useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import type { BufferGeometry } from 'three'
import type { ActorFrame } from './Actors'

// One point cloud between the distant peaks and the battlements, behind the letters.
export default function Snow({frame}:{frame:RefObject<ActorFrame>}) {
  const geometry=useRef<BufferGeometry>(null)
  const seeds=useMemo(()=>Float32Array.from({length:540*3},(_,i)=>
    ((i*7919+i*i*23)%104729)/104729),[])
  const uniforms=useMemo(()=>({time:{value:0}}),[])
  useFrame(()=>{
    const {time,reduced,density=1}=frame.current
    uniforms.time.value=reduced ? 0 : time
    geometry.current?.setDrawRange(0,Math.round(540*density))
  })
  return <points frustumCulled={false}>
    <bufferGeometry ref={geometry}>
      <bufferAttribute attach="attributes-position" args={[seeds,3]}/>
    </bufferGeometry>
    <shaderMaterial transparent depthWrite={false} uniforms={uniforms}
      vertexShader={`
        uniform float time;
        varying float brightness;
        void main(){
          float z=position.z;
          float x=fract(position.x+time*.012+.018*sin(time*.7+position.y*63.));
          float y=fract(position.y-time*(.045+.059*z));
          float depth=18.-10.8*z;
          vec4 p=projectionMatrix*vec4(0.,0.,-depth,1.);
          p.xy=(vec2(x,y)*2.16-1.08)*p.w;
          gl_Position=p;
          gl_PointSize=1.5+3.7*z*z;
          brightness=(.46+.46*z)*smoothstep(.02,.18,y);
        }`}
      fragmentShader={`
        varying float brightness;
        void main(){
          float r=length(gl_PointCoord-.5);
          gl_FragColor=vec4(.89,.97,1.,brightness*(1.-smoothstep(.16,.5,r)));
        }`}/>
  </points>
}
