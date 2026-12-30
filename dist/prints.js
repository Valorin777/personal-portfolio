import * as T from './three.module.min.js';
export const V = (...v) => new T.Vector3(...v);
export const tau = Math.PI * 2;
export const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
export const smooth = (x, a, b) => {
  x = clamp((x - a) / (b - a));
  return x * x * (3 - 2 * x);
};
export const mix = (a, b, t) => a + (b - a) * t;

const vertexShader = `
 varying vec2 coord;
 varying vec3 vP;
 uniform float warp,shear;
 void main(){
   vec3 p=position;
   p.z+=warp*pow(abs(uv.x-.5),2.)+shear*sin(3.14159*uv.x)*(uv.y-.5);
   vec4 ray=modelViewMatrix*vec4(p,1.);
   vP=ray.xyz;
   coord=uv;
   gl_Position=projectionMatrix*ray;
 }`;
const fragmentShader = `
 varying vec3 vP;
 varying vec2 coord;
 uniform float phase, motion,focus,type;
 uniform sampler2D ink,movie;
 uniform vec2 cursor;
 float hash(vec2 p){
   vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
   a+=dot(a,a.yzx+33.33);
   return fract((a.x+a.y)*a.z);
 }

 void main(){
   vec3 view=normalize(-vP);
 vec2 stillUv=coord;
     float alive=focus*(.54+.46*sin(phase*.97+type));
     stillUv=(stillUv-.5)*(1.-.068*alive)+.5+.026*alive*cursor;
     if(type==4.){
       stillUv=(stillUv-.5)*(.87+.07*sin(phase*.54))+.5;
       stillUv.y+=.028*sin(phase*.54);
     }
     vec3 frame=texture2D(ink,stillUv).rgb;
     if(motion>.001){
      vec2 videoUV=coord;
      if(type==2.)videoUV.x=.5+.9*(coord.x-.5);
      frame=mix(frame,pow(texture2D(movie,videoUV).rgb,vec3(2.2)),motion);
     }
     if(type==1.&&focus>.01){
       // Falling red leaves have a different depth and speed on each pass.
       for(int j=0;j<3;j++){
        float layer=float(j);
        vec2 tile=coord*vec2(8.,5.)+vec2(-1.3,-.74)*(phase+layer*7.)*(1.+layer*.37);
        vec2 key=floor(tile);
        float k=hash(key+layer*8.);
        vec2 leaf=fract(tile)-.5+.26*vec2(sin(k*34.+phase*2.),cos(k*41.));
        float a=k*60.+phase*(1.+layer);
        leaf=mat2(cos(a),-sin(a),sin(a),cos(a))*leaf;
        float d=length(leaf*vec2(1.,3.1+1.6*sin(k+a)));
        frame+=vec3(1.,.092,.014)*focus*step(.48,k)*(1.-smoothstep(.013,.042+.015*layer,d));
       }
     }

     float bevel=smoothstep(.495,.5,max(abs(coord.x-.5),abs(coord.y-.5)));
     float sheen=.09*pow(max(0.,dot(normalize(vec3(-.25,.04,1.)),view)),68.);
     gl_FragColor=vec4(frame*(1.-.2*bevel)+vec3(sheen*.23),1.);
   #include <colorspace_fragment>
 }`;
export function transfer(ink) {
  return new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      phase: { value: 0 },
      ink: { value: ink },
      type: { value: 0 },
      cursor: { value: new T.Vector2() },
      focus: { value: 0 },
      movie: { value: null },
      motion: { value: 0 },
      warp: { value: 0 },
      shear: { value: 0 },
    },
    side: T.DoubleSide,
  });
}
