import { Color, ShaderMaterial, Vector3 } from 'three'
import { view } from '../config'

// One instanced pass for the glass shell, internal collar and light source.
// Only the visual power is scaled. The actor's signed values stay untouched.
export function housing() {
  return new ShaderMaterial({
    transparent: true,
    uniforms: {
      key: { value: new Vector3(...view.keyLight).normalize() },
      cyan: { value: new Color(view.signal) },
      silver: { value: new Color(view.silver) },
    },
    vertexShader: `
      attribute vec2 power;
      varying vec3 n, eye;
      varying float energy, emphasis;
      void main(){
        vec4 p = modelViewMatrix * instanceMatrix * vec4(position,1.);
        n = normalMatrix * normal;
        eye = -p.xyz;
        energy = power.x;
        emphasis = power.y;
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: `
      uniform vec3 key, cyan, silver;
      varying vec3 n, eye;
      varying float energy, emphasis;

      // Keep hairlines narrow as the camera pulls back.
      float band(float d, float radius, float width, float aa) {
        float halfWidth = max(width, .5*aa);
        return (1.-smoothstep(halfWidth-.5*aa, halfWidth+.5*aa, abs(d-radius)))
          * width/halfWidth;
      }

      void main(){
        vec3 N = normalize(n), V = normalize(eye);
        float facing = clamp(dot(N,V),0.,1.);
        float rim = pow(1.-facing,3.);
        float light = max(0.,dot(N,key));
        float power = max(abs(energy), emphasis);
        vec3 tint = energy < 0. ? silver : cyan;

        // Trace the eye ray through smoked glass to a concentric metal carrier.
        // Work in units of the outer radius, so the optics scale with the neuron.
        const float ior = 1.44;
        const float radius = .55;
        vec3 ray = refract(-V, N, 1./ior);
        vec3 offset = cross(N,ray);
        float impact = length(offset);
        float r = impact*ior;
        // Measure a pixel before taking the radial distance to keep small cores round.
        float aa = clamp(ior*max(length(dFdx(offset)), length(dFdy(offset))), .002, .22);
        float detail = 1.-smoothstep(.035,.12,aa);
        float depth = -dot(N,ray)-sqrt(max(0.,radius*radius-impact*impact));
        vec3 carrier = normalize(N+depth*ray);
        vec3 local = carrier*mat3(viewMatrix);
        vec3 axis = normalize(vec3(.36,.14,1.));
        float latitude = abs(dot(local,axis));
        float edge = clamp(fwidth(latitude),.002,.24);
        float collar = (1.-smoothstep(.24-edge,.24+edge,latitude))
          * (1.-smoothstep(.78-aa,.78+aa,r)) * smoothstep(.19,.36,r);

        // Matte graphite with polished bevels, a recessed channel and graduations.
        float diffuse = max(0.,dot(carrier,key));
        vec3 metal = vec3(.009,.013,.018) + vec3(.052,.061,.073)*diffuse;
        metal += silver*.105*pow(max(0.,dot(carrier,normalize(key+V))),10.);
        metal *= 1.-.88*band(latitude,.135,.04,edge);
        metal += silver*(.16+.68*diffuse)*band(latitude,.205,.022,edge);
        float angle = atan(local.y,local.x);
        float ticks = smoothstep(.63,.94,cos(36.*angle));
        metal += silver*.42*ticks*band(latitude,.028,.037,edge)*detail;
        metal += tint*(.12+.7*power)*band(latitude,.135,.012,edge);

        // Recessed light well with a tiny emitter and light falling through the lens.
        vec3 glass = vec3(.004,.009,.015)+vec3(.014,.026,.037)*light;
        glass += tint*(.018+.17*power)*exp(-5.*r*r);
        glass += silver*(.04+.19*light)*band(r,.79,.009,aa);
        vec3 col = mix(glass,metal,collar);
        float socket = 1.-smoothstep(.29-aa,.29+aa,r);
        col = mix(col,vec3(.004,.008,.012),socket);
        col += silver*(.034+.28*light)*band(r,.28,.014,aa);
        col += tint*(.05+.85*power)*band(r,.21,.009,aa);
        col += tint*(.12+.92*power)*exp(-55.*r*r);
        float core = 1.-smoothstep(.052,.085+aa,r);
        col += (tint+vec3(.22)*power)*(.97+1.45*power)*core;

        // Reflected strip lighting, a grazing rim and a caustic opposite the key.
        vec3 reflection = reflect(-V,N);
        vec3 delta = reflection-key;
        float strip = exp(-dot(delta*delta,vec3(3.,136.,8.)));
        float glint = pow(max(0.,dot(reflection,key)),148.);
        float bounce = pow(max(0.,dot(N,normalize(vec3(.42,-.83,.37)))),7.);
        col += silver*(.42*strip+1.3*glint);
        col += vec3(.28,.52,.67)*bounce*band(r,.90,.024,aa);
        col += silver*rim*(.22+1.25*light);
        col += tint*power*(.23*rim+.12*band(r,.79,.018,aa));
        if(power>1.) col += tint*(power-1.)*band(r,.74,.019,aa);
        float alpha = clamp(.48+.32*light+rim+strip+socket+collar+power*.12+bounce,0.,1.);
        if(emphasis>1.5){
          float edgeLight = 1.-smoothstep(.32,.54,facing);
          col += cyan*edgeLight*1.55;
          alpha = 1.;
        }
        gl_FragColor = vec4(col,alpha);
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
      visibility: { value: 0 },
      silver: { value: new Color(view.silver) },
      cyan: { value: new Color(view.signal) },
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
      uniform float time, visibility;
      uniform vec3 silver,cyan;
      varying vec3 data;
      varying float depth;
      void main(){
        float strength=abs(data.y);
        float pulse=data.z<0.?0.:pow(max(0.,cos(6.283*(data.x*.82+data.z-time*.7))),28.);
        float alpha=(.019+strength*(.215+.62*pulse))*smoothstep(.6,3.,depth);
        ${
          import.meta.env.DEV
            ? `
        if (visibility > 0.) {
          // Strength already encodes |source × weight| relative to its layer.
          // Leave silent paths quiet and attenuate the far side of dense layers.
          float nearSide = 1.-smoothstep(8.,82.,depth);
          float gain = mix(.32,.87,nearSide)*smoothstep(.04,.54,strength);
          alpha *= 1.+visibility*gain;
          if (strength > 1.) alpha = min(alpha,.91);
        }`
            : ''
        }
        vec3 tint=data.y<0.?silver:cyan;
        gl_FragColor=vec4(tint,alpha);
        #include <colorspace_fragment>
      }
    `,
  })
}
