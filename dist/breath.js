import * as T from './three.module.min.js';

// Two adjacent depth samples per pair of channels. Hardware filtering takes
// care of the other two dimensions. The tile is generated once per context.
function noiseField(random) {
  const size = 256,
    bytes = new Uint8Array(size * size * 4);
  for (let i = 0; i < bytes.length; i += 4) {
    bytes[i] = 255 * random();
    bytes[i + 2] = 255 * random();
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = 4 * (x + y * size),
        j = 4 * (((x + 37) & 255) + ((y + 17) & 255) * size);
      bytes[i + 1] = bytes[j];
      bytes[i + 3] = bytes[j + 2];
    }
  const tex = new T.DataTexture(bytes, size, size);
  tex.magFilter = tex.minFilter = T.LinearFilter;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

const jetVertex = `
 varying vec3 entry, ray;
 void main(){
   entry=position;
   vec4 p=modelViewMatrix*vec4(position,1.);
   ray=p.xyz*mat3(modelViewMatrix);
   gl_Position=projectionMatrix*p;
 }`;

const jetFragment = `
 uniform sampler2D field;
 uniform float time, power, throat;
 uniform vec2 lag;
 varying vec3 entry, ray;
 vec2 flow(vec3 p){
   vec3 base=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   vec4 pair=texture2D(field,(base.xy+f.xy+base.z*vec2(37.,17.)+.5)/256.);
   return mix(pair.rb,pair.ga,f.z)-.5;
 }
 // Clip the ray against a square frustum to keep the sampling interval
 // small next to the mouth. The flame inside has a circular cross section.
 void clip(inout vec2 range,float h,float a){
   float q=-h/(abs(a)<.00001?.00001:a);
   if(a<0.)range.y=min(range.y,q);
   else range.x=max(range.x,q);
 }
 void main(){
   vec3 dir=normalize(ray);
   vec2 range=vec2(0.,2.);
   clip(range,entry.x+.03,dir.x);
   clip(range,1.08-entry.x,-dir.x);
   float cover=throat*1.69+.455*entry.x;
   float slope=.455*dir.x;
   clip(range,cover-entry.y,slope-dir.y);
   clip(range,cover+entry.y,slope+dir.y);
   clip(range,cover-entry.z,slope-dir.z);
   clip(range,cover+entry.z,slope+dir.z);
   if(range.y<=range.x)discard;
   float ds=(range.y-range.x)/float(STEPS);
   float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   vec3 at=entry+dir*(range.x+(.43+.14*jitter)*ds);
   vec3 stepRay=dir*ds;
   float mass=0.,hot=0.,haze=0.;
   for(int i=0;i<STEPS;i++){
     vec3 p=at;at+=stepRay;
     float x=p.x;
     float radius=throat*(1.-.55*x)+.252*x;
     float shape=smoothstep(-.03,.024,x);
     p.yz-=lag*x*x;
     p.y-=.091*x*x+.031*x*sin(16.*x-time*23.);
     p.z-=.043*x*sin(11.*x-time*19.);
     if(length(p.yz)>1.92*radius)continue;
     // Eddies advect at different speeds across the jet. The second octave
     // folds the first back on itself, keeping small hot gaps in the plume.
     vec3 q=vec3(5.1*x-time*7.72,p.yz*9.49);
     vec2 roll=flow(q);
     q.yz+=roll*1.07;
     vec2 fold=flow(q*2.08+vec3(time*2.13,3.8,1.1));
     vec3 spikes=q*vec3(3.21,6.42,6.42)+vec3(fold,.5)*1.57;
     vec2 grains=flow(spikes);
     #if STEPS>9
       grains+=.45*flow(spikes*2.7+vec3(roll,.75)*3.1);
     #endif
     vec2 yz=p.yz/radius+(roll*1.19+fold*.38)*(.39+1.11*x);
     float n=dot(roll,vec2(.36,.78))+dot(fold,vec2(.61,-.44))+.57*grains.y;
     float d=.88-length(yz)+(.46+1.07*x)*n-1.54*smoothstep(.43,1.08,x);
     float vein=abs(dot(grains,vec2(.55,.35))+.31*fold.y+.14*roll.y);
     d+=.18*(1.-smoothstep(.0,.13,vein))-.059;
     float fuel=shape*(1.-smoothstep(.88,1.08,x));
     float w=ds/radius*fuel;
     float burn=max(0.,d);
     mass+=burn*w;
     hot=max(hot,burn*fuel*(1.17-.78*x));
     haze+=smoothstep(-.72,.1,d)*w;
   }
   float glow=1.-exp(-haze*1.27);
   float opacity=1.-exp(-mass*10.7);
   float h=clamp(.85*hot+.43*mass,0.,1.4);
   vec3 c=mix(vec3(.80,.012,.0),vec3(1.,.165,.008),smoothstep(.16,.47,h));
   c=mix(c,vec3(1.,.58,.032),smoothstep(.43,.88,h));
   c=mix(c,vec3(1.,.969,.67),smoothstep(.72,1.18,h));
   c=mix(c,vec3(1.,1.,.99),smoothstep(1.05,1.39,h));
   c=mix(vec3(1.,.315,.04),c,smoothstep(0.,.39,opacity));
   gl_FragColor=vec4(c,(opacity+(1.-opacity)*glow*.31)*power);
 }`;

// Tapered, stretched ember geometry. The narrow end lags on a curved
// ballistic path, including after the jaw has closed.
function cinders(scene, capacity, random) {
  const pool = Array.from({ length: capacity }, () => ({
    point: new T.Vector3(),
    v: new T.Vector3(),
    life: 0,
  }));
  const geometry = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(12 * capacity), 3);
  const shape = new T.BufferAttribute(new Float32Array(16 * capacity), 4);
  const indices = [];
  for (let i = 0; i < capacity; i++) {
    const a = i * 4;
    indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position', pos.setUsage(T.DynamicDrawUsage));
  geometry.setAttribute('shape', shape.setUsage(T.DynamicDrawUsage));
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `attribute vec4 shape;
   varying vec3 heat;
   void main(){
     heat=shape.xyz;
     vec4 mv=modelViewMatrix*vec4(position,1.);
     mv.xy+=vec2(cos(shape.w),sin(shape.w))*shape.x*shape.y;
     gl_Position=projectionMatrix*mv;
   }`,
    fragmentShader: `varying vec3 heat;
   void main(){
     float u=abs(heat.x);
     float f=heat.z;
     vec3 color=mix(vec3(.84,.05,.0),vec3(1.,.47,.05),f);
     color=mix(color,vec3(1.,1.,.84),pow(max(f,0.),2.)*(1.-smoothstep(.04,.46,u)));
     gl_FragColor=vec4(color,(1.-smoothstep(.1,1.,u))*min(1.,f*2.6));
   }`,
  });
  material.forceSinglePass = true;
  const trail = new T.Mesh(geometry, material);
  trail.frustumCulled = false;
  trail.visible = false;
  trail.renderOrder = 12;
  scene.add(trail);
  let index = 0,
    emit = 0,
    alive = 0;
  return (origin, dir, up, side, length, power, dt, scale) => {
    if (power <= 0 && !alive) return;
    emit += capacity * power * dt * 1.69;
    while (emit >= 1) {
      emit--;
      const p = pool[index];
      index = (index + 1) % capacity;
      const a = random() * Math.PI * 2;
      const speed = length * (1.05 + random() * 2.38);
      const spread = 0.08 + 0.27 * random();
      p.v
        .copy(dir)
        .multiplyScalar(speed)
        .addScaledVector(up, speed * spread * Math.sin(a))
        .addScaledVector(side, speed * spread * Math.cos(a));
      p.point.copy(origin).addScaledVector(p.v, 0.038 * random());
      p.life = p.max = 0.29 + 0.5 * random();
      p.scale = scale;
      p.width = (0.005 + 0.019 * random() ** 4) * scale;
      p.tail = 0.004 + 0.023 * random();
    }
    alive = 0;
    for (const p of pool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) continue;
      p.point.addScaledVector(p.v, dt);
      p.v.multiplyScalar(Math.exp(-dt * 2.36));
      p.v.y += p.scale * dt * (3.14 - (5.3 * p.life) / p.max);
      const f = p.life / p.max;
      const angle = Math.atan2(p.v.x, -p.v.y);
      for (let j = 0; j < 4; j++) {
        const n = 4 * alive + j,
          trail = j < 2 ? -p.tail : 0;
        pos.setXYZ(n, p.point.x + p.v.x * trail, p.point.y + p.v.y * trail, p.point.z + p.v.z * trail);
        shape.setXYZW(n, j % 2 ? -1 : 1, p.width * (j < 2 ? 0.13 : 1), j < 2 ? 0 : f, angle);
      }
      alive++;
    }
    trail.visible = alive > 0;
    geometry.setDrawRange(0, 6 * alive);
    pos.needsUpdate = shape.needsUpdate = true;
  };
}

export function breath(scene, lite = false) {
  let seed = 682307;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const uniforms = {
    field: { value: noiseField(random) },
    time: { value: 0 },
    power: { value: 0 },
    throat: { value: 0.04 },
    lag: { value: new T.Vector2() },
  };
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    defines: { STEPS: lite ? 9 : 18 },
    vertexShader: jetVertex,
    fragmentShader: jetFragment,
  });
  const hull = new T.BoxGeometry(1.14, 1.38, 1.38).translate(0.52, 0, 0);
  const corners = hull.getAttribute('position');
  for (let i = 0; i < corners.count; i++) {
    if (corners.getX(i) < 0) {
      corners.setY(i, corners.getY(i) * 0.27);
      corners.setZ(i, corners.getZ(i) * 0.27);
    }
  }
  const jet = new T.Mesh(hull, material);
  jet.visible = false;
  jet.renderOrder = 11;
  scene.add(jet);
  // Cast firelight across the jaw, including the enamel behind the jet.
  const flashSize = { value: 1 };
  const flash = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { power: uniforms.power, size: flashSize },
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      vertexShader: `
    varying vec2 uv0;uniform float size;
    void main(){
      uv0=position.xy;
      vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);
      mv.xy+=size*position.xy;
      gl_Position=projectionMatrix*mv;
    }`,
      fragmentShader: `
    varying vec2 uv0;uniform float power;
    void main(){
      float r=dot(uv0,uv0);
      float heat=.82*exp(-r*4.8)+.84*exp(-r*17.);
      gl_FragColor=vec4(1.,.232,.013,power*heat);
    }`,
    }),
  );
  flash.visible = false;
  flash.renderOrder = 13;
  flash.frustumCulled = false;
  scene.add(flash);
  const embers = cinders(scene, lite ? 96 : 234, random);
  const lastTip = new T.Vector3(),
    tip = new T.Vector3(),
    error = new T.Vector3();
  let flowing = false;
  const basis = new T.Matrix4(),
    side = new T.Vector3(),
    up = new T.Vector3();
  const north = new T.Vector3(0, 1, 0),
    east = new T.Vector3(1, 0, 0);
  let tail = 0;
  return ({ origin, direction, length, energy, t, dt, scale = 1 }) => {
    const e = Math.min(1, Math.max(0, energy));
    jet.visible = flash.visible = e > 0.002;
    if (!jet.visible && tail <= 0) return;
    const tick = Math.min(0.064, Math.max(0, dt));
    side.crossVectors(direction, Math.abs(direction.y) > 0.988 ? east : north).normalize();
    up.crossVectors(side, direction).normalize();
    if (jet.visible) {
      const reach = Math.max(0.31 * scale, length * (0.22 + 0.78 * Math.sqrt(e)));
      // Advection delays only the distal flame as the dragon turns its head.
      tip.copy(origin).addScaledVector(direction, length);
      if (!flowing) lastTip.copy(tip);
      lastTip.lerp(tip, 1 - Math.exp(-11 * tick));
      error.subVectors(lastTip, tip).multiplyScalar(1 / Math.max(0.1, length));
      uniforms.lag.value.set(error.dot(up), error.dot(side)).clampLength(0, 0.154);
      flash.position.copy(origin).addScaledVector(direction, 0.12 * scale);
      flashSize.value = scale * (1.15 + 0.035 * Math.sin(t * 46) - 0.072 * Math.cos(21.3 * t));
      basis.makeBasis(direction, up, side);
      jet.position.copy(origin);
      jet.quaternion.setFromRotationMatrix(basis);
      jet.scale.setScalar(reach);
      uniforms.time.value = t;
      uniforms.throat.value = Math.min(0.106, (0.182 * scale) / reach);
      uniforms.power.value = Math.min(1, 1.45 * e);
      tail = 0.83;
    } else tail -= tick;
    flowing = jet.visible;
    embers(origin, direction, up, side, length, e, tick, scale);
  };
}
