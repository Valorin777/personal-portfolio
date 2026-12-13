import * as THREE from './three.module.min.js';

const canvas = document.querySelector('#portfolio-object');
const hero = document.querySelector('.hero');
const stage = canvas?.parentElement;
if (canvas && hero && stage) {
  try { buildObject(canvas, hero, stage); } catch (error) {
    console.info('Статичная версия обложки.', error.message);
  }
}

function buildObject(canvas, hero, stage) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha:true, antialias:true, powerPreference:'low-power' });
  renderer.setClearColor(0,0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  const camera = new THREE.PerspectiveCamera(34,1,.05,30);
  const scene = new THREE.Scene();
  scene.environment = lightbox(renderer);
  const sculpture = new THREE.Group();
  scene.add(sculpture);
  const finish = new THREE.MeshPhysicalMaterial({
    color:0xbfc6b5, metalness:.96, roughness:.216, clearcoat:.88,
    clearcoatRoughness:.158, envMapIntensity:1.04, side:THREE.DoubleSide
  });
  const ribbon = new THREE.Mesh(ribbonGeometry(), finish);
  sculpture.add(ribbon);

  const pointer = { x:0, y:0 }, follow = { x:0, y:0 };
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  let inView = true, startedAt, pending, lastTime, spin = 0, scroll = 0;
  function draw(now) {
    pending = undefined;
    if (document.hidden || !inView) return;
    if (!startedAt) startedAt = now;
    const dt = Math.min(.035, (now - (lastTime || now)) / 1000);
    lastTime = now;
    const frozen = still.matches || root.classList.contains('motion-paused');
    const k = frozen?1:1-Math.exp(-dt*5.2);
    follow.x += ((frozen?0:pointer.x)-follow.x)*k;
    follow.y += ((frozen?0:pointer.y)-follow.y)*k;
    const elapsed = (now-startedAt)/1000;
    if (!frozen) spin = (spin + dt*.24) % (2*Math.PI);
    const entrance = frozen?1:1-Math.pow(Math.max(0,1-elapsed/1.26),4);
    sculpture.scale.setScalar(.76+.24*entrance);
    sculpture.rotation.set(
      -.29+follow.y*.28 + Math.sin(spin)*.17,
      -.48+follow.x*.36 - (1-entrance)*.68 + Math.sin(spin*.5)*.24,
      -.31+Math.min(scroll,.91)*.62+Math.sin(spin)*.14
    );
    renderer.render(scene,camera);
    root.classList.add('object-ready');
    if (!frozen) request();
  }
  function request(){ if(pending===undefined) pending=requestAnimationFrame(draw); }
  function size() {
    const { width,height } = stage.getBoundingClientRect();
    if (width<1 || height<1) return;
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
    camera.position.set(camera.aspect<1?-.10:-.28, 0, Math.max(6.6, (camera.aspect<1?5.95:5.3)/camera.aspect ));
    // Keep the entire object inside the mobile composition, below the name.
    sculpture.position.set(camera.aspect<1?0:.19, camera.aspect<1?-.445:.03, 0);
    renderer.setPixelRatio(Math.min(1.75,devicePixelRatio,Math.sqrt(2350000/(height*width))));
    renderer.setSize(width,height,false);
    request();
  }
  hero.addEventListener('pointermove', event => {
    if(event.pointerType==='touch')return;
    const bounds=stage.getBoundingClientRect();
    pointer.x=THREE.MathUtils.clamp((event.clientX-bounds.left)/bounds.width*2-1,-1,1);
    pointer.y=THREE.MathUtils.clamp((event.clientY-bounds.top)/bounds.height*2-1,-1,1);
  }, {passive:true});
  hero.addEventListener('pointerleave',()=>{pointer.x=0;pointer.y=0;});
  addEventListener('scroll',()=>{scroll=scrollY/Math.max(1,innerHeight)}, {passive:true});
  document.addEventListener('visibilitychange',request);
  root.querySelector('[data-motion-control]')?.addEventListener('click',request);
  still.addEventListener('change',request);
  new ResizeObserver(size).observe(stage);
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;lastTime=undefined;request();}).observe(stage);
  canvas.addEventListener('webglcontextlost',()=>root.classList.remove('object-ready'),{once:true});
  size();
}

function lightbox(renderer) {
  const rig = new THREE.Scene();
  rig.background = new THREE.Color(.018,.021,.015);
  function lamp(width,height,power,color,at,roll=0) {
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(width,height),
      new THREE.MeshBasicMaterial({ color:new THREE.Color(color).multiplyScalar(power), side:THREE.DoubleSide })
    );
    panel.position.set(...at);
    panel.lookAt(0,0,0);
    panel.rotateZ(roll);
    rig.add(panel);
  }
  lamp(3.2,12,4.7,0xf4ffe2,[1,5,3],.47);
  lamp(.45,11,8.5,0xe9ffd4,[4,-1,3],.22);
  lamp(4.4,8.5,3.8,0xc4e589,[-5,1.3,-1],.4);
  lamp(1.5,9,5.6,0xc5deaa,[3,1,-5],.77);
  lamp(4.2,2,.8,0x93a86c,[-.5,-4,4]);
  lamp(2.4,8,.95,0xbad4bc,[4,3,6],-.6);
  lamp(.28,11,3.9,0xc7e186,[-6,-1,3],-.4);
  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromScene(rig, .029,.1,30);
  generator.dispose();
  for (const o of rig.children) { o.geometry.dispose(); o.material.dispose(); }
  return target.texture;
}

// A continuous trefoil folded from a rectangular strip with round machined edges.
function ribbonGeometry() {
  const rings=330, profile=24, positions=[], indices=[];
  const vec = (x,y,z)=>new THREE.Vector3(x,y,z);
  const center = u => {
    const radius=1.30 + .46*Math.cos(3*u);
    return vec(radius*Math.cos(2*u),radius*Math.sin(2*u)*.85,.56*Math.sin(3*u));
  };
  const signedPower=(x,exponent)=>Math.sign(x)*Math.pow(Math.abs(x),exponent);
  for (let i=0;i<rings;i++) {
    const u=i/rings*Math.PI*2;
    const point=center(u);
    const tangent=center(u+.003).sub(center(u-.003)).normalize();
    const radial=vec(Math.cos(2*u),Math.sin(2*u),0);
    const across=radial.addScaledVector(tangent,-radial.dot(tangent)).normalize().applyAxisAngle(tangent,.9*Math.cos(3*u+.38)+u);
    const up=new THREE.Vector3().crossVectors(tangent,across).normalize();
    const width=.276 + .059*Math.sin(3*u+.75);
    for(let j=0;j<profile;j++) {
      const t=j/profile*Math.PI*2;
      const split=point.clone()
        .addScaledVector(across,width*signedPower(Math.cos(t),.27))
        .addScaledVector(up,.058*signedPower(Math.sin(t),.36));
      positions.push(split.x,split.y,split.z);
      const a=i*profile+j, b=((i+1)%rings)*profile+j;
      const c=((i+1)%rings)*profile+(j+1)%profile, d=i*profile+(j+1)%profile;
      indices.push(a,b,d,b,c,d);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
