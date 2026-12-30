import { Color, ShaderMaterial, Vector3 } from 'three'
import { sizes, view } from '../config'
import { offsets } from '../network/layout'

// One front surface per instance. Evaluate the optical path in local radius
// units instead of sorting hundreds of alpha layers or sampling a framebuffer.
export function surface() {
  return new ShaderMaterial({
    defines: { FIRST_OUTPUT: offsets[3], OUTPUTS: sizes[3] },
    uniforms: {
      key: { value: new Vector3(...view.keyLight).normalize() },
      cyan: { value: new Color(view.signal) },
      silver: { value: new Color(view.silver) },
      odds: { value: new Float32Array(sizes[3]) },
      action: { value: -1 },
      ceramic: { value: false },
      facets: { value: 0 },
      transmission: { value: 0 },
      metalness: { value: 0 },
      roughness: { value: 0 },
      edge: { value: 0 },
      brightness: { value: 0 },
      ambient: { value: 0 },
    },
    vertexShader: `
      attribute vec2 power;
      attribute vec4 orientation;
      uniform float odds[OUTPUTS];
      uniform int action;
      uniform bool ceramic;
      varying vec3 eye, local, surfaceNormal;
      varying float activation, chosen, emphasis, bevel;

      vec3 rotatePoint(vec3 p) {
        vec3 t = 2. * cross(orientation.xyz, p);
        return p + orientation.w * t + cross(orientation.xyz, t);
      }

      void main() {
        vec3 point = rotatePoint(position);
        vec4 p = modelViewMatrix * instanceMatrix * vec4(point, 1.);
        eye = -p.xyz;
        local = normalMatrix * point;
        surfaceNormal = normalMatrix * rotatePoint(normal);
        vec3 axis = abs(normal);
        bevel = ceramic ? 1.-smoothstep(.82,1.,max(axis.x,max(axis.y,axis.z))) : 0.;
        // The original output size boost is separate from probability.
        int index = gl_InstanceID - FIRST_OUTPUT;
        activation = index >= 0 ? odds[index] : power.x;
        chosen = float(index == action);
        emphasis = power.y;
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: `
      uniform vec3 key, cyan, silver;
      uniform bool ceramic;
      uniform float facets, transmission, metalness, roughness, edge, brightness, ambient;
      varying vec3 eye, local, surfaceNormal;
      varying float activation, chosen, emphasis, bevel;

      float lobe(vec3 a, vec3 b, float exponent) {
        return pow(clamp(dot(a,b),0.,1.),exponent);
      }

      void main(){
        vec3 V = normalize(eye);
        vec3 radial = normalize(local);
        vec3 N = normalize(surfaceNormal);
        // Soften face transitions while keeping the actual triangular silhouette.
        if (facets >= 0.) N = normalize(mix(radial, N, facets));
        float facing = clamp(dot(N,V),0.,1.);
        float grazing = pow(1.-facing, 2.4);
        vec3 fill = normalize(vec3(.76,-.57,-.34));
        float incident = (dot(N,key)+.18)/1.18;
        float wrap = .49*(incident+sqrt(incident*incident+.042));
        float side = lobe(N,fill,3.);
        vec3 R = reflect(-V,N);
        // A wide overhead diffuser and a cooler narrow side light.
        float softbox = lobe(R, normalize(vec3(-.55,.78,-.27)), mix(14.,2.4,roughness));
        float kick = lobe(R, normalize(vec3(.88,.26,-.53)), 9.);
        float strip = dot(R,normalize(vec3(-.27,.88,.27)));
        float panel = exp(-pow(abs(strip-.82),2.)*mix(170.,12.,roughness))*softbox;
        float shine = (1.-.90*roughness) * (.19+.49*metalness+.52*transmission);
        vec3 graphite = vec3(.008,.012,.018);
        vec3 col = graphite*(.21+ambient+.19*N.y)
          + silver*(.095*wrap*wrap+.029*side);
        col += silver * shine * (.34*softbox+.88*panel+.55*kick);
        col += silver * edge * (grazing*(.12+.46*wrap+.24*side)+.11*side);
        // The ceramic bevel catches a broad strip from above. Its face can
        // still fall into shade when the camera passes behind the layer.
        if (ceramic) {
          col *= 1.+.23*(local.y-N.y);
          col += silver*edge*bevel*(.02+.19*wrap+.07*side);
        }

        // Frost scatters light from the far interface across the volume.
        // Vary the path with chord length and the direction of the softbox.
        vec3 ray = refract(-V, N, 1./1.46);
        float chord = max(0., -dot(radial,ray));
        vec3 back = radial + 2.*chord*ray;
        float spread = lobe(back,normalize(vec3(.63,-.68,-.37)), 3.);
        float frost = lobe(radial,normalize(vec3(.48,-.84,.14)), 6.);
        float scatter = .22*spread+.69*frost+.31*side;
        col += transmission * (vec3(.038,.066,.088)*(.18+scatter)
          + silver*(.083*frost+.16*grazing-.05*wrap*wrap));

        // Continuous, strictly increasing response on [0,1]. Signed tanh
        // values choose the tint. Input channels and softmax retain their sign.
        float amount = pow(abs(activation),.78);
        vec3 tint = activation < 0. ? silver : cyan;
        float diffuse = .125+.81*wrap+.16*side;
        float volume = .12+.39*wrap+scatter+.26*grazing;
        float energy = amount * brightness * mix(diffuse,volume,transmission);
        col += tint * energy * .85;
        // Lift the sampled output without masquerading as another probability.
        col += chosen * (cyan*(.23+.29*wrap)+silver*(.08+.38*softbox));
        if (emphasis > .5) {
          float accent = lobe(N,normalize(vec3(-.8,.57,.25)),5.)
            + lobe(N,normalize(vec3(.72,-.66,.26)),6.);
          col += silver * (emphasis > 1.5 ? 1.42 : .18) * (accent+.25*softbox);
        }
        gl_FragColor = vec4(col,1.);
        #include <colorspace_fragment>
      }
    `,
  })
}
