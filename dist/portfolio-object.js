// Screen-space light transport for an inclined disk. Each layer has its own
// orbital coordinates, differential rotation and rotation-dependent exposure.
const skyFS = `#version 300 es
precision highp float;
uniform vec2 res,centre,pointer;
uniform float time,radius,roll,drive,zoom,impulse;
uniform sampler2D milky, randomMap;
out vec4 frag;
float gauss(float x){return exp(-x*x);}
float noise(vec2 p){return texture(randomMap,p).r;}
float stream(float u,float v,float rate){
  // Concentric coherent filaments advected at different speeds
  vec2 p=vec2(u-rate*time*.018+v*.046,v);
  float shear = noise(p*vec2(.014,.067)+time*.0009)-.5;
  p.y+=shear*.071;
  float n=noise(p*vec2(.033,.11))*.31+
    noise(p*vec2(.06,.29)+.5)*.24+
    noise(p*vec2(.092,.59)-.3)*.2+
    noise(p*vec2(.202,1.26))*.15+
    noise(p*vec2(.43,2.52))*.1;
  return n*n*3.4+.06;
}
vec3 emit(float e){
  vec3 ice=vec3(.135,.402,.96);
  return ice*e+vec3(.47,.52,.57)*e*e*.43+vec3(.47,.23,.08)*e*e*min(1.,e)*.47;
}
void main(){
  vec2 uv=gl_FragCoord.xy/res;
  vec2 px=(uv-centre)*res/radius;
  float c=cos(roll),s=sin(roll);
  vec2 p=mat2(c,-s,s,c)*px;
  float r=max(length(p),.0001);
  vec2 unit=p/r;
  float x=p.x, y=p.y;
  // Sky plate sits behind the photon ring.
  vec2 ratio=vec2(res.x/res.y/1.77778,1.);
  vec2 crop=ratio/max(ratio.x,1.);
  vec2 starUV=(uv-vec2(.72,.5))*crop*(.97-.07*zoom)+vec2(.72,.5)-pointer*.009;
  vec3 sky=texture(milky,starUV).rgb*.82;
  sky=sky*1.22+vec3(.006,.009,.023);
  vec3 col=sky*smoothstep(.988,1.01,r);
  float view=unit.x*.89+unit.y*.24;
  float approaching=1.-view*.43;
  float dust=texture(randomMap,uv*res/512.).g;
  float k=abs(r-1.);
  float halo=exp(-k*2.85)*(.4+.7*approaching);
  float fog=noise(vec2(.73,.15)+p*.009+time*.00033)*.46+.76;
  col+=halo*vec3(.022,.095,.257)*fog*(.035+smoothstep(.72,1.2,r));
  col+=sky*halo*smoothstep(.97,1.04,r);

  // The two strongly lensed views of the back of the disk.
  if(r<2.8 && r>.945) {
    float arc=atan(abs(y)+.0001,x);
    float above=smoothstep(-.095,.095,y);
    float radial=(r-1.)/(.14+.43*above+.33*abs(unit.y));
    float lanes=stream(arc*.18,radial*1.38,.29+.57/(.45+r));
    float back=(.53+.47*above)*approaching;
    float braid=gauss((radial-.08)*8.)*.99+gauss((radial-.18)*4.52)*.5
        +gauss((radial-.395)*3.2)*.209+gauss((radial-.69)*2.1)*.07;
    float radiance=back*braid*(.21+lanes*1.51)*smoothstep(-.014,.016,radial);
    radiance+=back*gauss((r-1.014)*169.)*1.45+back*gauss((r-1.)*47.)*.41;
    radiance+=gauss((r-1.055)*64.)*.42*lanes;
    col+=emit(radiance)*vec3(.83,.94,1.);
    col+=vec3(.115,.27,.54)*exp(-9.*k)*back*back;
    col+=vec3(.48,.65,1.)*gauss(230.*(r-.993))*.86;
  }

  // Disk nearest to the camera. The projected orbit forms a thin ellipse.
  float tilt=.1+pointer.y*.054+.016*sin(time*.32);
  float v=y/tilt;
  float rad=max(.01,length(vec2(x,v)));
  float fore=1.-smoothstep(-.28,.17,v);
  float front=mix(smoothstep(1.02,1.57,r),1.,fore);
  float doppler=clamp(1.07-.43*x/(rad+.03),.45,1.48);
  float d=x*x;
  float plume=exp(-abs(y+.124)*6./(1.+d*.19))*exp(-d*.097);
  float lane=exp(-d*.136);
  col+=vec3(.03,.13,.36)*plume*doppler;
  if(rad<7.7){
    float angle=atan(abs(v)+.001,x);
    float rot=.36+1.6/(.5+rad);
    float grain=stream(angle*.23,rad*.496,rot);
    float mass=smoothstep(1.16,1.52,rad)*(1.-smoothstep(3.2,7.7,rad));
    float clouds=mass*(1.9*gauss((rad-1.58)*1.95)+.91*gauss((rad-2.14)*1.38)+.37*gauss((rad-3.04)*.84)+.097);
    float filament=gauss((rad-1.42)*23.)+gauss((rad-2.25)*27.)*.41;
    float fire=front*doppler*lane*((.12+grain*1.08)*clouds+filament);
    col=mix(col,col*.36,min(.8,fire*.45));
    col+=emit(fire);
    col+=vec3(.04,.19,.53)*clouds*front*lane;
  }
  float band=gauss((y+.015)*22.)*smoothstep(.88,1.76,abs(x))*lane;
  col+=vec3(.45,.68,1.)*band*1.24;
  // Small directional blue-white flares and scattered light.
  vec2 point=p-vec2(-1.22,-.1);
  float flare=1./(1.+dot(point,point)*21.);
  col+=vec3(.27,.58,1.)*flare*1.27;
  col+=vec3(.52,.75,.99)*gauss(point.y*193.)*gauss(point.x*1.57)*.9;
  col+=vec3(.12,.25,.64)*gauss(point.y*40.)*gauss(point.x*.75)*.59;
  col+=vec3(.14,.28,.59)*exp(-1.3*abs(y+.14))*exp(-.17*d)*(.33+drive);
  col+=vec3(.017,.035,.065)*pow(max(0.,1.-r*.77),2.);
  // Scattered silver light, caustics and the sliding ring of the pulse
  float flash=gauss((r-1.05-3.5*(1.-impulse))*9.)*impulse;
  float spin=atan(p.y,p.x)-time*.23;
  float bead=pow(max(0.,cos(spin*4.)),12.)*exp(-k*13.);
  col+=vec3(.56,.64,.68)*(flash*.7+bead*.48);
  float grey=dot(col,vec3(.23,.63,.14));
  grey=1.-exp(-pow(grey,1.08)*1.23);
  col=mix(vec3(grey*.975,grey*.99,grey),1.-exp(-col*1.21),.085);
  col*=1.-.33*(1.-smoothstep(.15,.55,r));

  col=mix(col,col*vec3(.96,.97,1.)+drive*vec3(.085,.091,.11),drive);
  col+=(dust-.5)*.018;
  frag=vec4(col,1.);
}`;
const spaceVS = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.); }`;
const starVS = `#version 300 es
precision highp float;
uniform vec2 res,centre,pointer;
uniform float time,radius,travel,drive,scale;
out float lum;
out vec2 pos;
float rnd(float x){ return fract(sin(x)*48329.649); }
void main(){
  float i=float(gl_InstanceID)+31.;
  float a=rnd(i*2.17)*6.283185;
  float z=.095+fract(rnd(i*3.41)-travel);
  float dist=pow(rnd(i*8.331),.52)*.94;
  a+=.005*time/(.15+dist);
  vec2 dir=vec2(cos(a),sin(a));
  vec2 loc=dir*dist*max(res.x,res.y)/z-pointer*res*.014/z;
  float r=length(loc)/radius;
  float twist=(.026*sin(.6*time+dist*5.)+.3*drive)*exp(-abs(r-1.)*.39);
  loc+=vec2(-dir.y,dir.x)*radius*twist;
  float op=smoothstep(.12,.26,z)*(1.-smoothstep(.96,1.09,z));
  float power=rnd(i*11.427);
  op*=mix(smoothstep(1.066,1.4,r),1.,min(1.,drive*2.));
  lum=op*(.22+.42*power+.43*pow(power,8.))*(.84+.16*sin(a*22.+time*(1.+power*1.7)));
  float size=(.52+pow(power,7.)*1.37)*scale*min(2.,.84/z);
  vec2 side=vec2(dir.y,-dir.x);
  pos=vec2((gl_VertexID==1||gl_VertexID==2||gl_VertexID==4)?1.:-1.,(gl_VertexID==2||gl_VertexID==4||gl_VertexID==5)?1.:-1.);
  loc+=pos.x*dir*(size+min(264.,drive*(.25+power)*dist*res.y*.124/z))+pos.y*side*size;
  gl_Position=vec4((centre+loc/res)*2.-1.,0.,1.);
}`;
const starFS=`#version 300 es
precision highp float;
in float lum;
in vec2 pos;
out vec4 frag;
void main(){
  float f=max(0.,1.-dot(pos,pos));
  frag=vec4(vec3(.94,.97,1.)*f*lum,1.);
}`;

function build(canvas,gl) {
  function program(vertex,fragment){
    const p=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(p,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const u={};
    for(const name of ['milky','randomMap','time','res','centre','roll','drive','pointer','radius','zoom','travel','scale','impulse'])u[name]=gl.getUniformLocation(p,name);
    return {p,u};
  }
  const sky=program(spaceVS,skyFS),points=program(starVS,starFS);
  const el=document.documentElement;
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const narrow=matchMedia('(max-width:760px),(max-aspect-ratio:4/5)');
  const follow={x:0,y:0},cursor={x:0,y:0};
  let active=true,frame,clock=0,then=0,progress=0,pace=0,push=0,travel=0,ratio=1,boot=0,budget=2100000,slow=0;
  let loaded=false, impulse=0, targetPressure=0, pressure=0;
  const n=512, pixels=new Uint8Array(n*n*4);
  let seed=217483;
  for(let i=0;i<pixels.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;pixels[i]=seed>>>24;}
  function texture(unit,data){
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    if(unit)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
    else{
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,data);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    }
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  texture(1,pixels);
  const plate=new Image();
  plate.onload=()=>{texture(0,plate);loaded=true;request();};
  plate.src='assets/deep-space.jpg';
  function request(){if(!frame&&active&&loaded&&!document.hidden)frame=requestAnimationFrame(draw);}
  function size(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const maxPixels=Math.min(budget,narrow.matches?950000:Infinity);
    ratio=Math.min(2,devicePixelRatio,Math.sqrt(maxPixels/(w*h)));
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    gl.viewport(0,0,canvas.width,canvas.height);request();
  }
  function draw(now){
    frame=0;if(!active||document.hidden||gl.isContextLost())return;
    const paused=still.matches||el.classList.contains('motion-paused');
    const dt=then?Math.min(.066,(now-then)*.001):.016;then=now;
    const k=1-Math.exp(-dt*5.7);
    if(!paused){
      if(dt>.031&&boot>=1)slow++;else slow=Math.max(0,slow-.6);
      if(slow>27&&budget>660000){budget*=.68;slow=0;size();}
      boot=Math.min(1,boot+dt*.72);
      pressure+=(targetPressure-pressure)*(1.-Math.exp(-dt*5.8));
      clock+=dt*(1+pace*5.4+pressure*2.9);
      impulse=Math.max(0,impulse-dt*.72);
      push*=Math.exp(-dt*2.5);
      pace+=(push-pace)*(1-Math.exp(-dt*7.9));
      travel+=dt*(.008+pace*.63);
      follow.x+=(cursor.x-follow.x)*k;follow.y+=(cursor.y-follow.y)*k;
    }else{boot=1;pace=0;push=0;pressure=0;impulse=0;}
    const mob=narrow.matches,w=canvas.width,h=canvas.height;
    const stage=paused?0:progress;
    const zoom=stage*stage*(3.-2.*stage);
    const drive=Math.min(1,pace+.29*pressure+.87*Math.sin(zoom*3.141593)+.17*(1.-boot));
    const cx=(mob?.605:.751)+follow.x*.019;
    const cy=(mob?.382:.51)+follow.y*.022;
    const rad=(mob?Math.min(w*.251,h*.15):Math.min(w*.155,h*.277))*(1+zoom*zoom*4.6+.11*pace+.045*pressure-.23*Math.pow(1-boot,3));
    function use({p,u}){
      gl.useProgram(p);
      gl.uniform2f(u.res,w,h);gl.uniform2f(u.centre,cx+(.5-cx)*zoom,cy+(.5-cy)*zoom);
      gl.uniform2f(u.pointer,follow.x,follow.y);
      gl.uniform1f(u.radius,rad);gl.uniform1f(u.drive,drive);gl.uniform1f(u.time,clock);
    }
    gl.disable(gl.BLEND);
    use(sky);
    gl.uniform1i(sky.u.milky,0);gl.uniform1i(sky.u.randomMap,1);
    gl.uniform1f(sky.u.roll,(mob?.31:.312)+follow.x*.132+.048*Math.sin(clock*.31)+.85*zoom+.27*pace+.21*pressure);
    gl.uniform1f(sky.u.zoom,zoom);gl.uniform1f(sky.u.impulse,impulse);
    gl.drawArrays(gl.TRIANGLES,0,3);
    use(points);
    gl.uniform1f(points.u.travel,travel+zoom*.4);gl.uniform1f(points.u.scale,ratio);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    gl.drawArraysInstanced(gl.TRIANGLES,0,6,mob?2600:4900);
    if(!el.classList.contains('object-ready'))el.classList.add('object-ready');
    if(!paused)request();
  }
  canvas.closest('.cosmos').addEventListener('pointermove',ev=>{
    cursor.x=ev.clientX/innerWidth*2-1;cursor.y=1-ev.clientY/innerHeight*2;
  },{passive:true});
  canvas.closest('.cosmos').addEventListener('pointerleave',()=>{cursor.x=cursor.y=0;});
  document.addEventListener('flight:boost',()=>{push=1.8;impulse=1;request();});
  const focus=document.querySelector('.gravity');
  focus.addEventListener('pointerdown',e=>{targetPressure=1;focus.setPointerCapture(e.pointerId);});
  for(const name of ['pointerup','lostpointercapture','pointercancel'])focus.addEventListener(name,()=>targetPressure=0);
  document.addEventListener('flight:scroll',e=>{progress=e.detail;request();});
  document.addEventListener('visibilitychange',()=>{then=0;request();});
  new MutationObserver(request).observe(el,{attributes:true,attributeFilter:['class']});
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([entry])=>{active=entry.isIntersecting;then=0;request();}).observe(canvas);
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();el.classList.remove('object-ready');});
  size();
}
const canvas=document.querySelector('#horizon');
const context=canvas?.getContext('webgl2',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
if(context)try{build(canvas,context);}catch(err){console.warn('Статичная обложка',err);}

