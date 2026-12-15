import { useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color } from 'three'

export default function Atmosphere({ day }: { day: boolean }) {
  const aspect = useThree(state => state.size.width / state.size.height)
  const uniforms = useMemo(() => ({
    time: { value: 0 },
    shallows: { value: new Color(day ? '#42bebd' : '#1c3578') },
    deep: { value: new Color(day ? '#8cdce7' : '#987ac6') },
    sparkle: { value: new Color(day ? '#fffce0' : '#ffe6bd') },
  }), [day])
  useFrame(({ clock }) => { uniforms.time.value = clock.elapsedTime })
  return <>
    <mesh frustumCulled={false} renderOrder={-10}>
      <planeGeometry args={[2,2]} />
      <shaderMaterial depthWrite={false} depthTest={false}
        uniforms={{ daylight: { value: day }, ratio: { value: aspect } }}
        vertexShader={`varying vec2 vUv;
          uniform float ratio;
          void main(){
            vUv = vec2(.5+(uv.x-.5)*min(1.,ratio/3.),uv.y);
            gl_Position=vec4(position.xy,1.,1.);
          }`}
        fragmentShader={`uniform bool daylight;
          varying vec2 vUv;
          void main(){
            vec2 p = vec2(vUv.x*3.,1.-vUv.y);
            vec3 top = daylight ? vec3(.022,.185,.60) : vec3(.002,.005,.035);
            vec3 mid = daylight ? vec3(.12,.57,.88) : vec3(.02,.037,.26);
            vec3 horizon = daylight ? vec3(1.,.81,.52) : vec3(.49,.16,.44);
            vec3 sky = mix(top,mid,smoothstep(0.,.29,p.y));
            sky = mix(sky,horizon,smoothstep(.20,.54,p.y));
            if (!daylight) {
              float arc = .08+.063*sin(p.x*6.)+.037*sin(p.x*12.);
              float curtain = exp(-abs(p.y-arc)*20.)*(.56+.38*cos(p.x*23.)+.06*sin(p.x*973.));
              sky += vec3(.02,.22,.19)*curtain;
            }
            float d = distance(p,vec2(1.85,.144));
            sky += (daylight ? vec3(.9,.6,.22) : vec3(.28,.35,.5))*exp(-d*10.);
            float radius = daylight ? .054 : .067;
            sky = mix(vec3(1.,.95,.76),sky,smoothstep(radius-.002,radius+.002,d));
            for(int i=0;i<10;i++){
              float k=float(i);
              vec2 c=vec2(.3+k*.28+.11*sin(k*33.),.26+.092*cos(k*4.4));
              vec2 q=(p-c)*vec2(6.+2.*sin(k),21.);
              float cloud=length(q)+.17*sin(12.*q.x+k)+.07*cos(23.*q.x);
              float a=(1.-smoothstep(.92,1.,cloud))*(1.-smoothstep(-1.,.04,q.y));
              sky=mix(sky,daylight ? vec3(1.,.98,.91) : vec3(.46,.28,.64),a*(daylight?.64:.23));
            }
            gl_FragColor=vec4(sky,1.);
            #include <colorspace_fragment>
          }`} />
    </mesh>
    <mesh position={[0,-1.1,-7]} rotation-x={-Math.PI/2}>
      <planeGeometry args={[56,32]} />
      <shaderMaterial uniforms={uniforms}
        vertexShader={`varying vec2 water;
          void main(){
            water=position.xy;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          }`}
        fragmentShader={`varying vec2 water;
          uniform float time;
          uniform vec3 deep,shallows,sparkle;
          void main(){
            float x=water.x,y=water.y;
            float wave=sin(40.*y+time*1.8+sin(x*3.+time))+sin(16.*y-time+x*1.7);
            float light=exp(-1.8*abs(x-.94-.24*sin(y*8.+time)));
            vec3 base=mix(shallows,deep,smoothstep(-9.,4.,y+.18*wave));
            gl_FragColor=vec4(mix(base,sparkle,light*(.21+.8*smoothstep(.85,1.7,wave)))+.011*wave,1.);
            #include <colorspace_fragment>
          }`} />
    </mesh>
  </>
}
