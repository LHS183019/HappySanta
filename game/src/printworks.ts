// Original print and surface artwork, painted once into local canvas textures.
import * as T from 'three'
export function sequence(seed:number){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
type Brush=CanvasRenderingContext2D
function paint(w:number,h:number,draw:(g:Brush)=>void){
  const canvas=document.createElement('canvas')
  canvas.width=w; canvas.height=h
  draw(canvas.getContext('2d')!)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=T.NearestFilter
  return map
}
function speckle(g:Brush,n:number,seed=41){
  const rnd=sequence(seed)
  for(let i=0;i<n;i++){
    g.fillStyle=rnd()>.56?'#ffefdc30':'#0e071430'
    g.fillRect(rnd()*g.canvas.width,rnd()*g.canvas.height,1+rnd()*2,1+rnd()*2)
  }
}
export function paperFibre(){
  const map=paint(384,384,g=>{g.globalAlpha=.18;speckle(g,46000)})
  const url=(map.image as HTMLCanvasElement).toDataURL()
  map.dispose()
  document.documentElement.style.setProperty('--stock','url('+url+')')
}
export function wearyPaint(){
  const map=paint(128,128,g=>{
    g.fillStyle='#faf6f0';g.fillRect(0,0,128,128)
    const rnd=sequence(93)
    for(let i=0;i<100;i++){
      g.fillStyle='#38242914'
      g.fillRect(rnd()*128,rnd()*128,rnd()*16,.85)
    }
    speckle(g,3800)
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}
export function nightWindow(){
  return paint(512,256,g=>{
    const rnd=sequence(411)
    const sky=g.createLinearGradient(0,0,0,256)
    sky.addColorStop(0,'#0a1d3b');sky.addColorStop(.64,'#89c5d6');sky.addColorStop(1,'#284865')
    g.fillStyle=sky;g.fillRect(0,0,512,256)
    const hazy=g.createRadialGradient(312,76,13,312,76,108)
    hazy.addColorStop(0,'#cbf8ffaf');hazy.addColorStop(1,'#7abef000')
    g.fillStyle=hazy;g.fillRect(0,0,512,256)
    g.fillStyle='#d4eff6';g.beginPath();g.arc(312,76,23,0,7);g.fill()
    for(let layer=0;layer<3;layer++){
      g.fillStyle=['#466d88','#263f5e','#102238'][layer]
      for(let j=0;j<29;j++){
        const x=rnd()*530, y=182+layer*38, height=36+rnd()*93+layer*9
        for(let k=0;k<8;k++){
          const top=y-height+k*.106*height, len=(k+1)*height*.021
          g.beginPath();g.moveTo(x,top);g.lineTo(x-len,top+height*.25);g.lineTo(x+len,top+height*.234);g.fill()
        }
      }
    }
    for(let i=0;i<1100;i++){
      g.fillStyle=rnd()>.5?'#b7ebffb0':'#fff8ee99'
      const s=rnd()*1.7
      g.fillRect(rnd()*512,rnd()*256,s,s*1.7)
    }
    for(let x=0;x<512;x++){
      g.fillStyle='#d4f4ff8e'
      g.fillRect(x,256,1,-(6+6*Math.sin(x*.04)+rnd()*19))
      g.fillStyle='#a3dfee60'
      g.fillRect(x,0,1,rnd()*9+Math.pow(rnd(),15)*33)
    }
    speckle(g,7900)
  })
}
// A pair of screen-printed factory safety posters. The same crooked smile as the pursuers.
export function safetyPrint(which:number){
  return paint(256,416,g=>{
    const scarlet='#a12425',ink='#202529',cream='#f6daa0',green='#16504a'
    const color=which===0?scarlet:green
    const disc=(x:number,y:number,r:number,c:string)=>{
      g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()
    }
    const line=(x:number,y:number,u:number,v:number,w:number,c:string)=>{
      g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
    }
    g.fillStyle=cream;g.fillRect(0,0,256,416)
    g.fillStyle=color;g.fillRect(8,8,240,400)
    g.fillStyle=cream;g.textAlign='center'
    g.font='bold 16px Georgia';g.fillText('★   NORTH POLE   ★',128,37)
    g.save();g.beginPath();g.rect(14,52,228,229);g.clip()
    for(let n=0;n<28;n++){
      const a=n*Math.PI/14
      line(128,180,128+200*Math.sin(a),180+200*Math.cos(a),7,'#ffdb982c')
    }
    disc(128,175,100,cream)
    disc(128,194,79,ink)
    disc(128,187,66,'#f7cc92')
    g.fillStyle=scarlet
    g.beginPath();g.moveTo(56,142);g.quadraticCurveTo(50,9,210,87)
    g.lineTo(175,99);g.lineTo(200,144);g.fill()
    line(56,137,200,137,22,cream)
    disc(211,86,14,cream)
    for(const s of [-1,1]){
      const x=128+s*30
      disc(x,174,16,ink);disc(x-2,174,4,cream)
      disc(x+s*16,201,10,scarlet)
    }
    g.fillStyle=ink;g.beginPath();g.moveTo(89,204);g.quadraticCurveTo(128,227,167,204);g.quadraticCurveTo(128,270,89,204);g.fill()
    for(let n=0;n<7;n++)line(107+n*7,216,107+n*7,224,4,cream)
    if(which===0){g.lineCap='round';line(135,275,129,204,29,ink);line(135,272,129,204,21,cream)}
    else{line(74,265,182,265,24,ink);disc(128,263,14,'#e5a53c')}
    g.restore();g.fillStyle=cream
    g.font='900 38px Microsoft YaHei, sans-serif'
    g.fillText(['轻 声 走','三 拍 停','别 回 头'][which],128,333)
    line(27,350,229,350,2,cream)
    g.font='bold 19px Georgia';g.fillText('GOOD KIDS     /     0'+(which+1),128,384)
    speckle(g,17500)
  })
}
export function rug(g:Brush){
  const rnd=sequence(55)
  for(const x of [431,593]){
    for(let j=0;j<64;j++){
      const y=j*16
      g.fillStyle='#cea266';g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillRect(-3,-3,6,6);g.restore()
    }
  }
  for(let y=0;y<1040;y+=112){
    g.save();g.translate(512,y)
    for(let i=0;i<8;i++){
      g.rotate(Math.PI/4)
      g.fillStyle='#bd774d';g.fillRect(-1,4,2,35)
      for(const s of [-1,1]){
        g.save();g.translate(0,21);g.rotate(s*.76);g.fillRect(-1,0,2,13);g.restore()
      }
    }
    g.restore()
  }
  // An old pair of wet boot prints leads around the tree.
  for(let n=0;n<20;n++){
    const a=360+Math.cos(n*.32)*27+(n%2?9:-9), b=n*48+5
    g.save();g.translate(a,b);g.rotate(.15*Math.sin(n*.7))
    g.fillStyle='#27141789'
    g.fillRect(-4,6,9,6)
    for(let j=0;j<4;j++)g.fillRect(-5+rnd(),-9+j*3,10,2)
    g.restore()
  }
}

export function floorLight(g:Brush,zone:number){
  // Narrow pools of cold window light, interrupted by the mullions.
  g.save();g.globalCompositeOperation='screen'
  for(const side of [0,1])for(const x of [172,852]){
    g.save();g.translate(x,side?1024:0);g.scale(1,side?-1:1);g.transform(1,0,-.54,1,0,0)
    const fill=g.createLinearGradient(0,0,0,320)
    fill.addColorStop(0,'#739dceb0');fill.addColorStop(1,'#46679500')
    g.fillStyle=fill
    for(let j=-2;j<2;j++){
      g.fillRect(j*47,10,43,117);g.fillRect(j*47,135,43,175)
    }
    g.restore()
  }
  g.restore()
  const rnd=sequence(41+zone)
  for(let j=0;j<500;j++){
    g.fillStyle='#efe5cd14'
    g.fillRect(rnd()*1024,rnd()*1024,1+rnd()*2,rnd()*30)
  }
}
export function haloes(scene:T.Scene){
  const radial=paint(64,64,g=>{
    const glow=g.createRadialGradient(32,32,0,32,32,32)
    for(const [r,v] of [[0,1],[.12,.66],[.32,.23],[.7,.049],[1,0]]){
      glow.addColorStop(r,'rgba(255,255,255,'+v+')')
    }
    g.fillStyle=glow;g.fillRect(0,0,64,64)
  })
  const sets=new Map<string,{p:number[],c:number[],diameter:number,on:boolean}>()
  function add(x:number,y:number,z:number,c:number,size:number,on=false){
    const key=size+':'+on
    if(!sets.has(key))sets.set(key,{p:[],c:[],diameter:size,on})
    const entry=sets.get(key)!
    entry.p.push(x,y,z);entry.c.push(...new T.Color(c).toArray())
  }
  function finish(){
    const power:T.Points[]=[]
    for(const {p,c,diameter,on} of sets.values()){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
      const material=new T.PointsMaterial({vertexColors:true,transparent:true,depthWrite:false,map:radial,size:diameter,blending:T.AdditiveBlending,opacity:.82})
      const flare=new T.Points(geo,material);scene.add(flare)
      if(on)power.push(flare)
    }
    return (lit:boolean)=>{for(const flare of power)flare.visible=lit}
  }
  return {add,finish}
}
