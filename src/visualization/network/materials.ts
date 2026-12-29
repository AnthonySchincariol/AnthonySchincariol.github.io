import { Color, ShaderMaterial, Vector3 } from 'three'
import { view } from '../config'

// Opaque graphite, a broad brushed key and recessed, chamfered contacts.
// Signed power is visual only. The original actor values stay untouched.
export function housing() {
  return new ShaderMaterial({
    uniforms: {
      key: { value: new Vector3(...view.keyLight).normalize() },
      cyan: { value: new Color(view.signal) },
      silver: { value: new Color(view.silver) },
    },
    vertexShader: `
   attribute float power;
   varying vec3 n, eye, local;
   varying float energy;
   void main(){
     vec4 p = modelViewMatrix*instanceMatrix*vec4(position,1.);
     n=normalMatrix*normal;
     local=normal;
     eye=-p.xyz;
     energy=power;
     gl_Position=projectionMatrix*p;
   }
 `,
    fragmentShader: `
   uniform vec3 key,cyan,silver;
   varying vec3 n,eye,local;
   varying float energy;
   float band(float d,float r,float width,float aa){
     return 1.-smoothstep(width,width+aa,abs(d-r));
   }
   void main(){
     vec3 N=normalize(n), V=normalize(eye);
     float light=max(0.,dot(N,key));
     float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
     vec3 H=normalize(V+key);
     float sheen=pow(max(0.,dot(N,H)),16.);
     vec3 axis=normalize(vec3(.24,.08,1.));
     float z=abs(dot(normalize(local),axis));
     float d=sqrt(max(0.,1.-z*z));
     float aa=clamp(fwidth(d),.003,.18);
     float brush=.96+.04*sin(620.*z)*(1.-smoothstep(.002,.01,fwidth(z)));
     vec3 col=vec3(.006,.008,.012)+vec3(.046,.056,.065)*light;
     col+=vec3(.24,.275,.315)*sheen*brush+.085*rim*silver;
     col+=vec3(.04,.052,.063)*pow(max(0.,dot(N,normalize(vec3(.82,-.54,.12)))),6.);
     col*=1.-.86*band(z,.16,.027,aa);
     col+=.09*band(z,.195,.006,aa);
     col*=1.-.75*band(z,.27,.007,aa);
     col*=.09+.91*smoothstep(.46,.52+aa,d);
     col+=vec3(.13,.16,.18)*band(d,.49,.012,aa)*(.24+light);
     float power=abs(energy);
     vec3 tint=energy<0.?silver:cyan;
     col+=tint*(.017+.99*power)*band(d,.335,.025,aa);
     col+=tint*(.01+1.3*power)*(1.-smoothstep(.11,.17+aa,d));
     col+=tint*power*(.013+.11*exp(-5.*d)+.085*rim);
     col+=tint*max(0.,power-1.)*band(d,.7,.012,aa);
     gl_FragColor=vec4(col,1.);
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
