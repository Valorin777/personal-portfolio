import * as T from './three.module.min.js';
import { MeshoptDecoder } from './meshopt_decoder.module.js';
import { V, mix, smooth, clamp, tau, kit } from './lacquer.js';
const { sin, cos, pow, PI } = Math;
export async function loadTiger() {
  const l = new T.TextureLoader();
  const [b, albedo, normalMap] = await Promise.all([
    fetch('assets/tiger.bin', { credentials: 'same-origin', mode: 'cors' }).then((r) => r.arrayBuffer()),
    l.loadAsync('assets/tiger.webp'),
    l.loadAsync('assets/pelt.webp'),
    MeshoptDecoder.ready,
  ]);
  const [n, k, m, j] = new Uint32Array(b, 0, 4);
  const data = new Uint8Array(n * 16),
    ids = new Uint32Array(k);
  MeshoptDecoder.decodeGltfBuffer(data, n, 16, new Uint8Array(b, 16, m), 'ATTRIBUTES');
  MeshoptDecoder.decodeGltfBuffer(
    new Uint8Array(ids.buffer),
    k,
    4,
    new Uint8Array(b, 16 + m, j),
    'TRIANGLES',
  );
  const g = new T.BufferGeometry();
  function attribute(key, kind, stride, components, offset) {
    const buf = new T.InterleavedBuffer(new kind(data.buffer), stride);
    g.setAttribute(key, new T.InterleavedBufferAttribute(buf, components, offset, true));
  }
  attribute('position', Int16Array, 8, 3, 0);
  attribute('neck', Uint8Array, 16, 1, 6);
  attribute('normal', Int8Array, 16, 3, 8);
  attribute('uv', Uint16Array, 8, 2, 6);
  g.setIndex(new T.BufferAttribute(ids, 1));
  albedo.flipY = normalMap.flipY = false;
  return { g, albedo, normalMap };
}

// Coordinates are in metres, with +Z toward the viewer. Keep the muzzle
// and its whiskers on one joint while a second joint carries the lower fangs.
const vertex = `
 uniform float clock,jaw,energy,stride,bound,breathing,blink;
 uniform mat3 head;
 uniform vec4 joints[4];
 uniform vec3 shift;
 varying vec3 P,N,Q;
 varying vec2 U;
 varying float lip,detail,tip;
 #ifdef PART
 attribute float alloy;
 #else
 attribute float neck;
 #endif
 #ifdef FUR
 attribute vec4 comb;
 #endif
 mat2 turn(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
 void bone(inout vec3 p,inout vec3 n,vec2 origin,float angle){
 mat2 r=turn(angle);p.yz=r*(p.yz-origin)+origin;n.yz=r*n.yz;
 }
 void main(){
   vec3 p=position,n=normal;
   float mask=1.;detail=0.;tip=0.;
   #ifdef PART
    detail=alloy;
    if(alloy>5.5)mask=0.;
   #else
    p*=1.35;
    mask=neck;
   #endif
   Q=p;U=uv;
   #ifdef FUR
    p+=comb.xyz;tip=comb.w;
   #endif
   float side=sign(p.x);
   float cut=.853+.019*(1.-smoothstep(.0,.043,abs(p.x)))-.009*(1.-smoothstep(.985,1.043,p.z));
   lip=(1.-smoothstep(cut-.006,cut+.003,p.y))*smoothstep(.936,1.012,p.z)*(1.-smoothstep(.055,.078,abs(p.x)));
   #ifdef PART
    lip=step(2.5,alloy)*step(alloy,5.5);
   #endif
   #ifdef PART
     if(detail>1.5&&detail<2.5) {
       p.y+=.028*(1.-jaw)+.011;
       p.z-=.006;
     }
     if(detail>2.5&&detail<5.5) {
        p.z-=.04*(1.-jaw);
     }
   #endif
   if(mask>.001){
     float eyelid=(1.-smoothstep(.0,.034,length(vec2(abs(p.x)-.07,p.y-1.04))))*smoothstep(.98,1.,p.z);
     p.y-=blink*eyelid*max(p.y-1.03,0.)*.83;
     float ear=smoothstep(1.13,1.236,p.y)*smoothstep(.061,.144,abs(p.x));
     p.z-=ear*(.02+.075*jaw+.023*sin(clock*3.1+side));
     p.x+=ear*side*(.028+.013*cos(clock*2.35+side));
     p.y-=ear*(.014+.033*jaw);
     bone(p,n,vec2(.882,.934),lip*jaw*.891);
     #ifndef PART
      p.z-=.069*jaw*4.*lip*(1.-lip);
      p.y+=.014*jaw*mask*smoothstep(.99,1.09,p.z)*(1.-lip);
     #endif
     vec3 axis=vec3(0.,1.,.876);
     p=mix(p, axis+shift+head*(p-axis)*1.116,mask);
     n=mix(n,head*n,mask);
   }
   #ifdef PART
     if(detail>5.5){
        p.z+=bound*.063;
        p.y-=bound*.016;
     }
   #endif
    if(Q.z<-.62){
     float tail=(1.-smoothstep(-.736,-.621,Q.z));
     float phase=(.84-Q.y)*2.1;
     float angle=tail*(-.8-.29*sin(clock*.88-phase*.74)-.44*bound);
     bone(p,n,vec2(.828,-.65),-angle);
     p.x+=tail*(.96-Q.y)*.43*sin(clock*1.41-phase);
    }else if(Q.y<.91 && (Q.z>.19||Q.z<-.093)){
     bool fore=Q.z>.19;
     float splitX=Q.x-(fore?.028:0.);
     side=sign(splitX);
     int k=(fore?0:2)+(splitX>0.?1:0);
     vec4 j=joints[k];
     float att=1.-smoothstep(.31,.836,Q.y);
     att*=fore?smoothstep(.21,.41,Q.z+.17*abs(Q.x)):1.-smoothstep(-.29,-.091,Q.z-.12*abs(Q.x));
     att*=1.-smoothstep(.725,.806,Q.z);
     att*=mix(1.,smoothstep(.0,.126,abs(splitX)),smoothstep(.243,.437,Q.y));
     if(fore)att*=1.-.52*smoothstep(.32,.54,Q.y)*smoothstep(.57,.687,Q.z);
     float dz=fore?-.027*side:0.;
     float hock=fore?.124:.202;
     float elbow=fore?.429:.47;
     bone(p,n,vec2(hock,(fore?.554:-.497)+dz), j.z*(1.-smoothstep(hock-.046,hock+.043,Q.y))*att);
     bone(p,n,vec2(elbow,(fore?.506:-.359)+dz),j.y*(1.-smoothstep(elbow-.091,elbow+.087,Q.y))*att);
     bone(p,n,vec2(.75,(fore?.538:-.438)+dz),j.x*att);
     p.z+=j.w*att;
     p.x+=side*(.029+.072*bound)*(1.-smoothstep(.06,.68,Q.y))*att;
    }
    #ifndef PART
    float rib=(1.-mask)*smoothstep(.25,.57,Q.y);
    p.x*=1.+rib*(.073+.057*breathing+.095*stride);
    p.y+=rib*(.024*breathing+.037*stride*sin(5.3*Q.z+clock*13.2));
   #endif
   vec4 v=modelViewMatrix*vec4(p-vec3(0.,1.,.92),1.);
   P=v.xyz;N=normalMatrix*n;
   gl_Position=projectionMatrix*v;
 }
`;
const fragment = `
 uniform sampler2D skin,groove;
 uniform float clock,energy,blink,jaw;
 uniform vec3 fire;
 varying vec3 P,N,Q;
 varying vec2 U;
 varying float lip,detail,tip;
 float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 vec3 relief(vec3 dir){
   vec3 p1=dFdx(P),p2=dFdy(P);
   vec2 u=dFdx(U),v=dFdy(U);
   vec3 a=cross(p2,dir),b=cross(dir,p1);
   vec3 t=a*u.x+b*v.x,s=a*u.y+b*v.y;
   float k=inversesqrt(max(1.e-16,max(dot(t,t),dot(s,s))));
   vec3 sampleN=texture2D(groove,U).xyz*2.-1.;
   return normalize(dir+2.*k*(sampleN.x*t+sampleN.y*s));
 }
 void main(){
   vec3 V=normalize(-P);
   vec3 base=normalize(N),n=base;
   vec3 L=normalize(vec3(-.69,.815,.43)),back=normalize(vec3(.69,.64,-.6));
   float dist=length(fire-P);
   vec3 flame=energy*vec3(1.,.245,.033)/(1.+.8*dist*dist);
   float rim=pow(1.-clamp(dot(V,n),.0,1.),2.);
   float diffuse=max(0.,dot(n,L));
   float edge=pow(max(0.,dot(n,back)),2.);
   vec3 c;
   #ifdef PART
     c=vec3(.69,.57,.45)*(.23+.65*diffuse)+.187*rim;
     if(detail<1.5)c=vec3(.71,.55,.42)*(.37+.64*diffuse);
     if(detail>3.5)c=vec3(.257,.061,.041)*(.334+.42*diffuse+.12*abs(sin(99.*Q.x))+.23*rim);
     if(detail>5.5){
       c=vec3(.315,.272,.221)*(.48+diffuse*.8+rim)+.13*edge+vec3(.29,.169,.058)*pow(max(.0,dot(n,normalize(V+L))),13.);
     }
     if(detail>1.5&&detail<2.5) c*=.81+.21*smoothstep(.78,.87,Q.y);
     c+=flame*.61;
   #else
     vec3 raw=texture2D(skin,U).rgb;
     #ifndef FUR
       n=relief(n);
     #endif
     float charcoal=1.-smoothstep(.026,.277,max(raw.r,max(raw.g,raw.b)));
     float white=smoothstep(.18,.79,raw.b)*smoothstep(.22,.72,raw.g);
     float grain=hash(floor(U*5271.));
     float fibre=1.+(grain-.5)*.24;
     vec3 fur=mix(vec3(.089,.077,.082),vec3(.338,.295,.259),white)*(.4+.6*raw.r);
     float d=max(.0,dot(n,L));
     vec3 key=vec3(.88,.9,1.)*(.44+1.24*d);
     float sheen=pow(max(.0,dot(n,normalize(V+L))),13.);
     c=fur*key+sheen*vec3(.11,.134,.162)*(.42+.64*grain);
     float halo=pow(1.-clamp(dot(V,base),0.,1.),1.92);
     c+=rim*vec3(.22,.189,.147)*(1.-edge)*(.45+d);
     c+=vec3(1.,.341,.091)*(edge*(.48+.92*halo)+.24*halo);
     c+=vec3(.087,.016,.009)*max(0.,-base.y);
     // A front of heat travels beneath each dark stripe towards the face.
     float wave=.5+.5*cos(clock*1.91-Q.z*5.+3.7*Q.y);
     float embers=mix(.38,1.,wave)+energy*.63;
     vec3 molten=mix(vec3(.86,.114,.014),vec3(1.4,.51,.101),pow(wave,3.));
     vec2 face=vec2(abs(Q.x),Q.y);
     float muzzle=smoothstep(.927,1.023,Q.z)*(1.-smoothstep(.915,1.104,Q.y))*(1.-smoothstep(.064,.163,abs(Q.x)));
     float brow=smoothstep(.89,.99,Q.z)*(1.-smoothstep(.022,.058,length(face-vec2(.07,1.042))));
     float streak=charcoal*(1.-muzzle)*(1.-brow)*smoothstep(.064,.221,Q.y);
     c+=molten*streak*embers*(.54+.52*grain);
     c+=vec3(.54,.048,.009)*pow(max(0.,streak),.27)*.43;
     c*=fibre;
     c+=flame*(.39+.74*max(.0,dot(n,normalize(fire-P))));
     float nose=(1.-smoothstep(.022,.048,length((face-vec2(.0,.918))*vec2(.92,1.24))))*smoothstep(1.101,1.123,Q.z);
     c=mix(c,vec3(.114,.064,.053)+.18*sheen+.31*flame,nose);
     float voidMask=smoothstep(.014,.22,lip)*(1.-smoothstep(.76,.985,lip))*smoothstep(.035,.28,jaw);
     c=mix(c,vec3(.052,.009,.006)+flame*.77,voidMask);
     // The scan was cropped at ground height. Define each metacarpal
     // pad and four toe beans in the local paw plane for the leaping pose.
     if(Q.y<.048){
       vec2 pad=vec2(Q.x-(Q.x>.028?.16:-.092),Q.z-(Q.x>.028?.566:.619));
       float bean=length((pad+vec2(.0,.023))/vec2(.051,.039));
       for(int i=0;i<4;i++){
         float j=float(i)-1.5;
         vec2 toe=vec2(.043*j,.049-j*j*.012);
         bean=min(bean,length((pad-toe)/vec2(.019,.023)));
       }
       float cushion=1.-smoothstep(.74,1.02,bean);
       vec3 leather=vec3(.132,.082,.071)*(.91+.71*grain)+vec3(.074,.05,.032)*(1.-min(bean,1.));
       vec3 palm=mix(.47*c+vec3(.053,.028,.022),leather,cushion);
       c=mix(palm,c,smoothstep(.002,.029,Q.y));
     }
     if(Q.z>.985){
       vec2 q=(face-vec2(.0705,1.0395));
       q.y-=q.x*.382;
       q.y/=max(.075,1.-blink*.93);
       float lens=length(q/vec2(.0162,.0097));
       float iris=1.-smoothstep(.68,1.08,lens);
       float dark=1.-smoothstep(1.,1.43,lens);
       float pupil=1.-smoothstep(.67,1.,length(q/vec2(.0034,.009)));
       float spot=1.-smoothstep(.0,.0026,length(q-vec2(-.003,.003)));
       vec3 amber=vec3(1.47,.74,.095)*(1.26-.53*lens)+vec3(.51,.21,.019)*energy;
       c=mix(c,vec3(.045,.015,.008),dark);
       c=mix(c,amber*(1.-pupil*.98)+spot,iris);
       c+=vec3(.56,.111,.008)*exp(-lens*.84)*(.87+energy);
     }
     #ifdef FUR
       c+=tip*vec3(.16,.061,.014);
     #endif
   #endif
   c=mix(c,vec3(.19,.11,.08),.5*smoothstep(16.,40.,-P.z));
   gl_FragColor=vec4(c,1.);
 }
`;
// Tapered tufts share the coat's UVs and are animated by the same joints.
// Concentrate the longer guard hairs around the cheeks, shoulders and nape.
function guardHairs(g, lite) {
  const { position, normal, uv, neck } = g.attributes;
  let seed = 434;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const points = [],
    normals = [],
    map = [],
    joint = [],
    comb = [];
  const p = V(),
    n = V(),
    l = V(),
    u = V();
  for (let i = 0; i < position.count; i++) {
    if (rand() > (lite ? 0.18 : 0.59)) continue;
    p.fromBufferAttribute(position, i);
    const y = p.y * 1.35,
      z = p.z * 1.35,
      x = Math.abs(p.x * 1.35);
    if (y < 0.32 || z < -0.7 || (z > 1.003 && x < 0.127) || (y > 1.157 && x > 0.1)) continue;
    const tuft = smooth(z, 0.23, 0.78) * (1 - smooth(z, 0.93, 1.076)) * smooth(x, 0.063, 0.133);
    const len = (0.006 + rand() * 0.015) * (1 + tuft * 0.76);
    n.fromBufferAttribute(normal, i);
    l.set(n.x * 0.61 + rand() * 0.57 - 0.32, n.y - 0.68 + rand() * 0.5, n.z * 0.76 - 0.63 + rand() * 0.47)
      .normalize()
      .multiplyScalar(len);
    u.set(rand() - 0.5, rand() - 0.5, rand() - 0.5)
      .normalize()
      .multiplyScalar(0.0004 + 0.0014 * rand());
    for (const a of [-1, 1, 0]) {
      points.push(...p.toArray());
      normals.push(...n.toArray());
      joint.push(neck.getX(i));
      map.push(uv.getX(i), uv.getY(i));
      if (a === 0) comb.push(l.x, l.y, l.z, 1);
      else comb.push(u.x * a - n.x * 0.001, u.y * a - n.y * 0.001, u.z * a - n.z * 0.001, 0);
    }
  }
  const geo = new T.BufferGeometry();
  for (const [name, data, size] of [
    ['position', points, 3],
    ['normal', normals, 3],
    ['neck', joint, 1],
    ['uv', map, 2],
    ['comb', comb, 4],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(data, size));
  return geo;
}
function face(parent, mat) {
  const { node, ball, put, patch, fuse } = kit(mat);
  const jaw = node(parent);
  // Retractable claws ride on the same wrist rotations as the metacarpals.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const a = i - 1.5;
      const x = (side < 0 ? -0.094 : 0.158) + a * 0.041;
      const z = (side < 0 ? 0.618 : 0.593) - 0.009 * a * a;
      put(
        jaw,
        patch(13, 11, (u, v) => {
          const r = 0.0104 * pow(1 - v, 0.67);
          return [
            x + 0.008 * a * v + r * cos(u * tau),
            0.048 + 0.007 * v - 0.038 * v * v + r * sin(u * tau),
            z + 0.064 * v + 0.004 * sin(v * PI),
          ];
        }),
        6,
      );
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 15; i++) {
      const x = 0.044 + (i % 5) * 0.006,
        y = 0.878 + Math.floor(i / 5) * 0.009;
      const a = 0.242 * (0.74 + 0.26 * sin(i * 7)),
        b = (i - 7) * 0.006;
      put(
        jaw,
        patch(2, 12, (u, v) => {
          const r = 0.00071 * (1 - v * 0.95);
          return [
            side * (x + a * v),
            y + 0.033 * sin(v * 2) + b * v - 0.086 * v * v + (u - 0.5) * r * 2,
            1.088 + 0.087 * v - 0.186 * v * v + r * sin(PI * u),
          ];
        }),
        1,
      );
    }
    for (let i = 0; i < 4; i++) {
      put(
        jaw,
        patch(1, 9, (u, v) => [
          side * (0.097 + 0.106 * v),
          1.091 + 0.014 * sin(i * 8) + (0.073 + i * 0.013) * v + (u - 0.5) * 0.001 * (1 - v),
          1.007 + 0.04 * v - 0.1 * v * v,
        ]),
        1,
      );
    }
    for (const lower of [false, true]) {
      const f = lower ? -1 : 1;
      put(
        jaw,
        patch(16, 12, (u, v) => {
          const r = 0.0125 * pow(1 - v, 0.63);
          return [
            side * ((lower ? 0.042 : 0.056) + 0.005 * sin(v * PI)) + r * cos(u * tau),
            0.86 - f * v * (lower ? 0.039 : 0.078),
            1.064 + r * sin(u * tau) - 0.012 * v * v,
          ];
        }),
        lower ? 3 : 2,
      );
    }
    for (let i = 0; i < 3; i++)
      ball(jaw, [side * (0.006 + i * 0.011), 0.852, 1.061], [0.006, 0.011, 0.007], 2, 10);
  }
  ball(jaw, [0, 0.853, 1.032], [0.052, 0.014, 0.042], 4, 32);
  const mesh = fuse(jaw);
  mesh.frustumCulled = false;
  return jaw;
}
export function tiger(scene, lite, catalog, data) {
  const root = new T.Group();
  scene.add(root);
  const { patch, node } = kit();
  const plates = [],
    sheet = patch(28, 15, (u, v) => [(u - 0.5) * 0.49, (v - 0.5) * 0.31, 0.053 * sin(u * PI) * sin(v * PI)]);
  sheet.setAttribute(
    'alloy',
    new T.Float32BufferAttribute(new Float32Array(sheet.attributes.position.count).fill(10), 1),
  );
  for (let k = 0; k < 17; k++) plates.push({ m: { geometry: sheet }, pivot: node(scene), t: k / 16 });
  if (catalog) return { root, plates };
  const { g, albedo, normalMap } = data;
  const joints = Array.from({ length: 4 }, () => new T.Vector4());
  const head = new T.Matrix3(),
    basis = new T.Matrix4(),
    angles = new T.Euler();
  const shift = V();
  const uniforms = {
    skin: { value: albedo },
    groove: { value: normalMap },
    clock: { value: 0 },
    energy: { value: 0 },
    jaw: { value: 0 },
    blink: { value: 0 },
    fire: { value: V() },
    head: { value: head },
    shift: { value: shift },
    stride: { value: 0 },
    bound: { value: 0 },
    breathing: { value: 0 },
    joints: { value: joints },
  };
  function coat(defines = {}) {
    return new T.ShaderMaterial({
      defines,
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
      side: T.DoubleSide,
    });
  }
  for (const mesh of [new T.Mesh(g, coat()), new T.Mesh(guardHairs(g, lite), coat({ FUR: 1 }))]) {
    mesh.frustumCulled = false;
    root.add(mesh);
  }
  const jaw = face(root, coat({ PART: 1 }));
  const mouth = V(),
    heading = V(),
    paws = [V(), V(), V(), V()];
  const axis = V(1, 0, 0);
  function animate(
    t,
    {
      yaw = 0,
      pitch = 0,
      bite = 0,
      heat = 0,
      roll = 0,
      gait = 0,
      leap = 0,
      run = 0,
      walk = 1,
      beat = 0,
      blink = 0,
      breath = 0.5,
    } = {},
  ) {
    const open = clamp(bite);
    head.setFromMatrix4(basis.makeRotationFromEuler(angles.set(pitch, yaw, roll, 'YXZ')));
    const step = sin(gait);
    shift.set(
      0.026 * walk * step,
      -0.041 - 0.059 * run + 0.022 * breath + 0.032 * beat,
      0.018 * walk * cos(gait) + 0.042 * open,
    );
    uniforms.clock.value = t;
    uniforms.jaw.value = open;
    uniforms.energy.value = heat;
    uniforms.blink.value = blink;
    uniforms.stride.value = run;
    uniforms.bound.value = leap;
    uniforms.breathing.value = breath;
    jaw.visible = true;
    for (let i = 0; i < 4; i++) {
      const fore = i < 2,
        side = i % 2 ? 1 : -1;
      const theta = gait + (fore ? 0 : PI) + side * mix(PI / 2, 0.43, run) + 0.47;
      const reach = cos(theta),
        lift = Math.max(0, sin(theta));
      const action = mix(walk * 0.48, 1, run);
      const upper = fore ? 0.11 - reach * 0.85 - lift * 0.12 : -0.26 - reach * 0.93 - 0.29 * lift;
      const bend = fore ? -0.32 - 0.61 * lift : 0.39 + 0.88 * lift;
      const wrist = fore ? 1.31 * lift + 0.23 : -1.22 * lift - 0.15;
      const amount = action * (1 - leap);
      const j = joints[i].set(
        upper * amount + leap * (fore ? -1.27 + 0.11 * side : 1.04),
        bend * amount + leap * (fore ? -0.275 : 0.325),
        wrist * amount + leap * (fore ? 0.5 + 0.126 * side : -0.021),
        reach * amount * 0.105,
      );
      const foot = paws[i],
        dz = fore ? -0.027 * side : 0;
      foot.set(side * (fore ? 0.155 : 0.211), 0.012, fore ? 0.609 : -0.42);
      const pivot = (y, z, a) => {
        foot.y -= y;
        foot.z -= z;
        foot.applyAxisAngle(axis, a);
        foot.y += y;
        foot.z += z;
      };
      pivot(fore ? 0.124 : 0.202, (fore ? 0.554 : -0.497) + dz, j.z);
      pivot(fore ? 0.429 : 0.47, (fore ? 0.506 : -0.359) + dz, j.y);
      pivot(0.75, (fore ? 0.538 : -0.438) + dz, j.x);
      foot.z += j.w;
      foot.y -= 1;
      foot.z -= 0.92;
    }
    root.updateMatrixWorld(true);
    for (let i = 0; i < 4; i++) {
      paws[i].applyMatrix4(root.matrixWorld);
    }
    mouth
      .set(0, -0.139 - 0.065 * open, 0.225)
      .applyMatrix3(head)
      .add(shift);
    mouth.z -= 0.044;
    mouth.applyMatrix4(root.matrixWorld);
    heading.set(0, -0.035, 1).applyMatrix3(head).transformDirection(root.matrixWorld);
    uniforms.fire.value.copy(mouth);
    uniforms.fire.value.z -= 14;
  }
  return { root, plates, animate, mouth, heading, paws };
}
