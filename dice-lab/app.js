const $=s=>document.querySelector(s)
const data=await fetch('dice.json?v=2').then(r=>r.json())
const cube=$('#cube'),net=$('#net'),stage=$('.stage'),note=$('textarea'),add=$('#add'),canvas=$('canvas'),ctx=canvas.getContext('2d')
const key='hustle.dice.v1', size=224
let edits=[],id=93,point=null,img,rx=-25,ry=-34,drag
try{edits=JSON.parse(localStorage.getItem(key)||'[]')}catch{}
let portrait,preview,show=true,live=true
const surface=document.createElement('canvas')
surface.id='live'
stage.append(surface)
function update(){
 surface.hidden=!preview||!live
 cube.hidden=!surface.hidden
 if(!surface.hidden&&img?.naturalWidth)preview.load(img,data[id].website,show)
 const front=$('#net [data-face="3"]')
 if(front&&img?.naturalWidth){
  portrait=show&&!surface.hidden?preview.portrait():null
  front.style.backgroundImage=portrait?'url('+portrait.toDataURL()+')':'url('+id+'.webp)'
  front.style.backgroundSize=portrait?'100% 100%':'600% 100%'
 }
 $('#actor').classList.toggle('active',show)
 $('#mode').textContent=live?'Статика':'Как на сайте'
}
$('#actor').onclick=()=>{show=!show;live=true;update()}
$('#mode').onclick=()=>{live=!live;update()}
$('#throw').onclick=()=>{if(!live){live=true;update()}preview?.toss()}
import('./stage.js').then(m=>m.makePreview(surface)).then(v=>{preview=v;update()}).catch(e=>{console.warn(e);$('.controls').style.display='none';surface.remove();cube.hidden=false})
surface.hidden=true
const layout=['2/3','3/2','2/4','2/2','1/2','2/1']
const angles=['Y(90deg)','X(-90deg)','Y(180deg)','Y(0deg)','X(90deg)','Y(-90deg)']
const clamp=n=>Math.min(223,Math.max(0,Math.floor(n)))
function rotate(){cube.style.transform='rotateX('+rx+'deg) rotateY('+ry+'deg)'}
rotate()
stage.onpointerdown=e=>{
 const f=e.target.closest('.face')
 drag={x:e.clientX,y:e.clientY,rx,ry,p:!surface.hidden?preview.pick(e.clientX,e.clientY):f&&{face:+f.dataset.face,x:clamp(e.offsetX*size/f.offsetWidth),y:clamp(e.offsetY*size/f.offsetHeight)}}
 stage.setPointerCapture(e.pointerId)
}
stage.onpointermove=e=>{
 if(!drag)return
 const x=e.clientX-drag.x,y=e.clientY-drag.y
 if(Math.hypot(x,y)>4||drag.moved){
  if(!surface.hidden){preview.turn(x-(drag.dx||0),y-(drag.dy||0));drag.dx=x;drag.dy=y}
  drag.moved=true
  rx=drag.rx-y*.65
  ry=drag.ry+x*.65
  rotate()
 }
}
stage.onpointercancel=()=>drag=null
stage.onpointerup=()=>{if(drag?.p&&!drag.moved)pick(drag.p);drag=null}
function catalog(){
 const q=$('#search').value.toLowerCase().trim()
 $('nav').replaceChildren()
 data.map((d,i)=>i).sort((a,b)=>(a+10)%103-(b+10)%103).forEach(i=>{
  const d=data[i]
  if(![d.name,d.dots,i].join(' ').toLowerCase().includes(q))return
  const el=document.createElement('button')
  el.innerHTML=(i>=93?'★ ':'')+'<i style="background-image:url('+i+'.webp)"></i>'+d.name
  el.dataset.id=i
  el.onclick=()=>openDie(i)
  $('nav').append(el)
 })
 $('#count').textContent=$('nav').childElementCount+' / '+data.length
 if(!$('nav').childElementCount)$('nav').textContent='Нет совпадений'
 highlight()
}
function highlight(){
 $('nav .active')?.classList.remove('active')
 const el=$('nav [data-id="'+id+'"]')
 el?.classList.add('active')
 if(el){
  const n=$('nav')
  if(n.scrollWidth>n.clientWidth)n.scrollLeft=el.offsetLeft-n.offsetLeft-(n.clientWidth-el.offsetWidth)/2
  else n.scrollTop=el.offsetTop-n.offsetTop-n.clientHeight/2
 }
}
$('#search').oninput=catalog
$('#prev').onclick=()=>openDie((id+data.length-1)%data.length)
$('#next').onclick=()=>openDie((id+1)%data.length)
function openDie(i){
 id=i
 const d=data[i]
 $('h1').textContent=d.name
 $('#meta').textContent='№ '+i+' · Точки «'+d.dots+'»'
 img=new Image()
 img.onload=()=>{update();if(point)zoom();else{ctx.imageSmoothingEnabled=true;for(let j=0;j<3;j++)ctx.drawImage(img,j*224,0,224,224,7+112*j,29,106,106)}}
 img.src=i+'.webp'
 for(const parent of [cube,net]){
  parent.replaceChildren()
  layout.forEach((area,face)=>{
   const el=document.createElement('div')
   el.className='face'
   el.dataset.face=face
   el.style.cssText='background-image:url('+i+'.webp);background-position:'+face*20+'% 0'
   if(parent===cube)el.style.setProperty('--r','rotate'+angles[face])
   else{
    el.style.gridArea=area
    el.onclick=e=>{
     const r=el.getBoundingClientRect()
     pick({face,x:clamp((e.clientX-r.left)*size/r.width),y:clamp((e.clientY-r.top)*size/r.height)})
    }
   }
   parent.append(el)
  })
 }
 point=null
 note.disabled=add.disabled=true
 $('#coords').textContent=''
 $('#hint').textContent='Выберите точку на кубике или развёртке'
 ctx.clearRect(0,0,345,165)
 highlight()
 marks()
}
function marks(){
 document.querySelectorAll('.face').forEach(el=>{
  el.replaceChildren()
  const face=+el.dataset.face
  el.classList.toggle('picked',point?.face===face)
  for(const p of [...edits,point]){
   if(!p||p.id!==id||p.face!==face)continue
   const dot=document.createElement('b')
   dot.style.left=(p.x+.5)/size*100+'%'
   dot.style.top=(p.y+.5)/size*100+'%'
   if(p===point)dot.style.background='#ffcb30'
   el.append(dot)
  }
 })
}
function pick(p){
 point={...p,id,mode:surface.hidden?'flat':'landing',expression:!surface.hidden&&show&&p.face===3}
 note.disabled=false
 zoom()
 marks()
 if(matchMedia('(max-width:720px)').matches)canvas.scrollIntoView({block:'center'})
}
function zoom(){
 if(!point||!img.naturalWidth)return
 const {x,y,face}=point
 ctx.imageSmoothingEnabled=false
 ctx.clearRect(0,0,345,165)
 if(point.expression&&portrait)ctx.drawImage(portrait,(11-x)*15,(5-y)*15,size*15,size*15)
 else ctx.drawImage(img,face*size,0,size,size,(11-x)*15,(5-y)*15,size*15,size*15)
 if(point.expression)point.expressionPixel={x:Math.floor(x*192/224),y:Math.floor(y*192/224)}
 point.rgba=Array.from(ctx.getImageData(172,82,1,1).data)
 ctx.strokeStyle='#000'
 ctx.lineWidth=4
 ctx.strokeRect(165,75,15,15)
 ctx.strokeStyle='#fff'
 ctx.lineWidth=2
 ctx.strokeRect(165,75,15,15)
 $('#coords').textContent='Грань '+(face+1)+' · X '+x+'  Y '+y
 $('#hint').textContent='#'+point.rgba.map(v=>v.toString(16).padStart(2,'0')).join('')+' · Уточните точку в лупе'
 note.oninput()
}
canvas.onclick=e=>{
 if(!point){const x=e.offsetX/canvas.clientWidth*345,y=e.offsetY/canvas.clientHeight*165,f=Math.floor((x-7)/112);if(f>=0&&f<3&&y>=29&&y<135&&x-7-f*112<106)pick({face:f,x:clamp((x-7-f*112)*224/106),y:clamp((y-29)*224/106)});return}
 pick({...point,x:clamp(point.x+Math.floor(e.offsetX/canvas.clientWidth*23)-11),y:clamp(point.y+Math.floor(e.offsetY/canvas.clientHeight*11)-5)})
}
note.oninput=()=>add.disabled=!note.value.trim()||!point?.rgba
note.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))add.click()}
add.onclick=()=>{
 edits.push({...point,instruction:note.value.trim()})
 note.value=''
 note.oninput()
 refresh()
}
function refresh(){
 try{localStorage.setItem(key,JSON.stringify(edits))}catch{$('#status').textContent='Память недоступна. Скачайте JSON до выхода.'}
 $('#total').textContent=edits.length
 $('#save').disabled=!edits.length
 $('#list').replaceChildren()
 edits.forEach((p,i)=>{
  const row=document.createElement('div')
  const go=document.createElement('button'),del=document.createElement('button')
  go.innerHTML='<small>'+data[p.id].name+' · '+(p.face+1)+' · '+p.x+', '+p.y+'</small>'
  go.append(p.instruction)
  go.onclick=()=>{show=!!p.expression;live=p.mode!=='flat';openDie(p.id);pick(p);canvas.scrollIntoView({block:'nearest'})}
  del.textContent='×'
  del.title='Удалить правку'
  del.onclick=()=>{edits.splice(i,1);refresh()}
  row.append(go,del)
  $('#list').prepend(row)
 })
 marks()
}
$('#save').onclick=()=>{
 const json={project:'HUSTLE',version:1,source:'hustle/godot/contact_art.gd · face()',coordinates:'224x224 rendered face, origin top left, x right y down, zero-based. face index 0..5. RGBA 0..255. Preserve unrelated details.',edits:edits.map(p=>{
 const d=data[p.id]
 return {...p,die:d,value:d.faces[p.face],image:new URL(p.id+'.webp',location.href).href,imageX:p.face*size+p.x,imageY:p.y,...(d.website!==undefined?{source:'hustle-site/story.js',surface:p.expression?'duet.js face()':d.website<0?'props.js enamel':'wardrobe.js printDie',textureSize:d.website<0?null:160}:d.enamel>0?{atlas:'hustle/godot/art/style_faces.png',atlasX:d.enamel%8*size+p.x,atlasY:Math.floor(d.enamel/8)*size+p.y}:{})}
 })}
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(json,null,2)],{type:'application/json'}))
 a.download='hustle-dice-'+Date.now()+'.json'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
catalog()
openDie(id)
refresh()
