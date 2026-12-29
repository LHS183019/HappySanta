import {winter} from './fabrics'
import * as T from 'three'
import {sisterFace} from './sister-face'
import {model,neutralFit,fitSister} from './uniform'
const {sin,cos,PI}=Math
const round=new T.SphereGeometry(1,14,10),block=new T.BoxGeometry()
const paints=new Map<number,T.Material>()
function paint(color:number){
  if(!paints.has(color))paints.set(color,new T.MeshPhongMaterial({color,emissive:color,emissiveIntensity:.13,shininess:16}))
  return paints.get(color)!
}
function piece(parent:T.Object3D,color:number,x:number,y:number,z:number,w:number,h:number,d:number,geo:T.BufferGeometry=round){
  const m=new T.Mesh(geo,paint(color))
  m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m
}
const black=0x24171c,red=0xb4241b,gold=0xd9a250,white=0xffedd1,lemon=0xf5b83f
export function eggModel(){
  const root=new T.Group()
  piece(root,lemon,0,0,0,.39,.44,.35)
  piece(root,lemon,0,.24,0,.304,.349,.296)
  for(const s of [-1,1]){
    const x=.139*s
    piece(root,0x89a244,x,.32,.254,.073,.073,.043)
    piece(root,black,x,.32,.295,.038,.043,.022)
    piece(root,white,x-.014,.34,.313,.01,.01,.01)
  }
  piece(root,black,0,.23,.297,.072,.011,.014)
  return root
}

export function general(){
  const rig=model(1)
  fitSister(rig.root,neutralFit)
  const {head,body,arms}=rig
  head.clear()
  const face=sisterFace(1)
  head.add(face)
  piece(head,black,0,.102,-.035,.176,.144,.192)
  const pony=new T.Group();pony.position.set(0,.175,-.126);head.add(pony)
  piece(pony,gold,0,.035,0,.078,.065,.08)
  for(let j=-2;j<=2;j++){
    const hair=piece(pony,black,j*.036,-.095,-.172,.052,.304,.068)
    hair.rotation.x=.47+.07*j;hair.rotation.z=j*.19
  }
  for(const s of [-1,1]){
    piece(head,black,s*.144,-.051,.028,.03,.214,.095).rotation.z=s*.13
    piece(head,black,s*.071,.107,.105,.104,.054,.062).rotation.z=-s*.44
    piece(head,gold,s*.147,-.124,.069,.016,.052,.019)
  }
  // Lacquered lamellar corslet and skirt. Keep highlights along individual rows.
  const band=new T.CylinderGeometry(1,.92,1,14)
  for(let j=0;j<12;j++){
    const y=-.293+j*.071,r=j<6?.31-j*.018:.19+(j-6)*.013
    const plate=piece(body,j===5?black:j%2?0x8a1414:0x66151a,0,y,0,r,.096,r*.79,band)
    if(j!==5)plate.material=winter(0)
    piece(body,j%3===0?gold:0x3e2020,0,y-.031,0,r*.99,.012,r*.79,band)
    for(let k=-3;k<=3;k++){
      const a=k*.417
      piece(body,gold,r*.966*sin(a),y+.016,r*.78*cos(a),.008,.008,.009)
    }
  }
  piece(body,gold,0,.072,.176,.06,.06,.024)
  piece(body,red,0,.072,.198,.036,.036,.01)
  const cape=piece(body,0x86111b,0,.019,-.253,.57,1.12,.074,block)
  cape.material=winter(3)
  cape.rotation.x=.23
  for(const {shoulder,elbow,s} of arms){
    for(let j=0;j<3;j++){
      piece(shoulder,j===1?gold:0x482326,s*.027,.021-j*.044,0,.133-j*.008,.069,.14)
    }
    piece(elbow,0x401e19,0,-.159,0,.082,.135,.08)
    piece(elbow,gold,0,-.186,0,.084,.015,.081,band)
  }
  const hand=arms[0].wrist.getObjectByName('grip')!
  hand.getObjectByName('验件槌')!.visible=false
  const sword=new T.Group()
  hand.add(sword)
  piece(sword,black,0,0,0,.02,.18,.02)
  piece(sword,gold,0,-.112,0,.37,.052,.059,block)
  piece(sword,0xc2ced7,0,-.674,0,.104,1.08,.038,block)
  piece(sword,0xe94e29,0,-.668,.023,.018,1.05,.006,block)
  const blade=piece(sword,0xeee3cb,0,-1.268,0,.068,.145,.032,new T.ConeGeometry(1,1,4))
  blade.rotation.z=PI
  return {...rig,pony,cape,sword}
}

// Dust and gouges in a tiled playing surface. Draw once, then mipmap.
function handPainted(kind:'floor'|'silk'|'moon'){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const c=canvas.getContext('2d')!
  let state=1784
  const rand=()=>{state=state*16807%2147483647;return state/2147483647}
  if(kind==='floor'){
    c.fillStyle='#211e23';c.fillRect(0,0,512,512)
    for(let y=0;y<512;y+=128)for(let x=-128;x<512;x+=256){
      const left=x+(y%256?0:128)
      c.fillStyle=['#524448','#574b4a','#4a4246','#423b40'][Math.floor(rand()*4)]
      c.fillRect(left+2,y+2,253,125)
      c.fillStyle='#927974';c.fillRect(left+4,y+3,248,1)
      c.strokeStyle='#2e2929a8';c.beginPath()
      const sx=left+rand()*180
      c.moveTo(sx,y)
      for(let k=1;k<=9;k++)c.lineTo(sx+rand()*19+k*3,y+k*9)
      c.stroke()
    }
  }else if(kind==='silk'){
    c.fillStyle='#8f1f18';c.fillRect(0,0,512,512)
    c.strokeStyle=c.fillStyle='#e7ac5a'
    c.lineWidth=9;c.strokeRect(14,14,484,484)
    c.beginPath();c.arc(256,248,168,0,2*PI);c.stroke()
    c.font='bold 264px KaiTi,serif';c.textAlign='center';c.fillText('周',256,339)
    for(let i=0;i<512;i++){c.fillStyle='rgba(23,9,5,'+(.12+.12*sin(i*.078))+')';c.fillRect(i,0,1,512)}
  }else{
    c.fillStyle='#ffb079';c.fillRect(0,0,512,512)
    for(let i=0;i<210;i++){
      c.fillStyle='#9930251c';c.beginPath();c.arc(rand()*512,rand()*512,4+rand()*24,0,2*PI);c.fill()
    }
  }
  for(let i=0;i<32000;i++){
    c.fillStyle=i%3?'#14080b2a':'#ffd2a424'
    c.fillRect(rand()*512,rand()*512,rand()*5,.3+rand()*2.5)
  }
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  if(kind==='floor'){
    texture.wrapS=texture.wrapT=T.RepeatWrapping
    texture.repeat.set(6,6)
  }
  return texture
}

export function arena(){
  const scene=new T.Scene(),mist=new T.FogExp2(0x32141a,.042)
  scene.background=new T.Color(0x281117);scene.fog=mist
  scene.add(new T.HemisphereLight(0xffcead,0x92628c,1.25))
  const rim=new T.DirectionalLight(0xff9453,2.65)
  rim.position.set(-6,9,-6);scene.add(rim)
  const faceLight=new T.DirectionalLight(0xc5daf4,1.75)
  faceLight.position.set(5,8,7);scene.add(faceLight)
  const moon=piece(scene,red,0,11,-28,5,5,1)
  moon.material=new T.MeshBasicMaterial({map:handPainted('moon'),fog:false})
  const floor=new T.Mesh(new T.CircleGeometry(16.6,84),new T.MeshPhongMaterial({map:handPainted('floor'),specular:0x47332c,shininess:18}))
  floor.rotation.x=-PI/2;scene.add(floor)
  const silk=new T.MeshLambertMaterial({map:handPainted('silk'),emissive:0x250907})
  const ring=(radius:number,width:number,color:number)=>{
    const m=new T.Mesh(new T.RingGeometry(radius-width,radius,80),new T.MeshBasicMaterial({color,side:T.DoubleSide}))
    m.rotation.x=-PI/2;m.position.y=.006;scene.add(m)
  }
  for(const r of [3,7,10.85,11])ring(r,.032,0x975943)
  const passage=new T.Group()
  scene.add(passage)
  const path=piece(passage,0x655967,0,-.215,21,5.6,.42,14,block)
  const paving=floor.material.map!.clone()
  paving.repeat.set(1,2.5)
  path.material=new T.MeshPhongMaterial({map:paving})
  for(const s of [-1,1]){
    for(let j=0;j<7;j++){
      const z=15.7+2*j
      piece(passage,black,2.69*s,.39,z,.21,.89,.21,block)
      if(j%2===0)piece(passage,red,2.69*s,1,z,.19,.27,.19).material=new T.MeshBasicMaterial({color:0xff7238})
    }
    piece(passage,black,s*2.69,.58,21.7,.14,.16,12.3,block)
    piece(passage,red,s*2.6,2.35,15,.46,4.7,.46,block)
    piece(passage,gold,s*2.6,4.02,15,.53,.19,.53,block)
    const lamp=new T.PointLight(0xff6021,6,5)
    lamp.position.set(s*2,2.1,15);passage.add(lamp)
    piece(passage,red,s*1.96,2.45,15,.23,.39,.23).material=new T.MeshBasicMaterial({color:0xff6937})
    piece(passage,black,s*1.96,3.5,15,.03,1.64,.03,block)
    for(let j=0;j<9;j++)piece(passage,0x37202a,s*(6+sin(j)),0,16+2*j,3,3+sin(j*6),3,new T.ConeGeometry(1,1,6))
  }
  piece(passage,black,0,4.64,15,7.4,.55,1.4,block)
  piece(passage,gold,0,4.34,15,6.8,.09,1,block)
  // One broken runner and a tipped box matching the escape sled.
  const wreck=new T.Group()
  wreck.position.set(1.78,.64,24.55);wreck.rotation.set(.12,-.33,1.22)
  passage.add(wreck)
  piece(wreck,red,0,0,0,1.28,.29,2.12,block)
  piece(wreck,red,-.48,.36,0,.17,.65,2.12,block)
  piece(wreck,gold,-.48,.71,0,.19,.05,2.12,block)
  piece(wreck,gold,-.38,-.32,0,.09,.08,2.86,block)
  for(const s of [-1,1])piece(wreck,gold,-.38,-.2,.63*s,.09,.26,.09,block)
  piece(passage,gold,-1.77,.059,23.75,.097,.1,2.24,block).rotation.y=.58
  for(let j=0;j<8;j++)piece(passage,j%2?red:gold,sin(2*j)*2,.041,25.7+.71*cos(j),.39,.081,.17,block).rotation.y=j
  const flags:T.Mesh[]=[]
  for(let i=0;i<42;i++){
    const a=i*PI/21,x=sin(a),z=cos(a),r=15.6+Math.sin(i*6.1)*1.1
    const post=new T.Group();scene.add(post);post.position.set(x*r,0,z*r);post.rotation.y=a
    const h=4+1.2*sin(31*i)
    piece(post,black,0,h*.5,0,.065,h,.065,block)
    piece(post,gold,0,h,0,.11,.26,.11,new T.ConeGeometry(1,1,5))
    const flag=piece(post,i%3?0x89161b:0x170f17,.57,h-.88,0,1.16,1.56,.035,block)
    if(i%3){flag.material=silk;flag.rotation.y=PI}
    flags.push(flag)
    piece(post,0x25191e,0,.26,0,2.34,.54,.64,block)
    if(i%2)piece(post,red,0,1.32,0,.25,.44,.25).material=new T.MeshBasicMaterial({color:0xff5734})
    piece(post,0x1a171c,0,0,9,6,5+4*Math.abs(sin(8*i)),4,new T.ConeGeometry(1,1,7))
  }
  const motes=new T.BufferGeometry()
  motes.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:1080},(_,i)=>sin(i*987.2)*(i%3===1?9:16)),3))
  const sparks=new T.Points(motes,new T.PointsMaterial({size:.046,color:0xffb679}));scene.add(sparks)
  return {scene,passage,clearView(eye:T.Vector3){
    mist.density=passage.visible?.023:.042
    // The camera can retreat beyond the arena fence. Hide only posts
    // in front of it, including their lamps, flags and bases.
    for(const flag of flags){
      const post=flag.parent!
      post.visible=!(passage.visible&&post.position.z>14&&Math.abs(post.position.x)<3.6)&&Math.hypot(eye.x-post.position.x,eye.z-post.position.z)>6.9
    }
  },wind(t:number){
    sparks.rotation.y=t*.16;sparks.position.y=1+sin(t*1.81)
    flags.forEach((f,i)=>{f.rotation.y=PI+.18*sin(i*4+t*4);f.rotation.x=.18*sin(i+t*5)})
  }}
}
