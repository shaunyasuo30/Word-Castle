import { lightRig } from './lighting'
import { useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color } from 'three'

export default function Atmosphere({ day,winter }: { day:boolean; winter:boolean }) {
  const rig = day ? lightRig.day : lightRig.night
  const aspect = useThree(state => state.size.width / state.size.height)
  const uniforms = useMemo(() => ({
    time: { value: 0 },
    frozen: { value:winter },
    shallows: { value: new Color(winter ? (day?'#99e2f5':'#275789') : rig.shallows) },
    deep: { value: new Color(winter ? (day?'#5caedf':'#183566') : rig.deep) },
    sparkle: { value: new Color(rig.sparkle) },
  }), [rig,winter,day])
  useFrame(({ clock }) => { uniforms.time.value = clock.elapsedTime })
  return <>
    <mesh frustumCulled={false} renderOrder={-10}>
      <planeGeometry args={[2,2]} />
      <shaderMaterial depthWrite={false} depthTest={false}
        uniforms={{ frozen:{value:winter}, daylight: { value: day }, ratio: { value: aspect } }}
        vertexShader={`varying vec2 vUv;
          uniform float ratio;
          void main(){
            vUv = vec2(.5+(uv.x-.5)*min(1.,ratio/3.),uv.y);
            gl_Position=vec4(position.xy,1.,1.);
          }`}
        fragmentShader={`uniform bool daylight, frozen;
          varying vec2 vUv;
          void main(){
            vec2 p = vec2(vUv.x*3.,1.-vUv.y);
            vec3 top = daylight ? vec3(.018,.135,.46) : vec3(.002,.005,.035);
            vec3 mid = daylight ? vec3(.15,.60,.92) : vec3(.02,.037,.26);
            vec3 horizon = daylight ? vec3(1.,.81,.52) : vec3(.41,.16,.37);
            if(frozen) {
              mid=daylight ? vec3(.19,.64,.98) : vec3(.013,.081,.25);
              horizon=daylight ? vec3(.93,.99,1.) : vec3(.065,.41,.51);
            }
            vec3 sky = mix(top,mid,smoothstep(0.,.29,p.y));
            sky = mix(sky,horizon,smoothstep(.20,.54,p.y));
            if (!daylight) {
              float arc = .08+.063*sin(p.x*6.)+.037*sin(p.x*12.);
              float curtain = exp(-abs(p.y-arc)*14.)*(.56+.38*cos(p.x*23.)+.06*sin(p.x*973.));
              sky += vec3(.013,.16,.17)*curtain;
            }
            float d = distance(p,vec2(1.85,.144));
            sky += (daylight ? vec3(.9,.6,.22) : vec3(.28,.35,.5))*exp(-d*10.);
            float radius = daylight ? .054 : .067;
            float ring = exp(-abs(d-radius*1.29)*145.);
            sky += vec3(.09,.073,.045)*ring;
            if (daylight && d > radius-.002 && d < .55) {
              vec2 v = p-vec2(1.85,.144);
              float theta = atan(v.y,v.x);
              float rays = pow(.5+.5*sin(theta*23.+sin(theta*7.)*2.),5.);
              sky += vec3(.15,.094,.032)*rays*exp(-d*5.)*(1.-smoothstep(.38,.55,d));
            }
            sky = mix(vec3(1.,.95,.76),sky,smoothstep(radius-.002,radius+.002,d));
            if (p.y > .11 && p.y < .41) for(int i=0;i<10;i++){
              float k=float(i);
              vec2 c=vec2(.3+k*.28+.11*sin(k*33.),.26+.092*cos(k*4.4));
              vec2 q=(p-c)*vec2(6.+2.*sin(k),21.);
              if (abs(q.x)>1.5) continue;
              float cloud=min(length(q),min(length(q-vec2(-.74,.21))+.34,length(q-vec2(.64,.21))+.21));
              float a=(1.-smoothstep(.92,1.,cloud))*(1.-smoothstep(-1.,.04,q.y));
              sky=mix(sky,daylight ? vec3(1.,.98,.91) : vec3(.46,.28,.64),a*(daylight?.52:.16));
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
          uniform bool frozen;
          uniform float time;
          uniform vec3 deep,shallows,sparkle;
          void main(){
            float x=water.x,y=water.y;
            if(frozen) {
              // Warp and shear the ice seams so the river breaks into irregular floes.
              vec2 q=vec2(x*.82+y*.35,y*.51-x*.31);
              q+=.24*sin(q.yx*1.72)+.06*sin(q.yx*4.6);
              vec2 cell=floor(q), f=fract(q);
              float facet=fract(sin(dot(cell,vec2(51.1,17.9)))*43758.);
              float split=facet>.5 ? f.x-f.y : f.x+f.y-1.;
              float seam=min(abs(split),min(f.x,1.-f.x));
              vec3 ice=mix(deep,shallows,.32+.23*facet+.17*f.x+.1*step(0.,split));
              float glint=1.-smoothstep(.0,.014+fwidth(seam),seam);
              ice+=vec3(.09,.15,.19)*glint*(.28+.72*facet);
              gl_FragColor=vec4(ice,1.);
            } else {
            float wave=sin(40.*y+time*1.8+sin(x*3.+time))+sin(16.*y-time+x*1.7);
            float light=exp(-1.6*abs(x-2.35-.25*sin(y*8.+time)));
            vec3 base=mix(shallows,deep,smoothstep(-9.,4.,y+.18*wave));
            gl_FragColor=vec4(mix(base,sparkle,light*(.15+.46*smoothstep(1.,1.7,wave)))+.006*wave,1.);
            }
            #include <colorspace_fragment>
          }`} />
    </mesh>
  </>
}
