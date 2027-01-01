import * as THREE from 'three'
import {nightWindow,wearyPaint,tileFloor,haloes,toyPrint} from './printworks'

type Box = { x: number; z: number; w: number; d: number; kind: string }
type BindPart=(mesh:THREE.InstancedMesh,index:number,base:THREE.Matrix4)=>void
type Part = { transform: THREE.Matrix4; color: THREE.Color; bind?:BindPart }
const PI = Math.PI
const iron = 0x303337, brass = 0xc7914f, red = 0x952631, cream = 0xf1dfbc, pine = 0x2d5850

function texture(width: number, height: number, paint: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  paint(canvas.getContext('2d')!)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.magFilter = THREE.LinearFilter
  return map
}

export function createWorld(scene: THREE.Scene, boxes: Box[], multiplayer=false, lockerFront:number[]=[]) {
  // Keep doors in the same instanced draws as the factory. Only the active
  // door rewrites instance transforms, always relative to its closed pose.
  let bind:BindPart|undefined
  const lockerDoors:((angle:number,handle:THREE.Vector3)=>void)[]=[]
  function hingedDoor(x:number,z:number,w:number,side:number){
    const pivot=x-side*w*.4545
    const parts:{mesh:THREE.InstancedMesh,index:number,base:THREE.Matrix4}[]=[]
    bind=(mesh,index,base)=>parts.push({mesh,index,base})
    const rotation=new THREE.Matrix4(),mat=new THREE.Matrix4()
    const origin=new THREE.Matrix4().makeTranslation(-pivot,0,-z)
    let previous=0
    lockerDoors.push((angle,handle)=>{
      if(angle===previous&&!angle)return
      rotation.makeRotationY(-angle).setPosition(pivot,0,z).multiply(origin)
      if(angle!==previous)for(const {mesh,index,base} of parts){
        mesh.setMatrixAt(index,mat.multiplyMatrices(rotation,base))
        mesh.instanceMatrix.needsUpdate=true
      }
      previous=angle
      handle.set(x+.293*w*side,1.055,z+side*.154).applyMatrix4(rotation)
    })
  }
  let seed = 1225
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const pick = (colors: number[]) => colors[Math.floor(random() * colors.length)]
  const solid = new THREE.MeshLambertMaterial({map:wearyPaint()})
  const glass=new THREE.MeshBasicMaterial({map:nightWindow()})
  const northWindow=new THREE.MeshBasicMaterial({map:nightWindow(true)})
  const ceiling=6.6,roomWidth=40,roomDepth=34
  const shell=group()
  const rounded = new THREE.BoxGeometry(1,1,1,3,3,3)
  const p=rounded.getAttribute('position'),normal=rounded.getAttribute('normal')
  // Keep the broad panels planar, chamfer only the edges of painted steelwork.
  for(let i=0;i<p.count;i++){
    const v=new THREE.Vector3().fromBufferAttribute(p,i)
    const core=new THREE.Vector3(Math.sign(v.x)*.432,Math.sign(v.y)*.432,Math.sign(v.z)*.432)
    const n=new THREE.Vector3(Math.abs(v.x)>.4?Math.sign(v.x):0,
      Math.abs(v.y)>.4?Math.sign(v.y):0,Math.abs(v.z)>.4?Math.sign(v.z):0).normalize()
    core.addScaledVector(n,.068)
    p.setXYZ(i,core.x,core.y,core.z)
    normal.setXYZ(i,n.x,n.y,n.z)
  }
  const oval=new THREE.IcosahedronGeometry(1,1)
  const ring=new THREE.TorusGeometry(1,.063,5,20)
  const tube=new THREE.CylinderGeometry(1,1,1,6)
  const dial=new THREE.CircleGeometry(1,24)
  const handleArc=new THREE.TorusGeometry(1,.15,5,10,PI)
  const deskShade=new THREE.LatheGeometry([[.26,0],[.26,.046],[.122,.22],[.079,.229],[.079,.28],[0,.28]].map(([x,y])=>new THREE.Vector2(x,y)),10)
  const roller=new THREE.CylinderGeometry(1,1,1,12)
  const starShape=new THREE.Shape()
  for(let i=0;i<10;i++){
    const a=PI*.5+PI*i/5,r=i%2?.46:1
    if(!i)starShape.moveTo(0,1)
    else starShape.lineTo(Math.cos(a)*r,Math.sin(a)*r)
  }
  starShape.closePath()
  const starGeo=new THREE.ExtrudeGeometry(starShape,{depth:.17,bevelEnabled:false})
  starGeo.center()
  const posters=[0,1,2].map(i=>new THREE.MeshBasicMaterial({map:toyPrint(i),color:0x897364}))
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
  const stamp=group(),handle=group(),sleigh=group()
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
    paints.get(material)!.push({transform:matrix.matrix.clone(), color:new THREE.Color(color),bind})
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
  scene.add(new THREE.HemisphereLight(0x849caf,0x514452,.21))
  const moon = new THREE.DirectionalLight(0x7286a0,0.26)
  moon.position.set(-4,8,4)
  scene.add(moon)
  // The next live fixtures are more than 45 m beyond the tree. Reuse their
  // four light slots along the corridor to avoid paying for all rooms per pixel.
  const treeLight=light(0,2.45,1.9,0xffac3d,0,7)
  const rim=light(-1.1,2.8,-1.9,0xf1733b,11,7)
  const bench=light(5.2,3.46,5.27,0xffbd78,11,7.4)
  const task=light(-.6,3.15,-13,0xeeac5c,15,6.22)
  const station=(lamp:THREE.PointLight,x:number,y:number,z:number,tint:number,power:number,reach:number)=>{
    lamp.position.set(x,y,z)
    lamp.color.setHex(tint)
    lamp.intensity=power
    lamp.distance=reach
  }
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
  const curved=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,a=0)=>
    part(rounded,solid,c,x,y,z,w,h,d,0,a)
  const ellipsoid=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,tilt=0)=>
    part(oval,solid,c,x,y,z,w,h,d,0,0,tilt)
  const spill=new THREE.MeshBasicMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    map:texture(64,64,g=>{
      const grad=g.createRadialGradient(32,32,1,32,32,32)
      grad.addColorStop(0,'#ffffffba');grad.addColorStop(.39,'#ffffff48')
      grad.addColorStop(1,'#ffffff00')
      g.fillStyle=grad;g.fillRect(0,0,64,64)
    })
  })
  function topper(x:number,y:number,z:number,r:number,m:THREE.Material,c:number) {
    part(starGeo,m,c,x,y,z,r,r,r)
  }
  // Accordion paper decorations in the rafters, like the displays in the reference shop.
  function pleated(top:number){
    const geo=new THREE.CylinderGeometry(top,1,1,24,1)
    const pos=geo.getAttribute('position')
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i)
      const a=Math.atan2(x,z),u=1+.145*Math.cos(12*a)
      pos.setX(i,x*u);pos.setZ(i,z*u)
    }
    geo.computeVertexNormals()
    return geo
  }
  const cone=pleated(.085),cuff=pleated(.91)
  function paperToy(x:number,z:number,y:number,s:number,hat:boolean){
    part(tube,solid,0xa58a69,x,(ceiling+y)/2,z,.011,ceiling-y,.011)
    if(hat){
      part(cone,solid,0xca3131,x,y-.44*s,z,s*.413,s*.88,s*.413)
      part(cuff,solid,cream,x,y-.9*s,z,s*.455,s*.153,s*.455)
      bead(x,y,z,.119*s,cream)
    } else {
      for(let i=0;i<3;i++){
        const r=(.233+.084*i)*s
        part(cone,solid,i===2?0x32775e:0x438366,x,y-(.239+.251*i)*s,z,r,.46*s,r)
      }
      topper(x,y,z,.102*s,solid,brass)
    }
  }
  function bear(x:number,y:number,z:number,s:number) {
    const hide=pick([0xc47c44,0xa26333,0x99745a])
    ellipsoid(x,y+.45*s,z,.346*s,.416*s,.293*s,hide)
    ellipsoid(x,y+.905*s,z,.426*s,.344*s,.327*s,hide)
    for(const side of [-1,1]){
      const X=x+side*.325*s
      ellipsoid(X,y+1.111*s,z,.15*s,.15*s,.11*s,hide)
      ellipsoid(X,y+1.111*s,z+.071*s,.093*s,.096*s,.058*s,0xd6a477)
      ellipsoid(X,y+.466*s,z,.124*s,.244*s,.11*s,hide,side*.43)
      ellipsoid(x+side*.245*s,y+.14*s,z+.18*s,.178*s,.148*s,.237*s,hide)
      ellipsoid(x+side*.245*s,y+.14*s,z+.367*s,.11*s,.119*s,.075*s,0xd8b897)
      bead(x+side*.159*s,y+.934*s,z+.304*s,.038*s,0x170f11)
      ellipsoid(x+.081*s*side,y+.64*s,z+.292*s,.113*s,.073*s,.049*s,red,side*.34)
    }
    ellipsoid(x,y+.805*s,z+.293*s,.19*s,.118*s,.088*s,0xe6bb8b)
    ellipsoid(x,y+.84*s,z+.38*s,.063*s,.041*s,.038*s,0x2a1821)
    bead(x,y+.64*s,z+.309*s,.058*s,red)
  }
  function clockFace(x:number,z:number,y:number,a:number,r:number) {
    const point=(radius:number,offset:number)=>[x+Math.sin(a)*radius+Math.cos(a)*offset,z+Math.cos(a)*radius-Math.sin(a)*offset]
    part(roller,solid,0x27504e,x,y,z,r,.25,r,PI/2,a)
    const [u,v]=point(.127,0)
    part(dial,lit,0xa18257,u,y,v,r*.91,r*.91,1,0,a)
    part(ring,solid,brass,u,y,v,.89*r,.89*r,r,0,a)
    for(let i=0;i<12;i++){
      const phi=PI*i/6,[X,Z]=point(.145,.71*r*Math.sin(phi))
      block(X,y+.71*r*Math.cos(phi),Z,.036*r,.139*r,.029,0x15181a,-phi,a)
    }
    for(const [angle,length] of [[.32,.61],[1.42,.44]]){
      const [X,Z]=point(.173,.5*length*r*Math.sin(angle))
      block(X,y+.5*length*r*Math.cos(angle),Z,.064*r,length*r,.037,0x342824,-angle,a)
    }
    const [X,Z]=point(.201,0)
    bead(X,y,Z,.073*r,red)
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
    const n = Math.ceil(width/.365)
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
  // Painted trusses, end windows and work lights remain legible above the tall aisles.
  // Ceiling reflections are baked into the tile.
  const fluorescent=new THREE.MeshBasicMaterial({toneMapped:false})
  for (let r=0;r<3;r++) {
    root=rooms[r]
    const x=roomWidth*r, lamps:[number,number,number][]=[]
    const beam=[0xa67a43,0x5c7771,0x515a68][r]
    const cold=[0xf8d7aa,0xc9e1cc,0xb4c6f6][r]
    for(const side of [-1,1]){
      const a=side>0?-PI/2:PI/2
      for(const s of [-1,1]){
        const px=x+side*19.48
        // Pictures need a continuous backing and clearance at cross walls.
        const wallX=x+side*20
        if(!boxes.some(b=>b.kind==='wall'&&Math.abs(b.x-wallX)<.1&&Math.abs(b.z-s*8.8)+1<b.d/2)||
           boxes.some(b=>b.kind==='wall'&&b.w>b.d&&Math.abs(b.z-s*8.8)<1.15&&Math.abs(px-b.x)<b.w/2+.25))continue
        block(px,2.67,s*8.8,.07,2.56,1.69,0x533529)
        part(plane,posters[r],0xffffff,px-side*.046,2.67,s*8.8,1.56,2.44,1,0,a)
      }
      const yaw=side>0?PI:0
      for(const dx of [-13,0,13]){
        // Limit each bay to its intact facade. Reserve the sliding rail on
        // both jambs as well as the sill and any internal perpendicular wall.
        const Z=side*16.54
        const spans=boxes.filter(b=>b.kind==='wall'&&b.z===side*17&&b.w>b.d)
          .map(b=>[Math.max(x+dx-6.46,b.x-b.w/2+1.21),Math.min(x+dx+6.46,b.x+b.w/2-1.21)])
        for(const wall of boxes.filter(b=>b.kind==='wall'&&b.d>b.w&&Math.abs(b.z-Z)<b.d/2+.42)){
          for(const span of [...spans]){
            if(wall.x<span[0]-.3||wall.x>span[1]+.3)continue
            spans.push([wall.x+.3,span[1]]);span[1]=wall.x-.3
          }
        }
        const [left,right]=spans.sort((a,b)=>b[1]-b[0]-a[1]+a[0])[0]??[0,0]
        if(right-left<3)continue
        const scale=Math.min(1,(right-left)/5.74)
        const X=THREE.MathUtils.clamp(x+dx,left+2.87*scale,right-2.87*scale)
        block(X,3.34,Z,5.57*scale,3.33,.12,iron)
        const moonlight=r===0&&dx===0&&side<0
        const tint=moonlight?0xd5f3ff:dx===0?0x607897:0x8098a8
        part(plane,moonlight?northWindow:glass,tint,X,3.34,Z-side*.092,5.35*scale,3.1,1,0,yaw)
        for(let j=0;j<18;j++) {
          const h=.11+.36*random()
          part(newIcicle,solid,0xd6f5ff,X+(-2.52+j*.29)*scale,4.9-h*.5,Z-side*.184,.049,h,.049)
        }
        for(const col of [-1,0,1]) block(X+col*1.34*scale,3.34,Z-side*.115,.079,3.19,.1,iron)
        block(X,3.31,Z-side*.122,5.49*scale,.09,.081,iron)
        block(X,1.77,Z-side*.128,5.74*scale,.166,.35,0x79818e)
        block(X,1.88,Z-side*.144,5.52*scale,.055,.24,0x98afbe)
      }
    }
    block(x,ceiling+.08,0,roomWidth,.16,roomDepth,0x423d3a)
    for(let z=-15;z<16;z+=5) {
      block(x,6.27,z,40,.46,.164,beam)
      for(const h of [6.07,6.5]) block(x,h,z,40,.049,.309,iron)
      for(const side of [-1,1]){
        block(x+side*18.91,5.63,z,2.49,.167,.149,beam,side*.62)
      }
    }
    for(const dx of [-15,-7.5,7.5,15]) {
      part(rod,solid,dx<0?0x765145:0x69706a,x+dx,5.83,0,.143,34,.143,PI/2)
      for(let z=-15;z<=15;z+=5) {
        part(rod,solid,iron,x+dx,5.83,z,.185,.14,.185,PI/2)
        block(x+dx,6.13,z,.065,.69,.065,iron)
      }
    }
    for(const dx of [-15,-7.5,0,7.5,15]){
      for(const z of [-12.5,-5,5,12.5]){
        const X=x+dx,h=5.56
        for(const s of [-1,1])part(tube,solid,iron,X+s*.79,6.05,z,.016,.89,.016)
        curved(X,h,z,2.58,.203,.62,0x565553)
        const working=(dx===0&&z<0&&r===0)||random()>.56
        for(const k of [-1,1]){
          part(tube,working?fluorescent:solid,working?cold:0x747473,X,h-.143,z+k*.147,.043,2.27,.043,0,0,PI/2)
        }
        if(working){
          lamps.push([dx,z,4.67])
          halo.add(X,h-.23,z,cold,1.65)
        }
      }
    }
    part(plane,tileFloor(r,lamps),0xffffff,x,0,0,40,34,1,-PI/2)
    if(r===0){
      for(const z of [-10.41,1.24,12.65]){
        part(tube,solid,0x847459,0,5.86,z,.021,39.6,.021,0,0,PI/2)
        for(let j=-8;j<=8;j++) if(Math.abs(j)>0){
          paperToy(j*2.22,z,4.93+random()*.83,.79+random()*.45,j%2===0)
        }
      }
      for(const dx of [-12,-4,4,12])garland(dx,-.7,8,5.98,1.17)
      for(const side of [-1,1]){
        for(let i=0;i<3;i++){
          const h=2.97+i*.246,X=side*(2.38+i*.568)
          part(tube,solid,brass,X,(h+5.65)/2,-.61,.011,5.65-h,.011)
          topper(X,h,-.61,.15+i*.033,solid,brass)
        }
      }
      // Raised parcels on a looping overhead belt, above eye level and the aisle.
      for(const dx of [-11,12]){
        for(const s of [-1,1]) block(dx+s*.55,4.39,0,.134,.144,33,beam)
        for(let j=-14;j<=14;j+=2){
          part(tube,solid,iron,dx,4.36,j,.076,1.13,.076,0,0,PI/2)
          if(j%4===0){
            gift(dx,4.42,j,.8,.62,.97)
            for(const s of [-1,1])part(tube,solid,iron,dx+s*.55,5.39,j,.039,2.21,.039)
          }
        }
      }
    } else if(r===1){
      for(const X of [27,42,53]){
        // Large double-sided clocks provide orientation across the rows.
        part(tube,solid,iron,X,5.71,0,.043,1.42,.043)
        for(const s of [-1,1])clockFace(X+.127*s,0,4.54,s*PI/2,.724)
      }
    } else {
      for(const X of [67,92])garland(X,-8.3,11,5.63,.89)
    }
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
        if(!multiplayer&&j%3===0){
          bead(bx,y+dy,bz,.043,color,lit)
          halo.add(bx+Math.sin(a)*.058,y+dy,bz+Math.cos(a)*.058,color,.95)
        }
        if(j%2===0){
          const l=radius*.36
          part(ball,solid,[0x174436,0x1b573b,0x226044][j%3],x+Math.sin(a)*radius*.75,y+.13,z+Math.cos(a)*radius*.75,.155,.13,l,.39,a)
        }
        if(!multiplayer&&j%3===1) {
          ellipsoid(X,y+dy-.08,Z,.114,.128,.114,pick([0xdc3936,0xffb654,0xb12023,0xf4e2d1]))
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
    curved(x,.5,z+r,.61,.76,.18,iron)
    curved(x,.51,z+r+.11,.49,.55,.053,brass)
    topper(x,.51,z+r+.18,.21,solid,iron)
    part(rod,solid,brass,x,3.95,z,.045,.37,.045)
    root=star
    topper(x,4.25,z,.46,lit,0xffdf82)
    topper(x,4.25,z,.31,lit,0xfff2cd)
    for(const flip of [-1,1])halo.add(x,4.25,z+.12*flip,0xffdf83,4,true)
    root=room
  }


  const treePos=boxes.find(b=>b.kind==='tree')!
  for(const {x,z,w,d,kind} of boxes) {
    if(kind==='scenery'||kind==='parcel'||kind==='door'||kind==='opened')continue
    const zone=Math.max(0,Math.min(2,Math.round(x/roomWidth)))
    root=rooms[zone]
    const wide=w>d,length=Math.max(w,d)
    const local=(u:number,v:number,h:number,W:number,D:number,H:number,c:number)=>
      block(x+(wide?u:v),h,z+(wide?v:u),wide?W:D,H,wide?D:W,c)
    if(kind==='wall'){
      root=shell
      // Break long facade textures into regular bays instead of stretching one large panel.
      const width=Math.min(w,d),bays=Math.max(1,Math.round(length/4))
      for(let j=0;j<bays;j++) {
        const pos=(j+.5-bays/2)*length/bays
        const room=Math.max(0,Math.min(2,Math.round((x+(wide?pos:0))/roomWidth)))
        local(pos,0,ceiling/2,length/bays,width,ceiling,[0x958472,0x85908b,0x6b797f][room])
        local(pos,0,.69,length/bays,width+.04,1.38,[pine,0x325252,0x324456][room])
        local(pos,0,.12,length/bays,width+.10,.24,iron)
        local(pos,0,1.42,length/bays,width+.10,.1,0x4a3737)
        local(pos,0,1.51,length/bays,width+.05,.054,brass)
        local(pos,0,6.26,length/bays,width+.155,.47,0x383135)
        if(j>0){
          const seam=pos-.5*length/bays
          local(seam,0,3.19,.16,width+.122,6.38,iron)
          local(seam,0,3.19,.044,width+.147,6.38,0x71655c)
          local(seam,0,.42,.29,width+.167,.84,iron)
        }
      }
      continue
    }
    if(kind==='gate'){
      root=shell
      const gate=x<40?1:2
      block(x,4.9,z,w+.24,3.4,d,iron)
      for (const s of [-1,1]){
        block(x,1.65,z+s*(d/2+.02),w+.33,3.3,.18,0x695a47)
        curved(x+s*(w/2+.195),3.64,z,.32,.87,d+.11,0x6b4944)
        block(x+s*(w/2+.37),3.27,z,.11,.056,d*.92,0xae7841,0,0,lit)
        for(const t of [-1,1]){
          part(rod,solid,red,x+t*.23,1.68,z+s*2.48,.107,3.32,.107)
          part(rod,solid,brass,x+t*.23,2.89,z+s*2.48,.132,.12,.132)
          bead(x+t*.66,3.62,z+s*1.87,.103,0xd98d42,lit)
          halo.add(x+t*.74,3.62,z+s*1.87,0xd88b46,.95)
        }
        // Painted candy canes, recessed feet and a band of brass around each control gate.
        part(handleArc,solid,red,x+s*.62,3.76,z,.36,.38,.39,0,PI/2)
        for(const t of [-1,1]){
          for(let k=0;k<3;k++)part(rod,solid,k%2?cream:red,x+s*.62,3.725-.134*k,z+t*.36,.053,.136,.053)
        }
      }
      root=group()
      gates.push({root,stage:gate})
      block(x,1.62,z,w,3.24,d,0x3e4849)
      for(let j=0;j<16;j++) block(x,.1+j*.2,z,w+.035,.16,d-.03,0x646361)
      block(x,.25,z,w+.05,.35,d,iron)
      for(let j=0;j<10;j++) block(x,.25,z+(j-4.5)*d/10,w+.08,.34,d/20,brass)
      continue
    }
    if(!multiplayer||kind!=='sled')shade(x,z,w,d)
    if(kind==='tree') {
      christmasTree(x,z,Math.min(w,d)*.5)
    } else if(kind==='locker') {
      const front=lockerFront[lockerDoors.length]??1
      if(multiplayer){
        curved(x,1.18,z-front*(d-.082)/2,w,2.36,.082,0x354840)
        curved(x,.071,z,w,.142,d,0x354840)
        for(const s of [-1,1])curved(x+s*(w-.077)/2,1.18,z,.077,2.36,d,0x354840)
      }else curved(x,1.18,z,w,2.36,d,0x354840)
      curved(x,2.27,z,w+.049,.23,d+.074,0x617469)
      for(const s of multiplayer?[front]:[-1,1]){
        const f=z+s*d*.5
        if(multiplayer)hingedDoor(x,f,w,s)
        curved(x,1.19,f,w*.909,2.141,.059,0x516f65)
        const h=x+.293*w*s
        for(let j=0;j<5;j++){
          part(box,solid,0x151e1e,x,1.875-j*.091,f+s*.039,w*.614,.059,.026)
          part(box,solid,0x899b85,x,1.9-j*.091,f+s*.065,w*.667,.036,.07,-s*.46)
          block(x,.277+j*.084,f+s*.045,w*.566,.043,.022,0x293739)
          block(h-.095*s+random()*.122,1.1-.037*j,f+s*.039,.097+random()*.052,.014,.013,0x9d9270,.68*s)
        }
        part(plane,spill,0xeaba77,h,1.091,f+s*.047,.65,.78,1,0,s>0?0:PI)
        part(handleArc,solid,brass,h,1.055,f+s*.057,.225,.116,.166,0,-s*PI/2,-PI/2)
        for(const dy of [-.214,.214])bead(h,1.055+dy,f+s*.059,.038,brass)
        block(h,1.29,f+s*.087,.081,.024,.046,0xd2ac70,0,0,lit)
        bind=undefined
        if(!multiplayer)halo.add(h,1.29,f+s*.103,0xccac72,.42)
      }
      for(const s of [-1,1]){
        for(let j=0;j<4;j++)block(x+w*.499*s,1.89-.074*j,z,.017,.034,d*.64,0x17231f)
      }
    } else if(kind==='desk'){
      curved(x,.48,z,w*.977,.933,d*.98,pine)
      curved(x,.929,z,w,.142,d,0x976d49)
      block(x,.819,z,w,.046,d,brass)
      const cols=Math.max(2,Math.round(w/1.37))
      for(let i=0;i<cols;i++){
        const X=x+(i+.5-cols/2)*w/cols
        for(let k=0;k<3;k++){
          block(X,.211+k*.232,z,.916*w/cols,.208,d+.01,0x385444)
          block(X,.225+k*.232,z,.382*w/cols,.031,d+.085,0x977143)
        }
      }
      const target=(zone===0&&x===0)||Math.abs(z)>17
      if(target || zone===0){
        const tx=x-Math.max(0,w*.5-Math.min(.66,w*.23))
        part(rod,solid,iron,tx,1.3,z,.031,.6,.031)
        part(roller,solid,iron,tx,1.04,z,.163,.069,.163)
        part(deskShade,solid,red,tx,1.484,z,1,1,1)
        bead(tx,1.483,z,.079,target?0xffcb73:0x6d6260,target?lit:solid)
        if(target){
          halo.add(tx,1.41,z,0xffbe66,.81)
          part(plane,spill,0xffc174,tx,1.009,z,Math.min(1.26,w*.43),Math.min(.91,d*.92),1,-PI/2)
        }
      }
      if(target&&zone===1){
        for(let j=0;j<4;j++)block(x+.67+random()*.046,1.037+j*.069,z,.45,.066,.56,j%2?pine:0x795348,0,random()*.18)
      }
      if(!target){
        if(zone===0&&(x===6||x===-7||x===-10||x===16))bear(x+.41,1,z,.86)
        else gift(x+.14*w,1,z,.76,.47,.58)
        gift(x+w*.34,1,z,.49,.361,.46)
        block(x-.473,1.012,z,.451,.021,.32,cream,0,.15)
        block(x-.438,1.033,z+.093,.298,.017,.025,red,0,.44)
      }
    } else if(kind==='rack'){
      const depth=Math.min(w,d), n=Math.max(1,Math.floor(length/.826)), slot=length/n
      local(0,0,1.63,length,.1,3.24,0x373131)
      for(let j=0;j<=4;j++) local(0,0,.12+j*.76,length,depth,.11,0x755542)
      for(const s of [-1,1]) {
        for(const t of [-1,1]) {
          const X=x+(wide?t:s)*(w/2-.065),Z=z+(wide?s:t)*(d/2-.065)
          part(tube,solid,0x495054,X,1.71,Z,.083,3.42,.083)
          part(tube,solid,0x805c44,X,.16,Z,.128,.32,.128)
          bead(X,3.45,Z,.091,0x96733c)
        }
        for(let j=0;j<4;j++) {
          local(0,s*(depth/2-.017),.1+j*.76,length,.034,.06,brass)
          for(let i=0;i<n;i++) {
            const pos=slot*(i+.5)-length/2,side=s*depth*.262,y=.18+j*.76
            const W=slot*(.74+random()*.218),D=depth*.415
            const h=.36+random()*.291,X=x+(wide?pos:side),Z=z+(wide?side:pos)
            if((i+j*2)%5===0){
              const r=Math.min(W,D)*.46
              part(rod,solid,pick([pine,red,0xb99a68,0x526383]),X,y+h*.5,Z,r,h,r)
              part(rod,solid,brass,X,y+h-.046,Z,r+.016,.079,r+.016)
            }else{
              gift(X,y,Z,wide?W:D,h,wide?D:W)
              if((i+j)%4===0)for(const dir of [-1,1])
                part(ball,solid,brass,X,y+.036+h,Z+dir*.082,.068,.048,.088,dir*.28)
            }
            if((i+j)%2===0){
              local(pos+.12,side+s*D*.508,.34+j*.76,.146,.012,.096,cream)
              local(pos+.12,side+s*D*.52,.34+j*.76,.09,.012,.016,iron)
            }
          }
        }
        // Series of embossed covers at the end of each aisle.
        const X=x+(wide?s*(w/2+.037):0),Z=z+(wide?0:s*(d/2+.037))
        const a=wide?s*PI/2:s>0?0:PI
        local(s*(length/2+.016),0,2.7,.034,depth*.60,.70,iron)
        const faceTint=z<=0?0xc18c47:0x74aeaa
        if(z<=0){
          part(dial,lit,faceTint,X,2.792,Z,.115,.115,1,0,a)
          part(dial,lit,faceTint,X,2.538,Z,.218,.107,1,0,a)
        }else{
          const out=.014*s
          block(X,2.71,Z,.47,.285,.016,faceTint,0,a,lit)
          for(const t of [-1,1]){
            block(X+(wide?out:t*.116),2.769,Z+(wide?t*.116:out),.275,.027,.02,iron,s*t*.5,a)
          }
        }
      }
      if(x===27||x===53)bear(x,3.219,z,.77)
    } else if(kind==='crate'){
      if(w===10&&d===11){
        // The central baggage turntable, a corrugated skirt with brass tie-down points.
        curved(x,.77,z,w,1.54,d,0x394348)
        for(const s of [-1,1]){
          for(let i=-7;i<=7;i++){
            const u=i*.632
            part(tube,solid,0x716457,x+u,.763,z+s*d*.496,.089,1.529,.089)
            part(tube,solid,0x716457,x+s*w*.496,.763,z+u,.089,1.529,.089)
          }
          for(const y of [.19,1.431]){
            block(x,y,z+s*d*.497,w*.923,.079,.13,brass)
            block(x+s*w*.497,y,z,.13,.079,d*.924,brass)
          }
        }
        for(let j=0;j<19;j++){
          const a=j*2*PI/19
          const X=x+Math.sin(a)*3.96,Z=z+Math.cos(a)*4.3
          ellipsoid(X,2.054,Z,.76,.83,.761,0x77523e)
          part(tube,solid,brass,X,2.75,Z,.181,.096,.181)
          part(cone,solid,0x705046,X,2.877,Z,.22,.24,.22,PI)
        }
        // A giant unwrapped plush bear riding on the carousel.
        bear(x,1.495,z,3.2)
      }else{
        const nx=Math.max(1,Math.round(w/1.46)),nz=Math.max(1,Math.round(d/1.46))
        const W=w/nx,D=d/nz
        for(let a=0;a<nx;a++)for(let b=0;b<nz;b++){
          const X=x-w/2+W*(a+.5),Z=z-d/2+D*(b+.5)
          if(a===nx-1&&b===0&&zone===0&&x!==-5&&x!==4){
            const r=Math.min(W,D)*.476
            part(roller,solid,0x43655f,X,.822,Z,r,1.644,r)
            for(const y of [.082,.48,1.21,1.57])part(roller,solid,iron,X,y,Z,r*1.03,.077,r*1.03)
            part(tube,solid,brass,X+.28,1.682,Z,.085,.068,.085)
            continue
          }
          for(let j=0;j<2;j++){
            const y=.411+j*.82
            block(X,y,Z,W-.082,.80,D-.082,pick([0x775337,0x805438,0x926a4b]))
            for(const s of [-1,1]) {
              if(j===1&&a===0&&b===nz-1) {
                block(X,y,Z+s*D/2,.4,.25,.02,0xd8b88b)
                for(let l=0;l<4;l++)block(X-.063,y+.073-.046*l,Z+s*(D/2+.015),.17,.02,.009,0x674635)
                block(X+.103,y,Z+s*(D/2+.015),.09,.15,.01,0x932c29)
              }
              for(const t of [-1,1])block(X+s*(W/2-.07),y,Z+t*(D/2-.07),.128,.79,.128,0x5b4031)
              block(X,y+s*.32,Z,W-.01,.12,D-.01,0x614637)
              block(X,y,Z+s*(D/2-.014),Math.hypot(W*.86,.62),.084,.025,0xac7950,Math.atan2(.62,W*.86))
            }
          }
          if(zone===2)part(ball,solid,0xbbcbd9,X,1.641,Z,W*.681,.143,D*.614)
        }
        if(zone===0&&(x===4||x===-5)){
          const side=Math.sign(x)
          bear(x-side*w*.276,1.635,z+d*.218,1.083)
          const X=x+side*w*.192
          gift(X,1.636,z,.76,.46,.62)
          gift(X-.081,2.098,z,.56,.53,.51)
        }
      }
    } else if(kind==='press'){
      curved(x,.468,z,w,.936,d,0x275352)
      curved(x,.986,z,w,.153,d,0x33363b)
      for(const s of [-1,1]){
        curved(x+s*w*.424,1.61,z,w*.142,1.36,d*.82,0x813739)
        for(const t of [-1,1]) {
          part(rod,solid,brass,x+s*w*.421,1.68,z+t*d*.399,.076,1.26,.076)
          part(rod,solid,iron,x+s*w*.421,1.147,z+t*d*.399,.104,.191,.104)
        }
      }
      curved(x,2.26,z,w,.446,d*.921,red)
      part(roller,solid,0x64383c,x,2.568,z,.37,.276,.37)
      for(let i=-1;i<=1;i++) {
        const X=x+.246*i
        bead(X,2.262,z+.75,.069,i===0?0xdaa048:0x543428,i===0?lit:solid)
      }
      root=stamp
      part(roller,solid,0xaca19a,x,1.961,z,.21,.77,.21)
      curved(x,1.592,z,w*.562,.124,d*.588,iron)
      root=rooms[zone]
      block(x,1.09,z,w*.43,.04,d*.52,cream)
    }else if(kind==='lever'){
      curved(x,1.04,z,w,2.08,d,0x474c50)
      block(x-w*.5,1.12,z,.06,.88,d*.56,brass)
      block(x-w*.5-.04,1.12,z,.06,.82,d*.45,iron)
      root=handle
      part(roller,solid,red,x-w*.5-.126,1.38,z,.097,d*.439,.097,PI/2)
      root=rooms[zone]
      part(dial,lit,0x998b6f,x-w*.5-.032,1.784,z,.181,.181,1,0,-PI/2)
      part(ring,solid,brass,x-w*.5-.037,1.784,z,.19,.19,.19,0,-PI/2)
      block(x-w*.5-.048,1.849,z+.047,.026,.16,.026,iron,-.6,-PI/2)
      for(const s of [-1,1]){
        block(x,1.26,z+s*d*.50,w*.81,1.05,.06,brass)
        block(x,1.26,z+s*d*.54,w*.58,.86,.058,iron)
        root=handle
        part(roller,solid,red,x,1.48,z+s*d*.59,.093,w*.64,.093,0,0,PI/2)
        root=rooms[zone]
      }
      root=ready
      bead(x,2.17,z,.16,0x8cffe4,lit)
    }else if(kind==='fence'){
      block(x,.91,z,w,1.82,d,0x392826)
      for(let i=0;i<6;i++)block(x,.16+i*.3,z,w+.08,.26,d+.08,pick([0x805443,0x715240,0x61483b]))
      for(const s of [-1,1])for(const t of [-1,1])part(rod,solid,0x44332a,x+s*(w/2-.097),1,z+t*(d/2-.097),.153,2,.153)
      curved(x,1.87,z,w+.16,.1,d+.16,0x9c8169)
      const f=z>0?-1:1
      ellipsoid(x,2.028,z,.41,.697,.347,0x72473b)
      ellipsoid(x,2.564,z+f*.16,.414,.449,.46,0xb3764f)
      ellipsoid(x,2.438,z+f*.43,.325,.258,.239,0xdab484)
      ellipsoid(x,2.481,z+f*.641,.14,.124,.13,0xd1352b)
      for(const s of [-1,1]){
        bead(x+s*.181,2.669,z+f*.528,.054,0x18141b)
        bead(x+s*.181,2.686,z+f*.569,.017,0xb28165,lit)
        ellipsoid(x+s*.428,2.826,z,.254,.104,.092,0x965a40,s*.54)
        for(const [dx,y,h,r,tilt] of [[.39,3.13,.87,.062,-.56],[.33,3.36,.43,.043,.12],[.62,3.38,.37,.057,-.93],[.74,3.59,.25,.047,0]]){
          part(tube,solid,0xe0c396,x+dx*s,y,z,r,h,r,0,0,tilt*s)
        }
        bead(x+s*.74,3.711,z,.047,0xe0c396)
      }
      part(rod,solid,red,x,2.139,z,.423,.119,.423)
      bead(x,2.053,z+f*.423,.11,brass)
    }else if(kind==='sled'){
      if(multiplayer)root=sleigh
      const depth=Math.min(w,d)
      curved(x,.518,z,length*.87,.289,depth*.85,0x77262b)
      curved(x,.734,z,length*.666,.277,depth*.742,0x4d2527)
      curved(x-length*.35,1.05,z,length*.139,.89,depth*.862,red)
      const back=x-length*.415
      for(const h of [.64,1.49])block(back,h,z,.085,.06,d*.89,brass)
      for(const s of [-1,1]){
        const Z=z+s*d*.412
        block(back,1.095,Z,.07,.93,.068,brass)
        bead(back,1.60,Z,.076,brass)
        block(back,1.76,Z,.11,.22,.11,0xffd68a,0,0,lit)
        for(const h of [1.66,1.86])part(rod,solid,iron,back,h,Z,.102,.042,.102)
        if(!multiplayer)halo.add(back-.07,1.76,Z,0xff8526,.95)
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

      part(starGeo,solid,0xffce73,back-.09,1.082,z,.224,.224,.177,0,-PI/2)
      const runner=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        [-1.4,.27],[-1.15,.108],[.8,.108],[1.26,.19],[1.42,.46],[1.33,.649],[1.16,.593]
      ].map(([u,v])=>new THREE.Vector3(u,v,0))),22,.058,6,false)
      const trim=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        [-1.126,1.451],[-.77,1.163],[-.242,.993],[.59,.892],[.872,.99],[1.18,1.212]
      ].map(([u,v])=>new THREE.Vector3(u,v,0))),20,.043,5,false)
      const body=new THREE.Shape()
      body.moveTo(-1.126,1.457)
      body.bezierCurveTo(-.55,.86,.66,.674,1.18,1.208)
      body.lineTo(1.209,.57);body.lineTo(-1.153,.493);body.closePath()
      const sill=new THREE.ExtrudeGeometry(body,{depth:.063,bevelEnabled:true,bevelSegments:1,bevelSize:.022,bevelThickness:.019,curveSegments:9})
      for(const s of [-1,1]){
        part(runner,solid,brass,x,0,z+s*depth*.39,1,1,1)
        for(const t of [-1,1])local(t*length*.31,s*depth*.39,.31,.11,.11,.38,brass)
        part(sill,solid,red,x,0,z+s*d*.395-.031,1,1,1)
        part(trim,solid,brass,x,0,z+s*d*.395,1,1,1)
        bead(x+1.18,1.203,z+s*d*.395,.093,brass)
      }
    }
  }
  root=rooms[1]
  for(const x of [39,46,51,57]){
    curved(x,3.56,0,.294,.42,2.46,iron)
    for(const s of [-1,1])part(tube,solid,iron,x,5.102,s*.918,.027,2.86,.027)
    for(let k=0;k<3;k++){
      part(roller,solid,0x56232a,x,3.56,(k-1)*.67,.187,.331,.187,0,0,PI/2)
      root=checks[k]
      part(roller,lit,0xff4224,x,3.56,(k-1)*.67,.136,.348,.136,0,0,PI/2)
      root=rooms[1]
    }
  }
  root=rooms[2]
  for(const s of [-1,1]){
    const X=80,Z=s*10
    part(roller,solid,0x524542,X,5.22,Z,.796,2.76,.796)
    part(roller,solid,0x453a3d,X,3.71,Z,1.02,.43,1.02)
    for(const h of [3.41,3.94])part(roller,solid,iron,X,h,Z,1.11,.14,1.11)
    part(roller,solid,0x120e12,X,3.32,Z,.93,.049,.93)
    for(let j=0;j<16;j++){
      const a=j*PI/8
      block(X+Math.cos(a)*1.012,3.692,Z+Math.sin(a)*1.012,.15,.37,.05,j%2?brass:iron,.25,PI/2-a)
    }
    for(const k of [-1,1]) {
      part(rod,solid,iron,X+k*2.78,4.46,Z,.072,1.36,.072)
      part(rod,lit,0x993b18,X+k*2.78,3.71,Z,.126,.227,.126)
      halo.add(X+k*2.78,3.61,Z,0xb34720,.95)
    }
    part(rod,solid,0x54484a,X,4.86,Z,.221,39.7,.221,0,0,PI/2)
  }
  // Low recessed cat's eyes on both bypasses. No arrows over the play path.
  root=runway
  for(const side of [-1,1]){
    const path=[[94,1.5],[87,2.6],[87,11],[83,11.5],[77,11.5],[74,9],[73.8,2.3],[69,1]]
    for(let j=1;j<path.length;j++){
      const [a,b]=path[j-1],[u,v]=path[j],count=Math.ceil(Math.hypot(u-a,v-b)/1.88)
      for(let k=0;k<count;k++){
        const x=a+(u-a)*k/count,z=side*(b+(v-b)*k/count)
        part(tube,lit,0xc59752,x,.019,z,.083,.017,.083)
        part(plane,spill,0xdaa655,x,.032,z,.9,.9,1,-PI/2)
      }
    }
  }
  for(const [group,shapes] of batches) {
    for(const [geometry,paints] of shapes) for(const [material,parts] of paints){
      const batch=new THREE.InstancedMesh(geometry,material,parts.length)
      parts.forEach((p,i)=>{
        batch.setMatrixAt(i,p.transform)
        p.bind?.(batch,i,p.transform)
        batch.setColorAt(i,p.color)
      })
      batch.computeBoundingSphere()
      if(parts.some(p=>p.bind))batch.boundingSphere!.radius+=2
      group.add(batch)
    }
  }

  const power=halo.finish()
  let prevTime=0,prevMask=0,pressed=-10
  let eye:THREE.Camera|undefined
  function update(time:number,stage:number,mask:number,alarm=0,previewX?:number){
    const dt=Math.max(0,time-prevTime)
    prevTime=time
    // Keep shell and gate jambs outside the room groups; closed doors occlude all props.
    eye??=scene.children.find((node):node is THREE.Camera=>node instanceof THREE.Camera)
    const cameraX=previewX??eye?.position.x??roomWidth*stage
    for(let i=0;i<rooms.length;i++){
      rooms[i].visible=i<=stage&&Math.abs(i*roomWidth-cameraX)<57
    }
    for(const gate of gates){
      gate.root.position.y=stage>=gate.stage?Math.min(3.27,gate.root.position.y+dt*6.8):0
      gate.root.visible=gate.root.position.y<3.27
    }
    bulbs.visible=star.visible=rooms[0].visible&&!!(mask&2)
    power(star.visible)
    const warm=1-THREE.MathUtils.smoothstep(cameraX,19,26)
    const cold=THREE.MathUtils.smoothstep(cameraX,26,33)
    if(cameraX<26){
      station(treeLight,treePos.x,2.45,treePos.z+1.9,0xffac3d,warm*(star.visible?9+Math.sin(time*3)*.74:1.55),7)
      station(rim,treePos.x-1.1,2.8,treePos.z-1.9,0xf1733b,warm*(star.visible?15:8),7)
      station(bench,5.2,3.46,5.27,0xffbd78,warm*11,7.4)
      station(task,-.6,3.15,-13,0xeeac5c,warm*15,6.22)
    }else{
      station(treeLight,51,2.3,-.15,0xff3816,cold*alarm*24,10)
      station(rim,56,3.06,3.95,0x85bbba,cold*12,6)
      station(bench,66,2.71,-1.24,0x92b1da,cold*13,6)
      station(task,94.95,2.9,0,0xd8864c,cold*12,6)
    }
    for(let k=0;k<3;k++)checks[k].visible=rooms[1].visible&&alarm*3>k
    if((mask&16)&&!(prevMask&16)&&time>0)pressed=time
    stamp.visible=rooms[1].visible
    stamp.position.y=(mask&16)?-.42*Math.max(0,1-Math.abs(time-pressed-.22)/.22):0
    handle.visible=rooms[2].visible
    handle.position.y=mask&32?Math.max(-.61,handle.position.y-dt*2.8):0
    prevMask=mask
    sleigh.visible=!multiplayer||!!(mask&32)
    ready.visible=runway.visible=rooms[2].visible&&!!(mask&32)
    fluorescent.color.setScalar(.84+.029*Math.sin(time*11.4))
  }
  update(0,0,0)
  return Object.assign(update,{lockerDoors})
}
