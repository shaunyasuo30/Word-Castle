import { Vector3, Color, DoubleSide, MeshLambertMaterial } from 'three'

export const lightRig = {
  day: {
    sky:'#fff9ec', ground:'#afa2c8', fill:1.69, key:'#fff0ca', power:2.08,
    edge:'#ffe6a8', back:1.35, mist:'#ffebd4', near:9.8, far:35,
    stone:'#f5d7b4', cap:'#ffeac6', seam:'#856655',
    shallows:'#329fa7', deep:'#8fcede', sparkle:'#ffefc2',
  },
  night: {
    sky:'#d5e6ff', ground:'#a18dbb', fill:1.22, key:'#b4cfff', power:1.49,
    edge:'#91f3ff', back:1.96, mist:'#9687cc', near:10.4, far:36,
    stone:'#7479a4', cap:'#c5bddc', seam:'#373457',
    shallows:'#163266', deep:'#7768ac', sparkle:'#9fe0ff',
  },
}

// Vertex finish data lets metal, scales and inlays share a draw call.
export function dragonEffects() {
  return { pulse:{value:0}, center: {value:new Vector3()}, radius: {value:1}, strike: {value:0}, dissolve: {value:0}, heat: {value:0} }
}

const dragonLight = `
  vec3 p = (-vViewPosition-center)/radius;
  if (pulse>0. && diffuseColor.b>diffuseColor.r && diffuseColor.r>.09) {
    float ridge=smoothstep(.15,.95,1.-abs(dot(normal,eyeDir)));
    outgoingLight+=vec3(.42,.07,.88)*pulse*(.14+.86*ridge);
  }
  float hot = max(0.,1.-length((p.xy-vec2(0.,-.15))*vec2(1.8,2.6)));
  outgoingLight += vec3(1.8,.64,.06)*strike*hot;
  outgoingLight += vec3(1.4,.23,.018)*heat*hot*hot;
  if (dissolve > 0.) {
    float ripple = sin(13.*p.x + 4.*sin(p.y*7.)) * cos(15.*p.z + 8.*p.y);
    float noise = .5 + .31*ripple + .19*sin(dot(p,vec3(17.,32.,22.)));
    float edgeDist = .32*noise + .68*clamp(.92-abs(p.x)*.46+p.y*.31,0.,1.) - dissolve;
    if (edgeDist < 0.) discard;
    outgoingLight += vec3(2.,.87,.13)*(1.-smoothstep(.0,.095,edgeDist));
  }
`

export function paintedMaterial(night:boolean, effects?:ReturnType<typeof dragonEffects>) {
  const rig = night ? lightRig.night : lightRig.day
  const material = new MeshLambertMaterial({vertexColors:true,flatShading:true,side:DoubleSide})
  material.customProgramCacheKey = () => effects ? 'dragon' : 'painted'
  material.onBeforeCompile = shader => {
    if (effects) {
      Object.assign(shader.uniforms,effects)
      shader.fragmentShader = 'uniform vec3 center; uniform float radius, strike, dissolve, heat, pulse;\n'+shader.fragmentShader
    }
    shader.uniforms.edgeLight = {value:new Color(rig.edge)}
    shader.vertexShader = 'attribute vec3 finishData; varying vec3 vFinish;\n'+
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFinish = finishData;')
    shader.fragmentShader = 'varying vec3 vFinish; uniform vec3 edgeLight;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 eyeDir = normalize(vViewPosition);
        vec3 halfDir = normalize(eyeDir + normalize(vec3(.64,.72,.38)));
        float edge = pow(1.0 - clamp(dot(normal,eyeDir),0.,1.), 3.);
        float gleam = pow(max(0.,dot(normal,halfDir)),mix(84.,7.,vFinish.x));
        float rim = smoothstep(-.5,.85,dot(normal,vec3(.68,.73,0.))) * edge;
        outgoingLight += mix(vec3(1.),diffuseColor.rgb,.58) * gleam * (1.-vFinish.x)*.82;
        outgoingLight += edgeLight * rim * .53;
        outgoingLight += diffuseColor.rgb * (vFinish.y + vFinish.z*.26);
        ${effects ? dragonLight : ''}\n        #include <opaque_fragment>`)
  }
  return material
}
