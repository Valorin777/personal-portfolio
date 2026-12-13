// A sphere sampled in volume space: no texture seams at the poles.
(() => {
  const canvas = document.querySelector('#kepler');
  const film = canvas?.closest('[data-film="orbit"]');
  if (!film) return;
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false, draw, previous, frame, elapsed = 0;
  let x = 0, y = 0, aimX = 0, aimY = 0;
  const vertex = `#version 300 es
    out vec2 tex;
    void main() {
      vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1.;
      tex = p * 1.16;
      gl_Position = vec4(p,0.,1.);
    }`;
  const fragment = `#version 300 es
    precision highp float;
    precision highp sampler3D;
    uniform sampler3D field;
    uniform float t;
    uniform vec2 look;
    in vec2 tex;
    out vec4 result;

    mat2 rot(float a) {
      float c = cos(a), s = sin(a);
      return mat2(c,s,-s,c);
    }
    float n(vec3 p) {
      return textureLod(field,p/64.,0.).r;
    }
    float fb(vec3 p) {
      float v = 0., a = .495;
      for(int i=0;i<7;++i) {
        v += (n(p)-.5)*a;
        p = p.yzx*2.087 + vec3(7.43,11.91,23.05);
        a *= .534;
      }
      return v;
    }
    void main(){
      float r=length(tex);
      vec3 sun = normalize(vec3(.74+.19*look.x,.65+.21*look.y,.38));
      float side = max(0.,dot(tex,sun.xy));
      vec3 ice = vec3(.33,.79,1.);
      float outside = max(0.,r-1.);
      vec3 halo = ice*(.15+.81*side)*(.67*exp(-outside*78.)+.29*exp(-outside*24.));
      halo *= 1.-smoothstep(1.09,1.158,r);
      if (r>1.003) { result = vec4(halo,halo.b); return; }
      vec3 normal = vec3(tex,sqrt(max(0.,1.-r*r)));
      vec3 p = normal;
      p.xy = rot(-.41)*p.xy;
      p.yz = rot(.23+.25*look.y)*p.yz;
      p.xz = rot(.38+t*.092-look.x*.37)*p.xz;
      vec3 terrain = p*3.1 + vec3(8.9,21.4,2.1);
      terrain += vec3(n(terrain*2.),n(terrain.zxy*2.),n(terrain.yzx*2.))*.54;
      float h = fb(terrain);
      float rock = fb(p*37.);
      float land = smoothstep(-.017,.008,h+rock*.055);
      float shelf = smoothstep(-.105,.01,h);
      vec3 sea = mix(vec3(.005,.042,.105),vec3(.014,.455,.54),shelf*shelf);
      vec3 stone = mix(vec3(.082,.374,.222),vec3(.62,.85,.39),smoothstep(.005,.24,h+rock*.54));
      stone = mix(stone,vec3(.76,.8,.67),smoothstep(.20,.39,h+.27*rock));
      vec3 albedo = mix(sea,stone,land);
      albedo *= 1.+rock*(.27+land*.93);
      albedo = mix(albedo,vec3(.84,.95,1.),smoothstep(.88,.999,abs(p.y)+.4*h));

      vec3 air = p;
      air.xz = rot(.39+.078*sin(p.y*12.)+.032*t)*air.xz;
      air *= vec3(5.,8.,5.);
      air += vec3(.12,.18,.31)*n(air*3.)+.62*n(air*.61);
      float clouds = smoothstep(.024,.238,fb(air)+.18*rock);
      float light = dot(normal,sun);
      vec3 color = mix(albedo,vec3(.92,.983,1.),clouds*.94);
      color *= vec3(.018,.035,.075)+vec3(1.,1.05,1.13)*pow(max(light,0.),.72);
      float shine = max(0.,dot(normal,normalize(sun+vec3(0.,0.,1.))));
      color += vec3(.55,.84,1.)*pow(shine,62.)*(1.-land)*(1.-clouds);
      color += vec3(.07,.31,.59)*pow(1.-normal.z,2.)*(.25+side);
      color += ice*pow(1.-normal.z,8.)*(.19+side*1.52);
      color += vec3(.12,.43,.98)*pow(1.-normal.z,3.)*max(0.,-light)*.53;
      float mask = 1.-smoothstep(.997,1.002,r);
      result = mix(vec4(halo,halo.b),vec4(color,1.),mask);
    }`;
  function init() {
    const gl = canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false,powerPreference:'low-power'});
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    let seed = 75081;
    const data = new Uint8Array(64**3);
    for (let i=0;i<data.length;i++) {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      data[i]=seed>>>24;
    }
    gl.bindTexture(gl.TEXTURE_3D,gl.createTexture());
    gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,64,64,64,0,gl.RED,gl.UNSIGNED_BYTE,data);
    gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    const time = gl.getUniformLocation(program,'t'), direction = gl.getUniformLocation(program,'look');
    return () => {
      const size=Math.max(1,Math.min(1024,Math.round(canvas.clientWidth*devicePixelRatio)));
      if(canvas.width!==size || canvas.height!==size) {
        canvas.width=canvas.height=size;
        gl.viewport(0,0,size,size);
      }
      gl.uniform1f(time,elapsed);
      gl.uniform2f(direction,x,y);
      gl.drawArrays(gl.TRIANGLES,0,3);
      canvas.classList.add('ready');
    };
  }
  const enabled=()=>visible&&!document.hidden&&!film.hasAttribute('inert');
  function wake() {
    if (!enabled()) {
      if(frame) cancelAnimationFrame(frame);
      previous=frame=undefined;
    } else if(!frame && draw!==null) frame=requestAnimationFrame(tick);
  }
  function tick(now) {
    frame=undefined;
    if(!enabled()) return;
    if(draw===undefined) draw=init();
    if(!draw) return;
    const paused=reduced.matches||root.classList.contains('motion-paused');
    const dt=previous?Math.min(.06,(now-previous)/1000):0;
    previous=now;
    if(!paused) {
      elapsed+=dt;
      const follow=1-Math.exp(-dt*3.8);
      x+=(aimX-x)*follow;
      y+=(aimY-y)*follow;
    }
    draw();
    if(!paused) wake();
  }
  addEventListener('pointermove',e=>{
    aimX=e.clientX/innerWidth*2-1;
    aimY=1-e.clientY/innerHeight*2;
  },{passive:true});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake();}).observe(canvas);
  new ResizeObserver(wake).observe(canvas);
  new MutationObserver(wake).observe(film,{attributes:true,attributeFilter:['inert']});
  new MutationObserver(wake).observe(root,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',wake);
  reduced.addEventListener('change',wake);
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();draw=null;canvas.classList.remove('ready');
  });
  canvas.addEventListener('webglcontextrestored',()=>{draw=undefined;wake();});
})();
