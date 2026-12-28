import * as T from './three.module.min.js';
// One instanced draw for basalt fragments and one for the luminous dust.
export function debris(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  });
  const gl = renderer.getContext(),
    driver = gl.getExtension('WEBGL_debug_renderer_info');
  const lite =
    !!driver &&
    /SwiftShader|llvmpipe|Software Rasterizer/i.test(gl.getParameter(driver.UNMASKED_RENDERER_WEBGL));
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(60, 1, 0.1, 80);
  const p = new T.Object3D();
  let seed = 76254;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const base = new T.IcosahedronGeometry(1, lite ? 2 : 4),
    v = base.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i);
    const r =
      0.83 +
      0.11 * Math.sin(13 * y - 8 * z) * Math.cos(6 * x) +
      0.12 * Math.sin(7 * x + 4 * z) +
      0.045 * Math.cos(23 * y * x + 23 * z);
    v.setXYZ(i, r * x, 0.7 * y * r, 0.94 * z * r);
  }
  base.computeVertexNormals();
  const material = new T.ShaderMaterial({
    vertexShader: `varying vec3 n; varying vec3 pos;
 void main(){vec4 pt=instanceMatrix*vec4(position,1.);pos=position;n=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*pt;}`,
    fragmentShader: `varying vec3 n;varying vec3 pos;
 void main(){vec3 normal=normalize(n);float rim=pow(1.-abs(normal.z),2.6);
 float glow=max(0.,dot(normal,normalize(vec3(.8,-.4,-.78))));
 float key=max(0.,dot(normal,normalize(vec3(-.72,.8,.24))));
 float grit=fract(sin(dot(floor(pos*65.),vec3(16.,18.,4.)))*4321.);
 vec3 color=vec3(.026,.024,.021)+vec3(.18,.17,.16)*pow(key,4.)+vec3(1.,.32,.022)*glow*(.24+rim*2.7);
 gl_FragColor=vec4(color*(.8+grit*.35),1.);}`,
  });
  const rocks = Array.from({ length: lite ? 40 : 88 }, (_, i) => ({
    x: (i % 2 ? -1 : 1) * (0.18 + random() * 0.61),
    y: (random() - 0.5) * 1.12,
    z: random() * 18 + 1.4,
    r: i < 4 ? 0.043 + random() * 0.044 : 0.002 + random() ** 3 * 0.021,
    s: 0.16 + random() * 0.5,
  }));
  const field = new T.InstancedMesh(base, material, rocks.length);
  field.frustumCulled = false;
  scene.add(field);
  const stars = new T.BufferGeometry(),
    dots = [],
    colors = [];
  for (let i = 0; i < 1650; i++) {
    const x = random() * 2 - 1,
      y = random() * 2 - 1,
      z = random(),
      l = 0.1 + 0.72 * random() ** 3,
      warm = random() < 0.36;
    for (let j = 0; j < 2; j++) {
      dots.push(x, y, z);
      colors.push(l, warm ? l * 0.44 : l * 0.92, warm ? l * 0.15 : l * 0.83, j);
    }
  }
  stars.setAttribute('position', new T.Float32BufferAttribute(dots, 3));
  stars.setAttribute('shade', new T.Float32BufferAttribute(colors, 4));
  const u = {
    speed: { value: 0 },
    advance: { value: 0 },
    at: { value: new T.Vector2() },
    parallax: { value: new T.Vector2() },
  };
  const points = new T.LineSegments(
    stars,
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: u,
      vertexShader: `attribute vec4 shade;varying vec4 tint; uniform float speed,advance;uniform vec2 at,parallax;
 void main(){
 float a=fract(position.z+advance);
 vec2 pt=position.xy*(.55+1.16*a)+a*parallax;
 vec2 ray=pt-at;
 float head=shade.w;
 pt+=ray*head*(.0017+a*.002+speed*(.04+position.z*.44));
 pt.y+=head*.001;
 tint=vec4(shade.rgb,mix(1.,head,speed*.87)*smoothstep(0.,.16,a)*(1.-smoothstep(.85,1.,a))*(.48+a+speed));
 gl_Position=vec4(pt,.93,1.);}`,
      fragmentShader: `varying vec4 tint; void main(){gl_FragColor=tint;}`,
    }),
  );
  points.frustumCulled = false;
  scene.add(points);
  let w = 0,
    h = 0;
  return function draw(width, height, t, x, y, k, advance, ax, ay) {
    if (w !== width || h !== height) {
      w = width;
      h = height;
      renderer.setPixelRatio(Math.min(lite ? 0.74 : 1.45, devicePixelRatio, Math.sqrt(2350000 / w / h)));
      renderer.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    }
    const f = 1.1547,
      aspect = w / h;
    rocks.forEach((o, i) => {
      let z = o.z - ((advance * 18) % 21);
      if (z < 0.1) z += 21;
      const a = o.z * f;
      p.position.set(
        (o.x * aspect + 0.042 * Math.sin(t * 0.14 + i)) * a + x * 0.49,
        (o.y + 0.031 * Math.sin(t * 0.2 - i)) * a + y * 0.36,
        -z,
      );
      p.rotation.set(i + t * o.s, o.x * 2 + t * 0.18, t * 0.13 - i);
      p.scale.setScalar(o.r * a * Math.min(1, aspect + 0.23) * Math.min(1, z * 0.91));
      p.updateMatrix();
      field.setMatrixAt(i, p.matrix);
    });
    field.instanceMatrix.needsUpdate = true;
    u.speed.value = k;
    u.advance.value = advance;
    u.at.value.set(ax, ay);
    u.parallax.value.set(0.08 * x, 0.09 * y);
    renderer.render(scene, cam);
  };
}
