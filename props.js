/* HUSTLE • Props for the stage. Positions are specified in screen pixels,
   depth in camera distances. All materials are lit in view space. */
function makeStage(canvas) {
  const T = THREE;
  const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'high-performance'});
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(17,1,1,30000);
  let w,h,f;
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
    uniform float red, glow, faceInk;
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
    void main(){
      vec3 n=normalize(viewN), v=normalize(eye), nl=abs(localN);
      vec2 p; float side;
      if(nl.z>=nl.x && nl.z>=nl.y){p=localPos.xy;side=localN.z>0.?4.:3.;}
      else if(nl.x>nl.y){p=localPos.yz;side=localN.x>0.?1.:6.;}
      else {p=localPos.xz;side=localN.y>0.?5.:2.;}
      float d=pointDistance(p,side);
      float aa=max(fwidth(d),.001)*.65;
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
      color=mix(color,vec3(1.,.79,.15),glow*.52*(1.-dotMask));
      gl_FragColor=vec4(color,1.);
    }`;

  const gilt = header + `

    void main(){
      vec3 n=normalize(viewN);
      vec2 p=localPos.xy;
      float radius=length(p);
      float front=abs(localN.z);
      vec3 r=reflect(-normalize(eye),n);
      float sweep=dot(r,vec3(.68,-.46,.0));
      float u=p.x-.48*p.y + .32*sweep;
      float glint=band(-.16,.009,u)+band(.04,.06,u);
      float hot=clamp(.65+.45*dot(n,light)+.19*localPos.y,0.,1.);
      vec3 gold=mix(vec3(.58,.235,.034),vec3(1.,.66,.08),hot);
      gold+=vec3(.20,.15,.07)*p.y;
      gold=mix(gold,vec3(1.,.94,.7),glint*.79);
      float ridge=band(.365,.391,radius)+band(.468,.477,radius)*.5;
      gold=mix(gold,vec3(.21,.086,.04),ridge);
      gold+=vec3(.1,.14,.08)*band(.395,.466,radius);
      if(radius<.35){
        // Recessed four-point star and a fine stamped line on both faces.
        vec2 q=abs(p);
        float star=sqrt(q.x/.191)+sqrt(q.y/.279);
        float lip=band(.91,1.05,star);
        gold=mix(gold,vec3(.67,.295,.052),.86*lip);
        gold+=vec3(.11,.12,.19)*band(0.,.9,star);
        gold-=vec3(.059,.16,.03)*band(.304,.324,radius);
        gold+=vec3(.14,.16,.22)*band(.326,.345,radius);
      }
      float angle=atan(n.y,n.x);
      float refl=.49+.46*cos(9.*angle+1.3);
      vec3 edge=mix(vec3(.56,.211,.024),vec3(.96,.53,.056),refl);
      edge+=vec3(.20,.199,.084)*step(.81,refl);
      edge*=.83+.24*dot(n,light);
      if(radius>.485) edge-=.14*band(.68,.75,fract(atan(p.y,p.x)*16.));
      vec3 c=mix(edge,gold,smoothstep(.35,.8,front));
      c+=vec3(.4,.37,.31)*band(.66,.97,front)*max(.06,dot(n,light));
      gl_FragColor=vec4(c,1.);
    }`;

  const dieShape = new T.RoundedBoxGeometry(1,1,1,4,.162);
  const profile=[[0,-.071],[.345,-.071],[.368,-.058],[.38,-.064],[.396,-.085],[.466,-.085],[.49,-.078],[.5,-.06],[.5,.06],[.49,.078],[.466,.085],[.396,.085],[.38,.064],[.368,.058],[.345,.071],[0,.071]];
  const tokenShape=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),68);
  tokenShape.rotateX(Math.PI/2);
  const outline=new T.MeshBasicMaterial({side:T.BackSide,color:0x1b111b});
  function prop(coin) {
    const group=new T.Group();
    const material = new T.ShaderMaterial({
      vertexShader:vertex, fragmentShader:coin?gilt:enamel,
      uniforms:coin?{}:{red:{value:0},glow:{value:0},faceInk:{value:0}}
    });
    const body=new T.Mesh(coin?tokenShape:dieShape,material);
    const ink=new T.Mesh(body.geometry,outline);
    ink.scale.setScalar(coin?1.048:1.064);
    if(coin)ink.scale.z=1.22;
    body.add(ink);
    group.add(body);
    scene.add(group);
    return {group,body,ink,u:material.uniforms};
  }
  const bones=Array.from({length:8},()=>prop(false));
  const coins=Array.from({length:16},()=>prop(true));

  function place(item,x,y,size,rx,ry,rz,z=0){
    if(size<2||x< -size||x>w+size||y< -size||y>h+size)return;
    const {group,body}=item;
    group.visible=true;
    group.position.set((x-w/2)*(1-z),(h/2-y)*(1-z),f*z);
    group.lookAt(camera.position);
    group.scale.setScalar(size*(1-z));
    body.rotation.set(rx,ry,rz,'ZXY');
  }
  function size(width,height){
    w=width;h=height;
    f=.5*h/Math.tan(camera.fov*Math.PI/360);
    camera.aspect=w/h;
    camera.position.set(0,0,f);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.75,Math.sqrt(2.15e6/(w*h))));
    renderer.setSize(w,h,false);
  }
  return {
    bones,coins,place,size,
    ...makeLights(T,scene,renderer),
    begin(){for(const item of scene.children)item.visible=false},
    paint(){renderer.render(scene,camera)}
  };
}
