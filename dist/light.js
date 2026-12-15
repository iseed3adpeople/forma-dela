(() => {
  const canvas=document.querySelector('#light'), root=document.querySelector('.opening');
  const media=matchMedia('(prefers-reduced-motion: reduce)'), pause=document.querySelector('#pause');
  let stopped=media.matches,visible=true,t=0,last=0,frame=0,mode=0;
  let width,height,cx,cy,scale,dpr,px=0,py=0,x=0,y=0,force=0,active=false;
  const weight=[1,0,0];
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true});
  const ctx=gl?null:canvas.getContext('2d');
  const count=105000;
  let draw;
  if(gl){
    const program=gl.createProgram();
    function shader(type,src){
      const sh=gl.createShader(type);
      gl.shaderSource(sh,src);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program,sh);
    }
    shader(gl.VERTEX_SHADER,`
    precision highp float;
    attribute vec4 seed;
    uniform vec4 viewport;
    uniform vec3 mixShape,mouse;
    uniform float time,size,density;
    varying vec3 color;
    void main(){
      float a=seed.x*6.2831853;
      float v=seed.y*2.-1., b=seed.z, c=seed.w;
      float s=time*.38;
      float angle=a+.32*v+.09*sin(s+a*2.)+.07*mouse.x;
      float bend=2.*a+s+.81*sin(3.*a-s*.62);
      float radius=.626+.095*sin(3.*a+s*.73)+.08*cos(2.*a-s)+.29*v*cos(bend)+.057*sin(4.*a+v*3.+s);
      vec3 flow=vec3(radius*cos(angle),radius*sin(angle),.32*sin(bend)+.27*v*sin(bend)+.14*cos(3.*a-s));
      flow.y+=.21*flow.x+.36*flow.z;
      flow.x+=.12*flow.z;flow.y*=.9;
      float k=a+s*.5;
      float phi=v*1.52+.08*sin(k*5.+s);
      vec3 sphere=.89*vec3(cos(phi)*cos(k),sin(phi),cos(phi)*sin(k));
      sphere.xz*=mat2(cos(s),-sin(s),sin(s),cos(s));
      sphere.xy*=mat2(.8,-.6,.6,.8);
      float u=(seed.x-.5)*2.15;
      vec3 wave=vec3(u,.38*sin(4.*u+s*2.+v*1.3)+.36*v+.16*u,.45*cos(5.*u+v*2.+s));
      vec3 p=flow*mixShape.x+sphere*mixShape.y+wave*mixShape.z;
      float dust=step(.845,b);
      float jitter=.004+pow(b,13.)*.36;
      p.xy+=jitter*vec2(sin(211.*c+s),cos(387.*c-s));
      p.xy*=1.+p.z*.14;
      p.xy+=mouse.xy*.105*p.z;
      vec2 delta=p.xy-mouse.xy;
      float dist=length(delta);
      p.xy+=delta*mouse.z*1.75*exp(-dist*dist*11.);
      vec2 pos=viewport.zw+p.xy*size;
      float star=step(.991,b);
      pos=mix(pos,vec2(seed.x,seed.y)*viewport.xy+10.*vec2(sin(c*44.+s),cos(b*311.+s)),star);
      gl_Position=vec4(pos/viewport.xy*2.-1.,0.,1.);
      float spark=pow(c,12.);
      gl_PointSize=density*(1.93+1.25*spark+1.5*dust+.5*p.z);
      float tint=.5+.5*sin(a*2.+.9*v+s*.6+p.z*1.8);
      vec3 col=mix(vec3(1.,.145,.048),vec3(1.,.63,.19),smoothstep(.15,.94,tint));
      col+=vec3(.06,.17,.18)*smoothstep(.3,.91,p.y);
      float stripe=.45+.55*pow(.5+.5*cos(v*80.+sin(a*4.+s)*1.5),3.);
      float glow=(.49+.17*p.z+.27*spark)*stripe*(1.-dust*.57);
      glow*=1.+.44*sin(3.*a+v*4.-2.*s);
      glow+=.26*mouse.z*exp(-dist*dist*7.);
      color=mix(col*glow,vec3(.72,.49,.30)*(.05+.32*spark),star);
    }`);
    shader(gl.FRAGMENT_SHADER,`
    precision mediump float;
    varying vec3 color;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float fade=1.-smoothstep(.02,1.,dot(p,p));
      gl_FragColor=vec4(color*fade,max(color.r,max(color.g,color.b))*fade);
    }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const points=new Float32Array(count*4);
    for(let i=0;i<count;i++){
      points[4*i]=Math.random();
      points[4*i+1]=Math.floor(Math.random()*175)/174;
      points[4*i+2]=Math.random();points[4*i+3]=Math.random();
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW);
    const loc=gl.getAttribLocation(program,'seed');
    gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,4,gl.FLOAT,false,0,0);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    const U={};
    for(const name of ['viewport','size','time','density','mixShape','mouse'])U[name]=gl.getUniformLocation(program,name);
    draw=()=>{
      gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4f(U.viewport,width,height,cx,height-cy);
      gl.uniform1f(U.size,scale);gl.uniform1f(U.time,t);
      gl.uniform1f(U.density,dpr*Math.max(.68,scale/290));
      gl.uniform3fv(U.mixShape,weight);gl.uniform3f(U.mouse,x,y,force);
      gl.drawArrays(gl.POINTS,0,scale<250?60000:count);
    };
  }else{
    // Software rendering for browsers without WebGL.
    draw=()=>{
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
      ctx.globalCompositeOperation='lighter';
      for(let j=0;j<90;j++){
        const v=j/45-1;
        ctx.fillStyle=j%4?'#ff572078':'#ffc2649a';
        for(let i=0;i<320;i++){
          const a=i/320*6.283,r=.68+.15*Math.sin(3*a+t*.3)+.25*v*Math.cos(2*a+t*.4),u=i/120-1.33;
          let dx=weight[0]*r*Math.cos(a)+weight[1]*.86*Math.cos(v*1.57)*Math.cos(a+t*.3)+weight[2]*u;
          let dy=weight[0]*(r*Math.sin(a)+.21*Math.sin(2*a+t*.3))+weight[1]*.86*Math.sin(v*1.57)+weight[2]*(.36*Math.sin(4*u+t*.5+v)+v*.38);
          const f=force*Math.exp(-10*((dx-x)**2+(dy-y)**2));
          ctx.fillRect(cx+scale*(dx+f*(dx-x)),cy-scale*(dy+f*(dy-y)),1.6,1.6);
        }
      }
    };
  }
  function resize(){
    width=root.clientWidth;height=root.clientHeight;
    dpr=Math.min(devicePixelRatio,1.8);
    canvas.width=width*dpr;canvas.height=height*dpr;
    if(width<=850){
      const r=document.querySelector('.deck').getBoundingClientRect();
      cx=width/2;scale=Math.min(width*.405,248);cy=r.top-root.getBoundingClientRect().top-scale*1.10;
    }else{
      cx=width/2+Math.min(width*.23,385);cy=height*.5;
      scale=Math.min(width*.236,height*.372,430);
    }
    draw();
  }
  function tick(now){
    frame=0;if(!visible||document.hidden||stopped)return;
    const dt=Math.min(.06,(now-last)/1000);
    if(dt>=1/(gl?50:26)){
      last=now;t+=dt*.68;
      let easing=1-Math.exp(-dt*5);
      x+=(px-x)*easing;y+=(py-y)*easing;force+=(Number(active)-force)*easing;
      weight.forEach((v,i)=>weight[i]+=((i===mode?1:0)-v)*easing);
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function play(){
    pause.classList.toggle('paused',stopped);
    pause.setAttribute('aria-label',stopped?'Включить анимацию':'Пауза');
    if(!frame&&visible&&!stopped&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  pause.onclick=()=>{stopped=!stopped;play()};
  media.onchange=()=>{stopped=media.matches;play()};
  document.querySelectorAll('[data-shape]').forEach(btn=>btn.onclick=()=>{
    mode=Number(btn.dataset.shape);
    document.querySelectorAll('[data-shape]').forEach(b=>b.setAttribute('aria-pressed',String(btn===b)));
    if(stopped){weight.forEach((v,i)=>weight[i]=Number(i===mode));draw()}
  });
  function move(e){
    const box=root.getBoundingClientRect();
    px=(e.clientX-box.left-cx)/scale;py=(cy-e.clientY+box.top)/scale;
    active=true;
  }
  root.addEventListener('pointermove',move);root.addEventListener('pointerdown',move);
  for(const name of ['pointerleave','pointercancel','pointerup'])root.addEventListener(name,()=>{active=false;px=py=0});
  document.addEventListener('visibilitychange',play);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;play()}).observe(root);
  new ResizeObserver(resize).observe(root);resize();play();
})();
