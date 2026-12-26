(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const all = sel => [...document.querySelectorAll(sel)];
  const clamp = (x,lo=0,hi=1) => Math.min(hi,Math.max(lo,x));
  const mix = (a,b,t) => a+(b-a)*t;
  const smooth = (a,b,x) => {const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
  const tau=Math.PI*2;
  const mod=(a,n)=>((a%n)+n)%n;
  const ease=(v,t,f)=>Math.abs(v-t)<.0008?t:mix(v,t,f);
  const opt=new URLSearchParams(location.search);
  const capture=opt.get('screenshot')==='1';
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const fine=matchMedia('(pointer: fine)');
  const stage=$('#stage'), plates=all('.plate'), scenes=all('section.scene,section.lobby'), head=$('header'),
    step=$('#step'),
    tray=$('#tray'), submit=$('#submit'), msg=$('#prompt'), wheel=$('#wheel'), medal=$('#medal');
  let reduced=motion.matches||opt.get('reducedMotion')==='1';
  let w,h,len,portrait,short,unit;
  let frame=0, time=0, last=0, pointX=0,pointY=0,mx=0,my=0, current=-1,t=0;
  const pointer={x:-10000,y:-10000};
  let gl;
  const ink=createDuet($('#ink'));
  const lastScene=scenes.length-1, duel=lastScene-1;

  function separation(i){return mod(t-i+count/2,count)-count/2}
  const canInteract=i=>onscreen(i)&&!program.open;
  if(capture || opt.has('p'))document.documentElement.classList.add('testing');
  function wake(){if(!frame)frame=requestAnimationFrame(draw)}
  try { gl=makeStage($('#world')) } catch { document.body.classList.add('nogl') }

  const actors=[
    ['Голди','На единице у Голди золотая молния. Сыграй её ради бонуса.'],
    ['Фокусник','При перебросе копирует число на кости справа.'],
    ['Силач','На его гранях только четвёрки, пятёрки и шестёрки.'],
    ['Близнецы','У них по три грани с двойками и пятёрками.'],
    ['Шулер','Сразу на трёх гранях у него шестёрки.'],
    ['Степист','Всегда выбрасывает нечётное число.'],
    ['Искра','У неё на гранях только чётные числа.'],
    ['Трубач','Играет на низких числах. Выбросит единицу, двойку или тройку.'],
    ['Крупье','Выпадет единица или шестёрка.'],
    ['Акробат','У него по две тройки и четвёрки, а ещё двойка и пятёрка.'],
    ['Маэстро','На четырёх гранях из шести у него единица.'],
    ['Мим','При перебросе берёт меньшее из двух чисел у соседей.']
  ];
  const bosses=[
    [44,'Цербер','Играй три или четыре кости. Тройка откроет ворота на следующий ход.'],
    [0,'Швейцар','Пару оставь на потом. Начни хотя бы с трёх костей.'],
    [1,'Клещи','Клешни держат края стола. Первую и восьмую кости нельзя сыграть вместе.'],
    [3,'Часовой','Сначала засыпает вторая кость, потом пятая, потом восьмая. Спящую можно перебросить.'],
    [6,'Маятник','На второй ход приготовь комбинацию из трёх или четырёх костей.'],
    [7,'Ростовщик','Сумма на костях не должна превышать 15. Ровно 15 принесут ещё 60 очков.'],
    [41,'Арлекин','Меняй тип комбинации с каждым ходом. Только пару можно сыграть дважды подряд.'],
    [48,'Дракон','Без молнии он примет не больше трёх костей. Прибереги её для большой комбинации.'],
    [49,'Затмение','Братья гасят молнии и разгон. Повтори прошлые позиции ради бонуса.']
  ];

  let artist=1,carousel=artist,boss=0;
  const film=$('.film'),video=$('.film video');
  let screening=false;
  video.addEventListener('playing',()=>film.classList.add('playing'));
  function playClip(){
    if(capture)return;
    const url='art/entrances/b'+bosses[boss][0]+'.mp4';
    if(video.getAttribute('src')!==url)video.src=url;
    video.currentTime=0;
    video.play().catch(()=>{});
  }
  $('#replay').onclick=()=>{if(canInteract(duel))playClip()};
  function describe(selector,name,text){
    $(selector+' h3').textContent=name;
    $(selector+' p').textContent=text;
  }
  function changeActor(n){
    if(n && !canInteract(3))return;
    artist+=n;
    describe('.cast-note',...actors[mod(artist,actors.length)]);
    if(n){pulse(w*.5,h*.548,.77);sfx('flip');wake()}
  }
  function changeBoss(n){
    if(n && !canInteract(duel))return;
    boss=mod(boss+n,bosses.length);
    describe('.boss-note',...bosses[boss].slice(1));

    film.classList.remove('playing');
    $('#still').src='art/film/b'+bosses[boss][0]+'.webp';
    if(n){

      pulse(w*(portrait?.5:.7),h*(portrait?.28:.5)+offset(duel),1.2);
      video.pause();
      if(!reduced)playClip();
      sfx('flip');wake();
    }
  }
  let dragging=false, medalTilt=0,tiltTarget=0;
  function swipe(el,change,chapter){
    let ox,oy,drag=false,active=false,distance=0;
    el.addEventListener('pointerdown',e=>{
      if(!canInteract(chapter)||!e.isPrimary||e.button!==0)return;
      ox=e.clientX;oy=e.clientY;distance=0;drag=false;active=true;
    });
    el.addEventListener('pointermove',e=>{
      if(!active||!canInteract(chapter))return;
      const dx=ox-e.clientX;
      if(!drag&&Math.abs(dx)>7&&Math.abs(dx)>Math.abs(oy-e.clientY)*1.3){
        drag=true;el.setPointerCapture(e.pointerId);
      }
      if(!drag)return;
      if(el===wheel){
        dragging=true;
        distance=clamp(dx/stepSize,-3,3);
        carousel=artist+distance;
        describe('.cast-note',...actors[mod(artist+Math.round(distance),actors.length)]);
      }else{
        distance=clamp(dx/(unit*.24),-1,1);
        medalTilt=tiltTarget=-distance*1.15;
      }
      wake();
    });
    function release(e){
      if(!active)return;
      active=dragging=false;tiltTarget=0;
      if(drag){
        const moved=e.type==='pointerup'&&canInteract(chapter)&&Math.abs(distance)>.27;
        const steps=moved?(Math.round(distance)||Math.sign(distance)):0;
        if(steps)change(steps);
        else if(el===wheel)changeActor(0);
        wake();
      }
    }
    el.addEventListener('pointerup',release);
    el.addEventListener('pointercancel',release);
    el.addEventListener('lostpointercapture',e=>{if(e.target===el)release(e)});
    el.addEventListener('pointerleave',e=>{if(!drag&&e.pointerType==='mouse')release(e)});
    el.addEventListener('click',e=>{if(drag&&e.detail){e.stopImmediatePropagation();drag=false}},true);
  }
  swipe(wheel,changeActor,3);swipe(medal,changeBoss,duel);
  medal.addEventListener('click',()=>changeBoss(1));
  for (const [selector,fn] of [['.cast',changeActor],['.bosses',changeBoss]]) {
    $(selector+' .prev').onclick=()=>fn(-1);
    $(selector+' .next').onclick=()=>fn(1);
    fn(0);
  }
  const performers=actors.map(([name],i)=>{
    const el=document.createElement('button');
    el.innerHTML='<img alt="" src="art/film/a'+i+'.webp">';
    el.setAttribute('aria-label',name);
    el.addEventListener('click',()=>{
      const diff=mod(i-artist+6,12)-6;
      changeActor(diff||1);
    });
    wheel.append(el);return el;
  });
  let sound=false;
  try {sound=localStorage.getItem('hustle-effect')==='1'}catch{}
  const soundButton=$('#sound');
  const clips={};
  function sfx(id){
    if(!sound || capture)return;
    const audio=clips[id] ||= new Audio('sound/'+id+'.wav');
    audio.currentTime=0;audio.volume=.44;audio.play().catch(()=>{});
  }
  function audioLabel(){
    soundButton.setAttribute('aria-pressed',String(sound));
    soundButton.title=sound?'Выключить звук':'Включить звук';
  }
  soundButton.onclick=()=>{
    sound=!sound;audioLabel();
    try {localStorage.setItem('hustle-effect',sound?'1':'0')}catch{}
    sfx('roll');
  };
  audioLabel();

  const first=[4,2,4,6,3,4,1,5];
  const pips=[[],[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]];
  const dice=first.map((value,i)=>{
    const el=document.createElement('button');
    el.setAttribute('aria-label','Кость '+(i+1)+', выпало '+value);
    el.setAttribute('aria-pressed','false');
    el.innerHTML=pips[value].map(n=>'<i class="pip" style="grid-area:'+Math.ceil(n/3)+'/'+((n-1)%3+1)+'"></i>').join('');
    const die={el,value,on:false,lift:0,hover:false,wrong:-1500};
    el.addEventListener('click',()=>pick(die));
    el.addEventListener('pointerenter',()=>{die.hover=fine.matches;wake()});
    el.addEventListener('pointerleave',()=>{die.hover=false;wake()});
    tray.append(el);return die;
  });
  // The guided hand uses the base values from contact_rules.gd. The second
  // throw always contains exactly one playable pair for the demonstration.
  const goal=msg.textContent, lessonHeading=$('#how'), initialHeading=lessonHeading.textContent;
  const redraw=$('#redraw');
  let won=false,seekingPair=false,rollStart=-2000;
  function deal(values,keep){
    const order=values.slice();
    for(let i=order.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
    }
    dice.forEach((d,i)=>{
      d.held=keep&&d.on;
      d.el.disabled=d.held;
      if(d.held)return;
      d.value=order.pop();
      d.on=false;d.hover=false;
      d.el.setAttribute('aria-pressed','false');
      d.el.setAttribute('aria-label','Кость '+(i+1)+', выпало '+d.value);
      d.el.innerHTML=pips[d.value].map(n=>'<i class="pip" style="grid-area:'+Math.ceil(n/3)+'/'+((n-1)%3+1)+'"></i>').join('');
    });
    rollStart=performance.now();sfx('roll');wake();
  }
  function pick(die){
    if(won||die.held||!canInteract(2))return;
    if(die.value!==(seekingPair?6:4)){
      msg.textContent='Здесь выпало '+die.value+'. '+(seekingPair?'Выбери две шестёрки.':'Найди кость с четырьмя точками.');
      die.wrong=performance.now();sfx('back');
    }else{
      die.on=!die.on;
      die.el.setAttribute('aria-pressed',String(die.on));
      const count=dice.filter(d=>d.on).length;
      msg.textContent=seekingPair?
        ['Добавь к тройке две шестёрки.','Осталось найти ещё одну шестёрку.','Тройка и пара дают 120 очков.'][count-3]:
        [goal,'Ещё две четвёрки, и тройка твоя.','Осталось найти одну четвёрку.','Забери 100 очков или перебрось остальные пять костей.'][count];
      submit.disabled=count!==3&&count!==5;
      submit.textContent=count===3?'Сыграть +100':count===5?'Сыграть +120':'Сыграть';
      redraw.hidden=count!==3||seekingPair;
      sfx('take');
    }
    wake();
  }
  redraw.onclick=()=>{
    if(seekingPair||won||!canInteract(2))return;
    seekingPair=true;redraw.hidden=true;
    lessonHeading.textContent='Найди пару';
    msg.textContent='Добавь две шестёрки к тройке, чтобы собрать фулл-хаус.';
    deal([6,6,2,1,5],true);
  };
  submit.onclick=()=>{
    if(!canInteract(2))return;
    won=!won;
    redraw.hidden=true;
    if(won){
      const full=dice.filter(d=>d.on).length===5;
      lessonHeading.textContent=full?'Фулл-хаус!':'Тройка!';
      msg.textContent=full?'Три четвёрки и две шестёрки. +120 очков!':'Три четвёрки. +100 очков!';
      submit.textContent='Ещё раз';
      dice.forEach(d=>d.el.disabled=true);
      sfx('win');
      if(!reduced)celebrate(full?120:100);
    }else{
      seekingPair=false;
      lessonHeading.textContent=initialHeading;
      deal(first,false);
      msg.textContent=goal;submit.textContent='Сыграть';submit.disabled=true;
    }
    wake();
  };
  function celebrate(score){
    const x=(portrait?.5:.69)*w,y=portrait?.51:.455;
    playPrize({x,y:h*y,score});
    pulse(x,h*y,1.14);

    for(let i=0;i<16;i++){
      const spark=document.createElementNS('http://www.w3.org/2000/svg','svg');
      spark.innerHTML='<use href="#shine"/>';
      spark.style.cssText='top:'+h*y+'px;left:'+x+'px;width:2.4vmin;height:3.2vmin;color:'+(i%2?'#ffc127':'#fff0c8');
      $('#dust').append(spark);
      const dx=(Math.random()-.5)*w*.9,dy=(-.2-Math.random()*.42)*h;
      const anim=spark.animate([{transform:'scale(.1)'},{transform:'translate('+dx*.6+'px,'+dy+'px) rotate(90deg)',opacity:1,offset:.46},{transform:'translate('+dx+'px,'+h*.53+'px) rotate(230deg)',opacity:0}],{duration:900+Math.random()*550,easing:'ease-out'});
      anim.onfinish=()=>spark.remove();
    }
  }

  // Sections move in document space. Only a section more than three screens
  // away is recycled. The browser owns wheel and touch input at all times.
  const names=['Обложка','Правила','Первый ход','Артисты','Арена костей','Боссы','Финал'];
  const labels=['Листай вниз','Первый ход','К артистам','На арену','К боссам','К финалу','В начало'];
  const count=scenes.length,single=capture||opt.has('p');
  const program=$('#program'),menu=$('#menuToggle'),iris=$('#iris');
  const rail=$('#chapters'),audioButton=$('#sound');
  const topLogo=$('#home'),topPlay=$('header a'),tip=$('#tip'),beam=$('.beam');
  let origin=0,position=0,stride=0,initial=true,cut=null,handle=0;
  let side,stepSize,lastDraw=-1;
  const offset=i=>-separation(i)*stride;
  const onscreen=i=>Math.abs(separation(i))<1;
  if(!single)history.scrollRestoration='manual';
  function measureTrack(){
    stride=h;
    len=stride*lastScene;
    origin=single?0:stride*count*24;
    document.documentElement.style.setProperty('--stride',stride+'px');
    $('#track').style.height=(single?len:2*origin)+'px';
    scrollTo({top:origin+Math.round((initial?(opt.get('scene')==='arena'?4:0):position)*stride),behavior:'instant'});
    initial=false;
  }
  function readPosition(){
    position=(scrollY-origin)/stride;
    if(!single&&Math.abs(position)>count*22){
      position=mod(position,count);
      scrollTo({top:Math.round(origin+position*stride),behavior:'instant'});
    }
    t=single?clamp(position,0,lastScene):mod(position,count);
    current=Math.round(t)%count;
    if(current!==0&&current!==6)pointX=pointY=0;
    stage.dataset.progress=t.toFixed(5);
    for(let i=0;i<count;i++){
      const section=scenes[i];
      const row=single?i:i+count*Math.round((position-i)/count);
      if(section.row!==row){
        section.row=row;
        section.style.top=(origin+row*stride)+'px';
      }
      const hidden=!onscreen(i);
      if(section.inert!==hidden)section.inert=hidden;
    }
    wake();
  }
  function interrupt(){
    if(!cut)return;
    cancelAnimationFrame(handle);
    iris.hidden=true;cut=null;
  }
  function go(i){
    interrupt();
    const chapter=single?clamp(i,0,lastScene):mod(i,count);
    const distance=single?chapter-position:mod(chapter-position+count*.5,count)-count*.5;
    const top=Math.round(origin+(position+distance)*stride);
    if(reduced||capture||Math.abs(distance)<.008){
      scrollTo({top,behavior:'instant'});
      return;
    }
    // A tap on the glove plays one shot at a measured pace. Native scrolling
    // never calls go(), and the very first live input cancels a tap animation.
    if(Math.abs(distance)<=1.24){
      const startY=scrollY;
      const duration=clamp(1550*Math.sqrt(Math.abs(distance)),250,1650);
      cut={start:performance.now()};
      function advance(now){
        if(!cut)return;
        const u=clamp((now-cut.start)/duration);
        scrollTo({top:Math.round(mix(startY,top,smooth(0,1,u))),behavior:'instant'});
        readPosition();
        if(u<1)handle=requestAnimationFrame(advance);
        else interrupt();
      }
      handle=requestAnimationFrame(advance);
      return;
    }
    // A deliberate chapter jump uses the classic closing iris. No other input
    // starts this animation. A touch, wheel or key cancels it immediately.
    cut={start:performance.now(),jumped:false};
    iris.hidden=false;
    function close(now){
      if(!cut)return;
      const p=clamp((now-cut.start)/660);
      const r=1-smooth(0,.46,p)+smooth(.54,1,p);
      iris.style.setProperty('--hole',(r*Math.hypot(w,h)*.525)+'px');
      if(p>=.5&&!cut.jumped){
        cut.jumped=true;scrollTo({top,behavior:'instant'});readPosition();
      }
      if(p<1)handle=requestAnimationFrame(close);
      else interrupt();
    }
    close(performance.now());
  }
  for(const name of ['wheel','touchstart','pointerdown','keydown']){
    window.addEventListener(name,interrupt,{capture:true,passive:true});
  }
  const chapters=names.map((name,i)=>{
    const el=document.createElement('button');
    el.textContent=name;
    el.onclick=()=>{program.close();go(i)};
    program.querySelector('nav').append(el);
    return el;
  });
  const volumeButtons=scenes.map((section,i)=>{
    const next=i?step.cloneNode(true):step;
    const nav=i?rail.cloneNode(false):rail;
    const audio=i?audioButton.cloneNode(true):audioButton;
    if(i)for(const el of [next,nav,audio])el.removeAttribute('id');
    next.dataset.view=String(i);
    next.querySelector('b').textContent=labels[i];
    next.onclick=()=>go(i+1);
    nav.className='chapters';audio.className='sound';
    names.forEach((name,j)=>{
      const link=document.createElement('button');
      link.setAttribute('aria-label',name);
      if(i===j)link.setAttribute('aria-current','step');
      link.onclick=()=>go(j);
      nav.append(link);
    });
    if(i)audio.onclick=()=>audioButton.click();
    section.append(next,nav,audio);
    return audio;
  });
  const toggle=audioButton.onclick;
  audioButton.onclick=()=>{
    toggle();
    for(const el of volumeButtons){
      el.title=audioButton.title;
      el.setAttribute('aria-pressed',String(sound));
    }
  };
  topLogo.onclick=()=>go(0);
  $('#throw').onclick=()=>go(2);
  document.addEventListener('keydown',e=>{
    if(program.open||book.open||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
    const sign=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
    if(sign&&current===3)changeActor(sign);
    if(sign&&current===duel)changeBoss(sign);
    if(['PageUp','PageDown','Home','End'].includes(e.key)){
      e.preventDefault();
      if(e.repeat)return;
      if(e.key==='Home'||e.key==='End')go(e.key==='Home'?0:lastScene);
      else go(Math.round(position)+(e.key==='PageUp'?-1:1));
    }
  });
  menu.onclick=()=>{
    menu.setAttribute('aria-expanded','true');
    program.showModal();arena.freeze();video.pause();
    if(!reduced)program.animate([{opacity:0},{opacity:1}],{duration:280});
  };
  program.addEventListener('close',()=>{
    menu.setAttribute('aria-expanded','false');
    if(screening&&!reduced&&!video.ended)video.play().catch(()=>{});
    wake();
  });

  const eyes=$('#expression'),pupils=$('#pupils'),lids=$('#lids'),squint=$('#squint');
  function registerEyes(){
    const area=portrait?.6*h:h,scale=Math.max(w/1672,area/941);
    const left=(w-scale*1672)*(portrait?.78:.55);
    const top=(area-scale*941)*(portrait?.48:.40);
    eyes.style.cssText='width:'+1672*scale+'px;left:'+left+'px;top:'+top+'px';
  }
  function expression(){
    if(!onscreen(0))return;
    // The ink layer is drawn on twos. The camera, input and throws remain smooth.
    const beat=Math.floor(time*.012)%77;
    if(ambient)beam.style.transform='rotate('+(mx*7+Math.sin(nowSeconds*.46)*3)+'deg)';
    const blink=ambient&&beat>=71?[.35,1,1,.48,0,0][beat-71]:0;
    const rise=reduced?0:Math.sin(Math.PI*clamp((time-pair[0].start-60)/660));
    const dx=Math.round(6*mx-10*rise),dy=Math.round(4*my-21*rise);
    pupils.setAttribute('transform','translate('+dx+' '+dy+')');
    lids.setAttribute('transform','translate(0 '+blink*194+')');
    squint.style.opacity=blink===1?'1':'0';
  }
  function accents(die,i){
    if(reduced||capture)return;
    const strokes=document.createElementNS('http://www.w3.org/2000/svg','svg');
    strokes.setAttribute('viewBox','-100 -100 200 200');
    strokes.setAttribute('aria-hidden','true');
    strokes.classList.add('impact');
    strokes.style.left=die.x+'px';strokes.style.top=die.y+'px';
    strokes.innerHTML='<g stroke="#281821" stroke-linejoin="round" stroke-width="2" fill="#ffcf4c">'+
      '<path d="M57-32L80-56 88-43ZM64-5L97-17 96-3ZM61 27L92 34 85 46Z"/>'+
      '<path d="M-56 22L-77 42-71 28-88 27-66 16-72 23Z" fill="#fff1d2"/></g>';
    scenes[0].append(strokes);
    const angle=i?12:-48;
    const f=(scale,turn,opacity)=>({transform:'rotate('+(angle+turn)+'deg) scale('+scale+')',opacity});
    const effect=strokes.animate([f(.61,-4,0),f(.94,-2,1),f(1,4,1),f(1.05,3,1),f(1.16,4,0)],
      {delay:680+24*i,duration:290,easing:'steps(6,end)',fill:'both'});
    effect.oncancel=effect.onfinish=()=>strokes.remove();
  }
  function resize(){
    interrupt();
    w=stage.clientWidth;h=stage.clientHeight;
    measureTrack();
    portrait=w<=h;short=!portrait&&h<=600;unit=Math.min(w,h);
    side=portrait?Math.min(w*.164,h*.113):Math.min(w*.08,h*.15);
    dice.forEach((d,i)=>{
      d.x=w*(portrait?.5:.69)+(i%4-1.5)*side*1.4;
      d.y=h*(portrait?.51:.455)+(i<4?-.5:.5)*side*1.45;
      d.el.style.setProperty('--side',side+'px');d.el.style.width=side+'px';d.el.style.left=d.x+'px';d.el.style.top=d.y+'px';
    });
    const base=portrait?Math.min(w*.75,h*.4):Math.min(w*.39,h*.504);
    stepSize=base*.96;
    performers.forEach(p=>p.style.width=base+'px');
    registerEyes();arena.resize(w,h,portrait);ink.resize(w,h);gl?.size(w,h);readPosition();lastDraw=-1;wake();
  }
  const controls=scenes.map(el=>[...el.querySelectorAll('.step,.chapters,.sound')]);
  let active=-1,shownNav=-1;
  function backgrounds(){
    if(current!==active){
      active=current;
      chapters.forEach((el,i)=>{
        if(i===current)el.setAttribute('aria-current','step');
        else el.removeAttribute('aria-current');
      });
    }
    const d=Math.abs(separation(current)),visible=d<.164;
    const opacity=1-smooth(.067,.164,d);
    for(const [el,on] of [[topLogo,current!==0],[topPlay,current!==0&&current!==6]]){
      el.style.visibility=on&&visible?'visible':'hidden';
      el.style.opacity=opacity;
    }
    const nav=mod(Math.floor(position+.126),count);
    if(nav!==shownNav){
      controls.forEach((els,i)=>els.forEach(el=>el.style.visibility=i===nav?'visible':'hidden'));
      shownNav=nav;
    }
    stage.style.setProperty('--travelling',smooth(.04,.22,d));
    project();
  }
  // Backgrounds and props travel separately from the interactive document.
  // All seven cuts are reversible functions of the measured scroll offset.
  const velvet=$('#velvet'),boom=$('#boom'),black=$('#black');
  const filmGate=$('#gate'),light=$('#light'),titles=scenes.map(s=>[...s.querySelectorAll('.copy')]);
  const span=(a,b,c,d,p)=>smooth(a,b,p)*(1-smooth(c,d,p));
  const move=(el,x,y,z=1,angle=0)=>el.style.transform='translate3d('+x+'px,'+y+'px,0) rotate('+angle+'deg) scale('+z+')';
  function screen(el,visible){
    if(el.hidden===visible)el.hidden=!visible;
    return visible;
  }
  function star(r,angle){
    const points=[];
    for(let i=0;i<36;i++){
      const radius=r*(i%2?.62:i%4?.91:1);
      const a=i*tau/36+angle;
      points.push((w*(portrait?.51:.66)+Math.cos(a)*radius).toFixed(1)+'px '+(h*(portrait?.39:.49)+Math.sin(a)*radius).toFixed(1)+'px');
    }
    return 'polygon('+points.join(',')+')';
  }
  function project(){
    const a=Math.floor(t),b=(a+1)%count,p=t-a;
    const lens=reduced?0:span(.025,.43,.57,.97,p);
    const radius=Math.hypot(w,h);
    const panX=-mx*unit*.006,panY=my*unit*.005;
    const settle=smooth(.84,.99,p);
    const land=()=>move(end,panX*settle,panY*settle,1+.018*settle);
    const start=plates[a],end=plates[b];
    // Both layers are opaque at their leading edges. No cross-dissolve of faces.
    for(const [i,el] of plates.entries()){
      if(!screen(el,i===a||i===b))continue;
      el.style.zIndex=i===a?0:1;
      el.style.clipPath='none';
      el.style.transformOrigin='center';
      move(el,panX,panY,1.018+.15*lens);
    }
    const change=smooth(.19,.81,p);
    if(reduced){
      move(start,0,-p*h);move(end,0,(1-p)*h);
    }else if(a===0){
      // Push the camera through the proscenium, then part the two velvet legs.
      const close=span(.036,.391,.44,.933,p);
      screen(start,p<.417);screen(end,p>=.417);
      start.style.transformOrigin='69% 45%';
      move(start,panX,panY,1.018+.50*close,-close*5);
      end.style.transformOrigin='64% 48%';
      move(end,panX,panY,1.018+.34*close);
      if(close>0){
        for(let i=0;i<2;i++){
          const side=i*2-1;
          const el=velvet.children[i];
          el.style.transform='translateX('+(side*(1-close)*104)+'%) scaleX('+(1-.24*Math.sin(close*Math.PI))+')';
        }
      }
    }else if(a===1){
      // The stage recedes behind the rising table as the two dancers leap.
      const zoom=smooth(.085,.67,p),edge=smooth(.153,.648,p);
      start.style.transformOrigin=portrait?'50% 40%':'71% 74%';
      move(start,panX,panY-h*.12*zoom,1.018+.12*zoom);
      const rx=edge*radius*1.7,ry=edge*h*1.21;
      const cy=h*1.028;
      end.style.clipPath='ellipse('+rx+'px '+ry+'px at 50% '+cy+'px)';
      land();
      if(edge>0&&edge<1){
        light.style.left='50%';light.style.width=2*rx+'px';light.style.height=2*ry+'px';light.style.top=cy+'px';
      }
    }else if(a===2){
      // Wipe on the leading edge of the travelling film stock.
      const k=smooth(.14,.81,p),dy=(1-k)*1.48-.24;
      const y=dy*h,slope=h*.16;
      end.style.clipPath='polygon(0 '+(y+slope)+'px,100% '+(y-slope)+'px,100% 100%,0 100%)';
      land();
      move(filmGate,0,y,1,-Math.atan2(slope*2,w)*360/tau);
      filmGate.firstElementChild.style.transform='translateX('+(-k*44)+'%)';
    }else if(a===3){
      // A brass-edged iris opens on the ring behind the fighters.
      const sweep=smooth(.131,.826,p);
      const cx=w*(portrait?.5:.69),cy=h*(portrait?.523:.505);
      const reach=Math.hypot(cx,cy)*1.045*sweep;
      land();
      end.style.clipPath='circle('+reach+'px at '+cx+'px '+cy+'px)';
      if(sweep>0&&sweep<1){
        light.style.width=light.style.height=2*reach+'px';
        light.style.top=cy+'px';light.style.left=cx+'px';
      }
    }else if(a===4){
      const size=smooth(.23,.82,p)*radius*1.68,twist=.26*change;
      land();
      end.style.clipPath=star(size,twist);
      for(const [i,el] of [...boom.children].entries()){
        el.style.clipPath=star(size*(1.26-.08*i),twist);
      }
    }else if(a===5){
      const wipe=smooth(.195,.845,p);
      end.style.transformOrigin='50% 24%';
      move(end,panX*settle,panY*settle,1+.18*(1-wipe)+.018*settle);
      end.style.clipPath='circle('+(radius*.95*wipe)+'px at 50% 24%)';
    }else{
      // Iris out on the duel and in on the host's eyes. The page never locks.
      const close=span(.07,.438,.52,.9,p);
      screen(start,p<.48);screen(end,p>=.48);
      black.firstElementChild.style.transform='scale('+(.82+.18*close)+')';
      black.firstElementChild.style.opacity=smooth(.78,.97,close);
      black.style.setProperty('--hole',(1-close)*radius+'px');
      black.style.setProperty('--aim',p<.48?'42% 34%':portrait?'62% 25%':'72% 33%');
    }
    screen(velvet,!reduced&&a===0&&p>.036&&p<.933);
    screen(light,!reduced&&((a===1&&p>.153&&p<.648)||(a===3&&p>.131&&p<.826)));
    screen(filmGate,!reduced&&a===2&&p>.14&&p<.81);
    screen(boom,!reduced&&a===4&&p>.23&&p<.82);
    screen(black,!reduced&&a===6&&p>.075&&p<.937);
    // Frame the type once in viewport space. Neither translation nor
    // counter-scrolling is needed, even during a compositor-driven wheel event.
    for(const i of [a,b]){
      const d=separation(i),distance=Math.abs(d);
      for(const el of titles[i]){
        const departure=d>0;
        const castLine=i===3&&!el.classList.contains('cast-note');
        // A title dissolves before the moving pair can pass across its ink.
        let inPlace=.123, gone=.365;
        if(i===0){inPlace=.086;gone=.225}
        if(i===1&&departure){inPlace=.206;gone=.313}
        if(castLine){inPlace=portrait?.065:.095;gone=portrait?.144:.217}
        if(i===3&&!castLine&&departure){inPlace=.267;gone=.478}
        if(i===4){inPlace=.089;gone=.223}
        if(i===5&&departure){inPlace=.227;gone=.347}
        const alpha=1-smooth(inPlace,gone,distance);
        el.style.opacity=alpha;
        el.style.visibility=alpha>.002?'visible':'hidden';
      }
    }
  }
  function showCast(){
    if(!onscreen(3))return;
    const delta=separation(3);
    const reelAlpha=1-smooth(.171,delta>0?.51:.413,Math.abs(delta));
    wheel.style.opacity=reelAlpha;
    wheel.style.visibility=reelAlpha<.005?'hidden':'visible';
    performers.forEach((el,i)=>{
      const n=mod(i-carousel+6,12)-6,a=Math.abs(n);
      const on=a<4&&reelAlpha>.005;
      el.style.visibility=on?'visible':'hidden';
      if(!on)return;
      const spacing=n*stepSize*(1-.042*Math.min(3,a));
      const sweep=reduced?0:Math.sign(delta)*smooth(.035,.72,Math.abs(delta));
      const x=spacing-sweep*w*.38;
      const y=stepSize*.036*a*a-stepSize*.10*sweep;
      const size=(1-.122*Math.min(3,a))*(1-.38*Math.abs(sweep));
      el.style.zIndex=Math.round(30-5*a);
      el.style.opacity=1-.205*Math.min(3,a);
      el.style.transform='translate3d('+x+'px,'+y+'px,0) perspective(1100px) rotateY('+(-n*14)+'deg) rotateZ('+(n*4+sweep*16)+'deg) scale('+size+')';
      el.tabIndex=a<1.46?0:-1;
    });
  }
  function showBoss(){
    const active=Math.abs(separation(duel))<.66;
    if(active!==screening){
      screening=active;
      if(active&&!reduced&&!program.open)playClip();
      if(!active)video.pause();
    }
    if(onscreen(duel))film.style.transform='translateX('+(medalTilt*7)+'%) scale('+(1+.12*Math.abs(medalTilt))+')';
  }
  const angles=[[0,0],[0,-Math.PI/2],[-Math.PI/2,0],[0,Math.PI],[0,0],[Math.PI/2,0],[0,Math.PI/2]];
  function pulse(x,y,scale){
    if(reduced||capture||!gl)return;
    gl.pulse(x,y,scale);wake();
  }
  // Two independent arcs above the host's palm, each in its own lane.
  const pair=[0,7].map((id,i)=>{
    const el=document.createElement('button');
    el.className='spin-die';
    el.setAttribute('aria-label','Бросить кости');
    scenes[0].append(el);
    el.addEventListener('click',toss);
    const rx=i?.44:.51,ry=i?-.56:Math.PI+.52;
    return {el,id,rx,ry,tx:rx,ty:ry,start:-1500};
  });
  tip.onclick=toss;
  function toss(){
    if(!canInteract(0)||!gl)return;
    for(const node of all('.impact'))node.remove();
    const now=performance.now();
    pair.forEach((die,i)=>{
      die.rx%=tau;die.ry%=tau;
      die.start=now+24*i;die.fromX=die.rx;die.fromY=die.ry;
      die.tx=die.rx+Math.PI*.5*(3+Math.floor(Math.random()*3));
      die.ty=die.ry+(i?1:-1)*Math.PI*.5*(2+Math.floor(Math.random()*3));
      accents(die,i);pulse(die.x,die.y,.82);
    });
    sfx('roll');wake();
  }

  // The same ivory and red meshes travel from the palm to the ring and back.
  const extras=[1,2,4,5,6,7];
  const pose=(x,y,r,rx=0,ry=0,rz=0)=>({x,y,r,rx,ry,rz});
  const beat=()=>capture||reduced?0:Math.floor(time*.012)/12*tau*.83;
  function homePose(i,die){
    const sign=i?1:-1;
    const size=portrait?Math.min(.143*w,.087*h):Math.min(.072*w,.139*h);
    const p=reduced?1:clamp((time-die.start)/875);
    const wind=smooth(0,.07,p)*(1-smooth(.07,.135,p));
    const toss=clamp((p-.074)/.726);
    const arc=4*toss*(1-toss)+.105*Math.sin(Math.PI*clamp((p-.8)*5));
    const turn=1-(1-toss)**1.45;
    if(p<1)wake();
    die.rx=mix(die.fromX??die.rx,die.tx,turn);
    die.ry=mix(die.fromY??die.ry,die.ty,turn);
    const bob=Math.sin(nowSeconds*1.21+3*i)*ambient;
    const x=w*(portrait?(i?.436:.224):(i?.586:.494))+sign*size*.14*arc+mx*unit*.016;
    const y=h*(portrait?(i?.367:.289):(i?.564:.398))+size*(.055*bob-arc*1.13+wind*.12)+my*unit*.019;
    return pose(x,y,size*(1+.06*arc-wind*.09),die.rx+.16*my+.08*bob,die.ry+.15*mx+.06*bob,-sign*.36+sign*arc*.44);
  }
  const dancers=pair.map((die,i)=>{
    const el=document.createElement('button');
    el.className='dancer';el.setAttribute('aria-label',i?'Станцевать с красной костью':'Станцевать с белой костью');
    scenes[1].appendChild(el);
    const performer={el,at:-2000};
    el.onclick=()=>{
      if(!canInteract(1))return;
      performer.at=performance.now();sfx('flip');wake();
    };
    return performer;
  });
  function tapPose(i){
    const sign=i?1:-1,phase=beat()+i*Math.PI;
    const size=portrait?Math.min(.235*w,.128*h):Math.min(.127*w,.241*h);
    const floor=h*(portrait?.416:.773);
    const distance=Math.abs(separation(1)),alive=1-smooth(.105,.257,distance);
    const sway=.062*Math.sin(phase)*alive;
    const down=Math.cos(phase*2)*.048*alive;
    const prep=span(.036,.134,.145,.257,separation(1));
    const x=w*(portrait?.5:.704)+size*(sign*.838+sway);
    const y=floor-size*(1.145-down-.126*prep);
    const step=reduced?1:clamp((time-dancers[i].at)/633);
    const jump=Math.sin(Math.PI*smooth(.074,.92,step))*alive;
    if(step<1)wake();
    const res=pose(x,y-jump*size*.31,size,-.151,-sign*.315,sign*(.095+prep*.21+jump*.23)-sway*1.5);
    res.jump=jump;
    res.floor=floor;res.phase=phase;res.prep=prep;
    return res;
  }
  function boardPose(i,f){
    const die=dice[i];
    const reroll=die.held||reduced?0:1-smooth(0,670,time-rollStart);
    const lift=die.on?1:die.hover&&!won?.35:0;
    die.lift=reduced?lift:ease(die.lift,lift,f);
    if(die.lift!==lift||time-die.wrong<360||reroll>0)wake();
    const wrong=reduced?0:Math.sin(time*.057)*(1-smooth(0,330,time-die.wrong));
    const jump=Math.sin(reroll*Math.PI),row=i<4?-1:1;
    const [rx,ry]=angles[die.value];
    return pose(die.x+side*.065*wrong,die.y-side*die.lift*.019+row*side*.24*jump,side*(1-.28*jump),rx-.085+row*reroll*tau,ry,wrong*.13);
  }
  function parked(n,i,die,f){
    const sign=i?1:-1;
    if(n===0)return homePose(i,die);
    if(n===1)return tapPose(i);
    if(n===2)return boardPose(i*3,f);
    if(n===3)return pose(w*(.5+sign*(portrait?.415:.311)),h*(portrait?(h<620?.118:.126):.213),unit*(portrait?.072:.101),-.151,-sign*.315,sign*.14);
    if(n===4)return arena.pose(i);
    if(n===5)return pose(w*(portrait?.5+sign*.344:.51+sign*.073),h*(portrait?.491:i?.811:.756),unit*(portrait?.128:.123),-.151,-sign*.315,sign*.16);
    return pose(w*(.5+sign*(portrait?.143:.071)),h*(portrait?i?.363:.327:i?.379:.336),unit*(portrait?.168:.131),-.151,-sign*.315,sign*.14);
  }
  function fly(a,b,n,p,i){
    if(reduced)return p<.5?a:b;
    const sign=i?1:-1;
    // Use curved paths between neighbouring marks and keep a wide, quiet
    // interval on either side of the text. No keyframe has a zero-size die.
    const from=[.075,.121,.092,.075,.19,.224,.075];
    const to=[.913,.68,.886,.81,.913,.904,.883];
    const u=smooth(from[n],to[n],p);
    if(u===0)return a;
    if(u===1)return b;
    const arc=4*u*(1-u),high=Math.sin(Math.PI*u);
    const distance=portrait?unit*.17:Math.min(unit*.19,w*.108);
    const xs=portrait?[.056,.032,.001,.012,.008,.014,.072]:[.077,.074,.033,.018,.069,.12,.097];
    const ys=portrait?[-.041,-.146,-.138,.06,.053,-.067,-.02]:[-.107,-.17,-.003,.101,-.067,-.14,-.121];
    const bow=sign*unit*xs[n]*arc;
    const x=mix(a.x,b.x,u)+bow+(n===5&&!portrait?.108*unit*arc:0);
    const y=mix(a.y,b.y,u)+ys[n]*unit*arc;
    const closeup=mix(a.r,b.r,u);
    const ratio=portrait&&n>1&&n<6?.61:n===1?.89:n===6?.82:1;
    const room=Math.min(x,w-x,y,h-y);
    const radius=Math.min(mix(closeup,distance*ratio,high),room*1.14);
    const spin=n===1?smooth(.265,.665,p):n===0?smooth(.089,.794,p):u;
    const turn=(from,to,whole)=>from+spin*(Math.atan2(Math.sin(to-from),Math.cos(to-from))+whole*tau);
    return pose(x,y,radius,turn(a.rx,b.rx,1),turn(a.ry,b.ry,-sign),turn(a.rz,b.rz,0)+.64*arc*sign);
  }
  function hitbox(i,prop,enabled){
    const d=dice[i],el=d.el;
    const size=prop.r/side;
    el.style.transform='translate3d('+(prop.x-d.x)+'px,'+(prop.y-d.y)+'px,0) scale('+size+')';
    el.style.visibility=enabled?'visible':'hidden';
    el.style.setProperty('--lift','0px');
  }
  function drawBody(body,prop,red=0,lift=0,face=0){
    body.u.red.value=red;body.u.glow.value=lift;body.u.faceInk.value=face;
    gl.place(body,prop.x,prop.y,prop.r,prop.rx,prop.ry,prop.rz);
    const stretch=prop.stretch||1;
    body.body.scale.set(1/Math.sqrt(stretch),stretch,1);
  }
  function duet(f){
    const a=Math.floor(t),b=(a+1)%count,p=t-a;
    const ringDist=Math.abs(separation(4));
    const fighting=ringDist<.19;
    const d=separation(1);
    const face=reduced?(Math.abs(d)<.5?1:0):1-smooth(.147,.235,Math.abs(d));
    const flash=reduced?0:span(.126,.194,.215,.306,Math.abs(d));
    const near=Math.abs(separation(0));
    const atHome=near<.16;
    tip.style.opacity=1-smooth(.069,.16,near);
    tip.style.visibility=atHome?'visible':'hidden';
    pair.forEach((die,i)=>{
      const start=parked(a,i,die,f),end=parked(b,i,die,f);
      const prop=fly(start,end,a,p,i);
      const slot=i*3;
      die.x=prop.x;die.y=prop.y;
      die.el.style.visibility=atHome?'visible':'hidden';
      if(atHome){
        die.el.style.width=prop.r*1.4+'px';
        die.el.style.left=prop.x+'px';die.el.style.top=prop.y+'px';
      }
      const onTable=Math.abs(separation(2))<.42;
      if(onscreen(2))hitbox(slot,prop,onTable);
      const acting=current===3||current===5||current===6;
      const live=acting?1-smooth(.067,.157,Math.abs(separation(current))):0;
      if(live){
        const dt=beat();
        prop.y+=Math.sin(dt+i)*prop.r*.027*live;
        prop.rz+=Math.sin(dt+i)*.023*live;
      }
      const ringFace=fighting?1-smooth(.087,.19,ringDist):0;
      drawBody(gl.bones[die.id],prop,i,onTable?dice[slot].lift:0,Math.max(live,face,ringFace));
      if(fighting)arena.ink(ink,i,prop);
      if(live)ink.react(i,prop,current,beat(),live);
      const dancer=dancers[i].el;
      if(face){
        ink.dance(i,prop,a===1?start:end,face,reduced||capture);
        dancer.style.cssText='left:'+prop.x+'px;top:'+prop.y+'px;width:'+prop.r*1.32+'px';
      }
      if(dancer.hidden===!!face)dancer.hidden=!face;

      if(flash>0)ink.flash(i,prop,flash);
      if(!reduced){
        const speed=Math.sin(Math.PI*smooth(.177,.81,p));
        if(speed>.06 && face<.03)ink.streak(i,prop,speed,a);
      }
    });
  }
  function roll(f){
    ink.clear();
    if(!gl){
      if(Math.abs(separation(4))<.19)for(let i=0;i<2;i++){
        const prop=arena.pose(i);
        ink.fallback(i,prop);arena.ink(ink,i,prop);
      }
      return;
    }
    duet(f);
    if(onscreen(2)){
      const d=separation(2);
      extras.forEach((i,j)=>{
        const prop=boardPose(i,f);
        // The six supporting dice are already on the felt. A passing
        // brass rim uncovers them, the ribbon takes them away.
        const ready=d<0?smooth(.325+(i<4?.082:0),.494+(i<4?.091:0),1+d)
          :1-smooth(i<4?.165:.236,i<4?.335:.42,d);
        const u=reduced?(Math.abs(d)<.5?1:0):ready;
        if(u>0){
          const bob=Math.sin(Math.PI*u);
          prop.y+=side*.44*bob;
          prop.r*=u;
          prop.rz+=bob*(i%2?.185:-.19);
          drawBody(gl.bones[j+1],prop,0,dice[i].lift);
          if(d<0&&!reduced)ink.pop(prop,bob);
        }
        hitbox(i,prop,u>.5);
      });
    }
    if(onscreen(6)){
      const delta=reduced?0:separation(6);
      const progress=delta+1;
      const spray=span(.04,.396,.529,.938,progress);
      if(spray>0)for(let i=0;i<12;i++){
        const a=i/12*tau+progress*2.52;
        const r=smooth(.048+i*.011,.955,progress);
        const x=w*.5+Math.cos(a)*r*(.72*w);
        const y=h*.40+Math.sin(a)*r*(.83*h);
        const coin=unit*(i%2?.145:.084)*spray*smooth(.1,.42,r);
        gl.place(gl.coins[4+i],x,y,coin,Math.sin(i+progress)*.55,i+progress*9,progress*7);
      }
      for(let i=0;i<4;i++){
        const sign=i%2?1:-1,k=(i/2)|0;
        const x=w*(.5+sign*(k?.357:.43))+mx*unit*.022;
        const y=h*((portrait?[.379,.46]:[.61,.80])[k]+sign*.032)+offset(6)+delta*unit*.06;
        gl.place(gl.coins[i],x,y,unit*[.095,.128][k]*(1-spray),.45*sign+my*.22,
          .64+sign*delta*7+mx*.28,k+.66*delta);
      }
    }
  }
  const arena=createArena({canvas:$('.arena-art'),button:$('#punch'),rival:$('#rival'),
    status:$('.fight-call'),sfx,pulse,wake});
  const book=createRules({button:$('#manual'),sfx,open:()=>{arena.freeze();video.pause()},close:wake});

  function lights(){
    if(!gl||reduced||capture)return;
    if(gl.lights({w,h,mx:pointer.x,my:pointer.y,now:time}))wake();
  }
  let idleTimer,nowSeconds,ambient;
  function draw(now){
    frame=0;time=now;clearTimeout(idleTimer);
    if(document.hidden||program.open||book.open){arena.freeze();return}
    const moved=lastDraw!==t;
    const oldX=mx,oldY=my,oldCarousel=carousel;
    const dt=clamp(now-last,1,46),f=1-Math.exp(-dt/105);last=now;
    nowSeconds=now/1000;
    ambient=(capture||reduced)?0:1-smooth(.05,.36,Math.min(t,count-t));
    mx=ease(mx,pointX,f);my=ease(my,pointY,f);
    if(!dragging)carousel=reduced?artist:ease(carousel,artist,1-Math.exp(-dt/112));
    medalTilt=ease(medalTilt,tiltTarget,f);
    if(mx!==pointX||my!==pointY||!dragging&&carousel!==artist||medalTilt!==tiltTarget)wake();
    gl?.begin();
    if(moved||mx!==oldX||my!==oldY)backgrounds();
    if(moved||current===4)arena.tick(now,separation(4),beat(),reduced,capture);
    expression();roll(f);
    if(moved||carousel!==oldCarousel)showCast();
    showBoss();lights();gl?.paint();
    lastDraw=t;
    if(!frame&&!document.hidden&&!program.open&&!reduced&&!capture){
      const distance=Math.abs(separation(current));
      const onBeat=distance<.157&&[1,3,5,6].includes(current)||current===4&&distance<.205&&!arena.paused;
      if(ambient||onBeat)idleTimer=setTimeout(wake,ambient?28:Math.max(8,1000/12-now%(1000/12)));
    }
  }
  // A bounded pool keeps the pointer trail independent of WebGL. Use the
  // same four-point stars as the illustrated title, only over open scenery.
  const trail=Array.from({length:11},()=>{
    const el=document.createElementNS('http://www.w3.org/2000/svg','svg');
    el.innerHTML='<use href="#shine"/>';
    $('#glitter').append(el);
    return el;
  });
  let sparkIndex=0,prevX=0,prevY=0,lastSpark=0;
  function scatterLight(e){
    const now=performance.now();
    const length=Math.hypot(e.clientX-prevX,e.clientY-prevY);
    if(now-lastSpark<32||length<24||e.target.closest('button:not(.spin-die),a,.copy,dialog'))return;
    const el=trail[sparkIndex++%trail.length];
    const size=clamp(length*.17,4,11);
    const x=e.clientX-size*.5,y=e.clientY-size*.7;
    lastSpark=now;prevX=x;prevY=y;
    el.style.cssText='left:'+x+'px;top:'+y+'px;width:'+size+'px;height:'+size*1.4+'px;color:'+(sparkIndex%3?'#ffc645':'#fff4c9');
    el.animate([{transform:'scale(.42)',opacity:.34},{transform:'scale(1)',opacity:.95,offset:.21},{transform:'translateY(12px) scale(.05) rotate(65deg)',opacity:0}],{duration:350,easing:'ease-out'});
  }
  document.documentElement.addEventListener('pointerleave',()=>{
    pointer.x=pointer.y=-10000;pointX=pointY=0;wake();
  });
  document.addEventListener('visibilitychange',wake);
  window.addEventListener('resize',resize);
  window.addEventListener('scroll',readPosition,{passive:true});
  window.addEventListener('pageshow',readPosition);
  window.addEventListener('pointermove',ev=>{
    if(!reduced&&!capture&&fine.matches&&ev.pointerType!=='touch'&&!program.open&&!book.open){
      scatterLight(ev);
      if(current!==0&&current!==6)return;
      pointer.x=ev.clientX;pointer.y=ev.clientY;
      pointX=ev.clientX/w*2-1;pointY=ev.clientY/h*2-1;wake();
    }
  },{passive:true});
  motion.addEventListener('change',()=>{
    reduced=motion.matches||opt.get('reducedMotion')==='1';
    interrupt();pointX=pointY=0;pointer.x=pointer.y=-1e4;lastDraw=-1;wake();
  });
  resize();
  if(opt.has('p')){scrollTo(0,len*clamp(+opt.get('p')));readPosition()}
  if(capture)Promise.all([document.fonts.ready,...all('img').map(img=>img.decode().catch(()=>{}))]).then(()=>{
    requestAnimationFrame(()=>{wake();requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.id='screenshot-ready'))});
  });
})();
