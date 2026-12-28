import * as T from 'three'
import {model} from './uniform'
import {pages} from './setting'

// Width, height and spine/stock thickness in metres.
const sizes=[
  [.367,.235,.003],[.72,.55,.055],[.64,.81,.004],
  [.51,.356,.036],[.56,.79,.005],[.346,.462,.061]
]
const ink='#30271e',red='#912b1e',blue='#253961',paper='#e6d4a8'
const hand='KaiTi,STKaiti,cursive',serif='SimSun,serif'
const tau=2*Math.PI
function artwork(id:number,back:boolean){
  const [w,h]=sizes[id],page=pages[id]
  const canvas=document.createElement('canvas')
  canvas.width=900;canvas.height=Math.round(900*h/w)
  const c=canvas.getContext('2d')!,H=canvas.height
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  let seed=id+31
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  function box(x:number,y:number,w:number,h:number,color:string){
    c.fillStyle=color;c.fillRect(x,y,w,h)
  }
  function oval(x:number,y:number,w:number,h:number,color:string){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill()
  }
  function line(color:string,width:number,...p:number[]){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath()
    for(let j=0;j<p.length;j+=2)c.lineTo(p[j],p[j+1])
    c.stroke()
  }
  function label(str:string,x:number,y:number,size:number,color=ink,font=serif,width=820){
    c.fillStyle=color;c.font=size+'px '+font;c.textAlign='center';c.fillText(str,x,y,width)
  }
  function pen(str:string,x:number,y:number,size:number,color=blue){
    for(const ch of str){
      c.save();c.translate(x,y+random()*6)
      c.transform(1,0,-.17,1,0,0);c.rotate(random()*.14-.07)
      label(ch,0,0,size,color,hand)
      c.restore();x+=size*(ch.charCodeAt(0)<128?.54:.97)
    }
  }
  function wrap(body:string,count:number){
    return body.split('\n').flatMap(t=>t.match(new RegExp('.{1,'+count+'}','gu'))||[''])
  }
  function worker(x:number,y:number,s:number){
    c.save();c.translate(x,y);c.scale(s,s)
    for(const k of [-1,1]){
      oval(k*62,124,23,64,ink);oval(k*62,112,15,62,'#cc862a')
      oval(k*76,182,33,12,ink)
      oval(k*116,21,28,61,ink);oval(k*116,21,19,53,'#da9c35')
    }
    for(const [r,t] of [[1,ink],[.94,'#e4aa40']] as const){
      oval(0,0,122*r,132*r,t);oval(0,-123,68*r,80*r,t)
    }
    oval(0,19,84,90,'#ffefbd')
    for(const k of [-1,1])oval(k*32,-147,8,10,ink)
    line(ink,4,-17,-119,0,-115,17,-119)
    c.restore()
  }
  box(0,0,900,H,id===5?'#efbb42':id===1&&back?'#91643b':id===3&&back?'#45352b':paper)
  const rows=page.text.split('\n')
  if(back){
    if(id===1){
      box(174,123,552,H-246,'#e9dabc')
      pen('一家人',362,257,69,ink)
      pen('一九八八年　冬',283,383,51,ink)
    }else if(id===3||id===5){
      box(821,0,12,H,'#29182270')
      label(id===3?'夜 班 记 事':'劳 动 与 生 活 丛 书',450,H-115,39,id===3?paper:blue)
      if(id===5){box(150,161,600,4,blue);label(page.title,450,124,39,blue)}
    }else{
      c.globalAlpha=.23
      for(let y=86;y<H-25;y+=64)box(0,y,900,2,ink)
      if(id===0)oval(160,474,154,53,red)
      c.globalAlpha=1
      if(id===4)label('工务科存根　／　7800',450,H-90,36,red)
    }
  }else if(id===0){
    for(let y=78;y<H;y+=76)box(0,y,900,2,'#828f8e')
    box(78,0,3,H,'#ac6859')
    for(let j=0;j<3;j++)oval(37,85+j*205,16,16,'#5a4633')
    wrap(page.text,10).forEach((row,j)=>pen(row,133,144+76*j,59,ink))
    for(let j=0;j<220;j++){
      const a=tau*random(),r=random()**2
      oval(518+Math.cos(a)*r*255,356+Math.sin(a)*r*81,4+random()*38,3+random()*21,'#630d0abc')
    }
    oval(517,357,157,29,'#59100bfd')
    for(let j=0;j<5;j++)oval(380+j*48,432,3+random()*10,random()*134,'#651308bc')
  }else if(id===1){
    box(25,25,850,H-167,'#352529')
    const names=page.text.trim().split(/\s+|、/u)
    names.forEach((name,j)=>pen(name,135+j*288,H-64,57,ink))
    if(!page.image)family(c,map,H)
  }else if(id===2){
    label('港 口 晚 報',450,123,103,ink,hand)
    box(38,150,824,6,ink);box(38,160,824,2,ink)
    label('星期三　　'+page.date+'　　社会新闻　　第 03 版',450,202,27)
    box(38,224,824,2,ink)
    label(rows[0],450,301,56)
    box(49,338,802,388,'#947e5e')
    for(let j=0;j<6;j++){
      const x=60+j*83
      box(x,521,81,172,'#494237')
      line('#494237',13,x,520,x+41,482,x+78,520)
      for(let k=0;k<6;k++)box(x+9+23*(k%3),547+58*Math.floor(k/3),15,29,paper)
    }
    box(172,384,36,153,ink);box(162,371,56,17,ink)
    for(let j=0;j<6;j++)oval(190+j*37,362+j*6,24+j*5,13+j,ink)
    c.filter='grayscale(1) sepia(.9)';worker(663,543,.85);c.filter='none'
    for(let j=0;j<380;j++)box(49,338+j,802,.7,'#f8d8965e')
    line(red,23,515,390,827,700);line(red,18,795,355,544,665,498,710)
    const story=rows.slice(1,-1).join('')+' 新厂沿用码头原有的货栈，第一批木马和布偶已经装箱。厂门口，司机和工人们排在一起，等着拍开工合照。'
    wrap(story,11).slice(0,10).forEach((r,j)=>label(r,240+413*Math.floor(j/5),795+(j%5)*45,32))
    box(443,761,2,223,ink)
    c.save();c.translate(112,H-80);c.rotate(-.047);pen(rows.at(-1)!,0,0,67,red);c.restore()
  }else if(id===3){
    for(let j=0;j<2;j++){
      const l=j*450
      for(let k=0;k<8;k++)box(l+32,150+60*k,385,2,'#958b76')
      label(j?'夜班':'十二月　／　24',l+219,91,38,red,serif,392)
      wrap(page.text.split('\n\n')[j]||'',9).forEach((r,k)=>pen(r,l+55,195+60*k,39))
    }
    const shade=c.createLinearGradient(399,0,501,0)
    shade.addColorStop(0,'#47312100');shade.addColorStop(.5,'#473121af');shade.addColorStop(1,'#47312100')
    c.fillStyle=shade;c.fillRect(399,0,102,H)
    box(448,0,4,H,ink)
    pen(page.date,500,H-49,29)
  }else if(id===4){
    for(let k=0;k<12;k++)oval(54+k*72,35,13,13,'#685943')
    label('工 厂 设 备 检 修 单',450,155,64)
    label('分拣车间　／　1998 年 12 月',318,235,35)
    label('№ 7800',731,238,49,red,'Georgia')
    for(const x of [46,854])box(x,285,3,758,ink)
    for(let k=0;k<5;k++)box(46,285+k*189,810,3,ink)
    rows.forEach((r,j)=>{label(r.slice(0,5),159,355+189*j,45,blue,hand)
      label(r.slice(5),449,422+189*j,40,blue,hand,752)})
    c.save();c.translate(650,1125);c.rotate(-.16)
    c.strokeStyle=red;c.lineWidth=6;c.strokeRect(-164,-52,328,84)
    label(page.title,0,10,48,red);c.restore()
    label('维修班留存',198,1163,36)
  }else{
    box(42,0,11,H,'#694022')
    box(79,55,775,7,blue);box(79,66,775,2,blue)
    const [title,sub]=page.title.replace(/[《》]/g,'').split('：')
    label(title,472,217,95,blue,serif,761)
    label(sub||'',472,326,66,blue)
    oval(470,678,309,290,blue)
    for(let j=0;j<32;j++){
      const a=tau*j/32
      line('#b5844c',4,470,678,470+301*Math.sin(a),678+281*Math.cos(a))
    }
    worker(470,687,1.24)
    label(page.text,475,1089,41,blue)
    box(79,1142,775,5,blue)
  }
  if(back&&page.back){
    box(69,64,762,H-128,paper)
    const lines=wrap(page.back,20)
    const step=Math.min(47,(H-172)/lines.length)
    lines.forEach((r,j)=>label(r,450,(H+step)/2+(j-(lines.length-1)/2)*step,Math.min(34,step*.86),blue,hand,703))
  }
  const grain=()=>{
    const grad=c.createRadialGradient(430,H/2,193,450,H/2,Math.max(550,H*.66))
    grad.addColorStop(0,'#ca8b3200');grad.addColorStop(1,'#581d0490')
    c.fillStyle=grad;c.fillRect(0,0,900,H)
    for(let j=0;j<23000;j++)box(random()*900,random()*H,random()*4,random()*4,j%2?'#53250517':'#fff3d224')
  }
  grain()
  if(page.image&&!back){
    const photo=new Image()
    photo.onload=()=>{
      const scale=Math.min(900/photo.width,H/photo.height)
      box(0,0,900,H,paper)
      c.drawImage(photo,(900-photo.width*scale)/2,(H-photo.height*scale)/2,photo.width*scale,photo.height*scale)
      map.needsUpdate=true
    }
    photo.src=page.image
  }
  return map
}

let viewer:T.WebGLRenderer|undefined
function display(){
  return viewer??=new T.WebGLRenderer({canvas:document.querySelector<HTMLCanvasElement>('#artifact')!,alpha:true,antialias:true})
}
// Photograph the actual three rigs once their portrait and costume maps have loaded.
function family(c:CanvasRenderingContext2D,map:T.Texture,H:number){
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-.87,.87,.53,-.53,.1,6)
  camera.position.set(0,1.56,3)
  const key=new T.DirectionalLight(0xffedce,1.7)
  key.position.set(-1,3,5)
  scene.add(key,new T.HemisphereLight(0xffede2,0xc6ad8c,1.6))
  const textures=new Set<T.Texture>()
  for(let i=0;i<3;i++){
    const rig=model(i)
    rig.root.position.x=(i-1)*.546
    rig.root.rotation.y=(1-i)*.18
    rig.head.rotation.z=(i-1)*.074
    rig.root.getObjectByName('stageBeard')!.visible=false
    rig.root.traverse(m=>{if(m instanceof T.Mesh&&m.material.map)textures.add(m.material.map)})
    scene.add(rig.root)
  }
  const deadline=performance.now()+12000
  function expose(){
    if([...textures].some(m=>!m.image)&&performance.now()<deadline){requestAnimationFrame(expose);return}
    const r=display()
    r.setSize(850,H-167,false)
    r.render(scene,camera)
    c.save()
    const bg=c.createLinearGradient(0,25,0,H-142)
    bg.addColorStop(0,'#535d53');bg.addColorStop(.62,'#c1a673');bg.addColorStop(1,'#56392a')
    c.fillStyle=bg;c.fillRect(25,25,850,H-167)
    c.filter='sepia(.55) contrast(.93)';c.drawImage(r.domElement,25,25)
    c.restore()
    map.needsUpdate=true
    scene.traverse(m=>{if(m instanceof T.SkinnedMesh)m.skeleton.dispose()})
  }
  requestAnimationFrame(expose)
}
const edgeGeometry=new T.BoxGeometry()
export function artifact(id:number){
  const [w,h,d]=sizes[id],root=new T.Group()
  const front=artwork(id,false),back=artwork(id,true)
  function board(x:number,y:number,z:number,W:number,H:number,D:number,color:number){
    const m=new T.Mesh(edgeGeometry,new T.MeshLambertMaterial({color}))
    m.position.set(x,y,z);m.scale.set(W,H,D);root.add(m)
  }
  board(0,0,0,w,h,d,id===1?0x68371c:0xd2b985)
  for(const s of [-1,1]){
    const map=s===1?front:back
    const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x72614a}))
    face.position.z=s*(d/2+.00065);face.rotation.y=s===1?0:Math.PI
    root.add(face)
    if(id===1&&s===1){ // Raised moulding around both faces.
      for(const k of [-1,1]){
        board(k*w/2,0,0,.037,h+.037,.069,0x63341b)
        board(0,k*h/2,0,w,.037,.069,0x63341b)
        board(k*(w/2-.019),0,.034,.005,h,.004,0xbc8949)
        board(0,k*(h/2-.019),.034,w,.005,.004,0xbc8949)
      }
    }
    if(id===3||id===5)board(0,0,s*d/2,w+.008,h+.008,.0006,id===3?0x4a2a20:0x875522)
  }
  if(id===1){
    board(0,h*.35,-.035,.103,.032,.015,0x443728)
    board(0,h*.37,-.035,.044,.033,.012,0xa38143)
    for(const s of [-1,1])board(s*.23,0,-.032,.048,.018,.01,0x33261c)
  }
  if(id===3||id===5){
    board(id===3?0:-w/2,0,0,.013,h+.007,d+.003,0x78432a)
    for(let j=1;j<8;j++)board(w/2,0,d*(j/8-.5),.0008,h,.0008,0x998367)
  }
  return root
}
export function inspection(){
  const scene=new T.Scene(),eye=new T.PerspectiveCamera(33,1,.01,10)
  const sun=new T.DirectionalLight(0xfff4da,1.14)
  sun.position.set(-2,3,4)
  scene.add(sun,new T.HemisphereLight(0xfff8ee,0xfbdacf,1.44))
  let current:T.Group|undefined,yaw=0,pitch=0,zoom=1,id=0,dirty=false
  function draw(){
    if(!current)return
    const r=display(),target=r.domElement
    const ratio=Math.min(2,window.devicePixelRatio)
    const width=target.clientWidth,height=target.clientHeight
    if(!width||!height)return
    const W=Math.round(width*ratio),H=Math.round(height*ratio)
    if(W!==target.width||H!==target.height)r.setSize(W,H,false)
    else if(!dirty&&!pages[id].image)return
    eye.aspect=W/H
    const [w,h]=sizes[id]
    eye.position.z=2.1*Math.max(w/eye.aspect,h)/zoom
    eye.updateProjectionMatrix()
    current.rotation.set(pitch,yaw,0,'XYZ')
    r.render(scene,eye)
    dirty=false
  }
  function open(source:T.Group,index:number){
    if(current)current.removeFromParent()
    current=source.clone()
    current.position.set(0,0,0)
    id=index;yaw=pitch=0;zoom=1;dirty=true
    scene.add(current)
  }
  function rotate(dx:number,dy:number){
    yaw+=dx*.011;pitch=T.MathUtils.clamp(pitch+dy*.009,-1.46,1.46);dirty=true
  }
  function scale(d:number){zoom=T.MathUtils.clamp(zoom*Math.exp(-d*.001),.68,1.95);dirty=true}
  return {open,draw,rotate,scale,reset(){yaw=pitch=0;zoom=1;dirty=true}}
}
