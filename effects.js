/* One static vertex buffer. Grain, trajectories and depth are evaluated on the GPU. */
function makeLights(T,scene,renderer){
  const count=880,geo=new T.BufferGeometry();
  const seed=new Float32Array(count*3);
  let state=2908;
  const rand=()=>{state=(1664525*state+1013904223)>>>0;return state/4294967296};
  for(let i=0;i<seed.length;i++)seed[i]=rand();
  geo.setAttribute('position',new T.BufferAttribute(seed,3));
  const uniform=value=>({value});
  const u={
    screenSize:uniform(new T.Vector2()),aim:uniform(new T.Vector2()),
    origin:uniform(new T.Vector2()),
    pixel:uniform(1),clock:uniform(0),
    eventAge:uniform(2),kick:uniform(1)
  };
  const shader=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthTest:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
    uniform vec2 screenSize,aim,origin;
    uniform float pixel,clock,eventAge,kick;
    varying float power,star;
    varying vec3 tint;
    const float tau=6.28318530718;
    vec2 polar(float a){return vec2(cos(a),sin(a));}
    void main(){
      vec3 s=position;
      float unit=min(screenSize.x,screenSize.y);
      vec2 mid=screenSize*.5;
      float wave=sin(s.z*95.+clock*(1.1+s.y*2.7));
      float a=tau*s.x;
      vec2 p=mid;
      float size=unit*.0031;
      float glow=.34+.66*wave*wave;
      float alpha=0.;
      star=step(.955,s.y);
      tint=mix(vec3(1.,.34,.04),vec3(1.,.916,.51),s.z);
      float depth=.9998;
        // Fine paper dust only along the margins of the poster.
        p=screenSize*vec2(s.x,fract(s.y-clock*(.009+.013*s.z)));
        p.x+=unit*.032*sin(clock*.88+a+4.*s.y);
        alpha=smoothstep(.23,.48,abs(s.x-.5))*glow*.57;
        size*=.68;
      if(eventAge<1. && s.z<.285){
        float age=clamp(eventAge*(.95+.42*s.x),0.,1.);
        float speed=.098+.34*s.y*s.y;
        vec2 v=polar(s.x*tau+wave*.018);
        float life=1.-age;
        p=origin+unit*kick*(speed*v*(1.-life*life)+vec2(0.,.21*age*age-.13*age));
        size=unit*(.0028+.0037*s.y)*(.24+.76*life);
        alpha=smoothstep(0.,.09,age)*life*1.53;
        star=step(.8,s.y);
        depth=.998;
      }
      vec2 delta=p-aim;
      float d=length(delta);
      float force=1.-smoothstep(0.,.155*unit,d);
      p+=delta/max(d,.01)*unit*.119*force*(.3+s.x);
      size*=1.+force*.65;
      power=alpha;
      gl_Position=vec4((p/screenSize-.5)*vec2(2.,-2.),depth,1.);
      gl_PointSize=clamp(pixel*size*(1.+star*2.3),1.25,28.);
    }`,
    fragmentShader:`
    varying float power,star;
    varying vec3 tint;
    void main(){
      vec2 q=abs(gl_PointCoord-.5)*2.;
      float r=dot(q,q);
      float light=(1.-smoothstep(.0,.92,r))*.98;
      float gleam=clamp(1.-sqrt(q.x)-sqrt(q.y)+.15,0.,1.);
      gl_FragColor=vec4(tint,power*mix(light,gleam,star));
    }`
  });
  const points=new T.Points(geo,shader);
  points.frustumCulled=false;
  scene.add(points);
  let burst=-5000;
  function pulse(x,y,scale=1){
    burst=performance.now();u.origin.value.set(x,y);u.kick.value=scale;
  }
  function lights({w,h,mx,my,now}){
    const age=(now-burst)/980;
    u.screenSize.value.set(w,h);u.aim.value.set(mx,my);
    u.pixel.value=renderer.getPixelRatio();u.clock.value=now/1000;
    u.eventAge.value=age;
    points.visible=age<1;
    geo.setDrawRange(0,w<600?596:count);
    return points.visible;
  }
  return {pulse,lights};
}

function playPrize({x,y,score}){
  const stage=document.getElementById('stage');
  if(!stage||!Number.isFinite(score)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  stage.querySelector('[data-prize]')?.remove();
  const width=Math.min(stage.clientWidth*.68,stage.clientHeight*.46,405);
  const el=document.createElementNS('http://www.w3.org/2000/svg','svg');
  el.setAttribute('viewBox','-180 -90 360 180');
  el.setAttribute('aria-hidden','true');
  el.dataset.prize='';
  el.style.cssText='position:absolute;z-index:7;pointer-events:none;overflow:visible;translate:-50% -50%;width:'+width+'px;left:'+x+'px;top:'+y+'px';
  const wing='<path fill="#f35135" d="M56-10 Q95-61 151-58 Q94-47 65 1Z"/>'+
    '<path fill="#ffc12a" d="M65-4 Q117-45 157-37 Q107-29 70 8Z"/>'+
    '<path fill="#91edd1" d="M68 6 Q113-22 146-15 Q114-13 72 15Z"/>'+
    '<path fill="#fff0c8" d="M73 16 Q115-4 129 3 Q110 4 75 23Z"/>';
  const type='<text y="19" text-anchor="middle" font-family="Russo,sans-serif" font-size="57" letter-spacing="-2">+'+Math.round(score)+'</text>';
  el.innerHTML='<g stroke="#201321" stroke-width="2.5" stroke-linejoin="round"><g>'+wing+'</g><g transform="scale(-1 1)">'+wing+'</g></g>'+
    '<g stroke-linejoin="round" style="paint-order:stroke fill"><g transform="translate(0 7)" fill="#ce4224" stroke="#1b1323" stroke-width="11">'+type+'</g>'+
    '<g fill="#ffb828" stroke="#1b1323" stroke-width="10">'+type+'</g><g fill="#fff1ba" transform="translate(0 -3)">'+type+'</g></g>';
  stage.append(el);
  const fly=(node,frames,duration,delay=0)=>node.animate(frames,{duration,delay,fill:'both',easing:'linear'});
  const wings=el.firstElementChild;
  wings.style.transformOrigin='center';
  fly(wings,[{transform:'scale(.16,.3)'},{transform:'scale(1.05,1.08)',offset:.22},{transform:'scale(1,1)',opacity:1,offset:.7},{transform:'scale(1.1,.65)',opacity:0}],790,60);
  for(const [i,[dx,dy]] of [[-98,-44],[91,-60],[-136,21],[128,8],[-44,51],[76,38],[16,-57]].entries()){
    const star=document.createElementNS(el.namespaceURI,'path');
    star.setAttribute('d','M0-15Q1-2 12 0Q1 2 0 15Q-2 2-12 0Q-1-2 0-15');
    star.setAttribute('fill',['#fff5ce','#ffbd27','#8befcb'][i%3]);
    star.setAttribute('stroke','#38202a');star.setAttribute('stroke-width','1.6');
    el.append(star);
    const starAt=(p,s,a)=>'translate('+dx*p+'px,'+dy*p+'px) rotate('+a+'deg) scale('+s+')';
    fly(star,[{transform:starAt(.52,0,0)},{transform:starAt(1,1.14,48),offset:.36},{transform:starAt(1.14,.73,87),offset:.68},{transform:starAt(1.28,0,160)}],590+i*45,72+i*19);
  }
  const motion=fly(el,[
    {transform:'translateY(12%) rotate(9deg) scale(.1,.45)',opacity:0},
    {transform:'translateY(-3%) rotate(-7deg) scale(1.1,1.2)',opacity:1,offset:.13},
    {transform:'translateY(-6%) rotate(-3deg) scale(1.03,.96)',offset:.21},
    {transform:'translateY(-9%) rotate(-5deg) scale(1)',offset:.32},
    {transform:'translateY(-18%) rotate(-6deg) scale(1)',opacity:1,offset:.75},
    {transform:'translateY(-42%) rotate(-8deg) scale(.9,1.05)',opacity:0}
  ],1220);
  const clean=()=>{clearTimeout(timer);el.remove()};
  const timer=setTimeout(clean,1510);
  motion.onfinish=motion.oncancel=clean;
}
