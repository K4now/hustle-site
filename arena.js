/* Trailer choreography, independent of the match simulation in HUSTLE.
   The painted ring is behind the same two live meshes as in the opening. */
function createArena({canvas,button,rival,status,wake,pulse,sfx}){
  const c=canvas.getContext('2d');
  let boxer;
  const title=button.querySelector('span');
  const limit=x=>Math.max(0,Math.min(1,x));
  const ramp=(a,b,x)=>{const u=limit((x-a)/(b-a));return u*u*(3-2*u)};
  const beats=[690,2300],end=3790;
  let x,y,r,dist=2,phase=0,age=-1,previous=0,done=false,paused=false;
  let live=false,still=false,arrived=0,shown=false;
  canvas.hidden=rival.hidden=true;
  const line='#20151b';
  function resize(w,h,portrait){
    const wide=!portrait;
    r=wide?Math.min(.555*w,.96*h):Math.min(1.015*w,.535*h);
    x=w*(wide?.687:.5);y=h*(wide?.501:.519);
    const dpr=Math.min(devicePixelRatio,2,1400/r);
    canvas.width=Math.round(r*dpr);
    canvas.height=Math.round(.86*r*dpr);
    canvas.style.cssText='width:'+r+'px;height:'+r*.86+'px;left:'+(x-r/2)+'px;top:'+(y-r*.43)+'px';
    rival.style.cssText='width:'+r*.45+'px;height:'+r*.41+'px;left:'+x+'px;top:'+(y-.15*r)+'px';
  }
  function label(){
    const next=age<0?(done?'Ещё раз':'Атаковать'):paused?'Дальше':'Пауза';
    if(title.textContent!==next)title.textContent=next;
    rival.setAttribute('aria-label',age<0?'Ударить кактуса':paused?'Продолжить бой':'Приостановить бой');
  }
  function start(){
    age=0;paused=false;done=false;previous=0;
    status.textContent='Белая кость замахивается.';sfx('flip');label();wake();
  }
  button.onclick=rival.onclick=()=>{
    if(!live)return;
    if(still){
      phase=0;done=true;age=-1;label();
      status.textContent='Белая и красная кости по очереди бьют кактуса. Нокаут!';
      sfx('win');wake();return;
    }
    if(age<0)start();
    else {paused=!paused;previous=0;label();wake()}
  };
  function tick(now,d,beat,reduced,capture){
    dist=Math.abs(d);still=reduced||capture;
    const active=dist<.19;
    if(active!==live){
      live=active;rival.hidden=!active;
      if(!active){age=-1;paused=false;done=false;status.textContent='';label()}
      arrived=0;
    }
    const show=dist<(d<0?.575:.434);
    if(show!==shown){shown=show;canvas.hidden=!show}
    if(!show)return;
    boxer??=createBoxer(c);
    const fade=1-ramp(.14,d<0?.575:.434,dist);
    const sweep=still?0:ramp(.095,d<0?.58:.434,dist);
    canvas.style.opacity=fade;
    canvas.style.transform='translate3d('+(sweep*(d<0?.58:-.1)*r)+'px,'+(sweep*r*.095)+'px,0) rotate('+(sweep*9)+'deg) scale('+(1-.32*sweep)+')';
    if(!paused)phase=beat;
    if(still&&age>=0){age=-1;paused=false;label()}
    if(!still&&live){
      if(dist<.097){
        if(!arrived)arrived=now;
        if(!done&&age<0&&now-arrived>950)start();
      }else arrived=0;
      if(age>=0&&!paused){
        const prev=age;
        age+=previous?Math.min(48,now-previous):0;
        previous=now;
        for(const [i,t] of beats.entries())if(prev<t&&age>=t){
          sfx('take');pulse(x+(i?1:-1)*r*.009,y-r*.206,.48);
          status.textContent=i?'Красная кость наносит решающий удар.':'Первый удар! Теперь очередь красной.';
        }
        if(prev<1460&&age>=1460){sfx('flip');status.textContent='Кактус бьёт в ответ. Белая кость уходит под перчатку.'}
        if(prev<2600&&age>=2600)sfx('win');
        if(age>=end){
          age=-1;done=true;label();status.textContent='Нокаут! Обе кости вернулись в свой угол.';
        }else wake();
      }
    }
    paint();
  }
  function pose(i){
    const sign=i?1:-1,a=age-beats[i];
    const ready=1-ramp(.09,.19,dist);
    const motion=still?0:ready;
    const warm=ramp(i?-555:-405,-269,a)*(1-ramp(-269,-81,a))*motion;
    const jump=ramp(i?-275:-252,1,a)*(1-ramp(79,i?677:510,a))*motion;
    const land=ramp(i?444:305,i?658:487,a)*(1-ramp(i?658:487,i?825:640,a))*motion;
    const duck=i?0:ramp(1260,1410,age)*(1-ramp(1620,1830,age))*motion;
    const swing=Math.sin(phase*(i?1.26:1.55)+i*2.7)*motion;
    const celebrate=ramp(2970,3190,age)*(1-ramp(3480,3780,age))*motion;
    const jab=ramp(i?-125:-164,-11,a)*(1-ramp(68,i?271:209,a))*motion;
    const size=(i?.149:.144)*(1+.12*jump-.034*warm-.095*duck);
    const stretch=1-.14*warm+.08*jump-.14*land-.20*duck;
    const px=x+r*sign*(.223+.041*warm-(i?.115:.106)*jump+.011*land+.049*duck+swing*.005);
    const py=y+r*(.09+.004*swing+.014*warm-(i?.157:.145)*jump+.009*land+.03*duck-.024*celebrate);
    const tilt=sign*(.097+(i?.34:.24)*jump-.25*warm+.024*swing-.32*duck);
    return {x:px,y:py,r:size*r,rx:-.12+.05*warm,ry:-sign*(.335+.096*warm),rz:-tilt,
      jab,swing,warm,jump,duck,stretch,land,celebrate};
  }
  function ellipse(x,y,rx,ry,color){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
  }
  // Painted three-quarter view. The distant corners use the short ends of
  // the canvas trapezoid. A single damped wave travels along the near ropes.
  const paths=new Map();
  function shape(d,fill,stroke=line,weight=4){
    let p=paths.get(d);
    if(!p)paths.set(d,p=new Path2D(d));
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.lineWidth=weight;c.strokeStyle=stroke;c.stroke(p)}
  }
  function rope(ax,ay,bx,by,bend,index,width=13){
    const tones=[['#981824','#e04335','#ff9170'],['#b78953','#f5dfac','#fff6cf'],['#14405a','#30889d','#92d9d4']];
    const [shade,paint,glint]=tones[index];
    function trace(y,width,tone){
      c.strokeStyle=tone;c.lineWidth=width;c.beginPath();c.moveTo(ax,ay+y);
      c.quadraticCurveTo((ax+bx)/2,(ay+by)/2+bend+y,bx,by+y);c.stroke();
    }
    trace(1.5,width+5,line);trace(0,width,shade);trace(-2,width*.7,paint);trace(-width*.31,width*.15,glint);
  }
  function post(sign,near){
    const red=sign===-1;
    const dark=red?'#861c2c':'#103958', mid=red?'#d73426':'#227aab',light=red?'#ff7850':'#61bfdb';
    c.save();c.translate(sign*(near?426:299),near?334:-11);
    const k=near?1.14:.92;c.scale(k*sign,k);
    shape('M-16 0L-16-207L16-207L16 0Q0 8-16 0Z','#7e5134',line,5);
    shape('M-8-193L-8-1H-2L2-197Z','#e7a54c',null);
    ellipse(0,-201,23,22,line);ellipse(0,-203,18,17,'#dd8430');ellipse(-5,-209,9,6,'#ffe294');
    shape('M-28-167Q-28-181-12-181L13-180Q29-180 29-165L29-28Q30-16 19-16L-15-16Q-30-14-29-28Z',dark,line,5);
    shape('M-23-167Q-23-177-10-176L14-175Q23-175 23-166L23-53Q23-27 4-28L-22-29Z',mid,null);
    shape('M-17-149Q-20-174-6-170L14-169Q-16-167-17-149Z M-17-124L-13-143L-15-53Z',light,null);
    for(const dy of near?[-112,-70,-28]:[-134,-83,-32]){
      c.save();c.translate(0,dy);
      shape('M-31-9Q-6-5 30-10L30 6Q-3 11-31 6Z',dark,line,3);
      shape('M-23-5L8-4L-23-1Z',light,null);
      ellipse(14,0,4.2,4.2,'#ffe29a');c.restore();
    }
    c.restore();
  }
  function mat(){
    const base=c.createLinearGradient(0,-35,0,394);
    base.addColorStop(0,'#1f6262');base.addColorStop(.46,'#469d8b');base.addColorStop(1,'#153e4c');
    ellipse(0,372,458,41,'#0e061691');
    shape('M-472 308L-470 373Q-469 384-455 386Q-1 407 455 386Q469 384 470 373L472 308Z','#582333',line,9);
    shape('M-464 341Q-5 367 464 341L463 375Q0 405-463 375Z','#9f2939',null);
    shape('M-467 371Q-47 392 467 371L464 379Q4 404-464 379Z','#ec954a',null);
    shape('M-475 319L-342-31Q-340-43-318-44L318-44Q340-43 342-31L475 319Q475 336 459 338Q0 362-459 338Q-475 336-475 319Z',base,line,8);
    shape('M-456 319L-328-26H328L456 319Q0 342-456 319Z',null,'#f1bc72',4);
    c.save();c.scale(1,.432);
    const pool=c.createRadialGradient(0,297,7,0,297,395);
    pool.addColorStop(0,'#fff2a596');pool.addColorStop(.60,'#ffec9c68');pool.addColorStop(1,'#fadc7800');
    ellipse(0,296,404,399,pool);c.restore();
    shape('M-466 327Q0 354 466 327',null,'#f4b24f',7);
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      shape('M108 352L365 347L361 355L101 363Z','#efae54',null);
      for(const q of [135,176,217]){
        c.save();c.translate(q,368-(q-100)*.018);
        shape('M0-10L3-4L11-3L5 2L7 9L0 6L-7 9L-5 2L-11-3L-3-4Z','#ffd677',null);c.restore();
      }
      c.restore();
    }
    shape('M-97 343Q-2 335 97 343L87 390Q0 396-87 390Z','#2e1a25','#ffb74a',4);
    c.save();c.font='700 41px Show, sans-serif';c.textAlign='center';c.fillStyle='#ffeab9';c.fillText('HUSTLE',0,381);c.restore();
  }
  function ring(bounce){
    mat();
    for(let i=0;i<3;i++){
      const rear=-135+47*i,near=206+48*i;
      rope(-299,rear,299,rear,16+13*bounce,i,11);
      for(const dir of [-1,1])rope(299*dir,rear,426*dir,near,26+dir*11*bounce,i);
    }
    post(-1,false);post(1,false);
  }
  function apron(bounce){
    for(let i=0;i<3;i++){
      const y=206+i*48;
      rope(-426,y,426,y,83-32*i+bounce*(30-5*i),i,14);
    }
    post(-1,true);post(1,true);
  }
  function paint(){
    const a=age-beats[0],b=age-beats[1];
    const hitAge=a<930?a:b;
    const hit=ramp(-12,46,hitAge)*(1-ramp(46,367,hitAge));
    const ko=still&&done?1:ramp(51,228,b)*(1-ramp(1030,1450,b));
    const counter=ramp(1245,1450,age)*(1-ramp(1510,1760,age));
    const bounce=t=>t<=0||t>780?0:Math.sin(t*.023)*Math.exp(-t*.004)*(1-ramp(635,780,t));
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);
    c.setTransform(canvas.width/1000,0,0,canvas.height/860,canvas.width/2,canvas.height/2);
    c.lineJoin='round';c.lineCap='round';
    const wave=bounce(a-440)+bounce(b-594);
    ring(wave*.45);
    ellipse(0,16,134,19,'#100f1c61');
    c.save();
    boxer({x:0,y:17,h:375,beat:phase,hit,side:a<930?1:-1,ko,counter,alpha:1});
    c.restore();
    for(let i=0;i<2;i++){
      const p=pose(i),k=1-p.jump*.48;
      ellipse((p.x-x)/r*1000,218,101*k,17*k,'#0d0a1355');
    }
    apron(wave);
  }
  function ink(draw,i,obj){
    if(dist>=.19)return;
    const weight=1-ramp(.087,.19,dist);
    draw.fight(i,obj,weight,phase);
    const dt=age-beats[i];
    if(dt>=-12&&dt<385){
      const pop=ramp(-12,38,dt)*(1-ramp(174,385,dt));
      draw.bam(i,{x,y:y-.202*r,r:r*.141},pop*weight,dt);
    }
  }
  return {resize,pose,tick,ink,freeze(){previous=0},get paused(){return paused}};
}
