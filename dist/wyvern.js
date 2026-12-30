import * as T from './three.module.min.js';
import { MeshoptDecoder } from './meshopt_decoder.module.js';
import { V, mix, smooth, clamp, tau, kit } from './lacquer.js';
const { sin, cos, pow, PI } = Math;
export async function stone() {
  const l = new T.TextureLoader();
  const [b, albedo, normalMap] = await Promise.all([
    fetch('assets/drake.bin', { credentials: 'same-origin', mode: 'cors' }).then((r) => r.arrayBuffer()),
    l.loadAsync('assets/drake.webp'),
    l.loadAsync('assets/normals.webp'),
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
  attribute('hinge', Uint8Array, 16, 1, 6);
  attribute('normal', Int8Array, 16, 3, 8);
  attribute('uv', Uint16Array, 8, 2, 6);
  g.setIndex(new T.BufferAttribute(ids, 1));
  albedo.flipY = normalMap.flipY = false;
  return { g, albedo, normalMap };
}

// In local space +Z points into the lens. Bind the chin along its real hinge,
// curve the neck back into the chest, then turn the skull inside the same skin.
const vertex = `
 varying vec3 P,N,source;
 varying vec2 U;
 uniform float pitch,yaw,jaw,beat,clock,bank;
 mat2 turn(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
 #ifdef CROWN
  attribute float hinge;
 #endif
 void main(){
  source=position;U=uv;
  vec3 p=position,nn=normal;
  #ifdef CROWN
   mat2 bite=turn(jaw*hinge);
   vec2 joint=vec2(.515,.15);
   p.yz=joint+bite*(p.yz-joint);
   nn.yz=bite*nn.yz;
   float horn=smoothstep(.64,.9,p.y)*smoothstep(.06,.166,abs(p.x));
   p.xyz+=vec3(.084*sign(p.x),.124,-.029)*horn;
   p-=vec3(0.,.56,.092);
   float neck=(1.-smoothstep(.055,.432,position.y))*smoothstep(-.21,.075,.194-position.z);
   neck*=1.-hinge;
   float crown=1.-neck;
   mat2 tilt=turn(mix(pitch,.89,neck)),pan=turn(-yaw*crown);
   p.yz=tilt*p.yz;p.xz=pan*p.xz;
   nn.yz=tilt*nn.yz;nn.xz=pan*nn.xz;
   p.z-=.36*neck;
   p.y-=.07*neck;
   p.x+=.051*sin(clock*1.52)*crown;
   p.y+=.038*beat*crown;
  #elif defined(FAN)
   float x=abs(p.x),s=sign(p.x);
   float distal=smoothstep(.15,2.52,x);
   float trail=max(0.,-.67-p.z);
   float drive=clock*3.47-.43*x-.56*trail;
   float lift=sin(drive);
   float flex=clamp(x*.48,0.,1.);
   float fan=.21+lift*.64+.27*cos(drive)*distal+s*bank*.26;
   float finger=sin(drive-.94)*.31;
   p.y+=trail*(.15*sin(drive-.83)-.16)*flex;
   mat2 far=turn(s*finger);
   if(x>1.16){
    p.xy=far*(p.xy-vec2(s*1.16,.145))+vec2(s*1.16,.145);
    nn.xy=far*nn.xy;
   }
   vec2 shoulder=vec2(.186*s,-.263);
   p.xy=turn(s*fan)*(p.xy-shoulder)+shoulder;
   nn.xy=turn(s*fan)*nn.xy;
   p.z+=.355*cos(drive)*distal;
  #else
   float sway=max(0.,-position.z-1.42);
   p.x+=sway*.235*sin(clock*2.7-sway*1.72);
   p.y-=sway*(.13+.14*sin(clock*1.97-sway*1.6));
  #endif
  vec4 eye=modelViewMatrix*vec4(p,1.);
  P=eye.xyz;N=normalMatrix*nn;
  gl_Position=projectionMatrix*eye;
 }`;
const fragment = `
 varying vec3 P,N,source;
 varying vec2 U;
 uniform sampler2D skin,groove;
 uniform float energy,breathing,clock;
 uniform vec3 fire;
 const vec3 hot=vec3(1.,.165,.013);
 float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float grain(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),mix(hash(a+vec2(0.,1.)),hash(a+vec2(1.)),f.x),f.y);}
 vec3 relief(vec3 dir){
  vec3 p1=dFdx(P),p2=dFdy(P);
  vec2 u=dFdx(U),v=dFdy(U);
  vec3 a=cross(p2,dir),b=cross(dir,p1);
  vec3 t=a*u.x+b*v.x,s=a*u.y+b*v.y;
  float k=inversesqrt(max(1.e-16,max(dot(t,t),dot(s,s))));
  vec3 detail=texture2D(groove,U).xyz*2.-1.;
  return normalize(dir+1.3*k*(t*detail.x+s*detail.y));
 }
 float shine(vec3 n,vec3 v,vec3 l,float power){return pow(max(0.,dot(n,normalize(l+v))),power);}
 void main(){
  vec3 n=normalize(N),v=normalize(-P);
  vec3 base=vec3(.11,.105,.108),emission=vec3(0.);
  float spike=0.,rough=.64,ao=1.,membrane=0.,eye=0.,tooth=0.;
  float patina=grain(source.xy*271.+source.z*97.);
  #ifdef CROWN
   n=relief(n);
   vec3 tint=texture2D(skin,U).xyz;
   spike=smoothstep(.08,.55,tint.r-tint.b)*smoothstep(.45,.87,tint.r);
   vec3 col=vec3(.155,.152,.162);
   float scale=dot(tint,vec3(.2,.72,.08));
   float jawline=(1.-smoothstep(.53,.595,source.y))*smoothstep(.302,.411,source.y)*smoothstep(.102,.19,source.z);
   tooth=smoothstep(.36,.79,min(tint.r,tint.b))*jawline;
   ao=.19+.81*smoothstep(.1,.54,scale);
   float gold=smoothstep(.45,.99,tint.r);
   base=col*(.4+scale*1.41)*(.82+.21*patina);
   base=mix(base,vec3(.31,.237,.19)*(.13+.97*scale),spike);
   base=mix(base,vec3(.97,.676,.424),tooth);
   float mouth=smoothstep(.065,.21,tint.r-tint.g)*jawline;
   base=mix(base,vec3(.34,.023,.007),mouth);
   vec3 socket=(vec3(abs(source.x),source.yz)-vec3(.092,.602,.192))/vec3(.037,.022,.046);
   eye=(1.-smoothstep(.69,1.3,length(socket)))*smoothstep(.35,.91,tint.r);
   float iris=1.-smoothstep(.0013,.0036,abs(abs(source.x)-.092));
   emission=vec3(2.8,.346,.009)*eye*(1.-iris*.94)*(1.+energy);
   emission+=vec3(.83,.057,.003)*exp(-dot(socket,socket)*.62);
   // Back of the mouth falls away into shadow as the lower jaw opens.
   float cavern=1.-smoothstep(.154,.226,source.z);
   base*=1.-cavern*mouth*.93;
   emission+=hot*mouth*(.034+energy*energy*3.79)*(.45+.65*cavern);
   emission+=vec3(.59,.045,.009)*spike*(.12+energy*.58)*smoothstep(.05,.81,scale);
   float throat=smoothstep(.1,.186,source.z)*smoothstep(.08,.3,source.y)*(1.-smoothstep(.37,.445,source.y))*(1.-smoothstep(.03,.13,abs(source.x)));
   emission+=hot*(.086+breathing*.31+energy*1.83)*throat*(1.-scale);
   rough=.62-.14*spike;
  #elif defined(FAN)
   if(!gl_FrontFacing)n=-n;
   float bend=min(U.x,1.-U.x);
   float rib=1.-smoothstep(.0,.034,bend);
   float veins=sin(U.y*85.+sin(U.x*39.+U.y*30.)*.67+2.7*grain(U*27.));
   float top=smoothstep(.015,.096,U.y)*(1.-smoothstep(.925,1.,U.y));
   float film=smoothstep(.003,.051,bend)*top;
   #ifdef STRUT
   film=0.;
   ao=.35+.33*patina+.2*veins;
   #endif
   membrane=film;
   vec2 ray=vec2(U.x*19.,U.y*5.);
   float streaks=grain(ray*3.)*.45+grain(ray*9.)*.24+grain(ray)*.38;
   float tissue=.24+.8*streaks+.12*veins+.069*patina;
   base=mix(vec3(.067,.064,.06),vec3(.21,.036,.014)*tissue,film);
   float glow=pow(U.y,.66)*.42+smoothstep(.3,2.3,abs(source.x))*.32+.177*energy;
   emission=vec3(1.,.105,.008)*film*tissue*pow(glow,2.)*.86;
   emission+=hot*vec3(.74,1.,1.)*(1.-smoothstep(.002,.021,bend))*smoothstep(.2,.5,U.y)*.087;
   rough=.8;
  #else
   vec3 side=mix(vec3(.122,.108,.103),vec3(.207,.182,.153),smoothstep(.53,.89,patina));
   float plate=sin(source.z*102.+sin(source.x*65.+source.y*16.)*1.6);
   base=side*(.83+.14*plate);
   ao=.47+.34*patina;
  #endif
  vec3 light=normalize(vec3(-.72,.92,.376));
  vec3 red=normalize(vec3(.878,.056,-.476));
  vec3 back=normalize(vec3(-.1,-.72,-.814));
  float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
  vec3 fromFire=fire-P;
  float distance2=dot(fromFire,fromFire);
  vec3 fdir=normalize(fromFire);
  float radiance=energy*.97/(.57+distance2*.49);
  float lit=clamp(dot(n,light),0.,1.);
  float glint=shine(n,v,light,mix(130.,20.,rough));
  vec3 key=vec3(.88,.913,1.)*(1.17*lit+.14)+vec3(.27,.135,.11)*max(0.,n.x);
  vec3 c=key*base*ao+vec3(.71,.78,.9)*(.28*glint+.06*pow(lit,2.))*ao;
  c+=vec3(.26,.281,.34)*rim*max(.0,n.y+.29)*ao;
  float edge=max(0.,dot(n,red));
  float edge2=max(0.,dot(n,back));
  c+=vec3(1.,.253,.061)*(1.77*pow(edge,3.)+shine(n,v,red,44.)*1.21+rim*edge)*ao;
  c+=vec3(1.,.108,.013)*(pow(edge2,3.)*1.11+shine(n,v,back,31.)*.65)*ao;
  c*=1.-membrane*.5;
  c+=vec3(1.,.246,.028)*radiance*(.26+max(0.,dot(n,fdir))*1.28+shine(n,v,fdir,17.));
  c+=emission;
  c=1.-exp(-c*1.234);
  c+=max(0.,emission.r-.74)*.11;
  float veil=smoothstep(14.7,22.,-P.z);
  c=mix(c,vec3(.116,.088,.081),.48*veil);
  gl_FragColor=vec4(c,1.);
 }`;

export function wyvern(scene, low, catalog, data) {
  const root = new T.Group();
  scene.add(root);
  const uniforms = {
    skin: { value: data?.albedo },
    groove: { value: data?.normalMap },
    jaw: { value: 0 },
    pitch: { value: 0 },
    yaw: { value: 0 },
    beat: { value: 0 },
    clock: { value: 0 },
    energy: { value: 0 },
    fire: { value: V(0, 0, -12) },
    bank: { value: 0 },
    breathing: { value: 0 },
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
  const body = coat(),
    { node, ball, put, fuse, patch } = kit(body);
  const plates = [];
  const sheet = patch(28, 15, (u, v) => [
    (u - 0.5) * 0.49,
    (v - 0.5) * 0.31,
    0.053 * sin(u * PI) * sin(v * PI),
  ]);
  sheet.setAttribute(
    'alloy',
    new T.Float32BufferAttribute(new Float32Array(sheet.attributes.position.count).fill(10), 1),
  );
  for (let k = 0; k < 17; k++) {
    const pivot = node(scene);
    plates.push({ m: { geometry: sheet }, pivot, t: k / 16 });
  }
  if (catalog) return { root, plates };
  const { g } = data;
  const head = new T.Mesh(g, coat({ CROWN: 1 }));
  root.add(head);
  const hull = node(root),
    mem = node(root),
    bones = node(root);
  function lamina(group, origin, side, spine, forward, width, length, relief) {
    const geo = patch(4, 4, (u, t) => {
      const x = 2 * u - 1,
        p = origin.clone();
      p.addScaledVector(side, x * width * (0.69 + 0.41 * sin(PI * t) - 0.68 * t * t));
      p.addScaledVector(forward, length * (t - 0.5 - 0.22 * x * x));
      p.addScaledVector(
        spine,
        relief * ((0.22 + 0.69 * (1 - Math.abs(x)) + 0.36 * t) * sin(t * 2.7) - 0.16 + 0.38 * t),
      );
      return p.toArray();
    });
    put(group, geo, 1);
  }
  function tube(group, pts, res = 20, d = 10, span = 1, scales = 0) {
    const line = new T.CatmullRomCurve3(
      pts.map(([x, y, z]) => V(x, y, z)),
      false,
      'catmullrom',
      0.42,
    );
    const width = new T.CatmullRomCurve3(
      pts.map((p) => V(p[3], 0, 0)),
      false,
      'catmullrom',
      0.44,
    );
    const f = line.computeFrenetFrames(res, false);
    const geo = patch(d, res, (u, v) => {
      const i = Math.round(v * res),
        a = u * tau,
        r = Math.max(0.0007, width.getPoint(v).x) * (1 + 0.026 * sin(v * 64));
      const b = line
        .getPoint(v)
        .addScaledVector(f.normals[i], sin(a) * r)
        .addScaledVector(f.binormals[i], cos(a) * r * span);
      return b.toArray();
    });
    put(group, geo, 0);
    if (scales) {
      const steps = low ? Math.round(scales * 0.8) : scales;
      for (let i = 0; i < steps; i++) {
        const v = (i + 0.52) / steps,
          size = width.getPoint(v).x;
        const j = Math.round(v * res),
          per = steps < 20 ? 9 : Math.ceil(5 + size * 52);
        const along = line.getTangent(v);
        for (let k = 0; k < per; k++) {
          const a = (tau * (k + 0.46 * (i % 2))) / per;
          const n = f.normals[j].clone().multiplyScalar(sin(a)).addScaledVector(f.binormals[j], cos(a));
          const basis = V().crossVectors(n, along).normalize();
          const p = line.getPoint(v).addScaledVector(n, size * 0.984);
          lamina(
            group,
            p,
            basis,
            n,
            along,
            (size * 3.98) / per,
            (line.getLength() * 1.64) / steps,
            0.185 * size * (0.84 + 0.16 * cos(i * 63 + a)),
          );
        }
      }
    }
  }
  // Ribcage flows into the tail, with a second chain of dorsal spines.
  tube(
    hull,
    [
      [0, -0.24, -0.405, 0.018],
      [0, -0.286, -0.588, 0.232],
      [0, -0.329, -0.888, 0.284],
      [0, -0.319, -1.34, 0.228],
      [0, -0.319, -1.74, 0.248],
      [0, -0.268, -2.16, 0.144],
      [0, -0.183, -2.66, 0.102],
      [0, -0.142, -3.18, 0.06],
      [0, -0.14, -3.78, 0.033],
      [0, -0.168, -4.32, 0.006],
    ],
    64,
    24,
    1,
    39,
  );
  for (let i = 0; i < 32; i++) {
    const k = i / 31,
      z = -0.787 - k * 3.48,
      r = 0.34 * pow(1 - k, 2) + 0.035,
      y = -0.3 + r + 0.206 * k;
    const h = (0.163 - 0.119 * k) * (1 + 0.18 * sin(i * 3.4));
    tube(
      hull,
      [
        [0, y - 0.123, z, 0.067 * (1 - 0.79 * k)],
        [0, y, z - 0.041, 0.051 * (1 - 0.78 * k)],
        [0, y + h * 0.54, z - 0.11, 0.023 * (1 - 0.8 * k)],
        [0, y + h, z - 0.245, 0.001],
      ],
      9,
      6,
    );
  }
  // Bat anatomy: a flexing elbow, wrist, five radiating fingers and a
  // scalloped skin panel per digit. The trailing edge lags the leading spar.
  const hands = [];
  for (const side of [-1, 1]) {
    const convert = (p) => p.map(([x, y, z, r]) => [x * side, y, z, r]);
    const shoulder = [0.168, -0.25, -0.872, 0.152],
      elbow = [0.732, -0.072, -1.117, 0.076],
      wrist = [1.278, 0.293, -0.486, 0.07];
    const leading = [
      shoulder,
      [0.452, -0.151, -0.932, 0.108],
      elbow,
      [0.974, 0.145, -0.758, 0.071],
      wrist,
      [1.34, 0.393, -0.436, 0.034],
      [1.365, 0.443, -0.386, 0.014],
      [1.349, 0.456, -0.35, 0.001],
    ];
    tube(bones, convert(leading), 32, 13, 1, 18);
    ball(bones, [side * 1.268, 0.294, -0.49], [0.089, 0.075, 0.079], 1, 13);
    tube(
      bones,
      convert([
        [0.642, -0.111, -1.1, 0.063],
        [0.749, -0.021, -1.164, 0.039],
        [0.803, -0.026, -1.342, 0.001],
      ]),
      14,
      9,
    );
    for (let k = 0; k < 7; k++) {
      const u = k / 7,
        x = 0.845 + u * 0.425,
        y = -0.016 + 0.29 * u,
        z = -0.94 + 0.49 * u;
      tube(
        bones,
        convert([
          [x, y, z, 0.043],
          [x - 0.03, y + 0.063, z + 0.014, 0.029],
          [x - 0.043, y + 0.13, z - 0.052, 0.001],
        ]),
        9,
        7,
      );
    }
    const lines = [
      [
        wrist,
        [1.74, 0.314, -0.515, 0.062],
        [2.413, 0.156, -0.837, 0.037],
        [2.923, -0.027, -1.06, 0.02],
        [3.458, -0.456, -1.414, 0.001],
      ],
      [
        wrist,
        [1.704, 0.21, -0.738, 0.037],
        [2.19, 0.004, -1.093, 0.031],
        [2.583, -0.226, -1.49, 0.018],
        [2.875, -0.687, -1.947, 0.001],
      ],
      [
        wrist,
        [1.566, 0.159, -0.86, 0.043],
        [1.927, -0.036, -1.37, 0.029],
        [2.069, -0.378, -1.71, 0.016],
        [2.081, -0.823, -2.242, 0.001],
      ],
      [
        wrist,
        [1.313, 0.098, -0.948, 0.042],
        [1.407, -0.153, -1.45, 0.025],
        [1.343, -0.452, -1.844, 0.017],
        [1.188, -0.768, -2.301, 0.001],
      ],
      [
        wrist,
        [0.974, 0.145, -0.758, 0.067],
        elbow,
        [0.679, -0.326, -1.664, 0.023],
        [0.445, -0.626, -2.08, 0.002],
      ],
      [
        wrist,
        [0.931, 0.109, -0.697, 0.002],
        [0.455, -0.152, -0.934, 0.002],
        [0.223, -0.25, -1.224, 0.002],
        [0.12, -0.311, -1.842, 0.002],
      ],
    ];
    const ribs = lines.map(
      (ps) =>
        new T.CatmullRomCurve3(
          convert(ps).map(([x, y, z]) => V(x, y, z)),
          false,
          'catmullrom',
          0.438,
        ),
    );
    for (let i = 0; i < lines.length - 1; i++) {
      if (i < 4) tube(bones, convert(lines[i]), 24, 9);
      put(
        mem,
        patch(low ? 12 : 19, low ? 17 : 29, (u, v) => {
          const stretch = sin(u * PI);
          const sag = stretch * 0.26 * pow(v, 3.8);
          const alpha = v - sag - 0.019 * pow(v, 13) * (1 + sin(76 * u + i) + 0.5 * sin(46 * u)) * stretch;
          const point = ribs[i].getPoint(alpha).lerp(ribs[i + 1].getPoint(alpha), u);
          point.y -= sin(v * PI) * stretch * 0.103 + 0.008 * sin(u * 23 + i) * v * stretch;
          return point.toArray();
        }),
        0,
      );
    }
    // Opposed hooked claws.
    for (const rear of [false, true]) {
      const ox = side * (rear ? 0.142 : 0.178),
        oy = rear ? -0.348 : -0.322,
        oz = rear ? -1.57 : -0.915;
      const limb = node(root, ox, oy, oz);
      const upper = [0, 0, 0, 0.107],
        joint = [0.213, -0.165, -0.23, 0.081],
        palm = [0.155, -0.367, 0.059, 0.071];
      tube(
        limb,
        convert([upper, [0.124, -0.109, -0.103, 0.098], joint, [0.206, -0.281, -0.109, 0.089], palm]),
        18,
        12,
        1,
        14,
      );
      ball(limb, [side * 0.154, -0.378, 0.095], [0.093, 0.069, 0.085], 0, 12);
      for (let j = 0; j < 4; j++) {
        const u = j - 1.6;
        tube(
          limb,
          convert([
            [0.156 + u * 0.026, -0.379, 0.103, 0.034],
            [0.15 + u * 0.053, -0.413, 0.182, 0.027],
            [0.145 + u * 0.065, -0.49, 0.174, 0.017],
            [0.146 + u * 0.069, -0.523, 0.115, 0.001],
          ]),
          12,
          8,
        );
      }
      limb.scale.setScalar(rear ? 0.9 : 1);
      fuse(limb);
      hands.push({ limb, side, rear });
    }
  }
  fuse(hull);
  fuse(mem).material = coat({ FAN: 1 });
  fuse(bones).material = coat({ FAN: 1, STRUT: 1 });
  root.traverse((o) => {
    o.frustumCulled = false;
  });
  const mouth = V(),
    heading = V();
  const headAngles = new T.Euler();
  function animate(t, { yaw, pitch, bite, heat, roll }) {
    const beat = sin(t * 3.47);
    const air = 0.5 + 0.5 * sin(t * 2.7);
    for (const [name, value] of Object.entries({
      yaw,
      pitch,
      jaw: bite * 0.83 - 0.045 + 0.034 * air,
      clock: t,
      beat,
      energy: heat,
      breathing: air,
      bank: roll,
    }))
      uniforms[name].value = value;
    for (const { limb, side, rear } of hands) {
      limb.rotation.set(
        (rear ? 0.93 : -0.072) + 0.184 * sin(t * 3.47 + side * 0.4) - 0.159 * bite,
        -side * 0.416,
        side * (0.104 + 0.11 * beat),
      );
    }
    root.updateMatrixWorld(true);
    headAngles.set(pitch, yaw, 0, 'YXZ');
    mouth.set(0, -0.107 - bite * 0.058, 0.187).applyEuler(headAngles);
    mouth.y += 0.038 * beat;
    mouth.x += 0.051 * sin(t * 1.52);
    mouth.applyMatrix4(head.matrixWorld);
    heading.set(0, -0.236, 1).applyEuler(headAngles).transformDirection(head.matrixWorld);
    uniforms.fire.value.copy(mouth);
    uniforms.fire.value.z -= 14;
  }
  return { root, plates, animate, mouth, heading };
}
