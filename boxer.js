/* Arena • Колючка. Model coordinates match the 500 × 329 cel in art/reels/b39.png. */
function createBoxer(ctx){
  const c=ctx, ink='#24150c', light='#ffe9b7', pi=Math.PI;
  const curves=new Map();
  function shape(d,fill,width=0,line=ink){
    let p=curves.get(d);
    if(!p)curves.set(d,p=new Path2D(d));
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(width){c.lineWidth=width;c.strokeStyle=line;c.stroke(p)}
    return p;
  }
  function dot(x,y,a,b,color,tilt=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,tilt,0,2*pi);c.fill();
  }
  // One reusable print grain, clipped to the silhouette of each painted cel.
  const tile=document.createElement('canvas');
  tile.width=tile.height=192;
  const t=tile.getContext('2d');
  let seed=39;
  function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  for(let i=0;i<7900;i++){
    t.fillStyle=i%2?'#40161417':'#ffeba01c';
    t.fillRect(random()*192,random()*192,.55+random()*2.2,.6+random()*1.7);
  }
  const grain=c.createPattern(tile,'repeat');
  function paper(p){c.fillStyle=grain;c.fill(p)}
  function at(x,y,turn,sx=1,sy=1){c.translate(x,y);c.rotate(turn);c.scale(sx,sy);c.translate(-x,-y)}
  // The travelling branch is a cubic with a fixed socket and a tangent at the cuff.
  function extend(q,tx,ty){
    const phi=-2.61*q;
    const cs=Math.cos(phi),sn=Math.sin(phi),size=1+.14*q;
    const x=127+(tx-127)*q-54*q*(1-q)*4;
    const y=114+(ty-114)*q-13*q*(1-q)*4;
    const wristX=x+size*(-13*cs-62*sn)*q,wristY=y+size*(62*cs-13*sn)*q;
    function curve(offset,from,to){
      const p=new Path2D();
      p.moveTo(216,192-offset);
      p.bezierCurveTo(145-q*7,192-offset+q*33,wristX-40*sn-offset*cs,wristY+40*cs-offset*sn,wristX-offset*cs,wristY-offset*sn);
      c.lineWidth=from;c.strokeStyle=to;c.stroke(p);
    }
    curve(0,43,ink);curve(0,35,'#a0a82d');
    curve(-11,10,'#697828');curve(14,4,'#e7c247');
    curve(-6,1.8,'#32320b');curve(7,1.6,'#32320b');
    for(let i=1;i<8;i++){
      const u=i/9,v=1-u,d=i%2?1:-1;
      const ex=145-q*7,ey=192+33*q,fx=wristX-40*sn,fy=wristY+40*cs;
      c.save();
      c.translate(v*v*v*216+3*v*v*u*ex+3*v*u*u*fx+u*u*u*wristX,v*v*v*192+3*v*v*u*ey+3*v*u*u*fy+u*u*u*wristY);
      c.rotate(Math.atan2(v*v*(ey-192)+2*v*u*(fy-ey)+u*u*(wristY-fy),v*v*(ex-216)+2*v*u*(fx-ex)+u*u*(wristX-fx)));
      c.scale(1,d);shape('M-3 16L5 31L3 16Z',ink,1);c.restore();
    }
    c.translate(wristX,wristY);c.rotate(phi);c.scale(size,size);c.translate(-127,-114);
  }
  function arm(right,b,hit,side,ko,q=0,target=null){
    const sign=right?1:-1;
    c.save();
    if(right){c.translate(500,6);c.scale(-1,1)}
    const shift=Math.sin(b*1.6)*sign;
    const punch=sign*side>0?hit:-hit*.52;
    const k=right?1:1-q;
    at(211,186,k*(.07*shift+.045*Math.sin(b*2)-.22*punch-ko*(.67+.1*shift))+(right?.13*q:0),1,1+k*(.07*Math.sin(2*b)*sign-.06*hit));
    if(!right&&q>0){
      const dest=c.getTransform().inverse().transformPoint(target);
      extend(q,dest.x,dest.y);
    }else{
    shape('M116 149L102 155L118 154 M125 170L109 180L130 175 M140 192L134 202L147 196 M164 204L158 216L169 205 M188 207L187 217L193 208 M151 135L161 130L152 142 M155 159L166 151L160 164 M181 173L183 160L187 176',ink,1.3);
    const branch=shape('M210 174C164 174 156 155 150 113L110 115C113 189 145 211 214 210Z','#a0a82d',4);
    shape('M112 123C118 189 144 206 208 208L210 197C142 194 140 169 126 121Z','#697828');
    shape('M148 122C155 168 175 174 202 175L203 181Q151 179 143 122Z','#e7c247');
    shape('M115 123L149 120L150 129L116 135Z','#43280b5c');
    shape('M125 123C132 178 148 198 208 201M141 118C145 168 167 186 208 187',null,1.7,'#32320b');
    shape('M135 141Q139 166 157 177M169 185L185 188',null,1.7,'#f5d774');
    paper(branch);
    }
    c.save();
    at(127,114,k*(.09*shift+.12*hit-.32*ko),1+k*.06*punch,1-k*.08*hit);
    const band=shape('M100 92Q92 107 99 118C106 129 151 124 156 115Q159 107 151 90Z','#f1c48b',3.6);
    shape('M99 102Q135 109 155 99L151 93L103 96Z','#ad6c39');
    shape('M109 105Q105 109 109 117M146 104L149 114M115 105Q137 107 148 100',null,1.5,'#985833');
    shape('M101 104Q97 122 120 121L104 116Z',light);
    paper(band);
    const fist=shape('M100 99C74 85 81 27 116 11C144-6 181 2 193 28Q202 49 184 65L171 85Q150 103 100 99Z','#da3018',4);
    shape('M88 57Q94 94 147 84Q163 79 168 70L180 70L172 83Q148 102 104 96Q90 90 88 57Z','#98210e');
    shape('M111 34C119 60 146 74 174 48Q160 71 142 73Q127 73 120 64Z','#a11e0c');
    shape('M112 36Q116 77 163 66Q172 60 175 48Q153 73 127 61Q115 55 112 36M106 65Q122 78 145 67Q124 85 106 65M139 72Q149 78 135 90Q154 81 139 72',ink);
    shape('M89 80Q98 99 135 97Q148 99 161 92L157 99Q123 110 102 100Q93 95 89 80Z','#ed7330',2.2);
    shape('M124 26C126 12 158 6 175 22Q158 17 141 23Q132 25 124 26Z','#ff9960');
    dot(145,17,8,2,'#ffd888',-.19);
    dot(120,28,2.4,1.7,'#ffb16d');
    paper(fist);
    const thumb=shape('M155 72C159 56 184 50 191 64C200 81 179 97 164 90Q151 86 155 72Z','#d83419',3.4);
    shape('M156 74Q165 97 191 75Q183 94 164 88Q156 85 156 74Z','#8b1d0d');
    shape('M163 66Q171 56 183 61L171 63Z','#ff9860');
    paper(thumb);
    c.restore();c.restore();
  }
  function stalk(){
    c.save();c.beginPath();c.rect(180,0,150,230);c.clip();
    shape('M200 301L187 294L200 296M199 284L186 278L201 279M201 259L186 253L202 254M203 236L193 232L204 231M203 211L191 206L203 206M201 142L189 135L203 136M206 111L193 105L207 106M209 86L199 81L211 81M218 62L204 53L219 57M228 46L216 32L232 41M245 29L240 14L249 27M264 28L268 11L269 29M280 35L293 26L285 41M294 51L305 45L295 56M298 76L308 72L299 79M297 108L313 107L296 113M295 144L308 147L294 149M289 170L301 176L288 176M285 201L298 206L283 206M284 226L294 230L282 231M281 257L294 259L281 262M279 279L291 283L278 285M276 301L289 306L275 306',ink,1.1);
    const body=shape('M200 314Q200 261 202 178C203 130 206 79 218 51C230 19 275 16 291 45C306 69 297 124 292 160C282 221 281 284 275 317Z','#a2a82b',3.6);
    shape('M219 310L201 311L204 187Q204 95 218 54Q232 22 266 28Q239 30 230 58C205 138 219 226 219 310Z','#687821');
    shape('M202 305Q205 167 206 153Q215 221 212 279L217 311Z','#445417');
    shape('M266 311L275 311Q278 222 289 160Q306 49 275 35Q285 64 278 125Q272 192 266 311Z','#8c931f');
    shape('M227 53Q259 5 290 49Q265 24 227 53M289 54Q295 78 291 102L295 81Q296 65 289 54M234 78Q238 40 251 33Q231 39 230 81Z','#ecc951');
    shape('M211 163Q207 119 224 66M218 205L216 268L217 306M233 311Q237 250 242 197M252 310Q260 240 264 201M254 82Q252 41 257 30M276 96Q275 37 266 32M226 67Q234 37 245 32M246 31Q237 54 238 65',null,1.65,'#39410f');
    shape('M207 243L220 245L212 246M213 277L225 279L218 280M224 220L223 235L221 229M278 230L265 228L270 231M251 264L264 266L256 264M284 208L275 205L280 211M212 109L223 104L218 110M221 58L228 54L224 58M272 87L274 101L270 94',ink);
    shape('M225 249L224 272M243 204L241 235M265 207L262 237M267 37L272 62M238 41L244 36',null,1.7,'#dcd051');
    paper(body);c.restore();
  }
  function face(b,hit,side,ko,q){
    c.save();
    c.translate(5*Math.sin(b*.5)+hit*side*7-6*ko-16*q,ko*5+5*q);
    const dizzy=ko>.38;
    for(const dir of [-1,1]){
      const left=dir<0;
      const ex=left?247:282,ey=110;
      if(dizzy){
        c.save();c.translate(ex,ey);c.rotate(.19*dir);c.scale(left?1:.86,1);
        shape('M-19 0C-20-35 20-31 19 0C19 34-18 33-19 0Z',light,2.4);
        c.rotate(dir*b*1.5);shape('M-15 0C-15-23 18-21 16 0C15 19-12 17-11 0C-11-12 11-11 9 2Q5 11-2 4Q-6-2 1-3L3 1',null,3.3);
        c.restore();continue;
      }
      const blink=Math.pow(Math.max(0,Math.sin(.57*b)),92);
      const shut=Math.max(blink,dizzy?0:Math.min(1,hit*(side*dir<0?1.9:1.28)));
      c.save();at(ex,ey,0,1,1-.94*shut);
      const eye=shape(left?'M239 81Q224 95 232 130Q238 146 262 135L269 115Z':'M271 116Q279 104 291 86Q301 109 286 136L273 139Z',light,1.9);
      c.clip(eye);
      const px=(left?260.5:281)-2.5*Math.sin(b*.5)+hit*side*2-q*(left?19:3);
      const py=(left?117:113)+q*(left?7:13);
      dot(px,py,5.9,12.3,ink,.07);
      dot(px-1.6,py-5,1.25,2.1,'#fffae4');
      c.restore();
    }
    if(!dizzy){
      c.save();at(265,104,side*hit*.08,1,1-.48*hit);
      shape('M221 84C234 54 251 104 270 112Q260 116 245 92Q228 68 221 84M271 115C282 103 291 63 297 84Q294 78 290 90Q280 114 271 115',ink);
      c.restore();
      if(hit>.56)shape('M229 106Q248 114 261 108M276 109L292 106',null,3.8);
    }
    c.save();at(247,157,hit*.05*side,1-.19*ko,1+.07*Math.sin(2*b)+hit*.1);
    shape('M211 137Q215 116 240 127C252 128 258 145 277 139Q290 144 281 173Q284 193 270 202L235 204Q201 208 211 137Z','#aaaf31');
    shape('M210 155Q215 119 236 126Q244 125 255 137Q222 119 210 166Z','#626c19');
    shape('M214 135Q224 118 245 128M211 134Q215 126 222 123M211 147C206 170 207 204 225 203M276 179Q282 194 273 200',null,1.8);
    const mouth=shape('M220 189C214 176 225 131 246 141Q272 155 281 150Q268 165 273 189C254 177 226 207 220 189Z','#271411',2);
    c.save();c.clip(mouth);
    shape('M215 188Q220 161 240 170Q260 165 263 191L220 206Z','#e56143',1.5);
    shape('M234 167Q244 169 247 181Q241 172 234 167',ink);
    shape('M232 135Q231 150 234 153Q255 162 276 161L288 147L244 131Z',light,1.3);
    shape('M246 144L244 155M262 150L261 159',null,1.1);
    c.restore();paper(mouth);
    if(dizzy){
      c.save();at(245,174,.21*Math.sin(b*1.9));
      shape('M244 172Q270 165 268 189C266 214 239 217 239 194L238 178Z','#e86954',2.2);
      shape('M257 179Q256 192 251 197Q252 187 250 178Z','#992428');
      shape('M248 201Q261 206 264 192Q263 209 248 201','#fa9b74');c.restore();
    }
    shape('M246 198Q255 188 269 196Q256 192 246 198',ink);
    c.restore();
    const nose=shape('M262 140C265 126 297 121 293 140Q288 160 262 145Z','#858a22',2.4);
    shape('M264 139Q276 155 292 141Q286 157 265 146Z','#525512');
    shape('M274 134Q283 127 290 136Q280 132 274 134Z','#ffde64');
    paper(nose);
    c.restore();
  }
  function stars(b,ko){
    c.save();c.globalAlpha*=ko;
    for(let i=0;i<4;i++){
      const a=i*pi/2+b*1.25;
      c.save();c.translate(251+77*Math.cos(a),30+20*Math.sin(a)-ko*19);
      c.rotate(a*1.7);
      const r=(.82+.24*Math.sin(a))*ko;c.scale(r,r);
      shape('M0-15L4-5L15-4L7 3L10 14L0 8L-11 13L-8 2L-15-6L-4-5Z','#ffbf33',2.4);
      shape('M0-10L0 0L-10-4L-3-3Z',light);c.restore();
    }
    c.restore();
  }
  function trunks(){
    const shorts=shape('M198 216Q241 208 286 215L309 253Q285 270 255 265L242 247L231 265Q197 269 174 255Z','#db3121',4);
    shape('M198 217L282 218L289 229Q214 221 193 257L177 254Z M211 265L242 240L230 264Z M247 246L292 261L257 264Z','#9b221b');
    shape('M204 224Q227 220 234 228Q210 231 204 243Z M250 230L278 228L292 248Q272 234 250 230Z','#f36b33');
    shape('M187 257L209 224L202 222L181 255Z M277 223L296 258L303 255L284 220Z','#fbc544',1.8);
    shape('M176 250Q201 262 233 258L231 265Q200 270 174 255Z M250 258Q282 262 304 248L309 253Q288 269 255 265Z','#ffcf54',2.4);
    paper(shorts);
    const belt=shape('M193 207Q238 215 290 207L291 226Q242 232 192 226Z','#ce7c1d',4);
    shape('M195 210Q237 218 288 210L288 221Q238 227 195 221Z','#ffce54');
    shape('M201 211L200 220L218 221L212 212 M260 213L265 223L271 211Z','#ffeb98');
    shape('M223 208Q241 204 259 208L262 228Q244 235 220 229Z','#ae5813',2.5);
    shape('M226 210Q242 208 256 210L257 225Q242 229 225 226Z','#fdc855',1.6);
    shape('M241 209L244 215L252 216L246 221L247 227L241 224L234 227L235 220L230 216L238 215Z','#9c3619');
    paper(belt);
  }
  function boot(){
    const shoe=shape('M-16-50Q1-47 18-51L19-22Q49-22 49-6Q49-1 35-1L-14-1Q-23-1-20-20Z','#8a281d',4);
    shape('M-12-47L12-46L10-29Q-3-26-6-10L-17-10Z','#ca3b20');
    shape('M-12-47L-5-46L-9-9L-16-9Z','#ffcf55',1.4);
    shape('M-15-50Q0-45 19-51L19-42Q4-38-16-42Z','#f9c56c',2.2);
    shape('M11-10Q13-23 27-21Q46-20 47-8Z','#de4324',2);
    shape('M20-15Q26-23 40-15Q31-17 20-12Z','#ffb46e');
    shape('M-20-10Q14-5 48-10L48-4Q42 2-17-2Q-22-3-20-10Z','#f8da9c',2.5);
    shape('M1-39L17-33L2-28L19-23L2-17L15-14',null,5.5);
    shape('M1-39L17-33L2-28L19-23L2-17L15-14',null,2.7,'#ffecb7');
    paper(shoe);
  }
  function leg(sign,dx,dy,b,q,ko){
    const foot=242+sign*74;
    const knee=242+sign*(76+10*ko)+dx*.6+7*Math.sin(b);
    const rise=Math.max(0,sign*Math.sin(2*b))*4+Math.max(0,sign)*8*q;
    const ankleY=282-rise;
    for(const [w,color,offset] of [[30,ink,0],[22,'#87952c',0],[6,'#ebc655',-4]]){
      c.beginPath();c.moveTo(242+sign*31+dx,231+dy);
      c.quadraticCurveTo(knee+offset,251+dy+9*ko,foot+offset,ankleY+7);
      c.lineWidth=w;c.strokeStyle=color;c.stroke();
    }
    c.save();c.translate(foot,326);c.scale(sign,1);
    at(42,0,rise/57);boot();c.restore();
  }
  return function drawBoxer({x,y,h,beat=0,hit=0,side=1,ko=0,alpha=1,counter=0}){
    if(h<=0||alpha<=0)return;
    const q=Math.max(0,Math.min(1,counter));
    c.save();c.globalAlpha*=Math.min(1,alpha);c.lineJoin='round';c.lineCap='round';
    c.translate(x,y);c.scale(h/325,h/325);c.translate(-250,-326);
    const target=q?c.getTransform().transformPoint({x:250-.52*325,y:326+.07*325}):null;
    const dx=Math.sin(beat)*6+side*hit*8+ko*5*Math.sin(beat*1.6)-14*q;
    const dy=Math.sin(2*beat)*4+hit*5+ko*17+10*q;
    const wobble=Math.sin(beat)*.027+side*.31*hit+.12*ko*Math.sin(beat*1.6)-.135*q;
    leg(1,dx,dy,beat,q,ko);leg(-1,dx,dy,beat,q,ko);
    c.translate(dx,dy);
    at(242,218,wobble,1+.045*hit,1-.012*Math.sin(2*beat)-.063*hit-.09*ko-.045*q);
    arm(true,beat,hit,side,ko,q);
    arm(false,beat,hit,side,ko,q,target);
    stalk();trunks();face(beat,hit,side,ko,q);
    if(ko>.01)stars(beat,ko);
    c.restore();
  };
}
