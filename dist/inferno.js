import * as T from './three.module.min.js';

// Store two independent fields at adjacent depths in RG/BA. The atlas is
// periodic in all three axes and does not require a float texture extension.
function atlas(random) {
  const n = 256,
    data = new Uint8Array(n * n * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = random() * 256;
    data[i + 2] = random() * 256;
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = 4 * (n * y + x),
        j = 4 * (n * ((y + 71) & 255) + ((x + 37) & 255));
      data[i + 1] = data[j];
      data[i + 3] = data[j + 2];
    }
  const tex = new T.DataTexture(data, n, n);
  tex.magFilter = tex.minFilter = T.LinearFilter;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

const common = `
  uniform float seconds, energy, radius, opening, seal;
  uniform vec2 center, screen;
`;

const lensVertex = `
  varying vec2 uv0;
  void main(){
    uv0=position.xy*.5+.5;
    gl_Position=vec4(position.xy,0.,1.);
  }
`;

const lensFragment =
  common +
  `
  varying vec2 uv0;
  uniform sampler2D field;

  vec2 noisePair(vec3 p){
    vec3 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    vec4 r=texture2D(field,(i.xy+i.z*vec2(37.,71.)+f.xy+.5)/256.);
    return mix(r.rb,r.ga,f.z)-.5;
  }
  float grain(vec2 p){
    return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
  }
  // Response to the fire in display space, from an opaque soot front to
  // a nearly white, overexposed plume lit from within.
  vec3 radiation(float h){
    vec3 low=mix(vec3(.021,.012,.013),vec3(.195,.034,.011),smoothstep(.0,.28,h));
    low=mix(low,vec3(.83,.095,.006),smoothstep(.18,.49,h));
    vec3 high=mix(vec3(1.,.275,.017),vec3(1.,.755,.212),smoothstep(.58,.93,h));
    high=mix(high,vec3(1.,1.,.932),smoothstep(.89,1.26,h));
    return mix(low,high,smoothstep(.35,.68,h));
  }
  const mat3 turn=mat3(.00,.80,.60, -.80,.36,-.48, -.60,-.48,.64);
  void main(){
    vec2 delta=(uv0-center)*screen;
    vec2 q=delta/max(.0001,radius);
    float r=length(q);
    float iris=length((uv0-.5)*vec2(1.39,1.84));
    if(r>1.46||iris+0.35<opening)discard;
    float jitter=grain(gl_FragCoord.xy)-.5;
    float core=exp(-r*r*5.7);
    vec2 volume=q*(1.+.74*radius);
    vec3 coord=vec3(volume*2.75,seconds*.83);
    coord.y-=seconds*.48;
    // Curl coarse motion into the outer envelope, then roll eddies over
    // the surface at progressively finer scales.
    vec2 twist=noisePair(coord);
    vec2 billow=noisePair(turn*coord*1.83+vec3(twist*.94,-seconds*.52));
    vec2 fold=noisePair(coord*3.17+vec3(billow*1.38+twist*1.32,seconds*.27));
    vec2 ridge=noisePair(coord*6.43+vec3(billow*2.1+fold*1.5+twist*2.56,-seconds*.38));
    vec2 roll=.56*twist+.31*billow+.176*fold+.086*ridge;
    vec3 turbulent=coord*10.79+vec3(roll*16.8+ridge*1.38,seconds*.16);
    vec2 licks=noisePair(turbulent);
    vec2 coal=noisePair(turbulent*2.35+vec3(licks*1.6,seconds*.55));
    vec2 ash=noisePair(turbulent*5.64+vec3(licks*2.2+coal*1.51,-seconds*.38));
    vec2 fine=.47*ridge+.28*licks+.15*coal+.10*ash;
    float shell=1.-r+roll.x*.61+.1*roll.y+.22*fine.x;
    shell=max(shell,seal*.57-.35);
    float hollow=iris-opening+.28*roll.x+.225*roll.y+.236*fine.y;
    hollow+=.24*(1.-smoothstep(0.,.149,opening));
    float layer=min(shell,hollow);
    if(layer<-.215)discard;
    float edge=1.-smoothstep(-.02,.16,layer);
    float balance=grain(gl_FragCoord.yx+73.3)-.5;
    // March through an expanding volume. Samples nearer the lens travel
    // faster than the interior, uncovering hot fissures between smoke lobes.
    vec3 source=vec3(volume*3.31+roll*1.56+fine*.36,seconds*1.07);
    source.y-=seconds*.65;
    vec3 rgb=vec3(0.);
    float visibility=1.,halo=0.;
    for(int i=0;i<LAYERS;i++){
      float z=(float(i)+.5+.017*float(LAYERS)*jitter)/float(LAYERS);
      vec3 p=source+vec3((q*1.17+twist*.45)*z,z*2.93);
      vec2 n=noisePair(p);
      vec3 dp=turn*(p*2.13)+vec3(n*1.35,seconds*.58);
      vec2 m=noisePair(dp);
      vec3 k=turn*dp*2.08+vec3(m*1.69,0.);
      vec2 g=noisePair(k);
      #if LAYERS>4
        vec2 fines=noisePair(turn*k*2.23+vec3(g*1.46,0.));
        g+=fines*.52;
      #endif
      vec2 swirls=.81*n+.46*m+.24*g;
      float pressure=layer+.18*swirls.x+.179*swirls.y;
      float plume=smoothstep(-.059,.083,pressure);
      float dark=max(0.,.152+swirls.x+roll.x*.72-z*.40+fine.y*.22);
      float frontGlow=exp(-31.*abs(pressure-.026));
      float heat=.61+.34*z+.28*core+.31*roll.y+.89*swirls.y-dark*1.06-.22*edge+.41*fine.x+.21*frontGlow;
      heat+=.12*exp(-19.*abs(heat-.55));
      float absorb=(.51+dark*.28+.343*swirls.x)*plume;
      float alpha=min(.93,absorb*7.7/float(LAYERS));
      vec3 fire=radiation(heat);
      rgb+=visibility*alpha*fire;
      halo+=max(0.,heat-.56)*visibility*alpha;
      visibility*=1.-alpha;
    }
    float opacity=1.-visibility;
    float glow=.31*exp(-abs(layer)*18.7);
    rgb+=visibility*glow*vec3(1.,.3,.031);
    opacity+=visibility*glow;
    rgb/=max(.001,opacity);
    rgb+=vec3(.39,.20,.14)*halo;
    rgb+=(.020*jitter+.014*balance);
    gl_FragColor=vec4(rgb,mix(opacity,1.,seal)*energy);
  }
`;

const coalVertex =
  common +
  `
  attribute vec4 seed;
  varying vec2 at;
  varying vec3 ember;
  void main(){
    float age=fract(seconds*(.32+.36*seed.w)+seed.z);
    float depth=seed.y;
    float angle=seed.x+.14*sin(age*4.32+seed.y*23.);
    vec2 d=vec2(cos(angle),sin(angle));
    float speed=.13+.87*depth;
    float distance=radius*(.07+1.43*age)*(.39+.75*depth);
    vec2 p=d*distance;
    p.y+=age*age*(.07+.15*depth);
    vec2 uv0=center+p/screen;
    float iris=length((uv0-.5)*vec2(1.39,1.84));
    float lift=pow(smoothstep(0.,.88,radius),.5);
    float life=smoothstep(.0,.095,age)*(1.-smoothstep(.69,1.,age));
    life*=smoothstep(opening-.33,opening+.06,iris);
    float current=.6+.4*sin(age*32.+seed.w*5.);
    float flake=pow(seed.w,8.);
    float flint=smoothstep(.935,1.,seed.z)*depth;
    float width=(.00061+.0019*depth+.0031*flake+.009*flint)*lift;
    float longAxis=width*(1.64+4.4*speed+8.*flake)*(1.-.56*age);
    float drift=flint*sin(seconds*11.+seed.w*6.)*1.9;
    d=mat2(cos(drift),sin(drift),-sin(drift),cos(drift))*d;
    longAxis=mix(longAxis,width*1.63,flint);
    vec2 streak=d*position.x*longAxis+vec2(-d.y,d.x)*position.y*width;
    at=position.xy;
    ember=vec3(life*(.57+.43*current),seed.w-flint,depth-.93*flint);
    gl_Position=vec4(2.*(uv0+streak/screen)-1.,0.,1.);
  }
`;

const coalFragment =
  common +
  `
  varying vec2 at;
  varying vec3 ember;
  void main(){
    float arc=length(at*vec2(1.,1.-.42*at.x))+.23*abs(at.x*at.y);
    float flare=1.-smoothstep(.06,1.,arc);
    vec3 red=vec3(.97,.172,.003),white=vec3(1.,1.,.82);
    vec3 c=mix(red,white,smoothstep(.0,.82,flare*ember.z+.35*ember.y));
    gl_FragColor=vec4(c,energy*flare*ember.x);
  }
`;

// Inputs are absolute. Scrubbing back across a frame reconstructs its
// particles without a simulation reset or delayed residue.
export function inferno(scene, lite = false) {
  let state = 711772;
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const uniforms = {
    seconds: { value: 0 },
    energy: { value: 0 },
    radius: { value: 0 },
    opening: { value: 0 },
    seal: { value: 0 },
    screen: { value: new T.Vector2() },
    center: { value: new T.Vector2() },
    field: { value: atlas(random) },
  };
  const batch = new T.Group();
  batch.visible = false;
  batch.renderOrder = 400;
  scene.add(batch);
  const add = (geometry, vertexShader, fragmentShader, order) => {
    const material = new T.ShaderMaterial({
      uniforms,
      defines: { LAYERS: lite ? 3 : 7 },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      vertexShader,
      fragmentShader,
    });
    const mesh = new T.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    batch.add(mesh);
  };
  const triangle = new T.BufferGeometry();
  triangle.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  add(triangle, lensVertex, lensFragment, 400);
  const count = lite ? 390 : 980;
  const coals = new T.InstancedBufferGeometry();
  coals.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
  coals.setIndex([0, 1, 2, 2, 1, 3]);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    seeds[4 * i] = random() * 2 * Math.PI;
    seeds[4 * i + 1] = random();
    seeds[4 * i + 2] = random();
    seeds[4 * i + 3] = random();
  }
  coals.setAttribute('seed', new T.InstancedBufferAttribute(seeds, 4));
  coals.instanceCount = count;
  add(coals, coalVertex, coalFragment, 401);
  const middle = new T.Vector2(0.5, 0.5);
  const unit = (x) => Math.min(1, Math.max(0, x));
  return ({ t, energy, fill, clear, x = 0.5, y = 0.5, aspect = 1 }) => {
    const f = unit(fill),
      a = unit(clear);
    batch.visible = energy > 0.0001 && f > 0 && a < 1;
    if (!batch.visible) return;
    uniforms.seconds.value = t;
    uniforms.energy.value = unit(energy);
    const screen = uniforms.screen.value.set(aspect, 1);
    uniforms.center.value.set(x, 1 - y).lerp(middle, f * f * (3 - 2 * f));
    uniforms.radius.value = f * Math.hypot(screen.x, screen.y) * (0.472 + 0.23 * f * f);
    uniforms.opening.value = a * (1.16 + 0.42 * a * a);
    const peak = unit((f - 0.855) / 0.145) * (1 - unit((a - 0.01) / 0.081));
    uniforms.seal.value = peak * peak * (3 - 2 * peak);
  };
}
