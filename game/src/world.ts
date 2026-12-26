import * as THREE from 'three'
import {nightWindow,wearyPaint,rug,floorLight,haloes,safetyPrint} from './printworks'

type Box = { x: number; z: number; w: number; d: number; kind: string }
type Part = { transform: THREE.Matrix4; color: THREE.Color }
const PI = Math.PI
const iron = 0x303337, brass = 0xc7914f, red = 0x952631, cream = 0xf1dfbc, pine = 0x2d5850

function texture(width: number, height: number, paint: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  paint(canvas.getContext('2d')!)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.magFilter = THREE.NearestFilter
  return map
}

export function createWorld(scene: THREE.Scene, boxes: Box[]) {
  let seed = 1225
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const pick = (colors: number[]) => colors[Math.floor(random() * colors.length)]
  const solid = new THREE.MeshLambertMaterial({map:wearyPaint()})
  const glass=new THREE.MeshBasicMaterial({map:nightWindow()})
  const posters=[0,1,2].map(i=>new THREE.MeshBasicMaterial({map:safetyPrint(i),color:0xc99e81}))
  const halo=haloes(scene)
  const lit = new THREE.MeshBasicMaterial({toneMapped:false})
  const box = new THREE.BoxGeometry(), ball = new THREE.IcosahedronGeometry(1, 0)
  const rod = new THREE.CylinderGeometry(1,1,1,8)
  const newIcicle=new THREE.CylinderGeometry(1,0,1,5)
  const matrix = new THREE.Object3D()
  const batches = new Map<THREE.Group, Map<THREE.BufferGeometry, Map<THREE.Material, Part[]>>>()
  function group() {
    const obj = new THREE.Group()
    scene.add(obj)
    return obj
  }
  const rooms = [group(), group(), group()]
  const bulbs = group(), star = group(), runway = group(), ready = group()
  const checks=[group(),group(),group()]
  const stamp=group(),handle=group()
  const gates: { root:THREE.Group; stage:number }[] = []
  let root = rooms[0]
  function part(geometry: THREE.BufferGeometry, material: THREE.Material, color:number,
    x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0) {
    matrix.position.set(x,y,z)
    matrix.scale.set(w,h,d)
    matrix.rotation.set(rx,ry,rz,'YXZ')
    matrix.updateMatrix()
    if (!batches.has(root)) batches.set(root,new Map())
    const shapes = batches.get(root)!
    if (!shapes.has(geometry)) shapes.set(geometry,new Map())
    const paints = shapes.get(geometry)!
    if (!paints.has(material)) paints.set(material,[])
    paints.get(material)!.push({transform:matrix.matrix.clone(), color:new THREE.Color(color)})
  }
  const block = (x:number,y:number,z:number,w:number,h:number,d:number,c:number,rz=0,ry=0,m:THREE.Material=solid) =>
    part(box,m,c,x,y,z,w,h,d,0,ry,rz)
  const bead = (x:number,y:number,z:number,r:number,c:number,m:THREE.Material=solid) =>
    part(ball,m,c,x,y,z,r,r,r)
  const light = (x:number,y:number,z:number,c:number,i:number,d:number) => {
    const lamp = new THREE.PointLight(c,i,d)
    lamp.position.set(x,y,z)
    scene.add(lamp)
    return lamp
  }
  scene.add(new THREE.HemisphereLight(0x94aac3,0x643e46,.32))
  const moon = new THREE.DirectionalLight(0x709ebc,0.43)
  moon.position.set(-4,8,4)
  scene.add(moon)
  const treeLight = light(0,2.45,1.9,0xffac3d,0,7)
  const rim=light(-1.1,2.3,-1.85,0xf42619,12,7)
  const scanner=light(32,2.3,-.15,0xff3816,0,10)
  const shadow = new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,
    map:texture(64,64,g=>{
      const fill = g.createRadialGradient(32,32,4,32,32,32)
      fill.addColorStop(0,'rgba(10,5,10,0.85)')
      fill.addColorStop(0.6,'rgba(10,5,10,0.58)')
      fill.addColorStop(1,'rgba(10,5,10,0)')
      g.fillStyle=fill
      g.fillRect(0,0,64,64)
    })})
  const plane = new THREE.PlaneGeometry()
  function shade(x:number,z:number,w:number,d:number) {
    part(plane,shadow,0xffffff,x,0.012,z,w*1.75+.5,d*1.75+.5,1,-PI/2)
  }
  // Printed enamel signs are packed together to keep lettering independent of object count.
  const print = document.createElement('canvas')
  print.width = 2048
  print.height = 1024
  const ink = print.getContext('2d')!
  const printMap = new THREE.CanvasTexture(print)
  printMap.colorSpace = THREE.SRGBColorSpace
  const signMaterial = new THREE.MeshBasicMaterial({map:printMap,toneMapped:false})
  const labels = new Map<string,number>(), positions:number[] = [], uvs:number[] = []
  function sign(x:number,y:number,z:number,w:number,h:number,yaw:number,title:string,bg='#73232b',fg='#f0dfb7') {
    const key = title+bg+fg
    const slot = labels.get(key) ?? labels.size
    const left=slot%4*512, top=Math.floor(slot/4)*128
    if (!labels.has(key)) {
      labels.set(key,slot)
      ink.save()
      ink.translate(left,top)
      ink.fillStyle = bg
      ink.fillRect(0,0,512,128)
      ink.strokeStyle = fg
      ink.lineWidth=3
      ink.strokeRect(7,7,498,114)
      ink.fillStyle=fg
      ink.font='bold 75px "Microsoft YaHei", sans-serif'
      ink.textAlign='center'
      ink.textBaseline='middle'
      ink.fillText(title,256,68,458)
      for (let i=0;i<430;i++) {
        ink.fillStyle=random()>.5?'#17171730':'#ffefce22'
        ink.fillRect(random()*510,random()*126,2,2)
      }
      ink.restore()
    }
    for (const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
      positions.push(x+(u-.5)*w*Math.cos(yaw),y+(v-.5)*h,z-(u-.5)*w*Math.sin(yaw))
      uvs.push((left+2+508*u)/2048,1-(top+2+124*(1-v))/1024)
    }
  }
  function gift(x:number,y:number,z:number,w:number,h:number,d:number) {
    const paper=pick([0xa3383f,0xa13c2d,0x345d50,0x477476,0xa87848,0xbca997,0x604551])
    const ribbon=pick([cream,brass,0xe9b163])
    block(x,y+h*.47,z,w*.97,h*.94,d*.97,paper)
    block(x,y+h*.92,z,w,h*.16,d,paper)
    block(x,y+h*.5,z,w*.14,h*1.012,d*1.008,ribbon)
    block(x,y+h*.5,z,w*1.008,h*1.027,d*.12,ribbon)
  }
  function garland(x:number,z:number,width:number,top:number,drop:number) {
    const n = Math.ceil(width/.32)
    for(let j=0;j<=n;j++) {
      const t=j/n, X=x+(t-.5)*width, Y=top-Math.sin(t*PI)*drop
      bead(X,Y,z,.234,pick([0x254133,0x345c42,0x163931]))
      if(j%2===0){
        const c=j%4===0?0xffd683:0xff3224
        bead(X,Y-.19,z+.14,.055,c,lit)
        halo.add(X,Y-.24,z+.20,c,.95)
      }
      if(j%6===0) bead(X,Y-.26,z,.098,red)
    }
  }
  const names=['A   包装大厅','B   货架库','C   装车站']
  function sentinel(x:number,z:number,base:number,uniform:number){
    const black=0x171821
    const cap=(y:number,r:number,h:number,c:number)=>part(rod,solid,c,x,base+y,z,r,h,r)
    cap(.05,.32,.1,brass)
    cap(.86,.21,.64,uniform)
    cap(.65,.218,.10,black)
    cap(1.21,.195,.09,brass)
    cap(1.39,.218,.33,0xf5c297)
    cap(1.74,.25,.39,black)
    cap(1.58,.27,.073,brass)
    cap(1.94,.26,.055,brass)
    bead(x,base+2.045,z,.117,red)
    for(const side of [-1,1]){
      const dx=side*.114
      block(x+dx,base+.34,z,.133,.48,.16,black)
      block(x+dx,base+.15,z+.035,.153,.15,.23,black)
      block(x+dx,base+.48,z,.151,.043,.18,brass)
      block(x+side*.25,base+.925,z,.128,.4,.16,uniform)
      block(x+side*.25,base+1.115,z,.17,.085,.195,brass)
      bead(x+side*.25,base+.71,z,.082,cream)
      bead(x+dx*.81,base+1.43,z+.176,.054,black)
      bead(x+dx*.81,base+1.43,z+.221,.016,0xffc979,lit)
      block(x+dx*.81,base+1.503,z+.187,.132,.027,.025,black,side*.25)
      block(x+dx*.65,base+1.346,z+.229,.155,.057,.037,black,side*.17)
      block(x+side*.217,base+1.344,z,.084,.297,.215,cream)
    }
    block(x,base+1.401,z+.21,.064,.096,.075,red)
    block(x,base+1.28,z+.21,.15,.067,.023,cream)
    for(let i=-2;i<=2;i++)block(x+.03*i,base+1.28,z+.225,.007,.067,.01,black)
    for(const y of [.79,.91,1.03])block(x,base+y,z+.2,.27,.035,.025,brass)
    block(x,base+1.77,z+.246,.127,.127,.032,red,.785)
    part(rod,solid,brass,x+.32,base+.85,z+.12,.024,1.55,.024)
    bead(x+.32,base+1.65,z+.12,.064,brass)
  }
  for (let r=0;r<3;r++) {
    root = rooms[r]
    const x=r*24
    for(const side of [-1,1]){
      const a=side>0?-PI/2:PI/2
      for(const s of [-1,1]){
        const px=x+side*11.62
        block(px,2.67,s*5.9,.07,2.56,1.69,0x533529)
        part(plane,posters[r],0xffffff,px-side*.046,2.67,s*5.9,1.56,2.44,1,0,a)
      }
    }
    if(r===0){
      sentinel(-4.95,-1.93,1.65,red)
      sentinel(5.05,-1.93,1.65,0x196355)
      for(const side of [-1,1]){
        const X=5*side
        for(let i=0;i<5;i++)gift(X+side*.22*(i%2),1.65+i*.22,-3.6,.68,.22,.7)
        for(let i=0;i<3;i++){
          const h=2.6+i*.22
          part(rod,solid,brass,side*(2.52+i*.56),(h+4.65)/2,-.6,.009,4.65-h,.009)
          topper(side*(2.52+i*.56),h,-.6,.16+i*.028,solid,brass)
        }
      }
    }
    const floor = texture(1024, 1024, g=>{
      g.fillStyle='#252628'
      g.fillRect(0,0,1024,1024)
      for(let a=0;a<24;a++) for(let b=0;b<20;b++) {
        const checker=(a+b)%2===0
        g.fillStyle=[checker?'#8d7663':'#675954',checker?'#647470':'#505f5c',checker?'#5d6166':'#55595b'][r]
        const X=a*1024/24,Z=b*51.2
        g.fillRect(X+.5,Z+.5,41.8,50.4)
        g.fillStyle='rgba(24,20,15,'+random()*.14+')'
        g.fillRect(X+.5,Z+.5,41.8,50.4)
      }
      if(r>0){
        // The inspector tests |z| <= 2.3 m along the central aisle.
        for(const s of [-1,1]) {
          const y=512+2.3*51.2*s
          g.fillStyle='#d8a257'
          g.fillRect(0,y-4,1024,8)
          g.fillStyle='#211911'
          for(let j=0;j<1024;j+=16) {
            g.beginPath()
            g.moveTo(j,y-4)
            g.lineTo(j+8,y-4)
            g.lineTo(j+4,y+4)
            g.lineTo(j-4,y+4)
            g.fill()
          }
        }
      } else {
        // A carpet runner links the loading bench to the unlit tree.
        g.fillStyle='#75292b'
        g.fillRect(413,0,198,1024)
        g.fillStyle='#bd8b50'
        for(const a of [416,422,599,605]) g.fillRect(a,0,2,1024)
        for(let i=0;i<20;i++) {
          g.save()
          g.translate(512,i*51.2)
          g.rotate(PI/4)
          g.fillStyle='#903b34'
          g.fillRect(-14,-14,28,28)
          g.restore()
        }
        rug(g)
      }
      floorLight(g,r)
      for (let i=0;i<240;i++) {
        g.fillStyle='#20171d44'
        g.fillRect(random()*1024,random()*1024,random()*36,1)
      }
      const edge=g.createLinearGradient(0,0,0,1024)
      edge.addColorStop(0,'#130c16ab')
      edge.addColorStop(.15,'#09071500')
      edge.addColorStop(.85,'#09071500')
      edge.addColorStop(1,'#130c16ab')
      g.fillStyle=edge
      g.fillRect(0,0,1024,1024)
      const pixels=g.getImageData(0,0,1024,1024)
      for(let i=0;i<148000;i++){
        const p=4*Math.floor(random()*1024*1024)
        const tone=random()<.7?-15:21
        for(let k=0;k<3;k++) pixels.data[p+k]+=tone
      }
      g.putImageData(pixels,0,0)
    })
    part(plane,new THREE.MeshPhongMaterial({map:floor,specular:r===0?0x49362e:0x48585e,shininess:18}),0xffffff,x,0,0,24,20,1,-PI/2)
    block(x,5.09,0,24,.18,20,0x393637)
    for (let j=-9;j<=9;j+=3) {
      block(x,4.76,j,24,.32,.19,iron)
      block(x,4.59,j,24,.04,.31,0x49454a)
    }
    for (const dx of [-8,8]) {
      part(rod,solid,0x6b4737,x+dx,4.49,0,.12,20,.12,PI/2)
      for(const dz of [-8,-4,0,4,8]) part(rod,solid,iron,x+dx,4.49,dz,.16,.15,.16,PI/2)
    }
    for(const s of [-1,1]) {
      for(const dx of [-6,0,6]) {
        block(x+dx,4.41,s*4.5,2.35,.21,.71,iron)
        const cold=[0xffc674,0xd6ffed,0x9ebaff][r]
        const working=r===1||s*(dx||1)>0
        block(x+dx,4.28,s*4.5,2.14,.065,.52,working?cold:0x3a393b,0,0,lit)
        if(working)for(const p of [-.7,0,.7])halo.add(x+dx+p,4.16,s*4.5,cold,2.2)
      }
      light(x+5*s,3.8,s*4.5,[0xc28060,0x91b9ae,0x739dcc][r],[34,27,36][r],9)
      const yaw = s===1 ? PI : 0
      sign(x,3.46,s*9.53,5.3,1.20,yaw,names[r])
      for(const dx of [-8,8]){
        const X=x+dx,Z=s*9.61
        block(X,2.78,Z,4.6,2.55,.1,iron)
        part(plane,glass,r===2?0xe4fbff:0x9ec1d3,X,2.78,Z-s*.092,4.39,2.35,1,0,yaw)
        block(X,1.65,Z-s*.12,4.44,.1,.34,0x94bdd5)
        for(let j=0;j<22;j++) {
          const h=.12+.26*random()
          part(newIcicle,solid,0xd6f5ff,X-2.1+j*.199,3.95-h*.5,Z-s*.18,.047,h,.047)
        }
        for(const a of [-1,0,1]) block(X+a*1.1,2.78,Z-s*.105,.08,2.40,.06,iron)
        block(X,2.78,Z-s*.105,4.43,.09,.08,iron)
        block(X,1.55,Z-s*.115,4.75,.12,.22,0x86888b)
      }
    }
    for (const dx of [-8,0,8]) garland(x+dx,-6.85,8,4.46,.93)
    if (r===0) for(const dx of [-6,6]) garland(x+dx,3.2,11.6,4.41,1.16)
  }
  // A five-point brass silhouette, with a separate lit core once the tree is powered.
  function topper(x:number,y:number,z:number,r:number,m:THREE.Material,c:number) {
    const shape = new THREE.Shape()
    for(let k=0; k<10; k++) {
      const a = PI*.5 + PI*k/5, radius = k%2 ? .46 : 1
      if(k===0) shape.moveTo(0,1)
      else shape.lineTo(radius*Math.cos(a),radius*Math.sin(a))
    }
    shape.closePath()
    const geo = new THREE.ExtrudeGeometry(shape, {depth:.175, bevelEnabled:false})
    geo.center()
    part(geo,m,c,x,y,z,r,r,r)
  }
  function christmasTree(x:number,z:number,r:number) {
    const room = root
    part(rod,solid,0x673b29,x,.55,z,.3,1.1,.3)
    part(rod,solid,red,x,.19,z,r*1.04,.38,r*1.04)
    part(rod,solid,brass,x,.37,z,r*1.05,.08,r*1.05)
    // Offset the skirts, with an irregular edge to keep the boughs individually readable.
    for(let layer=0;layer<5;layer++){
      const y=.60+layer*.57, radius=r*(1-layer*.155), height=1.54-layer*.10
      const geo = new THREE.ConeGeometry(radius,height,24,1,false)
      const attr=geo.getAttribute('position')
      for(let i=0;i<attr.count;i++) if(attr.getY(i)<0) {
        const a=Math.atan2(attr.getX(i),attr.getZ(i))
        const bump=Math.cos(12*a)
        attr.setY(i,attr.getY(i)-.09*bump-.04*Math.sin(7*a))
        const radial=1+.046*bump
        attr.setX(i,attr.getX(i)*radial)
        attr.setZ(i,attr.getZ(i)*radial)
      }
      geo.computeVertexNormals()
      part(geo,solid,[0x174736,0x215536,0x296345,0x2a5940,0x367354][layer],
        x,y+height/2,z,1,1,1,0,layer*.41)
      const n=48-layer*7
      for(let j=0;j<n;j++){
        const a=j/n*PI*2+layer*.53,dy=.175+.115*Math.cos(a*5+layer)
        const dist=radius*(1-dy/height)+.045
        const X=x+Math.sin(a)*dist,Z=z+Math.cos(a)*dist
        bead(X,y+dy,Z,.038,brass)
        const edge=radius*(1-dy/height)+.095
        const bx=x+Math.sin(a)*edge,bz=z+Math.cos(a)*edge
        const color=[0xed311a,0xc19567,0x28625a,0xe48d4a,0xbd1313][(j+layer)%5]
        if(j%3===0){
          bead(bx,y+dy,bz,.043,color,lit)
          halo.add(bx+Math.sin(a)*.058,y+dy,bz+Math.cos(a)*.058,color,.95)
        }
        if(j%2===0){
          const l=radius*.36
          part(ball,solid,[0x174436,0x1b573b,0x226044][j%3],x+Math.sin(a)*radius*.75,y+.13,z+Math.cos(a)*radius*.75,.155,.13,l,.39,a)
        }
        if(j%3===1) {
          bead(X,y+dy-.08,Z,.106,pick([0xdc3936,0xffb654,0xb12023,0xf4e2d1]))
          bead(X+.014,y+dy-.02,Z+.052,.023,cream)
        } else if (j%3===2) {
          root=bulbs
          bead(bx,y+dy,bz,.071,color,lit)
          halo.add(bx+Math.sin(a)*.08,y+dy,bz+Math.cos(a)*.08,color,1.7,true)
          root=room
        }
      }
    }
    for (let j=0;j<8;j++) {
      const a=(j+.5)*PI/4
      gift(x+Math.sin(a)*r*.8,.40,z+Math.cos(a)*r*.8,.29+random()*.19,.17+random()*.27,.31)
    }
    block(x,.5,z+r,.61,.76,.18,iron)
    block(x,.51,z+r+.11,.49,.55,.053,brass)
    topper(x,.51,z+r+.18,.21,solid,iron)
    part(rod,solid,brass,x,3.95,z,.045,.37,.045)
    root=star
    topper(x,4.25,z,.46,lit,0xffdf82)
    topper(x,4.25,z,.31,lit,0xfff2cd)
    for(const flip of [-1,1])halo.add(x,4.25,z+.12*flip,0xffdf83,4,true)
    root=room
  }

  for(const {x,z,w,d,kind} of boxes) {
    const zone = Math.max(0,Math.min(2,Math.round(x/24)))
    root = rooms[zone]
    const wide = w>d
    const length = Math.max(w,d)
    const local = (u:number,v:number,h:number,W:number,D:number,H:number,c:number) =>
      block(x+(wide?u:v),h,z+(wide?v:u),wide?W:D,H,wide?D:W,c)
    if(kind==='wall') {
      block(x,2.5,z,w,5,d,[0x958472,0x85908b,0x6b797f][zone])
      const width = Math.min(w,d)
      local(0,0,.69,length,width+.04,1.38,[pine,0x325252,0x324456][zone])
      local(0,0,.12,length,width+.10,.24,iron)
      local(0,0,1.42,length,width+.10,.10,0x4a3737)
      local(0,0,1.51,length,width+.05,.054,brass)
      local(0,0,4.75,length,width+.23,.44,0x3a3133)
      const spans = Math.max(1,Math.floor(length/3.8))
      for(let j=1;j<spans;j++) {
        const u=(j/spans-.5)*length
        local(u,0,2.33,.25,width+.19,4.66,0x55453f)
        local(u,0,2.33,.11,width+.22,4.66,0x735a4c)
        local(u,0,.35,.34,width+.28,.70,iron)
      }
      continue
    }
    if(kind==='gate') {
      const gate = x<24 ? 1 : 2
      block(x,4.1,z,w+.26,1.8,d,iron)
      for (const s of [-1,1]){
        block(x,1.65,z+s*(d/2+.02),w+.33,3.3,.18,0x695a47)
        sign(x+s*(w/2+.15),3.84,z,3.55,.83,s*PI/2,s<0?names[gate]+'  ▸':'◂  '+names[gate-1])
        block(x+s*(w/2+.13),3.27,z,.11,.08,d*.92,0xe09b56,0,0,lit)
      }
      root=group()
      gates.push({root,stage:gate})
      block(x,1.62,z,w,3.24,d,0x3e4849)
      for(let j=0;j<16;j++) block(x,.1+j*.2,z,w+.035,.16,d-.03,0x646361)
      block(x,.25,z,w+.05,.35,d,iron)
      for(let j=0;j<10;j++) block(x,.25,z+(j-4.5)*d/10,w+.08,.34,d/20,brass)
      continue
    }
    shade(x,z,w,d)
    if(kind==='tree') {
      christmasTree(x,z,Math.min(w,d)*.5)
    } else if(kind==='locker') {
      const face = z+d/2
      block(x,1.19,z,w,2.36,d,0x253939)
      block(x,1.20,face,w*.9,2.21,.055,0x488071)
      block(x,2.37,z,w+.07,.09,d+.1,0x667265)
      for (let j=0;j<5;j++) {
        block(x,1.80-j*.098,face+.040,w*.66,.065,.03,0x192a28)
        block(x,1.84-j*.098,face+.054,w*.7,.027,.069,0x6a9180)
        block(x,.33+j*.081,face+.039,w*.6,.04,.03,0x1b3131)
      }
      const handle=x+.29*w
      block(handle,1.03,face+.07,.1,.39,.16,brass)
      for (const dy of [-.052,.052]) block(handle,1.03+dy,face+.16,.103,.027,.03,iron)
      sign(x,2.1,face+.04,w*.83,.31,0,'躲 藏','#c6ebd5','#192e28')
      for(const s of [-1,1]){
        sign(x+s*(w/2+.01),1.85,z,d*.87,.28,s*PI/2,'躲 藏','#c6ebd5','#192e28')
      }
    } else if(kind==='desk') {
      block(x,.5,z,w*.98,.93,d*.98,pine)
      block(x,.94,z,w,.12,d,0x9e744b)
      block(x,.82,z,w,.055,d,brass)
      for (const s of [-1,1]) {
        for (const t of [-1,1]) block(x+s*(w/2-.08),.44,z+t*(d/2-.08),.16,.88,.16,0x483d35)
        for (let i=0;i<3;i++) {
          const dx=w*.25*s
          block(x+dx,.24+i*.22,z,w*.4,.198,d+.02,0x335248)
          block(x+dx,.24+i*.22,z,w*.22,.034,d+.09,brass)
        }
      }
      if(zone===0) {
        const tx=x-w*.37
        part(rod,solid,iron,tx,1.3,z,.036,.6,.036)
        part(rod,solid,iron,tx,1.04,z,.17,.074,.17)
        part(new THREE.CylinderGeometry(.11,.26,.24,10),solid,red,tx,1.65,z,1,1,1)
        bead(tx,1.51,z,.09,0xffcc7a,lit)
        if(x===0) light(tx,1.45,z,0xffb250,5,3.4)
        halo.add(tx,1.43,z,0xffa443,1.7)
        if(x===0) sign(x,.6,z+.5*d+.07,1.61,.38,0,'备 件 台','#673034')
        if(z>0) {
          gift(x+w*.32,1,z,.55,.42,.5)
          gift(x+w*.16,1,z+.11,.44,.28,.39)
          block(x-.12,1.012,z,.48,.021,.32,cream,0,.15)
          block(x-.08,1.04,z+.11,.31,.02,.025,red,0,.44)
        }
      }
    } else if(kind==='rack'){
      const depth=Math.min(w,d), n=Math.max(1,Math.floor(length/.74)), slot=length/n
      local(0,0,1.63,length,.1,3.24,0x373131)
      for(let j=0;j<=4;j++) local(0,0,.12+j*.76,length,depth,.11,0x755542)
      for(const s of [-1,1]) {
        for(const t of [-1,1]) local(s*(length/2-.055),t*(depth/2-.055),1.68,.11,.11,3.36,0x36484b)
        for(let j=0;j<4;j++) {
          local(0,s*(depth/2-.017),.1+j*.76,length,.034,.06,brass)
          for(let i=0;i<n;i++) {
            const pos=slot*(i+.5)-length/2
            const side=s*depth*.262
            const W=slot*(.82+random()*.135),D=depth*.415
            const height=.32+random()*.34
            gift(x+(wide?pos:side),.18+j*.76,z+(wide?side:pos),wide?W:D,height,wide?D:W)
            if((i+j)%3===0){
              for(const dir of [-1,1])part(ball,solid,brass,x+side,.19+j*.76+height,z+pos+dir*.082,.068,.048,.088,dir*.28)
            }
            if((i+j)%2===0){
              local(pos+.12,side+s*D*.508,.34+j*.76,.146,.012,.096,cream)
              local(pos+.12,side+s*D*.52,.34+j*.76,.09,.012,.016,iron)
            }
          }
        }
        const heading=wide?s*PI/2:s===1?0:PI
        sign(x+(wide?s*(w/2+.02):0),2.83,z+(wide?0:s*(d/2+.02)),depth,.45,heading,
          z<0?'姓名联':'住址联','#e0d5b8','#45353b')
      }
    } else if(kind==='crate'){
      const nx=Math.max(1,Math.round(w/1.3)), nz=Math.max(1,Math.round(d/1.3))
      const W=w/nx,D=d/nz
      for(let a=0;a<nx;a++) for(let b=0;b<nz;b++){
        const X=x-w/2+W*(a+.5),Z=z-d/2+D*(b+.5)
        for(let j=0;j<2;j++){
          const y=.415+j*.82
          block(X,y,Z,W-.065,.80,D-.065,pick([0x845938,0x805438,0x926a4b]))
          for(const s of [-1,1]) {
            if(j===1&&a===0&&b===nz-1) {
              block(X,y,Z+s*D/2,.4,.25,.02,0xd8b88b)
              for(let l=0;l<4;l++)block(X-.063,y+.073-.046*l,Z+s*(D/2+.015),.17,.02,.009,0x674635)
              block(X+.103,y,Z+s*(D/2+.015),.09,.15,.01,0x932c29)
            }
            for(const t of [-1,1]) block(X+s*(W/2-.07),y,Z+t*(D/2-.07),.128,.79,.128,0x5b4031)
            block(X,y+s*.32,Z,W-.01,.12,D-.01,0x614637)
            block(X,y,Z+s*(D/2-.014),Math.hypot(W*.86,.62),.084,.025,0xac7950,Math.atan2(.62,W*.86))
          }
        }
      }
    } else if(kind==='press') {
      block(x,.49,z,w,.98,d,0x275352)
      block(x,1.01,z,w,.12,d,iron)
      for (const s of [-1,1]) {
        block(x+s*w*.42,1.62,z,w*.135,1.18,d*.77,0x6e3432)
        part(rod,solid,brass,x+s*w*.42,1.68,z+d*.37,.061,1.2,.061)
      }
      block(x,2.22,z,w,.38,d*.86,red)
      sign(x,2.22,z+.43*d+.015,w*.88,.32,0,'压 签   1225')
      root=stamp
      part(rod,solid,0xaca19a,x,1.96,z,.18,.76,.18)
      block(x,1.58,z,w*.56,.1,d*.58,iron)
      root=rooms[zone]
      block(x,1.09,z,w*.43,.04,d*.52,cream)
    } else if(kind==='lever') {
      block(x,1.04,z,w,2.08,d,0x3e4348)
      sign(x-w*.5-.025,1.81,z,d*.87,.37,-PI/2,'放 行 闸')
      block(x-w*.5,1.12,z,.06,.88,d*.56,brass)
      block(x-w*.5-.04,1.12,z,.06,.82,d*.45,iron)
      root=handle
      block(x-w*.5-.09,1.38,z,.12,.12,d*.42,red)
      root=rooms[zone]
      for (const s of [-1,1]) {
        block(x,1.26,z+s*d*.50,w*.81,1.05,.06,brass)
        block(x,1.26,z+s*d*.54,w*.58,.86,.058,iron)
        root=handle
        block(x,1.48,z+s*d*.59,w*.64,.12,.16,red)
        root=rooms[zone]
        sign(x,1.93,z+s*(d*.5+.05),w*.88,.26,s===1?0:PI,'放 行 闸')
      }
      root=ready
      bead(x,2.17,z,.16,0x8cffe4,lit)
    } else if(kind==='fence'){
      block(x,.91,z,w,1.82,d,0x392826)
      for(let i=0;i<6;i++) block(x,.16+i*.3,z,w+.08,.26,d+.08,pick([0x805443,0x715240,0x61483b]))
      for(const s of [-1,1]) for(const t of [-1,1]) block(x+s*(w/2-.04),1,z+t*(d/2-.04),.2,2,.2,0x44332a)
      block(x,1.87,z,w+.16,.1,d+.16,0x9c8169)
      // A motionless wooden reindeer peers over the closed stable door.
      part(ball,solid,0x694331,x,2.07,z,.42,.76,.39)
      part(ball,solid,0x966343,x,2.53,z+.16,.37,.42,.52)
      part(ball,solid,0xbb9369,x,2.42,z+.50,.27,.22,.24)
      bead(x,2.46,z+.69,.119,red)
      for (const s of [-1,1]) {
        bead(x+s*.2,2.63,z+.51,.058,0x1b1718)
        bead(x+s*.2,2.65,z+.55,.018,cream,lit)
        part(ball,solid,0x965a40,x+.38*s,2.81,z,.24,.106,.1,0,0,s*.6)
        block(x+.39*s,3.13,z,.096,.87,.092,0xbc9a73,-s*.56)
        block(x+.33*s,3.36,z,.062,.43,.081,0xe0c396,s*.12)
        block(x+.62*s,3.38,z,.07,.37,.08,0xd5b98d,-s*.93)
        block(x+.74*s,3.59,z,.07,.25,.08,0xe4c89a)
      }
      block(x,2.06,z+.25,.62,.12,.26,red)
      bead(x,1.99,z+.4,.11,brass)
    } else if(kind==='sled') {
      const depth=Math.min(w,d)
      local(0,0,.51,length*.87,depth*.85,.27,0x77262b)
      local(0,0,.72,length*.67,depth*.74,.22,0x4d2527)
      local(-length*.35,0,1.05,length*.13,depth*.86,.89,red)
      const back=x-length*.415
      for(const h of [.64,1.49])block(back,h,z,.085,.06,d*.89,brass)
      for(const s of [-1,1]){
        const Z=z+s*d*.412
        block(back,1.095,Z,.07,.93,.068,brass)
        bead(back,1.60,Z,.076,brass)
        block(back,1.76,Z,.11,.22,.11,0xffd68a,0,0,lit)
        for(const h of [1.66,1.86])part(rod,solid,iron,back,h,Z,.102,.042,.102)
        halo.add(back-.07,1.76,Z,0xff8526,.95)
        // Painted wing details flanking the star medallion.
        for(let j=0;j<3;j++){
          const wing=.36-j*.063
          block(back-.018,1.21-.108*j,z+s*(.29+wing*.5),.028,.049,wing,brass)
          bead(back-.03,.84,z+s*.53,.034,cream)
        }
      }
      part(rod,solid,brass,back-.02,1.082,z,.322,.063,.322,0,0,PI/2)
      part(rod,solid,0x122f31,back-.06,1.082,z,.292,.041,.292,0,0,PI/2)
      for(let j=0;j<10;j++){
        const phi=(j+.5)*PI/5
        bead(back-.08,1.082+.248*Math.sin(phi),z+.248*Math.cos(phi),.015,brass)
      }
      const emblem=new THREE.Shape()
      for(let j=0;j<10;j++){
        const phi=PI*2*j/10
        const a=j%2?.094:.227
        if(!j)emblem.moveTo(0,a)
        else emblem.lineTo(Math.sin(phi)*a,Math.cos(phi)*a)
      }
      part(new THREE.ExtrudeGeometry(emblem,{bevelEnabled:false,depth:.02}),solid,0xffce73,back-.09,1.082,z,1,1,1,0,-PI/2)
      for(const s of [-1,1]) {
        local(0,s*depth*.39,.10,length,.11,.14,brass)
        for(const t of [-1,1]) local(t*length*.31,s*depth*.39,.31,.11,.11,.38,brass)
        local(-length*.06,s*depth*.42,.83,length*.74,.11,.42,red)
        local(-length*.06,s*depth*.42,1.06,length*.75,.12,.066,brass)
        for(let j=0;j<10;j++) {
          const a=PI*j/10
          local(length*.41+.17*Math.sin(a),s*depth*.39,.37-.27*Math.cos(a),.105,.11,.108,brass)
        }
      }
    }
  }
  root=rooms[0]
  for(const s of [-1,1]){
    // Factory print is repeated on the dispatch envelopes.
    block(s*3.85,3.08,-9.54,1.74,2.61,.075,red)
    block(s*3.85,4.39,-9.54,1.98,.094,.11,brass)
    block(s*3.85,1.87,-9.54,1.74,.105,.09,brass)
    part(plane,posters[0],0xffffff,s*3.85,3.42,-9.485,1.43,1.68,1)
    sign(s*3.85,2.47,-9.46,1.54,.51,0,'№ 1225')
    sign(s*3.75,2.24,9.52,3.5,.87,PI,s>0?'◀  货架库':'备件台  ↑','#34453d')
    for(const X of [2.7,6.6,9.8]) {
      const drop=X===6.6?1.57:.97
      part(rod,solid,brass,s*X,4.87-drop/2,-3,.018,drop,.018)
      bead(s*X,4.8-drop,-3,.185,X===6.6?red:brass)
      part(rod,solid,brass,s*X,4.98-drop,-3,.06,.08,.06)
    }
  }
  for(const s of [-1,1]) {
    root=rooms[1]
    const z=8.5*s, x=s===1?27.5:22
    sign(x,1.92,s*9.51,2,.58,s===1?PI:0,s===1?'住 址 联':'姓 名 联','#254842')
    for(const dx of [-.68,.68]) for(let j=0;j<4;j++){
      block(x+dx+random()*.065,1.04+j*.068,z,.45,.066,.59,j%2?pine:0x795348,0,random()*.18)
    }
    sign(24,3.81,s*2.1,3.32,.66,-PI/2,s===1?'住址 ↓':'姓名 ↓','#53302f')
    sign(24.04,3.81,s*2.1,3.32,.66,PI/2,s===1?'住址 ↓':'姓名 ↓','#53302f')
    for(const k of [-1,1]) block(24,4.53,s*2.1+k*1.4,.043,.93,.043,iron)
    root=rooms[2]
    const Z=s*6
    part(rod,solid,0x524542,48,4.43,Z,.78,1.16,.78)
    part(rod,solid,0x453a3d,48,3.71,Z,1.02,.43,1.02)
    for(const h of [3.41,3.94]) part(rod,solid,iron,48,h,Z,1.11,.14,1.11)
    part(rod,solid,0x120e12,48,3.32,Z,.93,.049,.93)
    for(let j=0;j<16;j++){
      const a=j*PI/8
      block(48+Math.cos(a)*1.012,3.692,Z+Math.sin(a)*1.012,.15,.37,.05,j%2?brass:iron,.25,PI/2-a)
    }
    for(const k of [-1,1]) {
      sign(48+k*1.10,3.69,Z,1.63,.48,k*PI/2,s>0?'鹿厩  02':'炉房  01','#34302b')
      const X=48+k*2.78
      block(X,4.22,Z,.1,1.12,.11,iron)
      block(X,3.71,Z,.21,.28,.21,0xb14b28,0,0,lit)
    }
    part(rod,solid,0x54484a,48,4.25,Z,.21,6.6,.21,0,0,PI/2)
    sign(59.55,3.66,s*4.16,5.6,.89,-PI/2,s>0?'02   鹿 厩':'01   炉 房','#304650')
  }
  root=rooms[2]
  // Frost and freight ropes distinguish the low centre island from the indoor stock.
  for(const side of [-1,1]){
    for(let j=0;j<6;j++){
      const X=45+j*1.09
      part(ball,solid,0xbacde2,X,1.645,side*2.53,.72,.13,.42)
      block(X,1.1,side*2.77,.09,1.24,.04,0x493830)
    }
    const X=48+side*3.02
    for(let j=0;j<5;j++){
      part(ball,solid,0xbacde2,X,1.65,-2.2+j*1.1,.38,.115,.75)
    }
    sign(X+side*.024,1.18,0,2.16,.56,side*PI/2,side<0?'← 炉房   鹿厩 →':'← 鹿厩   炉房 →','#21434c')
  }
  for(const x of [40.8,55.6])garland(x,-7.3,6.7,4.38,.98)
  root=rooms[1]
  for(const x of [19,25,30]){
    block(x,3.28,0,.22,.46,2.84,iron)
    for(let k=0;k<3;k++){
      block(x,3.28,(k-1)*.58,.245,.251,.48,0x58232a)
      root=checks[k]
      block(x,3.28,(k-1)*.58,.26,.23,.45,0xff4224,0,0,lit)
      root=rooms[1]
    }
  }
  sign(48,2.25,9.51,2.36,.68,PI,'存根回收处','#354747')
  sign(59.55,3.66,0,2.54,.89,-PI/2,'放 行 闸')
  root=runway
  for(const side of [-1,1]) for(let j=0;j<10;j++) {
    const along=j<7
    const x=along ? 54-2*j : 40
    const z=side*(along?6.1:6.1-(j-7)*1.9)
    for(const s of [-1,1]) {
      block(x+(along?0:s*.13),.021,z+(along?s*.13:0),.08,.018,.39,0xffd382,0,
        (along?s:-side*s)*.75,lit)
    }
  }

  for(const [group,shapes] of batches) {
    for(const [geometry,paints] of shapes) for(const [material,parts] of paints){
      const batch=new THREE.InstancedMesh(geometry,material,parts.length)
      parts.forEach((p,i)=>{
        batch.setMatrixAt(i,p.transform)
        batch.setColorAt(i,p.color)
      })
      batch.computeBoundingSphere()
      group.add(batch)
    }
  }
  const signs=new THREE.BufferGeometry()
  signs.setAttribute('position', new THREE.Float32BufferAttribute(positions,3))
  signs.setAttribute('uv', new THREE.Float32BufferAttribute(uvs,2))
  printMap.needsUpdate=true
  scene.add(new THREE.Mesh(signs,signMaterial))

  const power=halo.finish()
  let prevTime=0,prevMask=0,pressed=-10
  function update(time:number,stage:number,mask:number,alarm=0) {
    const dt=Math.max(0,time-prevTime)
    prevTime=time
    for(const gate of gates) {
      gate.root.position.y=stage>=gate.stage ? Math.min(3.27,gate.root.position.y+dt*6.8) : 0
      gate.root.visible=gate.root.position.y<3.27
    }
    bulbs.visible=star.visible=!!(mask&2)
    power(star.visible)
    scanner.intensity=alarm*32
    for(let k=0;k<3;k++)checks[k].visible=alarm*3>k
    if((mask&16)&&!(prevMask&16)&&time>0)pressed=time
    stamp.position.y=(mask&16)?-.42*Math.max(0,1-Math.abs(time-pressed-.22)/.22):0
    handle.position.y=mask&32?Math.max(-.61,handle.position.y-dt*2.8):0
    prevMask=mask
    rim.intensity=star.visible?29:13
    treeLight.intensity=star.visible?14+Math.sin(time*3)*1.2:1.5
    ready.visible=runway.visible=!!(mask&32)
  }
  update(0,0,0)
  return update
}
