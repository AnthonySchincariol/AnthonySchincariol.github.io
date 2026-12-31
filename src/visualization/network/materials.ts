import { Color, ShaderMaterial, Vector3 } from 'three'
import { view } from '../config'

export function palette() {
  return {
    cyan: { value: new Color(view.signal) },
    silver: { value: new Color(view.silver) },
  }
}

// Synaptic Glass. A quad spans the sphere's tangent cone. Its local coordinates
// follow the eye, so even off-axis silhouettes have the correct perspective.
export function glassMaterial() {
  return new ShaderMaterial({
    transparent: true,
    uniforms: {
      key: { value: new Vector3(...view.keyLight).normalize() },
      ...palette(),
    },
    vertexShader: `
      attribute vec3 power;
      varying vec3 state, lens;
      varying vec2 light;
      uniform vec3 key;
      void main(){
        vec3 centre = (modelViewMatrix * instanceMatrix[3]).xyz;
        float radius = instanceMatrix[0].x;
        float d = length(centre);
        vec3 axis = centre / d;
        vec3 right = normalize(cross(axis, vec3(0.,1.,0.)));
        vec3 up = cross(right, axis);
        light = vec2(dot(key,right), dot(key,up));
        float slope = radius * inversesqrt(max(.00001, d*d-radius*radius));
        lens = vec3(position.xy * 1.08, slope);
        vec3 corner = centre + d*slope*(right*lens.x + up*lens.y);
        // Keep depth behind the enclosed strands, in front of more distant nodes.
        gl_Position = projectionMatrix * vec4(corner*(1.+radius/d),1.);
        if(centre.z >= radius) gl_Position = vec4(2.,2.,2.,1.);
        state = power;
      }
    `,
    fragmentShader: `
      uniform vec3 cyan, silver;
      varying vec3 state, lens;
      varying vec2 light;
      void main(){
        float k2 = lens.z*lens.z;
        vec2 p = lens.xy*sqrt((1.+k2)/(1.+k2*dot(lens.xy,lens.xy)));
        float r2 = dot(p,p);
        float r = sqrt(r2);
        float px = max(length(dFdx(p)),length(dFdy(p)));
        if(r > 1.+.5*px) discard;
        float cover = 1.-smoothstep(1.-.5*px,1.+.5*px,r);
        float facing = sqrt(max(0.,1.-r2));
        float rim = 1.-facing;
        float energy = min(1.,abs(state.x));
        vec3 tint = state.x < 0. ? silver : cyan;
        float focus = state.y*.32 + state.z*.8;

        // Soft reflected panels wrap over the crown and curl down the sides.
        // A narrow grazing reflection stays legible at thumbnail size.
        vec2 q = p - .1*light*facing;
        float crown = smoothstep(.62,.91,q.y+.18*q.x*q.x);
        float side = smoothstep(.64,.96,abs(q.x))*(1.-smoothstep(.29,.54,q.y));
        float bounce = smoothstep(.65,1.,-p.y+.17*q.x*q.x);
        float softbox = (.62*crown + .12*side + .21*bounce)
          * smoothstep(.19,.29,facing) * (1.-smoothstep(.29,.79,facing));
        float gloss = facing - .28 - .17*q.x*light.x;
        float flash = exp(-190.*gloss*gloss);
        float stripe = facing - .41 + .16*q.y;
        float sheen = softbox + (.55*crown+.06*side+.36*bounce)*flash
          + side*.17*exp(-61.*stripe*stripe);
        float edge = rim*rim*rim;
        vec3 glass = vec3(.008,.017,.033) + vec3(.033,.051,.07)*rim;
        glass += silver*(sheen + edge*(.38+.15*dot(p,light)));
        glass += tint*(energy*(.024+.16*edge) + focus*(.057+1.1*rim*rim));
        float alpha = .64 + .25*rim + .65*sheen + .1*energy + .12*focus;

        // A small translucent nucleus, with a localized pool of transmitted light.
        float coreRadius = .135 + .055*smoothstep(.035,.12,px);
        float core = 1.-smoothstep(coreRadius-.55*px,coreRadius+.55*px,r);
        float halo = exp(-8.*r2);
        glass += tint*(.078+.39*energy)*halo;
        vec2 spot = (p-.095*light)/coreRadius;
        float glint = max(0.,1.-9.*dot(spot,spot));
        vec3 nucleus = tint*(.135+.26*energy) + silver*(.04+.52*glint);
        nucleus += (tint+vec3(.38))*(.76+1.45*energy)*exp(-r2/(.00061+px*px));
        nucleus += silver*.59*smoothstep(.077,.15,r);
        glass = mix(glass,nucleus,core*.92);
        alpha = mix(alpha,.94,core);
        gl_FragColor = vec4(glass,cover*min(1.,alpha));
        #include <colorspace_fragment>
      }
    `,
  })
}

export function wireMaterial() {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      time: { value: 0 },
      ...palette(),
    },
    vertexShader: `
      attribute vec3 signal;
      varying vec3 data;
      varying float depth;
      void main(){
        data=signal;
        vec4 p=modelViewMatrix*vec4(position,1.);
        depth=-p.z;
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader: `
      uniform float time;
      uniform vec3 silver,cyan;
      varying vec3 data;
      varying float depth;
      void main(){
        float strength=abs(data.y);
        float pulse=data.z<0.?0.:pow(max(0.,cos(6.283*(data.x*.82+data.z-time*.7))),28.);
        float alpha=(.019+strength*(.215+.62*pulse))*smoothstep(.6,3.,depth);
        vec3 tint=data.y<0.?silver:cyan;
        gl_FragColor=vec4(tint,alpha);
        #include <colorspace_fragment>
      }
    `,
  })
}
