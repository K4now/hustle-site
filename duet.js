/* Ink drawings on top of the two enamel dice. All coordinates in the
   dancer's local space, with the length of one edge equal to 100. */
function createDuet(canvas){
  const c=canvas.getContext('2d');
  const ink='#201520',cream='#fff0ce',honey='#ffb73f',ruby='#d83a26',shoe='#301f2a';
  let width,height,dpr,dirty=false;
  const paths=new Map();
  function path(d,fill,line=2.8,stroke=ink){
    if(!paths.has(d))paths.set(d,new Path2D(d));
    const p=paths.get(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(line){c.lineWidth=line;c.strokeStyle=stroke;c.stroke(p)}
  }
  function dot(x,y,rx,ry,fill,weight=0){
    c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fill();
    if(weight){c.lineWidth=weight;c.strokeStyle=ink;c.stroke()}
  }
  function rope(x,y,cx,cy,dx,dy,endX,endY,thick){
    c.beginPath();c.moveTo(x,y);c.bezierCurveTo(cx,cy,dx,dy,endX,endY);
    c.strokeStyle=ink;c.lineWidth=thick;c.stroke();
  }
  function resize(w,h){
    width=w;height=h;
    dpr=Math.min(devicePixelRatio,1.8,Math.sqrt(1850000/(w*h)));
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    c.setTransform(dpr,0,0,dpr,0,0);c.lineJoin='round';c.lineCap='round';
  }
  function clear(){
    if(dirty)c.clearRect(0,0,width+1,height+1);
    dirty=false;
  }
  function glove(wave){
    if(wave){
      path('M-6 7 Q-14 3-14-6 C-16-11-22-17-18-20 Q-14-23-8-15 C-10-25-10-32-5-32 Q0-32 0-19 C2-32 4-36 8-34 Q13-33 8-16 C14-27 19-25 19-21 C18-16 13-9 12-4 Q10 5 5 7Z',cream);
      path('M-8-15Q0-12-2-5 M-7-11Q-2-10-4-7',null,1.3);
    }else{
      path('M-6 7Q-16 3-13-7Q-18-15-9-18Q-6-24 0-20Q7-24 11-16Q14-8 9 2L5 8Z',cream);
      path('M-12-6Q-6-11-1-8Q3-5-4-2L-5 2 M-9-16L-7-12M-1-18L1-13M7-16L7-12',null,1.4);
    }
    path('M-9 7Q-8 2-1 4L8 4Q13 4 11 10C10 15-10 14-9 7Z',cream,2.4);
  }
  function foot(sign){
    c.save();c.scale(sign,1);
    path('M-9-12Q-12-3-10 1Q4 6 22 1Q30-1 29-8C27-19 10-19 5-15L4-21L-8-21Z',shoe,3.3);
    path('M-9-4Q10 1 28-6L28-3Q21 5-9 1Z',honey,1.6);
    path('M10-14Q16-18 22-13Q19-15 10-12Z','#f3dfb7',0);
    path('M-11-22 Q-1-26 7-22Q11-21 7-16Q-1-13-11-17Z',cream,2.5);
    c.restore();
  }
  function face(i,angle,phase,shut){
    c.save();c.translate((i?-1:1)*15,-8);c.scale(.98,1);
    const glance=i?-1:1;
    for(const dir of [-1,1]){
      c.save();c.translate(dir*12,-5);
      c.rotate(dir*.113);
      if(shut){
        path('M-10 1Q-1-10 10 1',null,3.5);
      }else{
        dot(0,-1,12.1,18.9,cream,2.6);
        c.save();c.translate(glance*2.9,1+.88*Math.sin(phase));c.scale(glance,1);
        path('M7-6L0-1L7 1C6 16-8 17-8 0C-8-13 3-18 7-6Z',ink,0);
        c.restore();
      }
      path('M-9-21 Q-5-29 5-25 Q-4-25-9-21Z',ink,1.5);
      if(i)path('M6-15L10-21M10-12L15-17',null,2.1);
      c.restore();
    }
    dot(0,10,9,6.3,ink);
    dot(-2.6,7.8,3.3,1.7,cream);
    if(i){
      path('M-23 15Q-15 42 2 41Q20 40 23 14Q6 26-23 15Z',ink,2.2);
      path('M-12 34Q-8 29-2 32Q4 27 11 34Q4 43-12 34Z','#ff7252',.8);
      path('M-20 17Q2 25 21 16Q12 30-11 25Z',cream,1.6);
      path('M24-7Q36-14 36-8Q35-2 24-7M25-6Q34-5 30 1Q26 4 25-6Z',cream,1.3);
    }else{
      path('M-26 13 Q-7 54 25 15 Q-4 27-26 13Z',ink,2.2);
      path('M-23 16Q-7 43 21 18Q-1 26-23 16Z',cream,1.6);
      path('M-13 20L-12 26M-4 22L-4 29M6 22L7 27',null,1.3);
    }
    path('M-28 17Q-28 11-21 12M20 12Q26 12 27 17',null,2.2);
    c.restore();
    c.save();c.translate(i?-9:9,45);c.rotate(-.16*angle);
    const satin=i?'#0c8b82':ruby;
    path('M0 0C-26-16-25-7-23 6Q-25 19 0 6C24 19 24 11 23-6Q25-16 0 0Z',satin,3);
    path('M-5 1L-14-3M-5 4L-15 8M5 1L14-3M5 5L15 9',null,1.5);
    dot(0,3,7,6,satin,2.5);dot(-2,1,2.3,1.2,cream);
    c.restore();
  }
  function hat(i,phase){
    c.save();
    c.translate(i?18:-20,-46);c.rotate((i?.3:-.23)+Math.sin(phase*2)*.049);
    if(!i){
      path('M-18-1L-24-31Q-6-38 21-33L16-3Z',ink,3.4);
      path('M-20-15L18-15L17-5L-18-2Z',ruby,1.5);
      path('M-17-29L-15-18L-12-18L-13-30Z','#534553',0);
      path('M-31-4Q0-1 28-8Q37-8 31-2Q15 6-29 2Q-37 0-31-4Z',ink,2);
      path('M-28-3Q-7 0 18-5',null,1.2,'#ac8c75');
    }else{
      path('M-16-1Q-14-19 0-21Q14-22 19-3Z','#128981',2.4);
      path('M-15-8L18-11L18-5L-15-2Z',honey,1.8);
      path('M-24-2Q-10-5 20-6Q30-5 25 0Q1 5-23 3Z',ink,2);
      path('M5-15Q1-28 11-32',null,2.6);
      c.save();c.translate(12,-32);c.rotate(.35*Math.sin(phase));
      for(let j=0;j<5;j++){c.rotate(2*Math.PI/5);dot(0,-7,4.6,7.3,cream,1.6)}
      dot(0,0,5.3,5.3,honey,1.7);
      c.restore();
    }
    c.restore();
  }
  function dance(i,body,actor,amount,still){
    const {x,y,r,rz}=body;
    const sign=i?1:-1,phase=actor.phase;
    const swing=still?0:Math.sin(phase);
    const floor=actor.floor;
    dirty=true;
    c.save();c.globalAlpha=amount;
    c.translate(x,y);c.scale(r/100,r/100);
    const ground=(floor-y)*100/r;
    dot(0,ground,56,8,'rgba(61,14,12,.32)');
    // Planted foot absorbs the beat. The kicking shoe follows a lifted arc.
    for(const dir of [-1,1]){
      const kick=Math.max(0,dir*swing)**2;
      const footX=dir*(23+kick*14)-6*Math.sin(phase);
      const footY=ground-23*kick-40*actor.jump;
      const px=dir*20+Math.sin(rz)*43;
      const py=42-dir*rz*20;
      rope(px,py,px+dir*11,py+19,footX-19*swing,footY-25,footX,footY-12,9.3);
      c.save();c.translate(footX,footY);c.rotate(-dir*kick*.5);foot(dir);c.restore();
    }
    c.rotate(-rz);
    for(const dir of [-1,1]){
      const out=dir===sign;
      const handX=dir*(out?76+5*swing:67);
      const handY=out?-25-12*Math.cos(phase*2)+actor.prep*30:17+dir*11*swing;
      const startX=dir*47;
      rope(startX,4,dir*(out?77:61),out?36:-18,dir*(out?85:65),out?-4:24,handX,handY+6,8.5);
      c.save();c.translate(handX,handY);
      c.scale(dir,1);
      c.rotate(out?.32-.52*swing+actor.jump*1.02:.19+swing*.54);
      glove(out);
      c.restore();
    }
    const blink=phase*1.2%(Math.PI*2);
    face(i,swing,phase,!still&&blink>5.5&&blink<5.96);
    hat(i,phase);c.restore();
    if(!still){
      c.save();c.translate(x-sign*r*.53,y-r*(.9+.03*Math.sin(phase)));c.scale(r/100,r/100);
      c.globalAlpha=amount*(.54+.35*Math.cos(phase*2));
      path('M0-12 Q0-1 8 0Q0 1 0 12Q-1 1-8 0Q-1-1 0-12Z',cream,.9);c.restore();
    }
  }
  function streak(i,obj,force,scene){
    dirty=true;
    const dir=i?1:-1;
    c.save();c.translate(obj.x,obj.y);c.scale(obj.r/100,obj.r/100);
    c.rotate(dir*(scene===6?.23:scene===3?-.7:.68));
    c.globalAlpha=.87*force;
    c.scale(dir,1);
    path('M-60-44Q-92-9-65 41Q-100 0-60-44Z',cream,1.2);
    path('M-76-38Q-96-16-87 14Q-104-14-76-38Z',honey,1);
    c.restore();
  }
  function pop(obj,u){
    if(u<.02)return;
    dirty=true;
    c.save();c.translate(obj.x,obj.y);c.scale(obj.r/100,obj.r/100);c.globalAlpha=u;
    path('M-51-45 L-74-58L-67-68Z M-59-32L-76-30L-77-37Z M55 47L76 60L71 67Z',honey,2.1);c.restore();
  }
  function react(i,body,scene,beat,alpha){
    dirty=true;
    const {x,y,r,rz}=body;
    const sign=i?1:-1;
    c.save();c.translate(x,y);c.scale(r/100,r/100);c.rotate(-rz);c.globalAlpha=alpha;
    if(scene===5){
      c.translate(-sign*15,-8);
      for(const dir of [-1,1]){
        dot(dir*12,-6,12.5,17.5,cream,2.4);
        dot(dir*12-sign*4,-11+Math.sin(beat)*2,6,9,ink);
        dot(dir*12-sign*4-1.6,-14,2,2,cream);
      }
      path('M-25-25Q-18-22-9-29M25-25Q18-22 9-29',null,3.8);
      dot(0,8,7.5,5,ink);
      dot(0,26,10,9+Math.cos(beat)*1.5,ink);
      dot(0,30,6,3,ruby);
      path('M-27 4Q-38 15-30 17Q-24 19-27 4Z',cream,1.3);
    }else{
      const blink=(beat+i*1.4)%(Math.PI*4);
      face(i,Math.sin(beat),beat,blink>9.2&&blink<9.72);
    }
    c.restore();
  }
  function flash(i,body,amount){
    dirty=true;
    const {x,y,r}=body;
    c.save();c.translate(x,y);c.rotate(i?.39:-.17);
    const scale=amount*r/100;
    c.scale(scale,scale);
    path('M-62-4L-95-40L-53-33L-61-85L-19-60L2-99L23-63L63-81L55-37L94-38L66-2L100 26L56 30L67 79L23 62L-5 97L-21 63L-62 80L-60 37L-97 24Z',honey,2.4);
    path('M-55-3Q-83-37-43-42Q-36-80-9-63Q20-88 38-53Q74-57 63-24Q98 2 65 21Q73 53 38 51Q24 78-8 61Q-41 78-48 40Q-82 32-55-3Z',cream,2.7);
    path('M-46-21Q-45-37-33-36Q-25-50-14-43M40 11Q57 16 48 30M-34 25Q-27 42-9 37',null,2.8,'#ca8851');
    c.restore();
  }
  // Fighter coordinates face right. Mirror the second fighter once, then
  // articulate the boots, the lead glove and the back glove independently.
  function mitt(rear,gold){
    const leather=gold?'#ffaf1e':'#f04529',shade=gold?'#d56812':'#a31e20';
    c.save();if(rear)c.scale(-1,1);
    path('M-16 7Q-26 1-27-12C-38-44 4-55 18-36Q23-29 22-18Q34-5 13 6L11 13L-16 12Z',shade,3.8);
    path('M-25-16C-31-39-5-47 10-39Q23-32 19-21C5-20 1-11-4-10Q-18-5-25-16Z',leather,0);
    path('M-17-31Q-5-45 8-36Q-5-38-14-28Z','#fff0bc',0);
    dot(-19,-24,2.1,2.7,'#ffb467');
    path('M-20-10Q-11-4-3-7C6-10 6-21 17-21Q24-21 24-13Q25-5 13 0Q5 1 4-4',leather,2.3);
    path('M10-15Q16-22 21-16L13-15Z',cream,0);
    path('M-17 0Q-4 4 2-1M-8 4L-6 2',null,1.3,shade);
    path('M-17 3Q-6 9 12 4Q17 4 17 10L16 17Q5 23-19 18L-21 9Q-21 3-17 3Z',cream,3.5);
    path('M-19 13Q-4 18 15 13L15 17Q0 21-18 17Z','#dda76b',0);
    path('M-12 8L-11 17M-6 9L-6 18M0 10L0 19',null,1.1,'#794633');
    c.restore();
  }
  function boot(i){
    const shoe=i?'#0c7379':'#ab2924';
    path('M-10-25L9-25L12-15C26-19 34-10 29-3Q25 4-10 1Q-17 0-14-10Z',shoe,3.3);
    path('M-12-7Q13-3 28-8L28-3Q15 1-11-1Z',cream,1.4);
    path('M-10-24L9-24L10-20L-11-19ZM15-12Q20-17 25-11L21-11Z',cream,0);
    path('M3-17L11-20M5-14L13-17M8-11L16-14',null,1.55,cream);
    dot(-6,-13,3,3,honey,1.3);
  }
  function boxerFace(i,obj,phase){
    const {jab,duck,celebrate,warm}=obj;
    const blink=(phase+i*2.9)%(Math.PI*2);
    const shut=duck>.48||blink>5.85&&blink<6.12;
    c.save();c.translate(13-warm*3,1+duck*3);c.scale(1,.98);
    for(const dir of [-1,1]){
      c.save();c.translate(dir*11.3,-5);c.rotate(dir*.095);
      if(shut||celebrate>.4){
        path('M-9-5Q-4-17 9-5',null,3.4);
      }else{
        dot(0,-3,11.4,16.9,cream,2.7);
        c.save();c.translate(2.55+jab,-4.75-1.6*warm);
        path('M7-5L1-2L7 0C8 14-7 16-7 0C-8-13 3-16 7-5Z',ink,0);
        dot(-1,-6,1.45,1.85,'#fff6dc');c.restore();
      }
      if(i)path('M7-14L10-19M10-10L15-14',null,2.35);
      c.restore();
    }
    if(!shut&&celebrate<.4){
      path('M-28-24Q-20-30 0-18Q17-30 26-24Q22-26 0-12Q-21-26-28-24Z',ink,1.55);
    }
    dot(0,7.3,8.4,6.1,ink);dot(-2.2,5.4,3.1,1.5,cream);
    if(celebrate>.45){
      path('M-22 13Q0 21 21 12Q12 51-17 30Z',ink,2.5);
      path('M-12 28Q0 21 9 30Q-3 38-12 28Z','#f75a3b',1.3);
    }else if(jab>.4||warm>.67||duck>.35){
      dot(0,22,10.5,8,ink);dot(0,25,5.8,2.9,ruby);
      path('M-23 13Q-32 19-26 24M20 14Q27 19 23 22',null,2);
    }else if(i){
      path('M-25 11Q-2 23 21 10Q11 39-12 31Q-22 26-25 11Z',ink,2.3);
      path('M-21 14Q-2 21 18 13Q14 22 2 22Q-12 22-21 14Z',cream,1.3);
      path('M-10 29Q-6 24 0 27Q4 23 8 26Q3 32-10 29Z','#ff7453',.9);
    }else{
      path('M-26 11Q-9 19 20 12Q9 39-18 25Z',cream,2.7);
      path('M-14 15L-11 27M-4 16L-3 29M7 15L6 26',null,1.55);
    }
    path('M-29 15Q-27 9-21 10M17 10Q22 7 24 13',null,2.4);
    c.restore();
  }
  function headband(i,swing,jump){
    const cloth=i?'#15ae9e':'#df3325',shade=i?'#095966':'#972024';
    c.save();c.translate(-43,-32);c.rotate(-.07+.15*swing+.32*jump);
    path('M0 1Q-31-3-38-24Q-16-16-9-16Z',cloth,3);
    path('M1 0Q-24 18-40 1Q-22 4-13-7Z',shade,3);
    path('M-30-17L-8-6L-25-11Z',cream,0);
    c.restore();
    path('M-44-44Q-3-32 50-43L49-28Q-4-19-46-30Z',cloth,3.3);
    path('M-42-34Q-3-25 48-32L48-29Q-1-21-44-31Z',shade,0);
    path('M-37-40Q-11-34 25-37Q-8-32-37-37Z',cream,0);
    dot(-44,-36,8.2,7.7,cloth,2.9);
    dot(-46,-39,3,1.8,cream);
    if(i){
      c.save();c.translate(-39,-45);c.rotate(swing*.22);
      for(let j=0;j<5;j++){c.rotate(tau5);dot(0,-8,5.6,8.2,cream,1.6)}
      dot(0,0,6,6,honey,2.3);c.restore();
    }
  }
  const tau5=2*Math.PI/5;
  function fight(i,obj,weight,phase){
    const {x,y,r,rz,swing,jab,warm,jump,duck,stretch,land,celebrate}=obj;
    const dir=i?-1:1;
    dirty=true;
    c.save();c.globalAlpha=weight;
    c.translate(x,y);c.scale(dir*r/100,r/100);
    if(jump>.06){
      c.save();c.globalAlpha=weight*jump*.95;
      path('M-70 25Q-75 65-113 81Q-75 71-70 25M-83 29Q-88 46-109 62Q-85 51-83 29',cream,1.6);c.restore();
    }
    for(const side of [-1,1]){
      const footX=side*(24+5*warm+5*duck)-jump*(side<0?31:-9)-3*swing;
      const footY=81-4*warm-jump*(side<0?15:6)-duck*8-5*land-side*2*swing;
      rope(side*22,39*stretch,side*(36+duck*12),58*stretch,footX-7,footY-26,footX,footY-17,9);
      c.save();c.translate(footX,footY);c.rotate(-jump*(side<0?-.75:.34));
      if(side<0)c.scale(-1,1);boot(i);c.restore();
    }
    c.save();c.rotate(-rz*dir);c.scale(1/Math.sqrt(stretch),stretch);
    boxerFace(i,obj,phase);headband(i,swing,jump);
    path('M-41 36Q-1 45 45 35L43 48Q5 58-40 49Z',i?'#136f71':'#ad2823',3);
    path('M-25 40L-25 49M29 40L30 48',null,2,cream);
    dot(4,45,11,10,honey,3);
    path('M4 37L6 42L12 43L8 47L9 52L4 49L-1 51L0 46L-4 42L2 42Z',ink,0);
    c.restore();
    for(const side of [-1,1]){
      const lead=side===1;
      const raise=celebrate*38;
      const gx=lead?68+jab-6*warm:-(59+9*warm+7*jump);
      const gy=(lead?-4+5*swing-68*jab+20*warm:9+swing*5+21*jump)+duck*23-raise;
      const arc=lead?30-22*jab:34;
      rope(side*44,10,side*(68+6*warm),arc+14,side*(74+7*jump),gy+27,gx,gy+12,9.3);
      c.save();c.translate(gx,gy);c.rotate(side*(lead?.05+.27*jab:-.21));
      const size=(lead?1.02:.96)*(1+.25*jab*(lead?1:0));
      c.scale(size,size);mitt(!lead,i);c.restore();
    }
    if(duck>.24){
      c.save();c.globalAlpha=duck*weight;
      path('M-48-47Q-79-63-72-71Q-65-77-48-47Z M-46-54Q-61-80-52-82Q-45-84-46-54Z',cream,2);c.restore();
    }
    c.restore();
  }
  function fallback(i,obj){
    dirty=true;
    c.save();c.translate(obj.x,obj.y);c.rotate(-obj.rz);c.scale(obj.r/100,obj.r/100);
    c.fillStyle=i?ruby:cream;c.lineWidth=4;c.strokeStyle=ink;
    c.beginPath();c.roundRect(-50,-50,100,100,16);c.fill();c.stroke();c.restore();
  }
  // Painted impact lettering on two held cels and a dispersing ring of sparks.
  function bam(i,obj,pop,dt){
    if(pop<=0)return;
    flash(i,obj,pop);
    c.save();c.translate(obj.x,obj.y);c.scale(obj.r/100,obj.r/100);
    c.rotate(i?.12:-.14);
    const alpha=Math.min(1,pop*2.7);
    c.globalAlpha=alpha;
    for(let n=0;n<9;n++){
      c.save();c.rotate(n*2*Math.PI/9+dt*.0014);
      c.translate(0,-(67+dt*.247+(n%3)*15));
      c.scale(1.42*pop,1.42*pop);
      if(n%2)path('M0-12L3-4L13-2L5 3L6 13L-1 7L-10 10L-7 1L-14-6L-4-5Z',n===1?honey:cream,2);
      else path('M-3 6L-5-26Q0-34 5-27L2 6Z',honey,1.5);
      c.restore();
    }
    const scale=(.55+.45*pop)*1.13;
    c.scale(scale,scale);
    c.transform(1,0,-.11,1,0,0);
    const letters=i?'БУМ!':'БАМ!';
    c.font='700 63px Show, sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.lineJoin='round';c.lineWidth=11;c.strokeStyle=ink;c.fillStyle='#ffb022';
    c.strokeText(letters,0,3);c.fillText(letters,0,3);
    c.lineWidth=5;c.strokeText(letters,0,-2);c.fillStyle=i?cream:'#ffcf4c';c.fillText(letters,0,-2);
    c.restore();
  }
  return {resize,clear,dance,streak,pop,flash,react,fight,fallback,bam};
}
