import * as T from './three.module.min.js';
// Orthographic ray intersections keep the rings in front of the near
// hemisphere, behind the far one, and in shadow opposite the star.
export function planet(canvas) {
  const r = new T.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  camera.position.z = 1;
  const uniforms = { time: { value: 0 }, cursor: { value: new T.Vector2() } };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 p;
 void main(){p=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 p;
 uniform float time;
 uniform vec2 cursor;
 float hash(vec2 p){
   vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
   a+=dot(a,a.yzx+33.33);
   return fract((a.x+a.y)*a.z);
 }
 float field(vec2 q){
   vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 void main(){
   float roll=.36+cursor.x*.3+sin(time*.18)*.09;
   float incline=.29+cursor.y*.16+.077*cos(time*.41);
   vec2 uv=2.24*mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*p;
   float d=length(uv);
   vec3 sun=normalize(vec3(-.84,.5,.21+cursor.x*.47));
   vec3 axis=normalize(vec3(0.,1.,incline));
   vec3 hit=vec3(uv,-uv.y/incline);
   float ring=length(hit);
   float z=sqrt(max(0.,1.-d*d));
   vec3 color=vec3(.13,.41,1.);
   float alpha=.62*exp(-abs(1.-d)*19.);
   if(d<1.){
     vec3 n=vec3(uv,z);
     float h=dot(n,axis);
     float x=atan(n.x,n.z)/3.14159;
     vec2 st=vec2(3.*x+time*.09+cursor.x*.81,h*18.);
     float eddy=field(st+field(st*3.)*.45+time*.043);
     float flow=field(vec2(st.x*.68,st.y+eddy*.41));
     float fine=field(vec2(st.x*4.,st.y*22.+flow*6.+eddy*4.));
     float data=flow*.49+eddy*.19+fine*.17+.16*sin(h*28.+flow*3.);
     vec3 ocean=mix(vec3(.066,.065,.205),vec3(.29,.49,.95),smoothstep(.05,.64,data));
     vec3 clouds=mix(ocean,vec3(1.,.79,.65),.84*smoothstep(.57,.84,data));
     float lighting=dot(n,sun);
     color=clouds*(.12+.98*smoothstep(-.21,.93,lighting));
     float ds=-h/dot(sun,axis);
     float rs=length(n+sun*ds);
     if(ds>0.&&rs>1.18&&rs<2.1)color*=.46+.33*smoothstep(1.5,2.1,rs);
     color+=vec3(.25,.68,1.3)*pow(1.-z,2.)*(.25+.9*max(0.,lighting));
     alpha=1.;
   }
   if(ring>1.18&&ring<2.12&&(d>=1.||hit.z>z)){
     float layer=field(vec2(ring*126.,2.))*.43+field(vec2(ring*440.,1.))*.16+.28;
     float shadow=smoothstep(.87,1.07,length(hit+sun*max(0.,-dot(hit,sun))));
     float gap=1.-.85*smoothstep(1.63,1.65,ring)*(1.-smoothstep(1.69,1.7,ring));
     float thick=smoothstep(1.18,1.4,ring)*(1.-smoothstep(1.96,2.12,ring))*gap;
     vec3 strands=mix(vec3(.25,.32,.54),vec3(1.,.84,.69),layer)*(.19+.95*shadow);
     color=mix(color,strands,thick*min(1.,1.2*layer));
     alpha=max(alpha,thick*(.7+layer*.35));
   }
   gl_FragColor=vec4(color,alpha);
 }`,
  });
  scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), material));
  let last = 0;
  return function draw(t, x, y, size) {
    if (size !== last) {
      last = size;
      const pixels = Math.round(Math.min(size * devicePixelRatio, 1120));
      r.setSize(pixels, pixels, false);
    }
    uniforms.time.value = t;
    uniforms.cursor.value.set(x, y);
    r.render(scene, camera);
  };
}
