import * as T from 'three'
import type { Box } from './factory'

type Ink = CanvasRenderingContext2D
type Batch = { base:T.Group; geo:T.BufferGeometry; mat:T.Material; transforms:T.Matrix4[]; colors:T.Color[] }
const pi=Math.PI, sin=Math.sin, cos=Math.cos
const charcoal=0x241b1e, walnut=0x4b2926, cinnabar=0x992323, gilt=0xc5995b
const bone=0xc1bfad, stone=0x696f69, black=0x100f13
const white=0xffffff

// All paint is local and fixed at load time. No external textures or fonts.
export function createManor(scene:T.Scene, boxes:Box[]) {
  let seed=1777
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  function paint(w:number,h:number,draw:(g:Ink)=>void,grit=0) {
    const c=document.createElement('canvas')
    c.width=w;c.height=h
    const g=c.getContext('2d')!
    draw(g)
    if(grit){
      const im=g.getImageData(0,0,w,h)
      for(let i=0;i<im.data.length;i+=4){
        const v=(rand()-.5)*grit
        for(let j=0;j<3;j++) im.data[i+j]+=v
      }
      g.putImageData(im,0,0)
    }
    const map=new T.CanvasTexture(c)
    map.colorSpace=T.SRGBColorSpace
    map.magFilter=T.NearestFilter
    return map
  }
  function stroke(g:Ink,c:string,size:number,...p:number[]){
    g.lineWidth=size;g.strokeStyle=c
    g.beginPath();g.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
    g.stroke()
  }
  function disc(g:Ink,x:number,y:number,r:number,c:string){
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,pi*2);g.fill()
  }
  function stain(g:Ink,x:number,y:number,r:number,c:string){
    g.fillStyle=c;g.beginPath()
    for(let j=0;j<26;j++){
      const a=j*pi/13,d=r*(.59+.5*rand())
      g.lineTo(x+cos(a)*d,y+sin(a)*d*.82)
    }
    g.closePath();g.fill()
  }
  function gradient(g:Ink,x:number,y:number,r:number,...colors:string[]){
    const fill=g.createRadialGradient(x,y,0,x,y,r)
    colors.forEach((color,i)=>fill.addColorStop(i/(colors.length-1),color))
    return fill
  }
  function basic(map?:T.Texture) {return new T.MeshBasicMaterial({map:map||null,side:T.DoubleSide})}
  function matte(map:T.Texture){return new T.MeshLambertMaterial({map,side:T.DoubleSide})}
  const lit=basic()
  const wood=matte(paint(128,256,g=>{
    g.fillStyle='#ebdfd4';g.fillRect(0,0,128,256)
    for(let j=0;j<540;j++){
      const x=rand()*128,y=rand()*300-44
      stroke(g,rand()<.5?'#6b545526':'#33202a18',rand()*2,x,y,x+1,y+22,x-.8,y+48+rand()*56)
    }
    for(let i=0;i<105;i++) stain(g,rand()*128,rand()*256,rand()*4,'#23191446')
    g.strokeStyle='#39232642';g.lineWidth=5;g.strokeRect(0,0,128,256)
  },28))
  const plaster=matte(paint(256,256,g=>{
    g.fillStyle='#b4ad9d';g.fillRect(0,0,256,256)
    for(let i=0;i<1400;i++){
      const x=rand()*256,y=rand()*256
      stain(g,x,y,rand()*10,'#28222016')
      if(i<120) stroke(g,'#1c251f18',rand()*5,x,0,x+rand()*2,rand()*92)
    }
    for(const y of [0,256]){
      const col=g.createLinearGradient(0,y,0,y===0?80:180)
      col.addColorStop(0,'#1f2828cb');col.addColorStop(1,'#221e1f00')
      g.fillStyle=col;g.fillRect(0,0,256,256)
    }
    for(let j=0;j<7;j++){
      let x=256*rand(),y=180*rand()
      for(let i=0;i<7;i++){
        const u=x+rand()*20-10,v=y+rand()*16
        stroke(g,'#24241d93',1,x,y,u,v);x=u;y=v
      }
    }
  },40))
  const granite=matte(paint(1024,1024,g=>{
    g.fillStyle='#1b2021';g.fillRect(0,0,1024,1024)
    for(let j=0;j<40;j++)for(let i=-1;i<24;i++){
      const x=(i+.5*(j%2))*1024/24,y=j*25.6
      const col=76+Math.floor(rand()*32)
      g.fillStyle='rgb('+col+','+(col+6)+','+(col+3)+')'
      g.fillRect(x+1,y+1,41.8,24.8)
      stroke(g,'#b4c7bd68',1,x+1.5,y+24,x+1.5,y+1.5,x+41,y+1.5)
      if(rand()<.2)stroke(g,'#201a1bc0',.6,x,y+3,x+16,y+7,x+13,y+15,x+31,y+26)
    }
    for(let i=0;i<4500;i++)stain(g,rand()*1024,rand()*1024,rand()*17,'#14201d21')
    for(let j=0;j<13;j++){
      const x=rand()*1024,y=rand()*1024
      for(let i=0;i<35;i++)stain(g,x+rand()*40,y+rand()*75,rand()*8,'#350c0c7f')
    }
    for(const y of [0,1024]) {
      const col=g.createLinearGradient(0,y,0,y===0?155:869)
      col.addColorStop(0,'#050813ec');col.addColorStop(1,'#05081300')
      g.fillStyle=col;g.fillRect(0,0,1024,1024)
    }
  },38))
  const carpet=matte(paint(256,1024,g=>{
    g.fillStyle='#8f171b';g.fillRect(0,0,256,1024)
    for(const x of [9,13,242,246]){
      stroke(g,'#b1804f',2,x,0,x,1024)
      for(let i=0;i<45;i++){
        const y=i*24
        g.strokeStyle='#bb7e45';g.lineWidth=1
        g.strokeRect(x<128?16:227,y+6,12,12)
        g.strokeRect(x<128?19:230,y,6,12)
      }
    }
    for(let i=0;i<7;i++)for(let k=0;k<8;k++){
      const a=k*pi/4,x=128+cos(a)*24,y=160*i+sin(a)*24
      disc(g,x,y,13,'#a640266e')
      disc(g,x,y,8,'#6d140e83')
    }
    for(let j=0;j<90;j++)stain(g,rand()*256,rand()*1024,rand()*16,'#290e1880')
    for(let j=0;j<10;j++){
      const x=104+rand()*55,y=68*j+18
      for(let i=0;i<70;i++)stain(g,x+rand()*34,y+rand()*65,rand()*7,'#18080bc0')
    }
  },35))
  const haloMap=paint(64,64,g=>{
    g.fillStyle=gradient(g,32,32,32,'#ffffffff','#ffffff56','#ffffff14','#ffffff00')
    g.fillRect(0,0,64,64)
  })
  const shade=new T.MeshBasicMaterial({map:haloMap,color:0x060609,transparent:true,depthWrite:false})
  const glow=new T.MeshBasicMaterial({map:haloMap,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.55})
  const walls=basic(paint(256,256,g=>{
    g.fillStyle=gradient(g,140,105,165,'#64766c','#405554','#172326','#0c1215')
    g.fillRect(0,0,256,256)
    for(let j=0;j<120;j++)stain(g,rand()*256,rand()*256,rand()*20,'#13111935')
    for(const x of [0,128]) for(const y of [0,128]){
      for(let i=0;i<=4;i++){
        stroke(g,'#171419',5,x+i*32,y,x+i*32,y+128)
        stroke(g,'#171419',5,x,y+i*32,x+128,y+i*32)
      }
      g.fillStyle='#354946';g.fillRect(x+32,y+32,64,64)
      g.strokeStyle='#160f0c';g.lineWidth=6
      g.strokeRect(x+32,y+32,64,64)
      g.strokeRect(x+40,y+40,48,48)
      stroke(g,'#140f14',4,x+40,y+64,x+64,y+40,x+88,y+64,x+64,y+88,x+40,y+64)
    }
  },16))
  const lamp=basic(paint(128,128,g=>{
    const col=g.createLinearGradient(0,0,0,128)
    for(const [i,v] of ['#49050d','#b61b14','#ff4921','#ff723d','#f94419','#891410','#400411'].entries())col.addColorStop(i/6,v)
    g.fillStyle=col;g.fillRect(0,0,128,128)
    for(let j=0;j<16;j++)stroke(g,'#3c15147d',1,j*8,0,j*8,128)
    for(let j=0;j<11;j++)stroke(g,'#56150c51',1,0,j*12,128,j*12)
    for(const y of [19,23,106,109])stroke(g,'#e6b974b5',2,0,y,128,y)
  },14))
  // Papercut double-happiness emblem, drawn explicitly to avoid missing rare glyphs.
  const seal=basic(paint(512,512,g=>{
    g.fillStyle=gradient(g,256,235,266,'#ffd998','#e28b5c','#ac4636','#56171a')
    g.fillRect(0,0,512,512)
    g.strokeStyle='#4b0d13'
    for(const r of [188,194,232,239]){
      g.lineWidth=r===194?3:7;g.beginPath();g.arc(256,256,r,0,2*pi);g.stroke()
    }
    for(let i=0;i<72;i++){
      g.save();g.translate(256,256);g.rotate(i*pi/36)
      g.strokeStyle='#471718';g.lineWidth=4
      g.strokeRect(-7,201,14,20);g.strokeRect(-4,207,8,19);g.restore()
    }
    for(const x of [126,260]){
      g.fillStyle='#600a14';g.strokeStyle='#600a14';g.lineWidth=14
      g.fillRect(x,155,126,15);g.fillRect(x+55,141,16,47)
      g.fillRect(x+10,181,106,13)
      g.strokeRect(x+23,212,80,30)
      g.fillRect(x+29,246,14,27);g.fillRect(x+83,246,14,27)
      g.fillRect(x-5,267,136,15)
      g.strokeRect(x+19,302,88,42)
    }
    for(let i=0;i<800;i++)stain(g,rand()*512,rand()*512,2+rand()*3,'#431a1450')
  },24))
  scene.background=new T.Color(0x1c2c2e)
  scene.fog=new T.FogExp2(0x19282b,.064)
  scene.add(new T.HemisphereLight(0xb8d1d4,0x655666,.225))
  const moon=new T.DirectionalLight(0x98c6c5,.37)
  moon.position.set(-6,10,-4)
  scene.add(moon)
  function light(x:number,y:number,z:number,color:number,i:number,d:number) {
    const o=new T.PointLight(color,i,d,1.68)
    o.position.set(x,y,z)
    scene.add(o)
    return o
  }
  const shrineLight=light(-.95,2.1,1.5,0xff4621,4,6)
  const backlight=light(.86,1.92,-.87,0xff2c16,5,5)
  const theatre=light(24,2.6,.3,0xff351d,4,7)
  const waterlight=light(48,1.25,-1,0x6bdbd9,3.6,8)
  const bins=new Map<string,Batch>()
  function group() {const obj=new T.Group();scene.add(obj);return obj}
  const yards=[group(),group(),group()],shell=group()
  let root=yards[0]
  const shutters=[group(),group()], litPath=group(), wedding=group(), costume=group()
  const cube=new T.BoxGeometry(), quad=new T.PlaneGeometry(), post=new T.CylinderGeometry(1,1,1,8)
  const bead=new T.IcosahedronGeometry(1), lanternBody=new T.SphereGeometry(1,12,8)
  const ring=new T.TorusGeometry(1,.052,5,32)
  const mat=new T.Object3D()
  function draw(geo:T.BufferGeometry,material:T.Material,c:number,x:number,y:number,z:number,w:number,h:number,d:number,ry=0,rz=0,rx=0) {
    const key=root.id+'/'+geo.id+'/'+material.uuid
    let bucket=bins.get(key)
    if(!bucket) {bucket={base:root,geo,mat:material,transforms:[],colors:[]};bins.set(key,bucket)}
    mat.position.set(x,y,z);mat.scale.set(w,h,d)
    mat.rotation.set(rx,ry,rz,'YXZ');mat.updateMatrix()
    bucket.transforms.push(mat.matrix.clone());bucket.colors.push(new T.Color(c))
  }
  const block=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,ry=0,rz=0,m:T.Material=wood)=>
    draw(cube,m,c,x,y,z,w,h,d,ry,rz)
  const rod=(x:number,y:number,z:number,r:number,h:number,c:number,m:T.Material=wood)=>
    draw(post,m,c,x,y,z,r,h,r)
  const flat=(x:number,z:number,w:number,d:number,c:number,m:T.Material,y=.012,ry=0)=>
    draw(quad,m,c,x,y,z,w,d,1,ry,0,-pi/2)
  const dots:number[]=[],colors:number[]=[]
  function radiance(x:number,y:number,z:number,color:number){
    dots.push(x,y,z);colors.push(...new T.Color(color).toArray())
  }
  function lantern(x:number,y:number,z:number,s=1,roof=4.2){
    const r=.31*s
    rod(x,(y+roof)/2,z,.013,Math.abs(roof-y),black)
    draw(lanternBody,lamp,white,x,y,z,r,r*1.37,r)
    for(const sign of [-1,1]){
      rod(x,y+sign*r*1.27,z,r*.52,r*.29,charcoal)
      rod(x,y+sign*r*1.13,z,r*.56,r*.069,0xc9833b,lit)
    }
    for(let i=-2;i<=2;i++) rod(x+i*.023,y-r*1.93,z,r*.034,r*(.83+rand()*.63),cinnabar)
    radiance(x,y,z,0xd83d14)
    flat(x,z,3.9*s,3.1*s,0x7e210f,glow)
  }
  function candle(x:number,y:number,z:number,h:number) {
    rod(x,y+.036,z,.105,.072,gilt)
    rod(x,y+h/2,z,.044,h,0xce2419)
    draw(bead,lit,0xffcf71,x,y+h+.055,z,.037,.106,.036)
    radiance(x,y+h+.04,z,0x973606)
  }
  // A parametric surface shared by the tiles, drapery, and the curved boat hood.
  function grid(nx:number,ny:number,shape:(u:number,v:number)=>number[]){
    const xyz:number[]=[],uv:number[]=[],indices:number[]=[]
    for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++){
      const u=i/nx,v=j/ny
      xyz.push(...shape(u,v));uv.push(u,1-v)
      if(i<nx&&j<ny) {
        const a=i+j*(nx+1),b=a+nx+1
        indices.push(a,b,a+1,a+1,b,b+1)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(indices);geo.computeVertexNormals()
    return geo
  }
  const roof=grid(48,5,(u,v)=>{
    const a=2*u-1
    return [a*(.42+.08*v),.84*(1-v)**2+.46*a**6*(.1+v)+.062*cos(48*pi*u),v]
  })
  const curtain=grid(32,10,(u,v)=>[
    (u-.5)*(1-.44*sin(pi*v**1.6))+.11*sin(v*4),
    -v+Math.pow(v,12)*rand()*.134,
    sin(10*pi*u+v)*.09+cos(21*u)*.045
  ])
  const pennant=grid(9,3,(u,v)=>[
    u-.5+.12*sin(v*4),-v+(v===1?rand()*.25:0),.076*sin(6*pi*u+v)
  ])
  const swag=grid(48,6,(u,v)=>[
    u-.5,-sin(u*pi)*.82-v*(.15+.28*sin(u*pi))-.02*cos(u*24),.1*sin(v*17)+.06*sin(pi*u)
  ])
  const tiles=matte(paint(256,128,g=>{
    g.fillStyle='#455254';g.fillRect(0,0,256,128)
    for(let j=0;j<7;j++){
      stroke(g,'#191d21',3,0,j*21,256,j*21)
      stroke(g,'#697575',1,0,j*21+2,256,j*21+2)
    }
  },25))
  function eave(x:number,y:number,z:number,w:number,d:number,h:number,angle=0) {
    for(const s of [0,pi])draw(roof,tiles,white,x,y,z,w,h,d,angle+s)
    block(x,y+h*.87,z,w*.88,h*.17,.21,0x465254,angle)
    block(x,y-.125,z,w*.87,.24,d*1.56,walnut,angle)
    block(x,y-.21,z,w*.89,.046,d*1.59,gilt,angle)
    for(const s of [-1,1]){
      const X=x+s*w*.43*cos(angle), Z=z-s*w*.43*sin(angle)
      block(X,y+h*.96,Z,w*.10,h*.14,.18,0x4b5550,angle,s*.40)
      for(const sign of [-1,1]){
        const X1=X+sign*d*.83*sin(angle),Z1=Z+sign*d*.83*cos(angle)
        block(X1,y-.01,Z1,.58,.11,.16,cinnabar,angle,s*.57)
        block(X1,y-.22,Z1,.21,.15,.28,gilt,angle)
      }
    }
  }
  const plaqueCache=new Map<string,T.MeshBasicMaterial>()
  function plaque(x:number,y:number,z:number,w:number,h:number,angle:number,text:string,scroll=false){
    const key=text+scroll
    if(!plaqueCache.has(key)){
      const map=paint(scroll?96:384,scroll?576:128,g=>{
        const W=g.canvas.width,H=g.canvas.height
        g.fillStyle=scroll?'#8c221f':'#231816'
        g.fillRect(0,0,W,H)
        g.strokeStyle=scroll?'#c1784d':'#966f44'
        g.lineWidth=2
        for(let i=5;i<=9;i+=4)g.strokeRect(i,i,W-2*i,H-2*i)
        g.fillStyle=scroll?'#201718':'#e1b97a'
        g.font='bold '+(scroll?66:81)+'px KaiTi, "Songti SC", SimSun, serif'
        g.textAlign='center';g.textBaseline='middle'
        if(scroll) Array.from(text).forEach((char,i)=>g.fillText(char,48,24+(i+.5)*(H-48)/text.length,70))
        else g.fillText(text,192,68,338)
      },32)
      plaqueCache.set(key,basic(map))
    }
    draw(quad,plaqueCache.get(key)!,white,x,y,z,w,h,1,angle)
  }
  // Cracked silk folding screens carry a continuous plum branch painted over torn paper.
  const plums=matte(paint(768,512,g=>{
    g.fillStyle=gradient(g,395,230,465,'#d6c6a6','#bfa783','#534335')
    g.fillRect(0,0,768,512)
    for(let i=0;i<210;i++)stain(g,rand()*768,rand()*512,rand()*12,'#41232320')
    for(let k=0;k<15;k++){
      let x=0,y=290+rand()*200
      for(let j=0;j<4+rand()*10;j++){
        const X=x+rand()*64+16,Y=y-rand()*82+22
        stroke(g,'#352922',Math.max(1,13-j*1.4),x,y,X,Y)
        const bx=X+rand()*80,by=Y+rand()*124-98
        stroke(g,'#31221e',2,X,Y,bx,by)
        for(let i=0;i<4;i++)disc(g,bx+rand()*25,by+rand()*16,rand()*6+2,rand()<.7?'#881a20':'#5c1d1e')
        x=X;y=Y
      }
    }
    for(let j=0;j<8;j++)stain(g,rand()*768,rand()*512,6+rand()*26,'#19161a')
    g.fillStyle='#83191b';g.fillRect(718,72,23,39)
    g.strokeStyle='#b28465';g.lineWidth=2;g.strokeRect(722,77,14,28)
  },36))
  function pillar(x:number,z:number,h:number){
    rod(x,h/2,z,.145,h,0x7d2621)
    rod(x,.26,z,.23,.52,stone)
    for(const y of [.055,.42,.52,h-.48,h-.31])rod(x,y,z,.245,.073,charcoal)
    for(const y of [.68,h-.65])rod(x,y,z,.154,.041,gilt)
    block(x,h-.14,z,.56,.28,.56,walnut)
    block(x,h-.27,z,.67,.064,.67,0x99714e)
  }
  const twig=new T.CylinderGeometry(.61,1,1,4,1,true)
  function branch(x:number,y:number,z:number,len:number,a:number,b:number,n:number){
    const dx=len*sin(a)*cos(b),dy=len*cos(a),dz=-len*sin(a)*sin(b)
    draw(twig,wood,0x242125,x+dx/2,y+dy/2,z+dz/2,.006*n*n,len*1.045,.006*n*n,b,-a)
    if(n>1){
      for(const s of [-1,1])branch(x+dx,y+dy,z+dz,len*(.56+rand()*.28),a+s*(.25+rand()*.68),b+rand()*.5-.25,n-1)
    }
  }
  for(let j=0;j<3;j++){
    root=yards[j]
    const origin=24*j
    flat(origin,0,24,20,white,granite,0)
    if(j===0)flat(0,4,2.72,11.8,white,carpet,.006)
    for(const s of [-1,1]){
      const yaw=s<0?0:pi
      const Z=s*9.70
      for(let k=-1;k<=1;k++){
        const x=origin+k*8
        eave(x,4.06,Z,8.36,1.6,1.25)
        for(const side of [-1,1]){
          const X=x+side*1.99
          if(boxes.some(b=>b.kind==='door'&&Math.abs(b.x-X)<1&&Math.abs(Z-b.z)<1))continue
          block(X,2.04,Z,3.32,2.14,.12,charcoal)
          draw(quad,walls,rand()>.26?0xb6ccc5:0x774451,X,2.14,Z-s*.075,3.1,1.76,1,yaw)
          block(X,1.12,Z,3.45,.17,.36,walnut)
          block(X,3.13,Z,3.59,.14,.23,walnut)
          for(const i of [-1,0,1]) block(X+i*1.56,2.12,Z-s*.106,.095,1.93,.12,walnut)
        }
        for(const dx of [-3.96,0,3.96])pillar(x+dx,Z,3.89)
        if(k!==0 || j===1)lantern(x,2.98,s*8.73,.82,3.94)
        for(let i=-3;i<=3;i++){
          const X=x+i*.99
          block(X,3.67,Z-s*.56,.17,.17,1.28,walnut)
          if(rand()<.58)draw(pennant,wood,bone,X,3.69,Z-s*.91,.29,.48+rand()*.81,.36,yaw)
        }
      }
      for(const side of [-1,1]){
        const x=origin+side*11.67
        eave(x,4.06,s*6,8.5,1.19,1,pi/2)
        pillar(x,s*5.95,3.87)
        for(const z of [s*4.1,s*7.9]){
          draw(quad,walls,0x849a99,x-side*.075,2.19,z,2.87,1.82,1,-side*pi/2)
          block(x,1.21,z,.31,.15,3.18,walnut)
        }
      }
      branch(origin+s*6,1,-11.6,3.15,-s*.2,.14,6)
      branch(origin+s*5,1,11.6,3.1,s*.25,.27,6)
      for(let i=0;i<23;i++){
        const x=origin+rand()*19-9.5,z=rand()*17-8.5
        for(let p=0;p<4;p++)flat(x+rand()*.65,z+rand()*.5,.09,.15,rand()>.22?0x9a6c4d:0x75141c,wood,.018,rand()*pi)
      }
    }
    for(let i=-7;i<=7;i++){
      const u=i/7
      const y=4.79-(1-u*u)*1.21
      block(origin+u*9,y,5.3,1.42,.026,.025,charcoal,0,.26*u)
      if(Math.abs(i)>=2)draw(pennant,wood,i%4?bone:0x9e1f1a,origin+u*9,y,5.3,.33,.55+rand()*.95,.55,.14)
    }
  }
  // Roof silhouettes and moonlight remain visible above the courtyard walls.
  const sky=basic(paint(1024,512,g=>{
    const cloud=g.createLinearGradient(0,0,0,512)
    cloud.addColorStop(0,'#000609');cloud.addColorStop(.38,'#132327');cloud.addColorStop(.5,'#4d6260');cloud.addColorStop(1,'#0d1619')
    g.fillStyle=cloud;g.fillRect(0,0,1024,512)
    for(let j=0;j<670;j++)stain(g,rand()*1024,165+rand()*125,rand()*20,'#0a0e1516')
  },8))
  sky.fog=false
  const dome=new T.Mesh(new T.SphereGeometry(94,32,16),sky)
  dome.position.set(24,0,0)
  // The engine's far plane is 65 m. Recenter the skydome at render time.
  dome.scale.setScalar(.59)
  dome.frustumCulled=false
  dome.onBeforeRender=(_r,_s,camera)=>{dome.position.copy(camera.position);dome.updateMatrixWorld()}
  dome.renderOrder=-99
  scene.add(dome)
  const lunar=basic(paint(256,256,g=>{
    g.fillStyle=gradient(g,128,128,128,'#cfdfd4','#778f91a1','#9ad1d90f','#9ad1d900')
    g.fillRect(0,0,256,256);disc(g,128,128,28,'#d3dfd4')
    for(let i=0;i<30;i++)stain(g,112+rand()*32,112+rand()*32,rand()*8,'#71655719')
  }))
  lunar.fog=false;lunar.transparent=true;lunar.depthWrite=false
  const moonDisc=new T.Mesh(new T.PlaneGeometry(14,14),lunar)
  moonDisc.position.set(-8,13,-32)
  scene.add(moonDisc)
  function sedan(x:number,z:number) {
    const front=z+1.04
    block(x,.18,z,3.4,.36,2.54,0x4b3933)
    block(x,.44,z,2.98,.2,2.15,cinnabar)
    block(x,.55,z,3.03,.036,2.19,gilt)
    block(x,1.88,z,2.39,2.75,1.54,0x7f1117)
    eave(x,3.73,z,4.74,1.52,1.02)
    rod(x,4.74,z,.085,.38,gilt)
    draw(bead,wood,gilt,x,4.97,z,.19,.24,.19)
    for(const s of [-1,1]){
      block(x+s*.86,.65,z,.123,.123,2.52,0x511411)
      for(const t of [-1,1]){
        const X=x+s*1.33,Z=z+t*.91
        pillar(X,Z,3.56)
        rod(X,1.86,Z,.154,1.85,0xa41918)
        lantern(x+1.87*s,2.78,z+t*1.13,.95,3.67)
      }
      draw(quad,walls,0xf18c53,x+s*1.204,2.07,z,1.27,1.38,1,s*pi/2)
      block(x+s*1.207,2.87,z,.081,.073,1.33,gilt)
      block(x+s*1.207,1.28,z,.081,.073,1.33,gilt)
      const angle=s>0?0:pi,F=z+s*.85
      draw(quad,walls,0xe69882,x,1.94,F,2.32,2.62,1,angle)
      draw(post,wood,black,x,2.43,F+s*.078,.972,.18,.972,0,0,pi/2)
      for(const r of [.937,.86])draw(ring,wood,gilt,x,2.43,F+s*.192,r,r,r)
      draw(new T.CircleGeometry(.889,48),seal,white,x,2.43,F+s*.20,1,1,1,angle)
      draw(swag,wood,cinnabar,x,3.51,z+s*1.23,3.01,.34,.8,angle)
      for(const t of [-1,1]){
        draw(curtain,wood,t>0?0xbe2220:0x991a1a,x+t*1.22,3.49,z+s*1.17,.64,2.71,1.04,angle)
        block(x+t*1.22,1.91,z+s*1.16,.47,.106,.24,gilt)
        draw(bead,wood,0xd02824,x+t*1.35,3.43,z+s*1.28,.27,.22,.22)
      }
    }
    for(const s of [-1,1]){
      for(let i=0;i<4;i++)candle(x+s*(.28+i*.19),.54,front,.18+i*.06)
      for(let i=0;i<3;i++)candle(x+s*(1.10+i*.21),.36,front,.15+rand()*.29)
    }
    root=wedding
    for(const s of [-1,1]) {
      draw(ring,lit,0xff8c34,x,2.43,z+s*1.08,.975,.975,.73)
      flat(x+s*1.5,z,4.5,5.7,0xe74317,glow)
    }
  }
  function stagehouse(x:number,z:number){
    block(x,.36,z,4,.72,5,walnut)
    block(x,.72,z,4.11,.11,5.07,gilt)
    block(x,.8,z,4.09,.12,5.07,walnut)
    block(x,2.47,z,2.11,3.28,4.86,charcoal)
    eave(x,4.68,z,6.6,2.72,1.88,pi/2)
    for(const s of [-1,1]){
      const yaw=s*pi/2
      const face=x+s*1.85
      plaque(x+s*2.18,4.03,z,2.33,.74,yaw,'旧 戏 台')
      draw(swag,wood,0xc02123,face,4.33,z,4.88,1.17,1.18,yaw)
      for(const t of [-1,1]){
        pillar(face,z+t*2.33,4.43)
        draw(curtain,wood,cinnabar,face,4.24,z+1.58*t,1.41,3.63,1.86,yaw)
        draw(curtain,wood,bone,face-s*.35,4.24,z+1.22*t,1.33,3.64,1.86,yaw)
        lantern(face+s*.27,3.22,z+2.59*t,.87,4.45)
        candle(face,.87,z+t*.9,.46)
        draw(quad,plums,0xb2785e,x,2.33,z+t*2.456,3.62,2.87,1,t>0?0:pi)
      }
      plaque(x+2.04*s,2.11,z+2.32,.32,2.12,yaw,'台上人唱断魂',true)
      plaque(x+2.04*s,2.11,z-2.32,.32,2.12,yaw,'台下客莫回头',true)
    }
    root=costume
    for(const s of [-1,1])for(let i=-4;i<=4;i++)
      draw(bead,lit,0xff9158,x+s*2,.91,z+i*.46,.07,.07,.07)
  }
  const hull=grid(16,5,(u,v)=>[(u-.5)*(1-.17*v),.28*(2*u-1)**4-v*.45,.19*(1-v)**2+.29-.9*(u-.5)**2])
  const hood=grid(16,14,(u,v)=>[u-.5,sin(pi*v),.5*cos(pi*v)])
  const hoop=grid(1,16,(u,v)=>[u-.5,sin(pi*v),.5*cos(pi*v)])
  const line=grid(16,1,(u,v)=>[(u-.5),.28*(2*u-1)**4-v*.052,.48-.9*(u-.5)**2])
  const gateWheel=group()
  function boat(x:number,z:number,w:number,d:number){
    for(const angle of [0,pi]){
      draw(hull,wood,0x624438,x,.65,z,w,1,d,angle)
      draw(line,wood,gilt,x,.67,z,w,1,d*1.01,angle)
      draw(line,wood,walnut,x,.60,z,w,1,d*1.01,angle)
    }
    block(x,.34,z,w*.9,.22,d*.53,0x513231)
    for(const s of [-1,1])block(x+s*w*.44,.56,z,.20,.37,d*.51,walnut)
    for(let j=-4;j<=4;j++)block(x+j*.291,.47,z,.27,.055,1.03,0x724630)
    draw(hood,wood,0x292e34,x+.21,.56,z,1.54,1.12,1.51)
    for(let i=0;i<5;i++)draw(hoop,wood,0x927558,x-.57+i*.39,.56,z,.058,1.14,1.54)
    rod(x-.99,1.08,z-.36,.032,1.25,gilt)
    block(x-.99,1.69,z-.065,.062,.07,.64,walnut)
    lantern(x-.99,1.35,z+.11,.47,1.68)
    root=litPath
    for(const s of [-1,1]){
      flat(x,z+1.06*s,3.8,1.8,0xf48237,glow)
      for(let i=0;i<8;i++){
        const X=41+i*2,Z=s*(5.93+.3*sin(i))
        flat(X,Z,.81,.81,0xff8523,glow)
        flat(X,Z,.16,.106,0xffc57c,lit,.027,pi/4)
      }
    }
  }
  const waterMat=basic(paint(256,256,g=>{
    g.fillStyle='#112024';g.fillRect(0,0,256,256)
    for(let j=0;j<630;j++){
      const x=rand()*256,y=rand()*256
      stroke(g,'#63978623',rand()*2,x,y,x+rand()*23,y+rand()*1.3)
    }
  },12))
  waterMat.map!.wrapS=T.RepeatWrapping
  for(const {kind,x,z,w,d} of boxes){
    if(kind==='scenery'||kind==='door'||kind==='opened')continue
    const zone=Math.max(0,Math.min(2,Math.round(x/24)))
    root=yards[zone]
    if(kind==='wall'){
      root=shell
      block(x,1.97,z,w,3.94,d,white,0,0,plaster)
      block(x,.36,z,w+.084,.72,d+.084,stone)
      block(x,.75,z,w+.148,.121,d+.148,charcoal)
      block(x,3.52,z,w+.124,.184,d+.124,walnut)
      continue
    }
    if(kind==='gate'){
      root=shell
      const gate=x<24?0:1
      eave(x,4.16,z,5.2,1.21,1.54,pi/2)
      block(x,3.51,z,.58,1.07,d+.35,walnut)
      for(const s of [-1,1]){
        pillar(x,z+s*1.99,4.06)
        plaque(x+s*.32,3.53,z,2.25,.69,s*pi/2,s<0?(gate?'沉 灯 渡':'旧 戏 台'):(gate?'旧 戏 台':'花 轿 堂'))
        for(const t of [-1,1])lantern(x+s*.78,2.76,z+t*1.65,.78,4.02)
      }
      root=shutters[gate]
      for(const s of [-1,1]){
        block(x,1.56,z+s*.99,.29,3.12,1.94,0x8e1e1b)
        for(let i=-2;i<=2;i++)block(x,1.56,z+s*.99+i*.38,.308,3.11,.023,walnut)
        for(const y of [.26,1.31,2.66]){
          block(x,y,z+s*.99,.333,.153,1.92,charcoal)
          for(let j=1;j<=5;j++)draw(bead,wood,gilt,x,y,z+s*j*.33,.207,.067,.067)
        }
        for(const sign of [-1,1])draw(ring,wood,gilt,x+sign*.21,1.47,z+.33*s,.182,.182,.182,pi/2)
      }
      continue
    }
    flat(x,z,w*2.02+.32,d*2.02+.32,white,shade,.013)
    flat(x,z,w*1.46+.22,d*1.46+.22,white,shade,.015)
    switch(kind){
      case 'shrine': sedan(x,z);break
      case 'stage': stagehouse(x,z);break
      case 'boat': boat(x,z,w,d);break
      case 'screen':{
        const L=Math.max(w,d),a=w>d?0:pi/2
        const local=(u:number,y:number,W:number,h:number,D:number,c:number,m:T.Material=wood)=>
          block(x+u*cos(a),y,z-u*sin(a),W,h,D,c,a,0,m)
        local(0,1.38,L,2.44,.08,walnut)
        for(const s of [-1,1]){
          draw(quad,plums,white,x+.043*s*sin(a),1.55,z+.043*s*cos(a),L-.11,1.69,1,a+(s<0?pi:0))
          local(s*(L/2-.29),.12,.44,.24,.55,walnut)
          local(s*(L/2-.05),2.6,.086,.193,.104,gilt)
        }
        for(const y of [.24,.64,2.4,2.54])local(0,y,L,.06,.149,gilt)
        for(let i=0;i<=4;i++)local((i-2)*(L-.096)/4,1.4,.088,2.38,.13,charcoal)
        break
      }
      case 'locker':{
        const f=z+d/2
        block(x,1.2,z,w,2.36,d,0x352d29)
        for(const s of [-1,1]){
          const X=x+w*.239*s
          block(X,1.2,f,w*.454,2.13,.074,0x724334)
          block(X,1.2,f+.038,w*.37,1.95,.023,0x4a2824)
          draw(quad,walls,0x9eedda,X,1.77,f+.053,w*.36,.68,1)
          draw(ring,wood,gilt,x+s*.113,1.08,f+.086,.074,.074,.067)
          block(x+s*.11,1.16,f+.069,.15,.14,.044,gilt)
          block(X,.69,f+.055,w*.28,.58,.031,walnut)
          block(x+w*.5*s,1.88,z,.038,.64,d*.81,0x64776d)
          draw(quad,walls,0xb2edd3,x+s*(w*.5+.022),1.88,z,d*.76,.56,1,s*pi/2)
        }
        for(const y of [.12,2.33])block(x,y,z,w+.12,.129,d+.12,0x544438)
        for(let i=0;i<4;i++)block(x,2.15+i*.056,f+.069,.56,.031,.027,walnut)
        break
      }
      case 'desk':
      case 'altar':{
        const h=kind==='altar'?.85:1
        block(x,h-.076,z,w,.152,d,walnut)
        block(x,h-.17,z,w*.93,.091,d*.91,gilt)
        block(x,h-.283,z,w*.92,.16,d*.90,walnut)
        for(const s of [-1,1])for(const t of [-1,1]){
          const X=x+s*(w/2-.13),Z=z+t*(d/2-.13)
          block(X,h/2,Z,.125,h,.125,walnut)
          block(X,.111,Z,.149,.093,.149,gilt)
        }
        if(kind==='desk'){
          for(const s of [-1,1])candle(x+s*(w/2-.17),h,z,.27)
        }
        break
      }
      case 'winch':{
        for(const s of [-1,1]){
          block(x+s*.47,.77,z,.16,1.54,1.24,walnut)
          block(x+s*.47,1.54,z,.208,.117,1.31,gilt)
        }
        draw(post,wood,walnut,x,1.11,z,.37,1.46,.37,0,pi/2)
        for(let i=-4;i<=4;i++)draw(ring,wood,0x9b8157,x+i*.06,1.11,z,.395,.395,.395,pi/2)
        root=gateWheel
        root.position.set(x-.71,1.11,z)
        draw(ring,wood,gilt,0,0,0,.65,.65,.65,pi/2)
        for(let j=0;j<4;j++)block(0,0,0,.105,1.48,.075,0x946447,pi/2,j*pi/4)
        block(-.103,.51,0,.32,.12,.12,cinnabar)
        break
      }
      case 'pool':{
        block(x,.48,z,w,.96,d,stone)
        flat(x,z,w-.14,d-.14,white,waterMat,.964)
        for(const s of [-1,1]){
          block(x+s*w*.5,1,z,.216,.27,d+.18,stone)
          block(x,1,z+s*d*.5,w+.18,.27,.216,stone)
          for(const t of [-1,1])pillar(x+s*w*.48,z+t*d*.48,1.53)
        }
        for(let j=0;j<12;j++){
          const X=x+(rand()-.5)*5,Z=z+(rand()-.5)*4.4
          rod(X,1.012,Z,.174,.1,0x7f3429)
          candle(X,1.07,Z,.15)
          flat(X,Z,1.2,1.2,0xff6c29,glow,.978)
        }
        break
      }
      case 'crate':
      case 'fence':{
        const h=kind==='crate'?1.72:1.47
        block(x,h/2,z,w,h,d,walnut)
        for(let j=0;j<5;j++)block(x,h*(j+.5)/5,z,w+.026,h*.174,d+.026,j%2?0x71513c:0x5f4338)
        for(const s of [-1,1]){
          block(x+w*.34*s,h*.5,z,.14,h+.04,d+.065,charcoal)
          block(x,h*.5,z+d*.32*s,w+.066,h+.05,.121,charcoal)
          candle(x+s*w*.33,h+.027,z,.26)
        }
        block(x,h+.041,z,w*.62,.055,d*.84,cinnabar)
        break
      }
    }
  }
  for(const b of bins.values()){
    const mesh=new T.InstancedMesh(b.geo,b.mat,b.transforms.length)
    for(let i=0;i<b.transforms.length;i++){
      mesh.setMatrixAt(i,b.transforms[i])
      mesh.setColorAt(i,b.colors[i])
    }
    mesh.computeBoundingSphere()
    b.base.add(mesh)
  }
  bins.clear()
  const embers=new T.BufferGeometry()
  embers.setAttribute('position',new T.Float32BufferAttribute(dots,3))
  embers.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const aureole=new T.PointsMaterial({size:2.43,map:haloMap,vertexColors:true,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.68})
  scene.add(new T.Points(embers,aureole))
  let last=0
  function update(clock:number,stage:number,mask:number,beats:number){
    const dt=Math.max(0,clock-last)
    last=clock
    // Closed gates occlude the whole courtyard. Their walls stay in the shared shell.
    yards[1].visible=stage>=1
    yards[2].visible=stage>=2
    shutters.forEach((gate,i)=>{
      gate.position.y=stage>i ? Math.min(3.14,gate.position.y+dt*7.4):0
      gate.visible=gate.position.y<3.14
    })
    wedding.visible=!!(mask&2)
    costume.visible=!!(mask&16)
    litPath.visible=!!(mask&32)
    gateWheel.rotation.x=litPath.visible?2.24:0
    const shimmer=.89+.06*sin(clock*7.14)+.05*sin(clock*23.32)
    shrineLight.intensity=(wedding.visible?8:4.34)*shimmer
    backlight.intensity=wedding.visible?8:4.5
    seal.color.set(wedding.visible?0xffffff:0xb59b91)
    theatre.intensity=4+beats*15
    waterlight.intensity=3+.46*sin(clock*2.15)
    waterMat.map!.offset.x=clock*.04
    aureole.opacity=.68*shimmer
  }
  update(0,0,0,0)
  return update
}
