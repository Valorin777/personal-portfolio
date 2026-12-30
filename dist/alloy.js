import * as T from './three.module.min.js';
const { sin, cos, PI } = Math;
// Each leaf has a full rounded edge. Trace the profile in a smoothly
// transported frame so hard highlights run continuously around the bend.
function blank(layer) {
  const u = layer,
    spine = new T.CurvePath();
  const pt = (x, y, z) => new T.Vector3(x, y, z);
  const a = pt(-1.39, 0.9 + 0.14 * u, -0.08),
    b = pt(-0.18, -0.81, 0.16),
    c = pt(1.33, 1.11 - 0.18 * u, -0.18);
  spine.add(new T.CubicBezierCurve3(a, pt(-1.12, 0.53, 0.2), pt(-0.75, -0.81, 0.16), b));
  spine.add(new T.CubicBezierCurve3(b, pt(0.43, -0.81, 0.16), pt(0.89, 0.82, -0.2), c));
  const slices = 136,
    corners = 6,
    positions = [],
    coords = [],
    indices = [];

  const cross = [];
  for (let j = 0; j < 4; j++)
    for (let k = 0; k <= corners; k++) {
      const angle = ((j + k / corners) * PI) / 2;
      const dx = j === 0 || j === 3 ? 1 : -1,
        dz = j < 2 ? 1 : -1;
      const X = 0.912 * dx + 0.088 * cos(angle),
        Z = 0.35 * dz + 0.65 * sin(angle);
      cross.push([X, Z]);
      if (k === corners && j % 2 === 0)
        for (let l = 1; l < 10; l++) cross.push([0.912 * dx * (1 - 0.2 * l), dz]);
    }
  const m = cross.length;
  for (let k = -4; k <= slices + 4; k++) {
    const t = Math.max(0, Math.min(1, k / slices)),
      c = spine.getPoint(t),
      tang = spine.getTangent(t);
    const roll = 0.45 * cos(t * PI * 1.7 + 0.3) + 0.26 * sin(PI * t) - 0.19 * u;
    const side = pt(-tang.y, tang.x, 0).normalize().applyAxisAngle(tang, roll),
      up = pt().crossVectors(tang, side).normalize();
    const width = 0.29 + 0.104 * sin(t * PI) + 0.028 * u + 0.02 * cos(3 * PI * t);
    const bevel = ((k < 0 ? k : k > slices ? k - slices : 0) * PI) / 8;
    const shrink = 0.02 * (1 - cos(bevel));
    for (let j = 0; j < m; j++) {
      const [x, z] = cross[j];
      const p = c
        .clone()
        .addScaledVector(side, x * (width - shrink))
        .addScaledVector(up, z * (0.033 - shrink) + 0.042 * (1 - x * x))
        .addScaledVector(tang, 0.02 * sin(bevel));
      p.x += u * (0.21 * (t - 0.5) - 0.085) + 0.23 * (u * u - 0.5) * (t - 0.5);
      p.y += u * 0.075 * sin(PI * t);
      p.z += u * 0.79;
      positions.push(p.x, p.y, p.z);
      coords.push(t, (x + 1) * 0.5);
      if (k < slices + 4) {
        const i = (k + 4) * m + j,
          n = (k + 4) * m + ((j + 1) % m);
        indices.push(i, n, i + m, n, n + m, i + m);
      }
    }
  }
  for (const idx of [0, (slices + 8) * m]) {
    const len = positions.length / 3,
      center = pt();
    for (let j = 0; j < m; j++) center.add(pt().fromArray(positions, (idx + j) * 3));
    center.divideScalar(m);
    positions.push(...center.toArray());
    coords.push(idx ? 1 : 0, 0.5);
    for (let j = 0; j < m; j++) {
      positions.push(...positions.slice((idx + j) * 3, (idx + j) * 3 + 3));
      coords.push(idx ? 1 : 0, coords[(idx + j) * 2 + 1]);
      const a = len + j + 1,
        b = len + 1 + ((j + 1) % m);
      indices.push(len, idx ? a : b, idx ? b : a);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(coords, 2));
  geo.computeVertexNormals();
  // Sample both rails, including the cut faces. These points are used
  // to optically centre the mark as the visible silhouette changes.
  geo.userData.rails = [];
  const point = new T.Vector3();
  for (let n = 0; n <= slices; n += 4)
    for (const edge of [0, m / 2]) {
      point.fromArray(positions, 3 * ((n + 4) * m + edge));
      geo.userData.rails.push(point.clone());
    }
  return geo;
}
const vertexShader = `
uniform float flatten;
varying vec3 vn,eye; varying vec2 st;
void main(){
 vec3 origin=mix(position,vec3((uv.x-.5)*1.6,uv.y-.5,0.),flatten);
 vec4 v=modelViewMatrix*vec4(origin,1.);
 eye=-v.xyz; vn=normalMatrix*normal; st=uv;
 gl_Position=projectionMatrix*v;
}`;
const fragmentShader = `
varying vec3 vn,eye;varying vec2 st;
uniform float time,slice,gap,coat;
uniform sampler2D sheet;
uniform vec3 pigment;
float line(float u,float w,float a){return 1.-smoothstep(w,w+a,abs(u));}
float panel(vec2 p,vec2 size,float a){vec2 b=1.-smoothstep(size,size+a,abs(p));return b.x*b.y;}
float noise(vec2 p){
 vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
}
vec3 environment(vec3 d,float r){
 float x=d.x,y=d.y,z=d.z;
 float v=y+.16*x+.13*z;
 float u=x-.21*y;
 vec3 c=vec3(.002,.003,.006)+vec3(.016,.022,.035)*smoothstep(.0,.6,v);
 c+=vec3(.8,.88,1.)*smoothstep(.04,.81,v)*.87;
 c+=vec3(1.,.98,.93)*(.08+.8*smoothstep(-1.,-.1,v))*(1.-smoothstep(-.42,-.07,v));
 c*=1.-.98*line(u-.25*z,.17,.04+r)*smoothstep(-.03,.22,y);
 c*=1.-.99*line(y+.77-.14*z,.13,.06+r);
 c+=vec3(.81,.88,1.)*panel(vec2(x+.1,z-.43),vec2(.75,.085),r+.028)*smoothstep(.0,.46,y)*3.;
 c+=vec3(.85,.91,1.)*line(v-.21,.011,r+.008)*2.1;
 c+=vec3(.74,.87,1.)*line(v-.235,.001,.004+r)*1.6;
 c+=vec3(.94,.97,1.)*line(v+.088,.03,r+.012)*(.01+.81*smoothstep(-.62,.76,z));
 c+=vec3(1.,.99,.98)*panel(vec2(u+.58,v-.3),vec2(.125,.52),r+.05)*2.;
 c+=vec3(.93,.975,1.)*panel(vec2(u-.78,v+.04),vec2(.051,.72),r+.025)*2.7;
 c+=vec3(.69,.78,.97)*line(u-.87,.015,r+.005)*smoothstep(-.6,.6,v);
 c+=vec3(.04,.105,.94)*line(.36*x+y+.57,.031,.17)*smoothstep(.04,.9,z);
 c*=1.-.955*line(x-.47*y-.21,.094,r+.05)*smoothstep(-.5,.1,z);
 return c;
}
void main(){
 vec3 n=normalize(vn),v=normalize(eye);
 n=faceforward(n,-v,n);
 float a=abs(dot(n,v)),f=pow(1.-a,3.8);
 vec3 d=reflect(-v,n);
 float turn=.24*sin(time*.64)+.11*sin(time*.28);
 d.xz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*d.xz;
 float edge=smoothstep(.937,.994,abs(st.y*2.-1.));
 float lip=smoothstep(.91,.995,abs(st.x*2.-1.));
 edge=max(edge,lip);
 float free=max(step(.999,abs(slice)),gap);
 float ao=mix(.025+.7*edge,1.,free);
 vec3 light=environment(d,.012+.035*(1.-edge));
 float grain=noise(gl_FragCoord.xy)-.5;
 vec3 color=light*(mix(pigment,vec3(1.),f*.85))*(1.+.046*grain);
 color+=pigment*(.018+.12*abs(n.y))*mix(.08,.51,edge);
 color+=vec3(1.)*pow(max(0.,dot(d,normalize(vec3(-.5,.6,.51)))),140.)*4.;
 color*=ao;
 color=color*(1.+color*.18)/(1.+color*.89);
 if(coat>0.){
   float swipe=smoothstep(-.18,.18,1.42*coat-st.x-.21+.12*(st.y-.5));
   color=mix(color,texture2D(sheet,st).rgb,swipe);
 }
 gl_FragColor=vec4(clamp(color,0.,1.),1.);
 #include <colorspace_fragment>
}`;
export function sculpture(scene) {
  const group = new T.Group();
  scene.add(group);
  const palette = [
    new T.Color(0.89, 0.921, 0.965),
    new T.Color(0.012, 0.045, 1.26),
    new T.Color(1.42, 0.049, 0.004),
  ];
  const pigment = palette[0].clone();
  const leaves = Array.from({ length: 17 }, (_, i) => {
    const u = i / 8 - 1;
    const mat = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      side: T.DoubleSide,
      uniforms: {
        flatten: { value: 0 },
        sheet: { value: null },
        coat: { value: 0 },
        time: { value: 0 },
        slice: { value: u },
        gap: { value: 0 },
        pigment: { value: pigment.clone() },
      },
    });
    const mesh = new T.Mesh(blank(u), mat);
    group.add(mesh);
    return mesh;
  });
  return { group, leaves, palette };
}
