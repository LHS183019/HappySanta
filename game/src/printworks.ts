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
export function nightWindow(moon=false){
  return paint(512,256,g=>{
    const rnd=sequence(411)
    const sky=g.createLinearGradient(0,0,0,256)
    sky.addColorStop(0,'#0a1d3b');sky.addColorStop(.64,'#89c5d6');sky.addColorStop(1,'#284865')
    g.fillStyle=sky;g.fillRect(0,0,512,256)
    if(moon){
    const hazy=g.createRadialGradient(312,76,13,312,76,108)
    hazy.addColorStop(0,'#cbf8ffaf');hazy.addColorStop(1,'#7abef000')
    g.fillStyle=hazy;g.fillRect(0,0,512,256)
    g.fillStyle='#d4eff6';g.beginPath();g.arc(312,76,23,0,7);g.fill()
    }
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

// Three wordless wrapping-paper illustrations. The same motifs recur on parcels.
export function toyPrint(which:number){
  return paint(192,256,g=>{
    const red='#9e322b',navy='#252d35',cream='#e1cc9d',mint='#366459'
    const bg=[red,mint,'#45546b'][which]
    const circle=(x:number,y:number,r:number,c:string)=>{
      g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()
    }
    const line=(x:number,y:number,u:number,v:number,w:number,c:string)=>{
      g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
    }
    g.fillStyle=cream;g.fillRect(0,0,192,256)
    g.fillStyle=bg;g.fillRect(5,5,182,246)
    circle(96,126,76,cream)
    g.lineCap='round'
    if(which===0) {
      // A polar bear with ears sticking out of a paper cap.
      for(const s of [-1,1]){circle(96+s*52,95,21,navy);circle(96+s*52,95,14,cream)}
      circle(96,128,59,navy);circle(96,128,55,'#f8dfbb')
      g.fillStyle=red;g.beginPath();g.moveTo(49,102);g.quadraticCurveTo(109,-11,144,102);g.fill()
      circle(100,54,10,'#f2e4bf')
      line(49,105,142,105,13,'#e7be70')
      for(const s of [-1,1]){
        circle(96+s*21,126,5,navy);circle(96+s*34,143,7,'#c66248')
        circle(96+s*10,149,12,'#fcf0d9')
      }
      circle(96,142,8,navy)
    }else if(which===1){
      line(51,92,141,92,15,red)
      for(const s of [-1,1]){
        circle(96+s*39,105,21,red)
        circle(96+s*39,105,12,cream)
      }
      g.fillStyle=red;g.fillRect(39,107,114,64)
      g.fillStyle=navy;g.fillRect(32,104,128,16)
      line(96,101,96,167,14,'#d09b4c')
    }else{
      for(const s of [-1,1]){
        const x=96+s*37
        line(x,104,96+s*51,64,8,navy)
        line(x,92,96+s*61,83,6,navy)
        line(x,87,96+s*33,64,5,navy)
      }
      circle(96,131,44,'#975736')
      for(const s of [-1,1]){
        line(96+s*32,106,96+s*51,97,12,'#915132')
        circle(96+s*18,124,4,navy)
      }
      circle(96,155,27,'#fadbb0');circle(96,146,13,red)
    }
    for(const y of [25,231])for(let i=0;i<6;i++){
      g.save();g.translate(31+26*i,y);g.rotate(Math.PI/4)
      g.fillStyle=cream;g.fillRect(-4,-4,8,8);g.restore()
    }
    speckle(g,8000)
  })
}

export function tileFloor(zone:number,lamps:[number,number,number][]){
  const rnd=sequence(450+zone)
  const sx=1024/40,sz=1024/34
  const floor=paint(1024,1024,g=>{
    g.fillStyle='#29232a';g.fillRect(0,0,1024,1024)
    for(let j=0;j<34;j++)for(let i=0;i<40;i++){
      const x=i*sx,z=j*sz,a=(i+j)%2===0
      g.fillStyle=[a?'#827163':'#595259',a?'#687678':'#5a6864',a?'#595c69':'#646670'][zone]
      g.fillRect(x+.4,z+.4,sx-.76,sz-.76)
      g.fillStyle='rgba(18,16,25,'+rnd()*.24+')'
      g.fillRect(x+.4,z+.4,sx-.76,sz-.76)
      g.fillStyle='#d6c7ad24';g.fillRect(x+1,z+1,sx-2,.76)
    }
    if(!zone){
      g.fillStyle='#682828';g.fillRect(458,0,108,1024)
      for(const x of [462,466,558,562]){
        g.fillStyle='#b88754';g.fillRect(x,0,1.5,1024)
      }
      for(let i=0;i<22;i++){
        g.save();g.translate(512,i*48+8)
        for(let j=0;j<6;j++){
          g.rotate(Math.PI/3)
          g.fillStyle='#b7714a';g.fillRect(-.7,3,1.4,16)
          for(const s of [-1,1]){
            g.save();g.translate(0,11);g.rotate(s*.74)
            g.fillRect(-.6,0,1.3,6);g.restore()
          }
        }
        g.restore()
      }
    }
    if(zone===1){
      // The broken tape marks exactly the inspector's strip, not the whole room.
      for(const s of [-1,1]){
        const x=18*sx,z=512+s*2.3*sz
        g.fillStyle='#c37228';g.fillRect(x,z-4,21*sx,8)
        g.fillStyle='#232228'
        for(let n=0;n<33;n++){
          g.save();g.translate(x+9+n*16,z);g.rotate(.57);g.fillRect(-3,-4,6,8);g.restore()
        }
      }
    }
    if(zone===2){
      for(const z of [210,814]){
        g.fillStyle='#2f3339';g.fillRect(240,z-17,558,34)
        for(let n=0;n<32;n++){
          const x=243+n*17
          g.fillStyle='#53565e';g.fillRect(x,z-16,16,32)
          g.fillStyle='#85827b';g.fillRect(x+2,z-14,2,2);g.fillRect(x+12,z+11,2,2)
        }
      }
    }
    for(let i=0;i<1850;i++){
      g.fillStyle='#28162437';g.fillRect(rnd()*1024,rnd()*1024,1+rnd()*18,rnd()+.3)
    }
    for(let i=0;i<930;i++){
      const x=rnd()*1024,y=rnd()*1024
      g.fillStyle='#190e1416'
      g.beginPath();g.ellipse(x,y,rnd()*17,rnd()*11,rnd()*2,0,Math.PI*2);g.fill()
    }
    for(let i=0;i<46;i++){
      const x=432+Math.cos(i*.24)*15+(i%2===0?-5:5)
      g.save();g.translate(x,i*21+18);g.rotate(Math.sin(i*.32)*.23)
      g.fillStyle='#28151e94'
      for(let k=0;k<3;k++)g.fillRect(-3,-5+2.3*k,6,1.8)
      g.fillRect(-2,3,5,3);g.restore()
    }
    const e=g.createLinearGradient(0,0,0,1024)
    e.addColorStop(0,'#0c0c18bc');e.addColorStop(.10,'#0c0c1800')
    e.addColorStop(.9,'#0c0c1800');e.addColorStop(1,'#0c0c18bd')
    g.fillStyle=e;g.fillRect(0,0,1024,1024)
    const pixels=g.getImageData(0,0,1024,1024)
    for(let i=0;i<138000;i++){
      const p=4*Math.floor(rnd()*1024*1024),s=rnd()<.52?-18:18
      for(let k=0;k<3;k++)pixels.data[p+k]+=s
    }
    g.putImageData(pixels,0,0)
  })
  // A second baked layer keeps reflections local without one dynamic light per fixture.
  const pools=paint(512,512,g=>{
    g.fillStyle='#000000';g.fillRect(0,0,512,512)
    g.globalCompositeOperation='lighter'
    for(const [x,z,r] of lamps) {
      const X=x*sx/2+256,Y=z*sz/2+256,R=r*14
      const spot=g.createRadialGradient(X,Y,0,X,Y,R)
      spot.addColorStop(0,['#76442e','#395050','#343b5c'][zone])
      spot.addColorStop(.28,['#553021','#263535','#252942'][zone])
      spot.addColorStop(1,'#000000')
      g.fillStyle=spot;g.fillRect(X-R,Y-R,R*2,R*2)
    }
    for(const s of [0,1])for(const x of [90,422]){
      g.save();g.translate(x,s?512:0);g.scale(1,s?-1:1);g.transform(1,0,-.31,1,0,0)
      const spot=g.createLinearGradient(0,0,0,99)
      spot.addColorStop(0,'#293f56');spot.addColorStop(1,'#000000')
      g.fillStyle=spot
      for(let j=-2;j<2;j++){g.fillRect(j*17,7,15,37);g.fillRect(j*17,47,15,51)}
      g.restore()
    }
  })
  return new T.MeshPhongMaterial({map:floor,specular:0x38333a,shininess:21,
    emissive:0xffffff,emissiveMap:pools,emissiveIntensity:.42})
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
      const material=new T.PointsMaterial({vertexColors:true,transparent:true,depthWrite:false,map:radial,size:diameter,blending:T.AdditiveBlending,opacity:.54})
      const flare=new T.Points(geo,material);scene.add(flare)
      if(on)power.push(flare)
    }
    return (lit:boolean)=>{for(const flare of power)flare.visible=lit}
  }
  return {add,finish}
}
