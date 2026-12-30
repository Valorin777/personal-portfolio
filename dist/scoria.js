import * as T from './three.module.min.js';

// Height, central slopes and a separate noise field. A mip chain keeps the
// hot flecks from turning into pixel noise towards the horizon.
function basalt(random, lite) {
  const size = 256,
    data = new Uint8Array(size * size * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = random() * 256;
    data[i + 3] = random() * 256;
  }
  const h = (x, y) => data[4 * (((y & 255) << 8) + (x & 255))];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = 4 * (y * size + x);
      data[i + 1] = 128 + 0.49 * (h(x + 1, y) - h(x - 1, y));
      data[i + 2] = 128 + 0.49 * (h(x, y + 1) - h(x, y - 1));
    }
  const texture = new T.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = lite ? T.LinearMipmapNearestFilter : T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = lite ? 1 : 2;
  texture.needsUpdate = true;
  return texture;
}

const common = `
  uniform sampler2D crust;
  uniform float floorY, travel, visibility, time;
  vec4 field(vec2 p){return texture2D(crust,(p+.5)/256.)-.5;}
  const mat2 turn=mat2(.8,.6,-.6,.8);
`;

const stoneVertex =
  common +
  `
  varying vec3 world;
  varying float height, ridge;
  uniform float offset;
  void main(){
    vec2 pos=position.xz+vec2(0.,offset);
    vec2 p=pos-vec2(0.,travel);
    vec4 bed=field(p*.52);
    vec4 slab=field(turn*p*1.41);
    vec4 chip=field(p*4.62);
    float side=smoothstep(.72,5.7,abs(pos.x)+1.2*bed.a+.54*slab.a);
    height=.57*bed.x+.39*slab.x+.23*chip.x;
    ridge=side;
    float relief=(.184+side*.78)*height+.043*chip.r;
    relief+=side*(.04+max(0.,.26+bed.a+slab.a*.54)*.59);
    world=vec3(pos.x,floorY+relief-.036,pos.y);
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`;

const stoneFragment =
  common +
  `
  varying vec3 world;
  varying float height, ridge;
  void main(){
    vec3 eye=cameraPosition-world;
    float depth=eye.z;
    float row=.5+eye.y*2.0054/depth;
    float edge=smoothstep(.681,.784,row+ridge*.008);
    edge*=(1.-smoothstep(27.,35.,depth))*(1.-smoothstep(13.,16.,abs(world.x)));
    if(edge<.002) discard;
    vec2 pos=world.xz-vec2(0.,travel);
    vec4 a=field(pos*1.09);
    vec4 b=field(turn*pos*3.1+a.ga*.84);
    vec4 c=field(pos*8.39+b.ar*.84);
    vec4 d=field(turn*pos*19.7+c.ra*.96);
    vec4 e=field(pos*45.4+d.ar*.76);
    #ifdef FULL
      vec4 f=field(turn*pos*107.8+e.ra);
      e+=.54*f;
    #endif
    // Broken glassy ridges, scattered chunks and porous matte clinker.
    vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
    vec2 bumps=.74*(turn*b.gb)+.9*c.gb+1.12*(turn*d.gb)+1.22*e.gb;
    vec3 n=normalize(normal+vec3(bumps.x,0.,bumps.y));
    vec3 v=normalize(eye);
    vec3 sun=normalize(vec3(-world.x*.04,.29,-1.));
    float face=max(0.,dot(n,sun));
    float flash=max(0.,dot(n,normalize(sun+v)));
    float grain=.53*b.x+.52*c.r+.39*d.r+.38*e.r;
    float rock=smoothstep(-.31,.43,grain+.92*height);
    float pit=smoothstep(-.34,.17,.42*d.r+.51*e.a+.39*c.a+height*.48);
    float grit=.17+.83*pit;
    vec3 base=mix(vec3(.012,.01,.011),vec3(.143,.132,.131),rock);
    vec3 col=base*grit*(.48+.85*face);
    float rim=(.129*face*face+.31*pow(flash,23.)+.19*pow(flash,74.))*grit;
    col+=mix(vec3(1.,.51,.27),vec3(.42,.39,.39),ridge*.85)*rim;
    // Rifts appear where loose plates break over hotter underlying slag.
    float split=abs(a.a+.45*b.a+.22*c.a+.109*d.a+.065*e.r);
    float line=1.-smoothstep(.0,.046,split);
    float deposit=.64*a.x+.5*b.x+.32*c.x+.26*d.r+.18*e.a;
    float clinker=smoothstep(.31,.61,deposit)*(.37+.62*pit);
    float vein=smoothstep(.084,.51,deposit+.08*e.a)*line;
    float coal=smoothstep(.547,.78, d.a+.82*e.a+.48*c.a)*smoothstep(.014,.3,deposit);
    float gas=(.93+.07*sin(time*6.37+pos.y*6.8+pos.x*3.));
    float hot=gas*(.78*vein+1.23*coal+.24*clinker);
    col+=vec3(.4,.046,.006)*(clinker+vein+.079*max(0.,1.-split*6.)*pit);
    col+=vec3(1.59,.32,.017)*hot+vec3(.15,.38,.098)*hot*hot;
    // Horizon scatter is in projected space to meet the photographic sky.
    float haze=exp(-max(0.,row-.684)*11.8);
    float central=exp(-abs(eye.x/depth)*2.84);
    col=mix(col,vec3(.54,.286,.155)*(.46+.54*central),haze*.81);
    gl_FragColor=vec4(col,edge*visibility);
  }`;

const impact =
  common +
  `
  uniform vec4 marks[COUNT];
  attribute float slot;
  varying vec2 uv0;
  varying float age;
  varying vec3 point;
`;

const trackVertex =
  impact +
  `
  void main(){
    vec4 mark=marks[int(slot)];
    age=time-mark.z;
    uv0=position.xy;
    uv0.y*=-1.;
    vec2 offset=uv0*vec2(.63,.87);
    point=vec3(mark.x+offset.x,floorY+.022,mark.y+travel+offset.y);
    gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
    if(age<0.||age>1.3)gl_Position=vec4(2.,2.,2.,1.);
  }`;

const trackFragment =
  common +
  `
  varying vec2 uv0;
  varying float age;
  varying vec3 point;
  void main(){
    vec2 p=point.xz-vec2(0.,travel);
    vec4 a=field(p*15.3);
    vec4 b=field(p*47.7);
    vec2 u=uv0+.077*a.ra+.037*b.ar;
    float heel=length(vec2(u.x,u.y+.086)*vec2(.84,1.))-.167;
    vec2 toes=vec2(abs(u.x),u.y);
    float toe=length((toes-vec2(.084,.227))*vec2(1.0,.73))-.069;
    float outer=length((toes-vec2(.235,.138))*vec2(1.,.8))-.071;
    float cut=min(heel,min(toe,outer));
    float crush=.78*a.a+.67*b.r+.46*b.a+.28*a.x;
    float ember=exp(-28.*abs(cut-.006))*(.48+.85*crush);
    float scar=1.-smoothstep(.0,.046,abs(cut+.022*crush));
    float shards=smoothstep(.36,.79,crush+scar*.28);
    float chips=smoothstep(.04,.51,crush);
    float glow=exp(-dot(u,u)*4.37);
    float heat=max(.0,1.-age*1.22);
    float flare=exp(-age*13.4);
    vec3 color=vec3(.027,.016,.009);
    color+=heat*(vec3(1.67,.39,.026)*max(0.,ember)+vec3(.43,.079,.011)*glow*chips);
    color+=heat*vec3(1.51,.64,.144)*shards*glow;
    color+=vec3(1.,.48,.117)*glow*flare*(.64+.92*crush);
    float alpha=(1.-smoothstep(.43,1.25,age))*visibility;
    alpha*=min(1.,glow*(.25+.41*chips+.45*flare)+.73*(1.-smoothstep(-.02,.058,cut))+.41*scar+.67*shards*glow);
    gl_FragColor=vec4(color,alpha*(1.-smoothstep(.78,1.,length(uv0))));
  }`;

const debrisVertex =
  impact +
  `
  attribute vec4 seed;
  varying vec4 tone;
  varying float smoke;
  void main(){
    vec4 mark=marks[int(slot)];
    age=time-mark.z;
    smoke=step(1.,seed.w);
    uv0=position.xy;
    float life=mix(.28+.39*seed.w,.55+.58*seed.y,smoke);
    if(age<0.||age>life){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    float t=age+.024*seed.z;
    vec3 origin=vec3(mark.x,floorY+.027,mark.y+travel);
    float arc=6.283185*seed.x+mark.w;
    float thrust=.67+fract(seed.w)*fract(seed.w)*5.61;
    vec3 kick=vec3(sin(arc)*thrust,.87+5.23*seed.y,cos(arc)*thrust-2.);
    kick.x+=1.99*sign(origin.x);
    float fade=1.-smoothstep(.18,1.,age/life);
    vec3 v;
    if(smoke>.5){
      float spread=.09+.91*t;
      point=origin+vec3(kick.x*.54*t,t*(.94+1.52*seed.z),kick.z*.61*t);
      point.y+=.077;
      vec2 shape=vec2(1.44,.97)*spread*(.63+.69*fract(seed.w));
      v=point+vec3(uv0*shape,0.);
      tone=vec4(seed.xyz,fade*visibility*(.46+.33*seed.y));
    }else{
      point=origin+kick*t;
      point.y-=7.4*t*t;
      vec2 dir=normalize(kick.xy-vec2(0.,14.8*t)+point.xy*(kick.z+11.)/max(2.,14.-point.z));
      float size=.0063+.0129*seed.z*seed.z;
      vec2 streak=dir*uv0.x*(size+.014*thrust)+vec2(-dir.y,dir.x)*uv0.y*size;
      v=point+vec3(streak,0.);
      float spark=seed.w*.52+seed.z*.48;
      tone.rgb=mix(vec3(.61,.091,.005),vec3(1.42,.38,.015),smoothstep(.04,.31,spark));
      tone.gb+=vec2(.63,.45)*smoothstep(.6,.9,spark)*exp(-t*1.67);
      tone.a=fade*visibility*(.76+.24*cos(54.*t+seed.y*42.))*smoothstep(-.01,.036,point.y-floorY);
    }
    gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
  }`;

const debrisFragment =
  common +
  `
  varying vec2 uv0;
  varying float age,smoke;
  varying vec4 tone;
  void main(){
    if(smoke<.5){
      float r=length(uv0*vec2(1.,1.-.41*uv0.x));
      gl_FragColor=vec4(tone.rgb,tone.a*(1.-smoothstep(.14,1.,r)));
      return;
    }
    vec2 p=uv0*2.91+tone.xy*221.;
    p.y-=age*1.37;
    vec4 first=field(p);
    vec4 swirl=field(turn*p*2.25+first.ra*1.45);
    vec4 fine=field(p*6.61+swirl.ar*1.76);
    float ash=.57*first.a+.36*swirl.r+.24*fine.a;
    float rim=length(uv0+first.gb*.17+swirl.ar*.15);
    float cloud=smoothstep(.02,.73,.68-rim+ash*.87);
    vec3 light=mix(vec3(.096,.074,.068),vec3(.54,.437,.357),.42+ash+.23*uv0.y);
    light+=vec3(.86,.194,.028)*exp(-age*5.7)*(.51+ash-uv0.y*.33);
    gl_FragColor=vec4(light,tone.a*cloud);
  }`;

export function scoria(scene, lite = false) {
  let state = 14387;
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const count = lite ? 8 : 12;
  const marks = Array.from({ length: count }, () => new T.Vector4(0, 0, -99, 0));
  const uniforms = {
    floorY: { value: -2.1 },
    travel: { value: 0 },
    visibility: { value: 0 },
    offset: { value: 0 },
    time: { value: 0 },
    marks: { value: marks },
    crust: { value: basalt(random, lite) },
  };
  const group = new T.Group();
  scene.add(group);
  group.visible = false;
  group.renderOrder = -8;
  function layer(geometry, vertexShader, fragmentShader, order) {
    const material = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true,
      depthWrite: order === 0,
      defines: lite ? { COUNT: count } : { COUNT: count, FULL: 1 },
    });
    const object = new T.Mesh(geometry, material);
    object.renderOrder = order;
    object.frustumCulled = false;
    group.add(object);
    return object;
  }
  // Wrap a single row of vertices at a time. Both the relief and albedo
  // are locked to the same moving patch of earth as the footprints.
  const length = 32,
    cuts = lite ? 73 : 157,
    step = length / cuts;
  const ground = new T.PlaneGeometry(32, length, lite ? 85 : 186, cuts);
  const vertices = ground.getAttribute('position');
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i);
    vertices.setX(i, x * (0.56 + 0.44 * (x / 16) ** 2));
  }
  ground.rotateX(-Math.PI * 0.5);
  ground.translate(0, 0, -6);
  layer(ground, stoneVertex, stoneFragment, 0);
  function card(slots) {
    const geometry = new T.InstancedBufferGeometry();
    geometry.setAttribute(
      'position',
      new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3),
    );
    geometry.setIndex([0, 1, 2, 2, 1, 3]);
    geometry.setAttribute('slot', new T.InstancedBufferAttribute(slots, 1));
    geometry.instanceCount = slots.length;
    return geometry;
  }
  const stamps = layer(card(Float32Array.from(marks, (_, i) => i)), trackVertex, trackFragment, 1);
  const dust = lite ? 5 : 9,
    sparks = lite ? 20 : 52;
  const slots = new Float32Array(count * (dust + sparks));
  const seeds = new Float32Array(4 * slots.length);
  for (let i = 0; i < slots.length; i++) {
    slots[i] = i % count;
    seeds[4 * i] = random();
    seeds[4 * i + 1] = random();
    seeds[4 * i + 2] = random();
    seeds[4 * i + 3] = random() + (i < count * dust ? 1 : 0);
  }
  const particles = card(slots);
  particles.setAttribute('seed', new T.InstancedBufferAttribute(seeds, 4));
  const scatter = layer(particles, debrisVertex, debrisFragment, 2);
  const planted = new Uint8Array(4);
  let index = 0,
    previous = -1,
    last = -99;
  return ({ t, at = t, level = -2.1, opacity = 1, run = 0, contacts = [] }) => {
    if (opacity <= 0.001) {
      group.visible = false;
      return;
    }
    if (at < previous || !group.visible) {
      planted.fill(0);
      for (const mark of marks) mark.z = -99;
      last = -99;
      index = 0;
    }
    previous = at;
    group.visible = true;
    uniforms.time.value = t;
    uniforms.floorY.value = level;
    uniforms.travel.value = run;
    uniforms.offset.value = run % step;
    uniforms.visibility.value = opacity;
    for (let i = 0; i < 4; i++) {
      const p = contacts?.[i];
      if (p && !planted[i]) {
        marks[index].set(p.x, p.z - run, t, index * 2.39996);
        index = (index + 1) % count;
        last = t;
      }
      planted[i] = p ? 1 : 0;
    }
    stamps.visible = scatter.visible = t - last < 1.3;
  };
}
