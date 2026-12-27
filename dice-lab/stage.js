// Enamels are packed in LOOKS order. Keep the original game face IDs for saves.
const wardrobeLooks=[
  {name:'Footlights',face:4, pip:1},
  {name:'B-Side',    face:8, pip:8},
  {name:'Premiere',  face:14,pip:21},
  {name:'Pole',      face:21,pip:18},
  {name:'Storm',     face:18,pip:14},
  {name:'Carnival',  face:6, pip:16},
  {name:'Atlantis',  face:23,pip:23},
  {name:'All-in',    face:19,pip:19}
];

// Four columns. The last cell is the unmarked front for the actor's face.
// Keep the real four for the throw and the scoring table.
function printDie(sheet,atlas,marks,index){
  const c=sheet.getContext('2d',{willReadFrequently:true}),look=wardrobeLooks[index];
  const values=[[4],[0,8],[0,4,8],null,[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8],[]];
  c.clearRect(0,0,sheet.width,sheet.height);
  for(const [side,pips] of values.entries()){
    if(!pips)continue;
    c.save();c.translate(side%4*160,Math.floor(side/4)*160);
    c.beginPath();c.rect(0,0,160,160);c.clip();
    c.drawImage(atlas,index%4*224,Math.floor(index/4)*224,224,224,-9,-9,178,178);
    // Match contact_art.gd::_face_pips, including the look's emblem on one.
    const stamp=side===0?32+index:look.pip;
    const half=160*(side===0?.139*1.97:.092*1.41);
    for(const n of pips){
      const x=80+(n%3-1)*39.52,y=80+(Math.floor(n/3)-1)*39.52;
      c.drawImage(marks,stamp%6*120,Math.floor(stamp/6)*120,120,120,x-half,y-half,2*half,2*half);
    }
    c.restore();
  }
}

export async function makePreview(canvas){
  const T=window.THREE
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(17,1,1,30000)
  const vertex = `
    varying vec3 localPos, localN, viewN, eye;
    void main() {
      localPos=position; localN=normal;
      viewN=normalMatrix*normal;
      vec4 mv=modelViewMatrix*vec4(position,1.);
      eye=-mv.xyz;
      gl_Position=projectionMatrix*mv;
    }`;
  const header = `
    varying vec3 localPos, localN, viewN, eye;
    float band(float a,float b,float x) {
      float sm=max(fwidth(x)*.68,.0005);
      return smoothstep(a-sm,a+sm,x)*(1.-smoothstep(b-sm,b+sm,x));
    }
    const vec3 ink=vec3(.105,.066,.094);
    const vec3 light=vec3(-.338,.527,.78);
  `;

  // A single continuous mesh. Dot fields are evaluated in the local frame
  // of each face, so the spots stay sharp even in an extreme close-up.
  const enamel = header + `
    uniform float picking;
    uniform float red, glow, faceInk, expression;
    uniform sampler2D celArt, finishArt;
    uniform float finish, shade;
    float pointDistance(vec2 p,float side){
      const float s=.23;
      vec2 q=abs(p);
      if(side==1.)return length(p)-.135;
      if(side<4.){
        float d=min(length(p-vec2(s)),length(p+vec2(s)));
        return min(d,side==3.?length(p):1.)-.104;
      }
      float d=length(q-vec2(s));
      if(side==5.)d=min(d,length(p));
      if(side==6.)d=min(d,length(vec2(q.x-s,q.y)));
      return d-.094;
    }
    vec2 projectFace(vec3 p,float side){
      if(side==1.)return vec2(-p.z,p.y);
      if(side==6.)return p.zy;
      if(side==3.)return vec2(-p.x,p.y);
      if(side==4.)return p.xy;
      return vec2(p.x,side==2.?-p.z:p.z);
    }
    void main(){
      vec3 n=normalize(viewN), v=normalize(eye), nl=abs(localN);
      vec2 p; float side;
      if(nl.z>=nl.x && nl.z>=nl.y){p=localPos.xy;side=localN.z>0.?4.:3.;}
      else if(nl.x>nl.y){p=localPos.yz;side=localN.x>0.?1.:6.;}
      else {p=localPos.xz;side=localN.y>0.?5.:2.;}
      if(picking>0.){vec2 uv=clamp(projectFace(localPos,side)+.5,.04,.96);gl_FragColor=vec4(floor(vec2(uv.x,1.-uv.y)*224.),side,255.)/255.;return;}
      float d=pointDistance(p,side);
      float aa=clamp(fwidth(d),.001,.042)*.65;
      float dotMask=1.-smoothstep(-aa,aa,d);
      if(side==4.)dotMask*=1.-faceInk;
      float face=dot(n,light);
      float bevel=1.-max(max(nl.x,nl.y),nl.z);
      float facing=max(dot(n,v),0.);
      float lit=.24*smoothstep(-.7,.1,face)+.45*smoothstep(.03,.45,face)+.31*smoothstep(.38,1.,face);
      vec3 dark=mix(vec3(.67,.411,.27),vec3(.39,.045,.063),red);
      vec3 base=mix(vec3(1.,.905,.735),vec3(.932,.185,.092),red);
      vec3 skin=mix(dark,base,lit);
      skin+=.056*localPos.y+.08*face;
      skin-=vec3(.095,.062,.025)*smoothstep(.0,.32,bevel);
      float spec=pow(max(0.,dot(n,normalize(light+v))),48.);
      float stroke=band(.014,.075,bevel)*smoothstep(.48,.91,face);
      skin=mix(skin,vec3(1.,.968,.82),.54*stroke+.49*spec);
      skin+=vec3(.24,.146,.1)*pow(1.-facing,3.)*max(face,0.);
      vec3 spots=mix(vec3(.135,.081,.069),vec3(1.,.89,.68),red);
      if(red<.5 && side==1.)spots=vec3(.87,.147,.112);
      spots*=.72+.28*lit;
      spots-=.095*smoothstep(-.026,-.008,d);
      skin+=.14*band(.001,.008,d)*lit*(1.-faceInk);
      // Short, painted bands keep the faces readable in a spin.
      vec3 cel=mix(dark,base,.25+.54*smoothstep(-.28,-.20,face)+.21*smoothstep(.43,.48,face));
      cel+=.11*stroke+.035*localPos.y;
      skin=mix(skin,cel,.52+faceInk*.46);
      vec3 color=mix(skin,spots,dotMask);
      float surface=1.-dotMask;
      // Take derivatives on the continuous mesh. Across a bevel adjacent
      // pixels can address different tiles, or only one may carry a face.
      vec3 dx=dFdx(localPos),dy=dFdy(localPos);
      if(finish>0.){
        // The extra lower-right tile leaves room for the actor's expression.
        vec2 cell=vec2(mod(side-1.,3.),1.-floor((side-1.)/3.));
        if(side==4. && faceInk>0.)cell.x=3.;
        const vec2 tile=vec2(.25,.5);
        vec2 uv=(cell+clamp(projectFace(localPos,side)+.5,.04,.96))*tile;
        // Cap the mip footprint at eight texels inside a 160px cell.
        vec2 du=clamp(projectFace(dx,side),-.035,.035)*tile;
        vec2 dv=clamp(projectFace(dy,side),-.035,.035)*tile;
        vec4 stamp=textureGrad(finishArt,uv,du,dv);
        // Both sides of the rolled edge meet in the same unprinted enamel.
        vec4 edge=textureLod(finishArt,vec2(.875,.25),5.);
        // The unmarked cell is opaque and coloured in every look. If a
        // driver returns an empty texture, keep the lit die and its pips.
        float coverage=finish*step(.5,min(edge.a,stamp.a))*step(.08,dot(edge.rgb,vec3(1.)));
        vec3 printColor=mix(stamp.rgb,edge.rgb,smoothstep(.048,.275,bevel));
        // Tint the enamel while preserving the printed stars, hearts and dots.
        float enamelMask=smoothstep(.22,.62,dot(printColor,vec3(.299,.587,.114)));
        surface=mix(surface,enamelMask,coverage);
        printColor*=.64+.36*lit-.1*smoothstep(.03,.34,bevel);
        printColor+=.055*stroke+.085*spec;
        color=mix(color,printColor,coverage);
      }
      color=mix(color,vec3(1.,.79,.15),glow*.52*surface);
      // The eclipse dims the enamel first. Eyes stay on the lit face.
      if(shade>0.){
        vec3 shadow=vec3(.118,.067,.145)+color*.05;
        shadow+=vec3(.55,.21,.08)*pow(1.-facing,2.)*smoothstep(-.4,.4,face);
        color=mix(color,shadow,shade);
      }
      if(side==4. && expression>0.){
        vec4 paint=textureGrad(celArt,localPos.xy+.5,dx.xy,dy.xy);
        color=mix(color,paint.rgb,paint.a*expression);
      }
      gl_FragColor=vec4(color,1.);
    }`;

  const uniforms={}
  for(const key of ['red','glow','faceInk','expression','finish','shade','picking'])uniforms[key]={value:0}
  const sheet=document.createElement('canvas')
  sheet.width=640;sheet.height=320
  const ctx=sheet.getContext('2d',{willReadFrequently:true})
  const texture=new T.CanvasTexture(sheet)
  uniforms.finishArt={value:texture}
  uniforms.celArt={value:null}
  const mesh=new T.Mesh(new T.RoundedBoxGeometry(1,1,1,4,.162),new T.ShaderMaterial({vertexShader:vertex,fragmentShader:enamel,uniforms}))
  const outline=new T.Mesh(mesh.geometry,new T.MeshBasicMaterial({side:T.BackSide,color:0x1b111b}))
  outline.scale.setScalar(1.064)
  mesh.add(outline)
  scene.add(mesh)
  const [atlas,marks]=await Promise.all(['enamels.webp','style-pips.svg'].map(async file=>{
    const im=new Image();im.src='../art/'+file;await im.decode();return im
  }))
  const cel=document.createElement('canvas')
  cel.width=cel.height=192
  const c=cel.getContext('2d')
  const finishes=null
  const ink='#201520',cream='#fff0ce',honey='#ffb73f',ruby='#d83a26',shoe='#301f2a';
  const paths=new Map();
  function path(d,fill,line=2.8,stroke=ink){
    if(!paths.has(d))paths.set(d,new Path2D(d));
    const p=paths.get(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(line){c.lineWidth=line;c.strokeStyle=stroke;c.stroke(p)}
    return p;
  }
  function dot(x,y,rx,ry,fill,weight=0){
    c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fill();
    if(weight){c.lineWidth=weight;c.strokeStyle=ink;c.stroke()}
  }
  function face(i,angle,phase,shut,clap=0,jump=0,onDie=false,review,wear=0){
    c.save();c.translate(onDie?0:(i?-1:1)*15,-8);c.scale(.98,1);
    const glance=i?-1:1;
    const reading=wear*(review?.note||0),startle=wear*(review?.wow||0);
    const nod=wear*(review?.nod||0),close=wear*(review?.shut||0);
    const focus=review?4.1*review.look*(1-reading)-1.4*reading:2.9;
    const gaze=review?4.3*reading-5.3*review.up-1.6*startle:.88*Math.sin(phase);
    for(const dir of [-1,1]){
      c.save();c.translate(dir*(12+1.4*wear),-5);
      c.rotate(dir*.113*(1-wear));
      if(shut){
        path('M-10 1Q-1-10 10 1',null,3.5);
      }else{
        if(close){c.save();c.scale(1,1-.9*close)}
        dot(0,-1,12.1,18.9-1.3*wear+2*startle,cream,2.6);
        c.save();c.translate(glance*focus,1+gaze);
        c.scale(glance*(1-.24*startle),1-.17*wear-.13*startle);
        path('M7-6L0-1L7 1C6 16-8 17-8 0C-8-13 3-18 7-6Z',ink,0);
        c.restore();
        if(close)c.restore();
      }
      if(wear)c.translate(0,-4*startle+3*nod+2*reading);
      path('M-9-21 Q-5-29 5-25 Q-4-25-9-21Z',ink,1.5);
      if(i)path('M6-15L10-21M10-12L15-17',null,2.1);
      c.restore();
    }
    // Keep both lenses on the same curved surface as the pupils, even
    // when the performer spins into the judging panel or WebGL is lost.
    if(wear){
      c.save();c.translate(0,3+reading-2*startle+2*nod);
      c.globalAlpha*=Math.min(1,wear*1.6);
      c.scale(.72+.28*wear,.68+.32*wear);
      path('M-42-10L-31-4M-4-1Q0-5 4-1M31-4L42-10',null,3.9);
      for(const side of [-1,1]){
        c.save();c.scale(side,1);c.translate(17,0);
        path('M-14-4Q-4-7 15-6Q16 10 2 10Q-13 11-14-4Z','#b9eff241',3.3);
        path('M-11-3Q-1-5 12-4',null,1.8,'#edb75d');
        path('M6 4L11-1',null,2.3,'#fff5cf');
        c.restore();
      }
      c.restore();
    }
    dot(0,10,9,6.3,ink);
    dot(-2.6,7.8,3.3,1.7,cream);
    if(clap>.54||jump>.4||startle>.35){
      dot(0,25,10,9,ink);dot(1,29,6,3,ruby);
    }else if(wear>.52){
      c.save();c.translate(0,17);
      if(reading>.68)path('M-9 4Q-1 7 11 1',null,3.6);
      else if(review.grin>.1){
        c.scale(.75+.25*review.grin,.46+.54*review.grin);
        path('M-18 0Q0 6 18-1Q7 24-13 10Z',ink,2.5);
        path('M-14 2Q0 7 14 2Q8 10-10 7Z',cream,0);
        if(i)path('M-6 11Q-2 7 6 11Q1 15-6 11Z','#ff9767',0);
      }
      else if(i){
        path('M-14 1Q0 8 16-1C12 15-9 16-14 1Z',ink,2.1);
        path('M-7 9Q-4 5 7 8Q1 13-7 9Z','#ff9767',0);
      }else path('M-16 0Q-2 14 15 1M-19 2Q-17-2-13-2',null,3.6);
      c.restore();
    }else if(i){
      path('M-23 15Q-15 42 2 41Q20 40 23 14Q6 26-23 15Z',ink,2.2);
      path('M-12 34Q-8 29-2 32Q4 27 11 34Q4 43-12 34Z','#ff7252',.8);
      path('M-20 17Q2 25 21 16Q12 30-11 25Z',cream,1.6);
      if(wear<.4)path('M24-7Q36-14 36-8Q35-2 24-7M25-6Q34-5 30 1Q26 4 25-6Z',cream,1.3);
    }else{
      path('M-26 13 Q-7 54 25 15 Q-4 27-26 13Z',ink,2.2);
      path('M-23 16Q-7 43 21 18Q-1 26-23 16Z',cream,1.6);
      path('M-13 20L-12 26M-4 22L-4 29M6 22L7 27',null,1.3);
    }
    if(wear<.52&&clap<=.54&&jump<=.4)path('M-28 17Q-28 11-21 12M20 12Q26 12 27 17',null,2.2);
    c.restore();
    c.save();c.translate(onDie?0:i?-9:9,onDie?38:45);c.rotate(-.16*angle);
    const satin=i?'#0c8b82':ruby;
    path('M0 0C-26-16-25-7-23 6Q-25 19 0 6C24 19 24 11 23-6Q25-16 0 0Z',satin,3);
    path('M-5 1L-14-3M-5 4L-15 8M5 1L14-3M5 5L15 9',null,1.5);
    dot(0,3,7,6,satin,2.5);dot(-2,1,2.3,1.2,cream);
    c.restore();
  }
  const expression=new T.CanvasTexture(cel)
  uniforms.celArt.value=expression
  let actor=true,last=''
  const gl=renderer.getContext()
  let w,h,start=-10000,fromX,fromY,tx=.51,ty=Math.PI+.52,x=tx,y=ty,paused=false,frame,red=false
  const clamp=v=>Math.min(1,Math.max(0,v))
  function smooth(a,b,p){const t=clamp((p-a)/(b-a));return t*t*(3-2*t)}
  function paint(now){
    const p=clamp((now-start)/875),wind=smooth(0,.07,p)*(1-smooth(.07,.135,p))
    const toss=clamp((p-.074)/.726),arc=4*toss*(1-toss)+.105*Math.sin(Math.PI*clamp((p-.8)*5))
    const turn=1-(1-toss)**1.45
    if(p<1){x=fromX+(tx-fromX)*turn;y=fromY+(ty-fromY)*turn}
    else{x=tx;y=ty}
    const bob=paused||matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.sin(now*.00121)
    if(actor){
      const beat=paused||matchMedia('(prefers-reduced-motion: reduce)').matches?0:now*.005215
      const blink=(beat+(red?1.4:0))%(4*Math.PI)
      const key=[red,Math.round(Math.sin(beat)*6),blink>9.2&&blink<9.72,arc>.4].join()
      if(key!==last){
        last=key;c.setTransform(1.92,0,0,1.92,96,96)
        c.lineJoin='round';c.lineCap='round';c.clearRect(-51,-51,102,102)
        face(+red,Math.sin(beat),beat,blink>9.2&&blink<9.72,0,arc,true)
        expression.needsUpdate=true
      }
    }
    const s=Math.min(h*.465,w*.45),sign=red?1:-1
    mesh.position.set(sign*s*.14*arc,s*(arc*.29-.055*bob-wind*.12-.06),0)
    mesh.scale.setScalar(s*(1+.06*arc-wind*.09))
    mesh.rotation.set(x+.08*bob,y+.06*bob,-sign*(actor?.09:.36)+sign*arc*.44,'ZXY')
    renderer.render(scene,camera)
    if(!paused&&(p<1||!matchMedia('(prefers-reduced-motion: reduce)').matches))frame=requestAnimationFrame(paint)
  }
  function draw(){cancelAnimationFrame(frame);paint(performance.now())}
  new ResizeObserver(()=>{
    w=canvas.clientWidth;h=canvas.clientHeight
    if(!w||!h)return
    renderer.setDrawingBufferSize(w,h,Math.min(2,devicePixelRatio))
    camera.aspect=w/h;camera.position.z=.5*h/Math.tan(17*Math.PI/360)
    camera.updateProjectionMatrix();draw()
  }).observe(canvas)
  return {
    load(img,website,show){
      actor=show;uniforms.faceInk.value=uniforms.expression.value=+actor
      red=website===-1
      uniforms.red.value=+red
      uniforms.finish.value=website<0?0:1
      if(website>=0)printDie(sheet,atlas,marks,website)
      else if(website===undefined){
        ctx.clearRect(0,0,640,320)
        for(const [i,tile] of [0,1,2,4,5,6,7].entries()){
          ctx.drawImage(img,Math.min(i,5)*224,0,224,224,tile%4*160,Math.floor(tile/4)*160,160,160)
        }
      }
      texture.image=ctx.getImageData(0,0,640,320);texture.needsUpdate=true
      start=-10000;paused=false;tx=actor?.26:red?.44:.51;ty=actor?-.38:red?-.56:Math.PI+.52;draw()
    },
    portrait(){
      const face=document.createElement('canvas')
      face.width=face.height=224
      const g=face.getContext('2d')
      if(uniforms.finish.value)g.drawImage(sheet,480,160,160,160,0,0,224,224)
      else{g.fillStyle=red?'#ee2f17':'#ffe7bb';g.beginPath();g.roundRect(0,0,224,224,36);g.fill()}
      g.drawImage(cel,0,0,224,224)
      return face
    },
    toss(){
      paused=false;start=performance.now();fromX=x;fromY=y
      tx=x+Math.PI*.5*(3+Math.floor(Math.random()*3))
      ty=y+(red?1:-1)*Math.PI*.5*(2+Math.floor(Math.random()*3));draw()
      if(actor){tx=.26+Math.PI*2;ty=-.38-Math.PI*2}
    },
    turn(dx,dy){paused=true;start=-10000;tx=x+dy*.011;ty=y+dx*.011;draw()},
    pick(cx,cy){
      const r=canvas.getBoundingClientRect(),pixel=new Uint8Array(4)
      uniforms.picking.value=1;outline.visible=false
      renderer.render(scene,camera)
      gl.readPixels(Math.floor((cx-r.left)*canvas.width/r.width),canvas.height-1-Math.floor((cy-r.top)*canvas.height/r.height),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      outline.visible=true;uniforms.picking.value=0;renderer.render(scene,camera)
      if(pixel[3]===255&&pixel[2]>=1&&pixel[2]<=6)return {face:pixel[2]-1,x:pixel[0],y:pixel[1]}
    }
  }
}
