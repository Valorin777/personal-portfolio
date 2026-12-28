// V-01. Parametric shell, headphones and a curved emissive display.
import * as T from './three.module.min.js';

const vertexShader = `
varying vec3 N, P, local;
varying vec2 coords;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  P=p.xyz; N=normalMatrix*normal; local=position; coords=uv;
  gl_Position=projectionMatrix*p;
}`;
const fragmentShader = `
uniform vec3 paint;
uniform float metal, polish, kind, blink, mood, clockTime, joy;
uniform vec2 gaze;
uniform sampler2D label;
varying vec3 N, P, local;
varying vec2 coords;
float band(float x, float pos, float w, float b){
 return 1.-smoothstep(w,w+b,abs(x-pos));
}
// Analytic strip lights and flags. No cubemap fetch or postprocessing pass.
vec3 studio(vec3 r,float b){
 float y=r.y+.08*r.x;
 float u=r.x-.15*r.y;
 float front=smoothstep(-.1,.18,r.z);
 float side=1.-abs(r.z);
 vec3 s=mix(vec3(.005,.009,.021),vec3(.32,.43,.65),smoothstep(.0,.85,y));
 s+=vec3(.5,.54,.64)*(1.-smoothstep(-.68,-.08,y));
 s+=vec3(.55,.72,1.)*band(y,-.38,.025,b+.12)*side;
 s+=vec3(3.2,3.8,5.1)*band(y,.51,.035,b+.025)*band(u,-.28,.49,b)*front;
 s+=vec3(4.,4.,4.1)*band(y,.72,.16,b+.04)*band(u,-.42,.34,b)*front;
 s+=vec3(2.4,2.95,4.)*band(r.z,-.29,.10,b+.03)*band(r.y,.23,.50,b+.2);
 s+=vec3(2.1,2.25,2.6)*band(u,.73,.11,b+.018)*band(y,.21,.36,b)*front;
 s+=vec3(5.,5.,5.)*band(u,-.86,.016,b)*front*band(y,.03,.43,b);
 s+=vec3(.78,1.05,1.9)*band(r.z,-.75,.15,b)*band(y,-.14,.42,b);
 s+=vec3(.7,.74,.87)*band(y,-.88,.085,b)*front;
 return s;
}
float heart(vec2 q){
 q.y-=sqrt(abs(q.x))*.53;
 return length(q)-.105;
}
void main(){
 vec3 n=normalize(N), v=normalize(-P);
 vec3 r=reflect(-v,n);
 float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
 vec3 ref=studio(r,polish);
 float light=dot(n,normalize(vec3(-.6,.89,.53)));
 vec3 diffuse=vec3(.075,.095,.15)+vec3(1.,.992,.98)*smoothstep(-.50,.84,light)*.96;
 diffuse+=vec3(.33,.4,.54)*pow(max(0.,dot(n,vec3(.948,.30,-.10))),4.);
 diffuse+=vec3(.16,.18,.25)*pow(max(0.,-n.y),5.);
 vec3 base=paint;
 if(kind==2.){
    vec4 printColor=texture2D(label,coords);
    base=mix(base,printColor.rgb,printColor.a);
 }
 vec3 rgb=mix(base*diffuse,base*(ref*.78+.015),metal);
 rgb+=ref*(.034+edge*.38)*(1.-metal*.9);
 rgb+=vec3(.064,.12,.20)*edge;
 if(kind==4.){
   float sideAO=1.-.7*smoothstep(1.37,1.74,abs(local.x))*(1.-smoothstep(.72,1.02,abs(local.y)));
   float lip=1.-.58*smoothstep(.71,.91,local.z);
   float seam=smoothstep(.0,.13,abs(local.z+.236));
   float ao=sideAO*lip*(.48+.52*seam);
   rgb*=ao;
   if(local.z>.47 && local.y>1.11 && local.x>.32){
     vec2 marking=local.xy-vec2(.65,1.225);
     marking.y+=.135*marking.x;
     float barcode=step(.49,fract(sin(floor(marking.x*93.))*129.));
     rgb*=1.-.81*barcode*band(marking.x,.0,.203,.002)*band(marking.y,.0,.044,.002);
   }
 }
 if(kind==3.) rgb=paint*1.35;
 if(kind==1.){
    vec2 pos=local.xy;
    float rim=smoothstep(1.09,1.5,abs(pos.x));
    rgb=vec3(.0018,.003,.008)+ref*(.011+.10*edge+.016*rim);
    rgb+=vec3(.012,.026,.067)*pow(max(0.,n.y),1.7);
    rgb+=vec3(.13,.21,.39)*edge;
    rgb+=vec3(.011,.016,.026)*band(r.y-.11*r.x,.28,.19,.16)*smoothstep(.15,.80,-r.x);
    vec2 q=pos-gaze;
    q.x=abs(q.x)-.502;
    q.y+=.028;
    float h=.24*blink;
    float d=length(vec2(q.x,q.y-clamp(q.y,-h,h)))-.139;
    d=max(d,abs(q.y)-.035-blink*.45);
    float smile=length(vec2(q.x,q.y+abs(q.x)*.94-.09)-vec2(clamp(q.x,-.165,.165),0.))-.068;
    smile=max(smile,abs(q.x)-.207);
    if(mood==1.) d=mix(d,smile,joy);
    if(mood==2.) d=mix(d,heart(q*.5)*2.,joy);
    if(mood==3.) d=mix(d,max(abs(q.x)-.215,abs(q.y)-.05),joy);
    vec2 grid=fract(pos*vec2(57.,57.))-.5;
    float dotLed=1.-smoothstep(.32,.53,length(grid));
    dotLed=mix(dotLed,.77,smoothstep(.004,.012,fwidth(pos.x)));
    vec3 blue=mix(vec3(.002,.145,1.),vec3(1.,.015,.15),float(mood==2.)*joy);
    float density=1.-smoothstep(-.005,.009,d);
    rgb+=blue*(1.9*exp(-abs(d)*19.)+.47*exp(-abs(d)*6.5));
    rgb+=(blue*1.9+vec3(.66,1.02,1.2))*(.25+.9*dotLed)*density;
    rgb+=vec3(.002,.006,.012)*dotLed*(1.-smoothstep(.45,.87,abs(pos.y)));
    rgb*=1.+.037*sin(pos.y*47.+clockTime*5.);
 }
 // Shoulder roll-off keeps reflections distinct from white enamel.
 rgb=mix(rgb,1.-exp(-rgb*1.45),smoothstep(.62,1.28,rgb));
 gl_FragColor=vec4(clamp(rgb,0.,1.),1.);
 #include <colorspace_fragment>
}`;
const tau = 2 * Math.PI;
const ease = (t) => t * t * (3 - 2 * t);
const sat = (t) => Math.max(0, Math.min(1, t));
function decal() {
  const c = document.createElement('canvas');
  c.width = c.height = 768;
  const ctx = c.getContext('2d');
  ctx.translate(384, 384);
  ctx.fillStyle = '#10141e';
  for (let i = 0; i < 120; i++) {
    ctx.fillRect(-1.5, -361, 3, i % 5 === 0 ? 24 : 11);
    ctx.rotate(tau / 120);
  }
  ctx.save();
  ctx.translate(-150, -101);
  ctx.scale(5.36, 5.36);
  ctx.fill(new Path2D('M0 1h12l9 18 9-18h12L26.5 33h-11ZM45 1H56L40.5 33h-11Z'));
  ctx.restore();
  ctx.font = 'bold 30px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('V A L O R I N', 0, 165);
  ctx.fillStyle = '#1046ff';
  ctx.fillRect(-44, -202, 88, 21);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
// Each ring is z, horizontal and vertical radii, roundness, vertical offset.
function shell(rings, segments = 112) {
  const points = [],
    indices = [],
    uv = [];
  const sp = (v, n) => Math.sign(v) * Math.pow(Math.abs(v), n);
  rings.forEach(([z, w, h, n = 0.72, y = 0], j) => {
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * tau;
      points.push(w * sp(Math.cos(a), n), y + h * sp(Math.sin(a), n), z);
      uv.push(i / segments, j / (rings.length - 1));
      if (j) {
        const a = (j - 1) * segments + i,
          b = (j - 1) * segments + ((i + 1) % segments);
        indices.push(a, b, a + segments, b, b + segments, a + segments);
      }
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
function build() {
  const root = new T.Group();
  const uniforms = {
    blink: { value: 1 },
    gaze: { value: new T.Vector2() },
    mood: { value: 0 },
    joy: { value: 0 },
    clockTime: { value: 0 },
    label: { value: decal() },
  };
  function mat(color, metal = 0, polish = 0.04, kind = 0) {
    return new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        ...uniforms,
        paint: { value: new T.Color(color) },
        metal: { value: metal },
        polish: { value: polish },
        kind: { value: kind },
      },
    });
  }
  const armor = mat(0xf8f8fb, 0, 0.03, 4),
    ivory = mat(0xfafaf8, 0, 0.065),
    ice = mat(0xa1adbc, 0.76, 0.1),
    rubber = mat(0x171b23, 0.08, 0.28),
    black = mat(0x080a11, 0.38, 0.07);
  const chrome = mat(0xfefeff, 0.98, 0.015),
    blue = mat(0x0b45ff, 0.24, 0.046),
    wire = mat(0x12131a, 0, 0.09);
  const glass = mat(0x000000, 0, 0.032, 1),
    brand = mat(0xf3f4f4, 0.14, 0.08, 2),
    led = mat(0x1678ff, 0, 0, 3);
  function part(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  function mesh(parent, g, m, x = 0, y = 0, z = 0) {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  function ring(parent, r, w, z, m) {
    return mesh(parent, new T.TorusGeometry(r, w, 10, 88), m, 0, 0, z);
  }
  function disc(parent, r, h, z, m) {
    const o = mesh(parent, new T.CylinderGeometry(r, r, h, 80), m, 0, 0, z);
    o.rotation.x = Math.PI / 2;
    return o;
  }
  function cable(parent, points, r, m) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    return mesh(parent, new T.TubeGeometry(path, 64, r, 10, false), m);
  }
  // Rear shell, split housing, suspension, seals.
  const back = part(root),
    front = part(root),
    screen = part(root);
  mesh(
    back,
    shell([
      [-1.42, 0.002, 0.002],
      [-1.416, 0.31, 0.25],
      [-1.38, 0.74, 0.58],
      [-1.31, 1.07, 0.83],
      [-1.2, 1.3, 1.04],
      [-1.02, 1.51, 1.21],
      [-0.81, 1.64, 1.31],
      [-0.52, 1.714, 1.38],
      [-0.32, 1.73, 1.397],
      [-0.265, 1.72, 1.38],
      [-0.24, 1.68, 1.34],
      [-0.24, 0.001, 0.001],
    ]),
    armor,
  );
  mesh(
    root,
    shell([
      [-0.62, 0.001, 0.001],
      [-0.54, 1.4, 1.17],
      [-0.3, 1.712, 1.37],
      [-0.19, 1.712, 1.37],
      [0.12, 1.61, 1.26],
      [0.46, 1.28, 1.06],
      [0.58, 0.001, 0.001],
    ]),
    rubber,
  );
  mesh(
    front,
    shell([
      [-0.24, 0.01, 0.01],
      [-0.24, 1.68, 1.33],
      [-0.207, 1.72, 1.383],
      [-0.16, 1.734, 1.397],
      [0.14, 1.738, 1.39],
      [0.37, 1.718, 1.369],
      [0.59, 1.675, 1.31],
      [0.78, 1.596, 1.219],
      [0.89, 1.51, 1.116],
      [0.93, 1.437, 1.03],
      [0.94, 1.22, 0.84],
      [0.94, 0.001, 0.001],
    ]),
    armor,
  );
  function bezel(parent, s, z, m) {
    const o = mesh(
      parent,
      shell([
        [-0.13, 0.01, 0.01],
        [-0.13, 1.44, 0.95],
        [-0.08, 1.53, 1.04],
        [-0.03, 1.564, 1.064],
        [0.015, 1.554, 1.055],
        [0.07, 1.485, 0.995],
        [0.07, 0.001, 0.001],
      ]),
      m,
      0,
      -0.045,
      z,
    );
    o.scale.set(s, s, 1);
  }
  bezel(front, 1.033, 0.812, black);
  bezel(front, 1.019, 0.872, chrome);
  bezel(screen, 1.006, 0.913, rubber);
  bezel(screen, 0.987, 0.966, chrome);
  // Convex visor with a continuous polar grid, curved in both dimensions.
  const lens = [
    [0.87, 1.41, 0.917],
    [0.958, 1.51, 1.003],
    [1, 1.513, 1.001],
  ];
  for (let i = 0; i < 35; i++) {
    const t = (((i + 1) / 35) * Math.PI) / 2;
    lens.push([
      1 + 0.525 * Math.sin(t),
      1.513 * Math.cos(t) + 0.0001,
      1.001 * Math.cos(t) + 0.0001,
      0.71 + Math.sin(t) * 0.12,
    ]);
  }
  mesh(screen, shell(lens, 160), glass, 0, -0.045, 0);
  const core = part(front, 0, -0.006, 0.8);
  disc(core, 0.84, 0.28, 0, black);
  ring(core, 0.73, 0.044, 0.16, chrome);
  ring(core, 0.55, 0.026, 0.173, blue);
  disc(core, 0.49, 0.05, 0.16, brand);
  mesh(core, new T.CircleGeometry(0.46, 80), brand, 0, 0, 0.19);
  const chin = part(root, 0, -1.3, -0.07);
  chin.rotation.x = Math.PI / 2;
  disc(chin, 0.68, 0.14, 0.01, rubber);
  ring(chin, 0.605, 0.057, 0.086, chrome);
  disc(chin, 0.54, 0.08, 0.116, ice);
  ring(chin, 0.47, 0.028, 0.157, blue);
  disc(chin, 0.42, 0.029, 0.16, black);
  // Visible electronics in the gap between the visor and its frame.
  const coil = part(screen, 0, -0.045, 0.797);
  coil.rotation.y = Math.PI;
  disc(coil, 0.827, 0.12, 0.038, black);
  for (const [r, m] of [
    [0.817, ice],
    [0.712, chrome],
    [0.681, blue],
    [0.566, chrome],
    [0.51, led],
    [0.42, ice],
    [0.32, blue],
    [0.21, led],
  ]) {
    ring(coil, r, 0.021, 0.113, m);
  }
  const contacts = new T.InstancedMesh(new T.BoxGeometry(0.012, 0.091, 0.052), chrome, 72);
  const pin = new T.Object3D();
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * tau;
    pin.position.set(0.62 * Math.cos(a), 0.62 * Math.sin(a), 0.115);
    pin.rotation.z = a + Math.PI / 2;
    pin.updateMatrix();
    contacts.setMatrixAt(i, pin.matrix);
  }
  coil.add(contacts);
  const circuit = part(front, 0, 0, -0.255);
  circuit.rotation.y = Math.PI;
  disc(circuit, 1.08, 0.06, 0, black);
  ring(circuit, 1.02, 0.04, 0.034, chrome);
  for (let i = 0; i < 3; i++) ring(circuit, 0.65 + i * 0.1, 0.015, 0.04, blue);
  const bearing = part(root, 0, -1.23, -0.07);
  bearing.rotation.x = Math.PI / 2;
  disc(bearing, 0.34, 0.15, 0.02, chrome);
  ring(bearing, 0.31, 0.033, 0.1, blue);
  const springs = part(root, 0, -1.15, -0.07);
  springs.rotation.x = Math.PI / 2;
  for (let i = 0; i < 7; i++) ring(springs, 0.275, 0.04, 0.2 * i, i % 2 ? blue : chrome);
  const ears = [];
  for (const side of [-1, 1]) {
    const g = part(root, side * 1.63, -0.04, -0.09);
    g.rotation.y = (side * Math.PI) / 2;
    const pad = part(g),
      cap = part(g);
    ears.push({ g, pad, cap, side });
    ring(g, 0.724, 0.139, 0.005, rubber);
    disc(g, 0.78, 0.28, 0.09, rubber);
    ring(g, 0.769, 0.059, 0.166, chrome);
    disc(pad, 0.804, 0.17, 0.265, ice);
    ring(pad, 0.803, 0.024, 0.223, black);
    ring(pad, 0.804, 0.016, 0.278, chrome);
    ring(pad, 0.759, 0.078, 0.358, blue);
    disc(pad, 0.74, 0.092, 0.402, blue);
    disc(cap, 0.695, 0.05, 0.456, rubber);
    ring(cap, 0.659, 0.034, 0.49, chrome);
    disc(cap, 0.63, 0.039, 0.505, black);
    ring(cap, 0.588, 0.048, 0.522, ivory);
    mesh(cap, new T.CircleGeometry(0.587, 96), brand, 0, 0, 0.561);
    const grooves = new T.InstancedMesh(new T.BoxGeometry(0.012, 0.029, 0.048), rubber, 96);
    const dummy = new T.Object3D();
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * tau;
      dummy.position.set(0.803 * Math.cos(a), 0.803 * Math.sin(a), 0.251);
      dummy.rotation.z = a;
      dummy.updateMatrix();
      grooves.setMatrixAt(i, dummy.matrix);
    }
    pad.add(grooves);
    for (let i = 0; i < 3; i++) {
      const a = (tau * i) / 3 + 0.12;
      const screw = part(cap, 0.72 * Math.cos(a), 0.72 * Math.sin(a), 0.443);
      disc(screw, 0.046, 0.023, 0, black);
      ring(screw, 0.033, 0.006, 0.012, chrome);
      mesh(screw, new T.BoxGeometry(0.05, 0.009, 0.008), ice, 0, 0, 0.015).rotation.z = a;
    }
    // Patch cables and jack collars on the underside.
    const harness = part(root);
    harness.scale.x = side;
    const drop = side > 0 ? 0 : 0.18;
    cable(
      harness,
      [
        [1.89, -0.58, -0.16],
        [1.98, -1.05, -0.16],
        [1.89, -1.52 - drop, -0.2],
        [1.48, -1.66 - drop, -0.38],
        [1.1, -1.4, -0.64],
        [1.08, -1.03, -0.74],
      ],
      0.048,
      blue,
    );
    cable(
      harness,
      [
        [1.79, -0.56, 0.04],
        [1.76, -1.27, 0.14],
        [1.34, -1.58, -0.05],
        [0.91, -1.35, -0.21],
        [0.84, -1.08, -0.29],
      ],
      0.025,
      wire,
    );
    cable(
      harness,
      [
        [1.82, 0.38, -0.54],
        [2.02, 0.87, -0.87],
        [1.83, 1.1, -1.02],
        [1.44, 1.06, -1.08],
        [1.11, 0.7, -1.17],
      ],
      0.027,
      wire,
    );
    for (const [x, y, z] of [
      [1.94, -0.83, -0.16],
      [1.79, -0.86, 0.047],
    ]) {
      const plug = part(harness, x, y, z);
      plug.rotation.x = Math.PI / 2;
      disc(plug, 0.083, 0.22, -0.064, chrome);
      disc(plug, 0.076, 0.085, 0.077, black);
      ring(plug, 0.069, 0.012, 0.08, ice);
    }
    for (let i = 0; i < 3; i++) {
      const dot = part(front, side * (1.205 + 0.08 * i), -0.97 + 0.059 * i, 0.934 - 0.014 * i);
      dot.rotation.x = 0.65;
      dot.rotation.y = side * 0.45;
      disc(dot, 0.035, 0.01, 0, black);
      ring(dot, 0.033, 0.005, 0.009, chrome);
    }
  }
  // Rear access hatch.
  const hatch = part(back, 0, 0, -1.387);
  hatch.rotation.y = Math.PI;
  disc(hatch, 0.64, 0.06, 0, rubber);
  ring(hatch, 0.61, 0.038, 0.03, chrome);
  mesh(hatch, new T.CircleGeometry(0.56, 72), brand, 0, 0, 0.051);
  for (let i = -3; i <= 3; i++)
    mesh(back, new T.BoxGeometry(0.064, 0.21, 0.018), black, i * 0.115, -0.87, -1.268).rotation.x = -0.38;
  const sensor = part(front, 0, 1.217, 0.776);
  sensor.rotation.x = -0.76;
  disc(sensor, 0.082, 0.026, 0, chrome);
  disc(sensor, 0.064, 0.03, 0.013, black);
  disc(sensor, 0.025, 0.02, 0.036, led);
  return {
    root,
    uniforms,
    explode(t) {
      back.position.z = -1.52 * t;
      front.position.z = 0.42 * t;
      screen.position.z = 1.94 * t;
      chin.position.y = -1.3 - t * 1.62;
      springs.visible = coil.visible = circuit.visible = t > 0.035;
      springs.scale.z = t;
      contacts.rotation.z = t * 1.29;
      for (const { g, cap, pad, side } of ears) {
        g.position.x = side * (1.63 + t * 0.82);
        cap.position.z = t * 1.37;
        pad.position.z = t * 0.54;
        cap.rotation.z = t * 1.2 * side;
      }
    },
  };
}

export function mount(container) {
  const canvas = container.querySelector('canvas');
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(26, 1, 0.1, 65);
  const model = build(),
    u = model.uniforms;
  scene.add(model.root);
  camera.position.z = 12.8;
  const bio = container.hasAttribute('data-bio');
  const hit = container.querySelector('button');
  let awake = false,
    active = true,
    raf = 0,
    t = 0,
    last = 0,
    ratio = 1.6,
    slow = 0;
  let gx = 0,
    gy = 0,
    x = 0,
    y = 0,
    yaw = 0,
    drag = null,
    spin = 0,
    release = 0,
    joy = 0,
    mood = 0;
  const resize = () => {
    const w = container.clientWidth;
    const size = Math.min(1730, Math.round(w * ratio));
    if (w > 0 && canvas.width !== size) {
      renderer.setSize(size, size, false);
      draw(0);
    }
  };
  ratio = Math.min(1.75, devicePixelRatio);
  resize();
  new ResizeObserver(resize).observe(container);
  const reset = () => {
    gx = gy = 0;
  };
  window.addEventListener(
    'pointermove',
    (ev) => {
      if (!awake || ev.pointerType === 'touch' || drag) return;
      gx = (ev.clientX / innerWidth) * 2 - 1;
      gy = (ev.clientY / innerHeight) * 2 - 1;
    },
    { passive: true },
  );
  document.documentElement.addEventListener('pointerleave', reset);
  hit.onpointerdown = (e) => {
    if (!active || e.button !== 0) return;
    drag = { x: e.clientX, from: yaw };
    hit.setPointerCapture(e.pointerId);
  };
  hit.onpointermove = (e) => {
    if (drag) spin = drag.from + (e.clientX - drag.x) * 0.016;
  };
  hit.onlostpointercapture = () => {
    if (!drag) return;
    release = t + 0.25;
    drag = null;
  };
  function emote() {
    mood = (mood % 3) + 1;
    joy = t + 1.6;
  }
  hit.onpointerup = (e) => {
    if (drag && Math.abs(e.clientX - drag.x) < 6) emote();
  };
  hit.onclick = (e) => {
    if (!e.detail) emote();
  };
  hit.onkeydown = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      spin += (e.key === 'ArrowRight' ? 1 : -1) * 1.12;
      release = t + 0.9;
    }
  };
  function draw(dt) {
    const f = 1 - Math.exp(-dt * 7);
    x += (gx - x) * f;
    y += (gy - y) * f;
    if (!drag && t > release) spin += (Math.round(spin / tau) * tau - spin) * f;
    yaw += (spin - yaw) * (1 - Math.exp(-dt * 13));
    const p = active ? Number(container.dataset.travel || 0) : 0;
    const move = ease(sat(p * 1.74));
    const bob = active ? Math.sin(t * 1.67) : 0;
    const pitch = 0.115 + y * 0.32 + bob * 0.045 - move * 0.33;
    const turn =
      (bio ? 0.45 : -0.53) +
      (x * 0.55 + yaw) * (1 - move) -
      move * 0.67 -
      ease(sat((p - 0.49) / 0.4)) * 2.43 +
      0.054 * Math.sin(t * 0.89);
    const roll = (bio ? -0.124 : 0.153) - x * 0.11 + 0.042 * Math.sin(t * 1.46) + move * 0.24;
    model.root.rotation.set(pitch, turn, roll, 'ZXY');
    model.root.position.y = 0.12 + 0.08 * bob;
    model.explode(move);
    model.root.scale.setScalar(1 - 0.365 * move + 0.18 * ease(sat((p - 0.64) / 0.36)));
    u.gaze.value.set(x * 0.128, -y * 0.083);
    const blinkAt = (t + 1.3) % 4.8;
    u.blink.value = active ? 1 - Math.exp(-Math.pow((blinkAt - 4.3) * 13, 2)) : 1;
    u.mood.value = mood;
    u.joy.value = active ? ease(sat(Math.min((joy - t) * 5, (1.6 - joy + t) * 7))) : 0;
    u.clockTime.value = t;
    renderer.render(scene, camera);
  }
  function loop(now) {
    raf = 0;
    if (
      !awake ||
      !active ||
      document.hidden ||
      container.hasAttribute('data-sleep') ||
      document.querySelector('dialog[open]')
    )
      return;
    const ms = last ? now - last : 16;
    last = now;
    const dt = Math.min(0.06, ms / 1000);
    t += dt;
    draw(dt);
    // Ignore isolated stalls when deciding whether to shrink the buffer.
    slow = ms > 36 ? slow + 1 : Math.max(0, slow - 2);
    if (slow >= 10 && ratio > 0.83) {
      ratio = Math.max(0.82, ratio * 0.76);
      resize();
      slow = 0;
    }
    raf = requestAnimationFrame(loop);
  }
  function play() {
    active = !document.documentElement.hasAttribute('data-still');
    hit.disabled = !active;
    if (!active) {
      x = y = t = yaw = spin = gx = gy = 0;
      draw(0);
    } else if (!raf && awake) {
      last = 0;
      raf = requestAnimationFrame(loop);
    }
  }
  new IntersectionObserver(([entry]) => {
    awake = entry.isIntersecting;
    play();
  }).observe(container);
  document.addEventListener('visibilitychange', play);
  document.addEventListener('reelstate', play);
  document.addEventListener('motionchange', play);
  container.addEventListener('resume', play);
  canvas.addEventListener('webglcontextlost', () => container.classList.remove('rendered'));
  canvas.addEventListener('webglcontextrestored', () => {
    draw(0);
    container.classList.add('rendered');
  });
  draw(0);
  container.classList.add('rendered');
  play();
}
