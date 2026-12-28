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
 #ifdef PRINTS
 uniform float flatness;uniform float warp;uniform float shear;
 #endif
 attribute float alloy; attribute float cavity;
 varying vec3 vN; varying vec3 vP; varying vec2 coord;
 varying float id; varying float ao; varying vec3 obj;
 void main(){
   vec3 edited=position;
   #ifdef PRINTS
    float arc0=uv.x-.5;
    float arc1=uv.y-.5;
    float bend=warp*arc0*arc0;
    edited=mix(position,vec3(arc0*1.6,arc1,bend+shear*sin(3.14159*uv.x)*arc1),flatness);
   #endif
   vec4 ray=modelViewMatrix*vec4(edited,1.);
   vN=normalMatrix*normal;vP=ray.xyz;
   coord=uv;id=alloy;ao=cavity;obj=position;
   gl_Position=projectionMatrix*ray;
 }`;
// Strip sources, two dark flags and a graded bounce card in camera space.
// Metal, dichroic film and the dielectric shell use the same studio.
const fragmentShader = `
 varying vec3 vN;varying vec3 vP;varying vec3 obj; varying vec2 coord;
 varying float id;varying float ao;
 uniform float phase;
 #ifdef PRINTS
 uniform float reveal;
 uniform sampler2D ink;
 uniform sampler2D movie;
 uniform float motion;uniform float focus;uniform float type;uniform vec2 cursor;
 #endif
 float hash(vec2 p){
   vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
   a+=dot(a,a.yzx+33.33);
   return fract((a.x+a.y)*a.z);
 }
 float band(float a,float c,float w,float e){return 1.-smoothstep(w,w+e,abs(a-c));}
 float line(float f,float width){float ww=fwidth(f);return (1.-smoothstep(width,width+ww*.62,abs(fract(f+.5)-.5)))*(1.-smoothstep(.34,.78,ww));}
 float box(vec2 uv,vec2 span,float e){vec2 s=1.-smoothstep(span,span+e,abs(uv));return s.x*s.y;}
 vec3 room(vec3 d,float r){
   float tilt=d.x*.18;
   float y=d.y+tilt;
   vec3 top=vec3(.55,.65,.82)*(.02+.57*max(0.,d.y));
   vec3 floor=vec3(.47,.52,.62)*(.68+.3*d.z)*(1.-smoothstep(-.48,.04,y));
   vec3 c=vec3(.015,.021,.036)+top+floor;
   float f=.009+.19*r;
   c+=vec3(3.2,3.8,4.7)*band(y,.52,.088,f)*smoothstep(-.86,-.33,d.z);
   c+=vec3(1.,.96,.89)*band(y,.37,.017,f*.55)*2.;
   c+=vec3(.86,.95,1.)*box(vec2(d.x+.45,d.y-.53),vec2(.26,.26),f+.04)*2.1;
   c+=vec3(.74,.87,1.2)*band(d.x+.34*d.y,.68,.033,f)*3.;
   c+=vec3(.75,.88,1.)*band(d.x+.23*d.z,-.84,.06,f)*2.2;
   c+=vec3(.4,.55,.95)*band(y,-.48,.018,f*.41)*1.45;
   c*=1.-.91*band(y,-.15,.095,.013+f*.23);
   c*=1.-.91*band(d.x+d.y*.24,.34,.15,.018+f*.45);
   c+=vec3(1.,.85,.7)*pow(max(0.,dot(d,normalize(vec3(-.2,.53,.9)))),72.)*3.;
   return c;
 }
 vec3 film(float k){
  vec3 c=mix(vec3(.006,.011,.051),vec3(.014,.073,.68),smoothstep(.08,.38,k));
  c=mix(c,vec3(.008,.37,.91),smoothstep(.42,.66,k));
  c=mix(c,vec3(.018,.83,.76),smoothstep(.7,.95,k));
  return c;
 }
 void main(){
   vec3 view=normalize(-vP);
   #ifdef PRINTS
   gl_FragColor=vec4(0.,0.,0.,1.);
   if(reveal<.99999){
   #endif
   vec3 n=normalize(vN);
   if(dot(n,view)<0.)n=-n;
   float ndv=clamp(dot(view,n),0.,1.);float edge=pow(1.-ndv,3.);
   float grain=hash(gl_FragCoord.xy)-.5;
   vec2 st=coord;
   float u=st.x,v=st.y;
   float part=floor(id+.0005),tone=fract(id+.0005);
   vec3 albedo=vec3(.021,.025,.034),f0=vec3(.057,.061,.074);
   float rough=.36,shade=ao;
   vec3 emit=vec3(0.);
   if(part==1.){
     albedo=vec3(.38,.41,.48);f0=vec3(.45,.5,.56);rough=.15;
     float hair=line(v*180.,.085);shade*=1.-hair*.24;
   }
   if(part==2.){albedo=vec3(.74,.75,.73);f0=vec3(.16,.18,.2);rough=.39;}
   if(part==3.){albedo=vec3(.047,.054,.072);f0=vec3(.26,.27,.31);rough=.23;}
   if(part==4.){albedo=vec3(.58,.278,.078);f0=vec3(.77,.43,.16);rough=.27;}
   if(part==5.){albedo=vec3(.005,.007,.012);f0=vec3(.044,.045,.06);rough=.17;shade*=.84;}
   if(part==6.){albedo=vec3(.003,.038,.203);f0=vec3(.016,.09,.38);rough=.12;}
   if(part==7.){
     albedo=vec3(.001,.003,.01);f0=vec3(.05,.074,.115);
     float radius=length(obj.xy);
     emit=vec3(.012,.148,.64)*(.05+.21*pow(1.-ndv,1.1));
     rough=.01;
   }
   if(part==8.){albedo=vec3(.018,.056,.19);f0=vec3(.04,.04,.05);emit=vec3(.035,.46,1.5)*(1.12+.32*cos(phase*4.+u*12.));}
   if(part==9.){albedo=vec3(.01);f0=vec3(.015);rough=.63;shade*=.52;}
   if(part>=10.){
     // The long direction is u. Each machined vane has a subtle diagonal
     // brush, a tapered central rib and distinct diffraction at the lip.
     float span=abs(2.*v-1.);
     float seam=1.-smoothstep(.005,.018,abs(v-.43+.041*u));
     float grooves=u*163.-abs(v-.43)*11.8+2.6*sin(u*3.1+tone);
     float scratch=line(grooves,.054);
     float hairs=line(grooves*2.7,.062);
     float edgeMask=smoothstep(.972,.995,span);
     float turn=sin(3.*u-tone*7.+n.x*1.78-n.y*1.55+ndv*1.33);
     float k=clamp(.17+.37*turn+.53*u+.2*span+.039*cos(tone*71.),0.,1.);
     vec3 metal=film(k);
     metal=mix(metal,vec3(.128,.032,.42),.72*smoothstep(.24,1.,tone)*smoothstep(.6,.9,u));
     metal*=.47+.46*smoothstep(.02,.77,u);
     metal*=.88+.12*sin(v*9.+tone*12.);
     if(part==11.)metal=mix(vec3(.08,.108,.174),vec3(.69,.75,.84),.5+.43*turn);
     if(part==12.)metal*=.125;
     if(part==13.)metal=mix(metal,vec3(.008,.74,.5),.34);
     albedo=metal;f0=metal*.53+vec3(.048);
     rough=.18;
     shade*=.47+.53*smoothstep(0.,.44,u);
     shade*=1.-.23*scratch-.12*hairs;
     float rim=max(seam*(1.-smoothstep(.61,.99,u)),edgeMask*.81);
     f0=mix(f0,vec3(.6,.67,.77),rim);
     albedo=mix(albedo,vec3(.38,.49,.58),rim);
     if(part==10.||part==12.){
       float dash=line(v*27.,.21)*band(u,.82,.003,.001);
       albedo+=vec3(.54,.79,1.)*dash*.8;
     }
   }
   vec3 L=normalize(vec3(-.52,.8,.42));
   float key=max(0.,dot(n,L));
   vec3 lit=vec3(.21,.244,.335)*(.65+.45*n.y)+vec3(1.,.969,.891)*key*.96+vec3(.36,.43,.55)*max(0.,n.x);
   vec3 refl=room(reflect(-view,n),rough);
   vec3 color=lit*albedo+refl*(f0+(.83-f0)*edge);
   float back=max(0.,dot(n,normalize(vec3(.76,.55,-.77))));
   color+=vec3(.64,.88,1.)*back*edge*.96;
   color=color*shade+emit;
   color=max(vec3(.0001),color);
   color=mix(color,1.-exp(-color*1.65),smoothstep(.53,1.3,color));
   color+=grain*.024*clamp(color*3.,.05,1.);
   gl_FragColor=vec4(color,1.);
   #ifdef PRINTS
     }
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
     float f=coord.x+.28*(coord.y-.5)-mix(-.25,1.25,reveal);
     float bevel=smoothstep(.494,.5,max(abs(coord.x-.5),abs(coord.y-.5)));
     float sheen=.27*pow(max(0.,dot(normalize(vec3(-.25,.04,1.)),view)),68.);
     frame=frame*(1.-.2*bevel)+vec3(sheen*.23);
     gl_FragColor.rgb=mix(gl_FragColor.rgb,frame,1.-smoothstep(-.24,.0,f))+vec3(.39,.73,1.)*exp(-abs(f+.055)*32.);
   #endif
   #include <colorspace_fragment>
 }`;
export function transfer(ink) {
  return new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    defines: { PRINTS: 1 },
    uniforms: {
      phase: { value: 0 },
      ink: { value: ink },
      type: { value: 0 },
      cursor: { value: new T.Vector2() },
      focus: { value: 0 },
      movie: { value: null },
      motion: { value: 0 },
      flatness: { value: 0 },
      reveal: { value: 0 },
      warp: { value: 0 },
      shear: { value: 0 },
    },
    side: T.DoubleSide,
  });
}
export function surface() {
  return new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { phase: { value: 0 } },
    side: T.DoubleSide,
  });
}
// One geometry per moving joint. Tiny parts are baked into the local frame.
export function kit(material) {
  function node(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent?.add(g);
    return g;
  }
  function put(parent, geo, id, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const l = geo.attributes.position.count;
    geo.setAttribute('alloy', new T.BufferAttribute(new Float32Array(l).fill(id), 1));
    if (!geo.attributes.cavity)
      geo.setAttribute('cavity', new T.BufferAttribute(new Float32Array(l).fill(1), 1));
    geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z));
    (parent.userData.batch ??= []).push(geo);
  }
  function fuse(group) {
    const batch = group.userData.batch;
    if (!batch) return;
    const geo = new T.BufferGeometry(),
      indices = [];
    const total = batch.reduce((n, g) => n + g.attributes.position.count, 0);
    for (const name of ['position', 'normal', 'uv', 'alloy', 'cavity']) {
      const size = batch[0].attributes[name].itemSize,
        array = new Float32Array(total * size);
      let i = 0;
      for (const g of batch) {
        const attrs = g.attributes[name];
        array.set(attrs.array, i);
        i += attrs.array.length;
      }
      geo.setAttribute(name, new T.BufferAttribute(array, size));
    }
    let offset = 0;
    for (const g of batch) {
      const ix = g.index.array;
      for (let i = 0; i < ix.length; i++) indices.push(ix[i] + offset);
      offset += g.attributes.position.count;
      g.dispose();
    }
    geo.setIndex(indices);
    delete group.userData.batch;
    const m = new T.Mesh(geo, material);
    group.add(m);
    return m;
  }
  function ball(parent, pos, scale, id, res = 28) {
    put(
      parent,
      new T.SphereGeometry(1, res, Math.max(8, Math.floor(res * 0.67))).scale(...scale),
      id,
      ...pos,
    );
  }
  function ring(parent, pos, r, t, id, axis = 'z', segments = 56) {
    put(
      parent,
      new T.TorusGeometry(r, t, 8, segments),
      id,
      ...pos,
      axis === 'y' ? 1.5708 : 0,
      axis === 'x' ? 1.5708 : 0,
    );
  }
  function bar(parent, p0, p1, r, id, r2 = r, s = 16) {
    let a = V(...p0),
      b = V(...p1),
      d = b.clone().sub(a);
    const length = d.length(),
      center = a.add(b).multiplyScalar(0.5);
    const geo = new T.CylinderGeometry(r2, r, length, s).applyQuaternion(
      new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()),
    );
    put(parent, geo, id, ...center.toArray());
  }
  function pin(parent, x, y, z, r, h, id, s = 36) {
    bar(parent, [x, y, z - h / 2], [x, y, z + h / 2], r, id, r, s);
  }
  function tube(parent, ps, r, id) {
    put(
      parent,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(ps.map((p) => V(...p))),
        Math.max(12, ps.length * 5),
        r,
        7,
        false,
      ),
      id,
    );
  }
  function patch(w, h, sample) {
    const g = new T.PlaneGeometry(1, 1, w, h),
      ao = [],
      v = g.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const u = (i % (w + 1)) / w,
        t = Math.floor(i / (w + 1)) / h;
      const [x, y, z, f = 1] = sample(u, t);
      v.setXYZ(i, x, y, z);
      ao.push(f);
      g.attributes.uv.setXY(i, u, t);
    }
    g.setAttribute('cavity', new T.Float32BufferAttribute(ao, 1));
    g.computeVertexNormals();
    return g;
  }
  function bolt(parent, x, y, z, r = 0.026) {
    pin(parent, x, y, z, r, 0.013, 9, 10);
    pin(parent, x, y, z + 0.008, r * 0.79, 0.01, 1, 10);
    pin(parent, x, y, z + 0.014, r * 0.43, 0.005, 9, 6);
  }
  return { node, put, fuse, ball, ring, bar, pin, tube, patch, bolt };
}
