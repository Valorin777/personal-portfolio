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
// Metal, lacquer and ceramic use the same studio.
const fragmentShader = `
 varying vec3 vN;varying vec3 vP;varying vec3 obj; varying vec2 coord;
 varying float id;varying float ao;
 uniform float phase;uniform float heat;uniform vec3 forge;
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
   vec3 top=vec3(.64,.62,.58)*(.02+.57*max(0.,d.y));
   vec3 floor=vec3(.46,.29,.2)*(.48+.15*d.z)*(1.-smoothstep(-.48,.04,y));
   vec3 c=vec3(.015,.021,.036)+top+floor;
   float f=.009+.19*r;
   c+=vec3(3.95,3.76,3.44)*band(y,.52,.088,f)*smoothstep(-.86,-.33,d.z);
   c+=vec3(1.,.96,.89)*band(y,.37,.017,f*.55)*2.;
   c+=vec3(.86,.95,1.)*box(vec2(d.x+.45,d.y-.53),vec2(.26,.26),f+.04)*2.1;
   c+=vec3(.74,.87,1.2)*band(d.x+.34*d.y,.68,.033,f)*3.;
   c+=vec3(.75,.88,1.)*band(d.x+.23*d.z,-.84,.06,f)*2.2;
   c+=vec3(1.,.112,.024)*band(y,-.48,.018,f*.41)*1.45;
   c*=1.-.91*band(y,-.15,.095,.013+f*.23);
   c*=1.-.91*band(d.x+d.y*.24,.34,.15,.018+f*.45);
   c+=vec3(1.,.85,.7)*pow(max(0.,dot(d,normalize(vec3(-.2,.53,.9)))),72.)*3.;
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
   float face=abs(2.*v-1.);
   if(part==1.){
    albedo=vec3(.24,.23,.22);f0=vec3(.51,.49,.44);rough=.15;
    shade*=1.-line(v*220.,.09)*.15;
   }
   if(part==2.){albedo=vec3(.68,.57,.422);f0=vec3(.12,.11,.08);rough=.32;}
   if(part==3.){albedo=vec3(.022,.024,.027);f0=vec3(.19,.21,.23);rough=.32;}
   if(part==4.){albedo=vec3(.43,.177,.031);f0=vec3(.8,.42,.092);rough=.28;}
   if(part==5.){albedo=vec3(.003,.004,.006);f0=vec3(.046,.044,.048);rough=.34;shade*=.84;}
   if(part==6.){albedo=vec3(.32,.008,.001);f0=vec3(.155,.047,.033);rough=.17;shade*=.8+.2*u;}
   if(part==7.){albedo=vec3(.033,.002,.001);f0=vec3(.066,.012,.008);rough=.54;emit=vec3(.52,.026,.003)*heat;}
   if(part==8.){albedo=vec3(.19,.009,.001);f0=vec3(.046,.022,.005);emit=vec3(1.7,.126,.01)*(1.02+.26*cos(phase*3.+tone*12.)+2.7*heat);}
   if(part==9.){albedo=vec3(.006,.004,.003);f0=vec3(.01);rough=.78;}
   if(part==10.||part==11.||part==12.||part==13.||part==14.){
    // Scalloped lamellar armour lacquered over blackened silver.
    float brush=line(u*130.+face*16.+4.*sin(7.*u+tone),.09);
    float ribs=line(v*45.+3.*sin(u*3.),.04);
    float rim=max(smoothstep(.911,.998,face),smoothstep(.963,.998,u));
    float stem=1.-smoothstep(.005,.078,face);
    float tint=.4+.58*smoothstep(.03,.93,u);
    vec3 coal=vec3(.018,.021,.027);
    albedo=coal*tint;
    f0=vec3(.131,.14,.15);
    if(part==11.){albedo=vec3(.52,.47,.389)*tint;f0=vec3(.36,.34,.29);}
    if(part==12.){albedo=mix(vec3(.051,.001,.0004),vec3(.615,.019,.003),tint);f0=vec3(.235,.034,.021);}
    if(part==13.){albedo=vec3(.004,.003,.004);f0=vec3(.05,.051,.056);}
    if(part==14.){albedo=vec3(.36,.162,.026)*tint;f0=vec3(.815,.42,.091);}
    float trim=part==13.?.21:1.;
    float seam=max(rim*.95,stem*(part==14.?.53:.14))*trim;
    albedo=mix(albedo,vec3(.62,.325,.098),seam);
    f0=mix(f0,vec3(.91,.51,.19),seam);
    rough=.19+.13*tone;
    shade*=.47+.53*smoothstep(.02,.48,u);
    shade*=1.-.24*brush-.07*ribs;
    float rimLine=band(u+.09*face,.824,.008,.005)+band(u+.09*face,.86,.003,.004);
    if(part==10.)albedo+=vec3(.33,.178,.043)*rimLine*(1.-smoothstep(.63,.78,face))*.54;
   }
   if(part==15.){
     albedo=mix(vec3(.081,.061,.041),vec3(.96,.76,.44),smoothstep(.0,.9,u));
     f0=vec3(.32,.235,.13);
     shade*=1.-line(40.*v+.63*sin(u*13.+v*29.),.105)*.16;
     shade*=1.-line(45.*sqrt(max(u,.001))+.34*sin(v*32.),.061)*.17;
   }
   if(part==16.){albedo=vec3(.83,.71,.51);f0=vec3(.19,.168,.13);shade*=.64+.4*u;}
   if(part==17.){albedo=vec3(.566,.021,0.);f0=vec3(.03);emit=vec3(3.5,.57,.017)*(.95+heat);}
   if(part==18.){albedo=vec3(.003,.001,.001);f0=vec3(.001);}
   if(part==19.){albedo=vec3(.08,.001,.0001);f0=vec3(.08,.006,.003);emit=vec3(1.,.033,.001)*(.076+.93*heat);}
   vec3 L=normalize(vec3(-.52,.8,.42));
   float key=max(0.,dot(n,L));
   vec3 lit=vec3(.19,.19,.2)*(.68+.49*n.y)+vec3(1.,.969,.891)*key*.96+vec3(.26,.26,.27)*max(0.,n.x);
   vec3 refl=room(reflect(-view,n),rough);
   vec3 color=lit*albedo+refl*(f0+(.83-f0)*edge);
   float back=max(0.,dot(n,normalize(vec3(.76,.55,-.77))));
   color+=vec3(.98,.45,.16)*back*edge*.99;
   vec3 lamp=forge-vP;
   float fuel=max(0.,dot(normalize(lamp),n));
   vec3 fire=vec3(1.,.14,.017)*(.12+fuel*1.52)/(.27+dot(lamp,lamp))*(.04+2.7*heat);
   color=(color+fire*(.22+albedo+f0))*shade+emit;
   if(part==18.)color=vec3(.001);
   #ifndef PRINTS
    float mist=smoothstep(14.55,18.55,-vP.z)*.58;
    color=mix(color,mix(vec3(.69,.62,.53),vec3(.085,.012,.004),clamp(heat,0.,1.)),mist);
   #endif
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
     gl_FragColor.rgb=mix(gl_FragColor.rgb,frame,1.-smoothstep(-.24,.0,f))+vec3(1.,.235,.055)*exp(-abs(f+.055)*32.);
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
      heat: { value: 0 },
      forge: { value: new T.Vector3(0, 0, -15) },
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
    uniforms: { phase: { value: 0 }, heat: { value: 0 }, forge: { value: new T.Vector3(0, 0, -15) } },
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
    if (!batch || !batch.length) return;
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
