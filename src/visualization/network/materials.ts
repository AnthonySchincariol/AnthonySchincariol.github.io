import { Color, ShaderMaterial, Vector3 } from 'three'
import { view } from '../config'

// Procedural studio reflections and recessed ceramic inlays on real spheres.
// Keep the strip lights in camera space and the machined details in object space.
export function housing() {
  return new ShaderMaterial({
    uniforms: {
      key: { value: new Vector3(...view.keyLight).normalize() },
      cyan: { value: new Color(view.signal) },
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
   uniform vec3 key,cyan;
   varying vec3 n, eye, local;
   varying float energy;
   float band(float dist,float radius,float width,float aa) {
     return 1.-smoothstep(width,width+aa,abs(dist-radius));
   }
   void main(){
     vec3 N=normalize(n), V=normalize(eye);
     vec3 R=reflect(-V,N);
     float rim=pow(1.-max(0.,dot(N,V)),3.);
     float sky=smoothstep(-.22,.95,R.y);
     float top=max(0.,dot(N,key));
     vec3 col=vec3(.003,.007,.012)+vec3(.064,.085,.105)*sky
         + vec3(.026,.036,.05)*top + vec3(.225,.32,.42)*rim;
     col+=vec3(.67,.78,.92)*pow(max(0.,dot(R,key)),27.);
     col+=vec3(.18,.23,.29)*band(R.y+.24*R.x,.63,.045,.12)*top;
     col+=vec3(.08,.13,.17)*band(R.y,-.69,.02,.09);
     col+=vec3(.17,.24,.31)*pow(max(0.,dot(R,normalize(vec3(.8,-.48,-.4)))),9.);
     float latitude=abs(dot(normalize(local),normalize(vec3(.44,.18,1.))));
     float d=sqrt(max(0.,1.-latitude*latitude));
     float aa=clamp(fwidth(d),.004,.28);
     col*=1.-.94*band(latitude,.12,.031,aa);
     col*=1.-.85*band(latitude,.25,.011,aa);
     col+=vec3(.22,.33,.45)*band(latitude,.265,.007,aa);
     col+=vec3(.2,.28,.35)*band(d,.52,.008,aa);
     col+=.17*band(latitude,.158,.006,aa);
     col*=.07+.93*smoothstep(.40,.42+aa,d);
     col+=vec3(.11,.14,.17)*band(d,.43,.014,aa);
     col+=cyan*(.025+energy*1.72)*band(d,.325,.027,aa);
     col+=cyan*(.014+energy*1.28)*(1.-smoothstep(.055,.12+aa,d));
     col+=cyan*energy*(.016+ .22*exp(-d*5.)+.23*rim);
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
       float pulse=pow(max(0.,cos(6.283*(data.x*.8+data.z-time*.65))),22.);
       float strength=data.y;
       if(strength < 0.) {
         pulse=0.;
         strength=1.35;
       }
       float alpha=(.072+.46*strength+pulse*strength*.83)*smoothstep(.35,2.4,depth);
       vec3 color=mix(silver,cyan,clamp(strength+pulse*strength,0.,1.));
       gl_FragColor=vec4(color,alpha);
       #include <colorspace_fragment>
     }
   `,
  })
}
