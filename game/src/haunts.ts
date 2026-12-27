import * as T from 'three'
import {sisterFace} from './sister-face'

type Girl = {x:number; z:number; yaw:number; action:string; visible:boolean}
type Point = [number,number,number]
type Row = [y:number, radiusX:number, radiusZ:number, x?:number, z?:number]
type Kind = 0|1|2|3 // bride, opera, mourning, effigy
const {sin,cos,PI,abs,pow} = Math
const TAU = 2*PI
const ink=0x120e16, gold=0xffcd69, blood=0x8b131e, bone=0xe5d9c8, black=0x0c0c12
const silk=[0xc60e14,0x195660,0xbdb5ad,0xa79f91]
const piping=[gold,0xfac570,0x655f56,0xd86777]
const lapel=[blood,0x4a102d,0x9b9281,0xe2a1a8]
const sides=[-1,1]
const flat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const painted=new Map<string,T.MeshBasicMaterial>()

function paint(name:string, draw:(c:CanvasRenderingContext2D)=>void) {
  const loaded=painted.get(name)
  if(loaded)return loaded
  const page=document.createElement('canvas')
  page.width=page.height=256
  draw(page.getContext('2d')!)
  const map=new T.CanvasTexture(page)
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=T.NearestFilter
  map.wrapS=map.wrapT=T.RepeatWrapping
  const m=new T.MeshBasicMaterial({vertexColors:true,map,side:T.DoubleSide})
  painted.set(name,m)
  return m
}

function fabric(i:Kind) {
  return paint('silk'+i,c=>{
    c.fillStyle='#fff'
    c.fillRect(0,0,256,256)
    c.strokeStyle=i===2?'#c8c5bf':'#b48c8c'
    c.lineWidth=3
    for(let j=0;j<=2;j++)for(let k=0;k<=2;k++){
      c.save(); c.translate(128*j,128*k)
      c.rotate(PI/4)
      c.strokeRect(-45,-45,90,90)
      c.strokeRect(-40,-40,80,80)
      for(let p=0;p<8;p++){
        c.beginPath()
        c.moveTo(0,4)
        c.bezierCurveTo(-23,29,0,26,0,36)
        c.bezierCurveTo(0,26,23,29,0,4)
        c.stroke()
        c.rotate(PI/4)
      }
      c.restore()
    }
    c.fillStyle='#441d1816'
    for(let x=0;x<256;x+=3)c.fillRect(x,0,1,256)
    for(let y=0;y<256;y+=4)c.fillRect(0,y,256,1)
  })
}

function makeup(i:Kind) {
  return paint('face'+i,c=>{
    const paper=i===3
    const circle=(x:number,y:number,w:number,h:number,col:string,r=0)=>{
      c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,r,0,TAU);c.fill()
    }
    const shape=(d:string,col:string)=>{ c.fillStyle=col;c.fill(new Path2D(d)) }
    const shade=c.createRadialGradient(128,114,50,128,130,149)
    shade.addColorStop(0,paper?'#fffae5':'#f8f5de')
    shade.addColorStop(1,paper?'#645746':'#514244')
    c.fillStyle=shade;c.fillRect(0,0,256,256)
    for(const s of sides) {
      c.save();c.translate(128,0);c.scale(s,1)
      if(paper){
        circle(76,156,22,21,'#a22b21')
        circle(46,106,32,32,'#5f241a60')
        circle(46,106,26,28,'#0e0910')
        circle(41,99,3,3,'#f5ecd3')
        shape('M32 119L38 122L35 169ZM51 131L57 127L52 148Z','#350405b3')
        shape('M21 68Q47 50 77 68Q55 60 21 73Z','#111019')
      }else{
        circle(52,147,40,14,'#61433638',-.45)
        circle(23,136,10,24,'#77645347',.2)
        c.shadowColor='#2a1016'; c.shadowBlur=14
        circle(50,107,43,27,i===1?'#b2002e':'#594045',-.17)
        c.shadowBlur=0
        if(i===1)shape('M4 73Q31 56 102 57L78 100L22 120Z','#cc0e42')
        shape('M13 83Q36 49 102 60Q57 60 30 83Z','#1b1718')
        shape('M13 112Q19 84 57 81L95 75Q82 121 60 129Q23 139 13 112Z','#1d0c13')
        circle(50,107,35,22,'#020205',-.24)
        if(i===1){
          shape('M12 107Q51 91 107 63Q82 100 46 114Z','#0c070e')
          circle(46,106,6,6,'#efddbe')
        }else {
          for(let k=0;k<5;k++){
            const x=25+k*11,end=131+((k*47+17*s+60)%69)
            const col=i===2?'#201c1cad':k%2?'#670311db':'#38030aba'
            shape('M'+x+' 117l7 -4Q'+x+' 135 '+(x+1)+' '+end+'Z',col)
            if(k%2)circle(x+1,end,1.7,4,col)
          }
        }
        circle(9,151,6,2.5,'#412728',-.3)
        shape('M14 155L47 191L32 169Z','#49171936')
      }
      c.restore()
    }
    if(paper){
      shape('M76 163L122 180L135 179L183 160L142 197L117 198Z','#981327')
      shape('M66 157Q134 205 190 153Q135 224 66 157Z','#190e12')
    }else{
      shape('M66 163Q93 178 111 170L128 174L146 170Q161 176 192 159L152 197Q124 211 103 195Z','#871425')
      shape('M64 160Q118 197 194 158Q128 228 64 160Z','#16090e')
      shape('M111 197Q126 201 143 196L130 205Z','#d73735')
      for(let k=0;k<10;k++){
        const x=86+k*9,y=179-.005*(x-128)**2
        shape('M'+x+' '+y+'l8 0l-5 6Z','#ddc9aa')
      }
      shape('M128 27L135 47L128 56L121 47Z','#ae1221')
    }
    for(let j=0;j<14;j++){
      const x=(j*79)%256,y=j%2?0:256,s=j%2?1:-1
      c.strokeStyle='#2e151465';c.lineWidth=j%3+1
      c.beginPath();c.moveTo(x,y);c.lineTo(x+9,y+21*s)
      c.lineTo(x-2,y+34*s);c.lineTo(x+j*1.5,y+(42+j*2)*s);c.stroke()
    }
    for(let j=0;j<2900;j++){
      c.fillStyle=j%2?'#fff4e610':'#2f101312'
      c.fillRect((j*73.2)%256,(j*j*1.28+j*.232)%256,1,2)
    }
  })
}

// Batching by moving joint keeps the fringes, jewelry and cut fabric cheap.
class Cut {
  xyz:number[]=[]
  colors:number[]=[]
  uv:number[]=[]
  tint=new T.Color()
  tri(a:Point,b:Point,c:Point,color:number,light=1){
    this.xyz.push(...a,...b,...c)
    const v=this.tint.setHex(color).multiplyScalar(light)
    for(let j=0;j<3;j++)this.colors.push(v.r,v.g,v.b)
  }
  patch(a:Point,b:Point,c:Point,d:Point,color:number,l=1,u=0,v=0,s=1,t=1){
    this.tri(a,b,c,color,l);this.tri(c,d,a,color,l)
    this.uv.push(u,v,s,v,s,t,s,t,u,t,u,v)
  }
  loft(color:number,rows:Row[],n=12,folds=0,fray=0){
    if(n>6)n=Math.max(6,2*Math.round(n*.34))
    let prev:Point[]=[]
    rows.forEach(([y,w,d,x=0,z=0],k)=>{
      const row:Point[]=[]
      for(let j=0;j<n;j++){
        const a=(j+.5)*TAU/n, p=1+(j%2?folds:-folds)
        row.push([x+w*p*sin(a),y+(k?0:fray*(.5+.5*cos(j*35.21))),z+d*p*cos(a)])
      }
      if(k)for(let j=0;j<n;j++){
        const m=(j+1)%n
        const l=.55+.4*cos((j+1)*TAU/n-.5)+.12*(j%2)
        this.patch(prev[j],prev[m],row[m],row[j],color,Math.max(.24,l),
          j/n*4,rows[k-1][0]*2,(j+1)/n*4,y*2)
      }
      prev=row
    })
  }
  gem(col:number,x:number,y:number,z:number,w:number,h=w,d=w,n=6){
    this.loft(col,[[y-h,0,0,x,z],[y,w,d,x,z],[y+h,0,0,x,z]],n)
  }
  ribbon(col:number,pts:Point[],w:number){
    for(let j=1;j<pts.length;j++){
      const [x,y,z]=pts[j-1],[a,b,c]=pts[j]
      const k=w/(Math.hypot(a-x,b-y)||1),dx=(y-b)*k,dy=(a-x)*k
      this.patch([x-dx,y-dy,z],[x+dx,y+dy,z],[a+dx,b+dy,c],[a-dx,b-dy,c],col)
    }
  }
  flower(x:number,y:number,z:number,w:number,c:number){
    // Embroidered petals sit flat. Only the centre bead stands proud.
    for(let j=0;j<6;j++){
      const a=j*PI/3
      const petal=(b:number,r:number):Point=>[x+w*r*sin(b),y+w*r*cos(b),z+w*.12*r]
      this.patch([x,y,z],petal(a-.48,.71),petal(a,1.12),petal(a+.48,.71),c,.92+.08*cos(a))
    }
    this.gem(gold,x,y,z+w*.25,w*.47)
  }
  mount(p:T.Object3D,name:string,mat:T.Material=flat){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    if(this.uv.length===this.xyz.length*2/3)g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    const m=new T.Mesh(g,mat)
    m.name=name;p.add(m)
    return m
  }
}
function joint(parent:T.Object3D,name:string,x=0,y=0,z=0){
  const g=new T.Group()
  g.name=name; g.position.set(x,y,z); parent.add(g)
  return g
}

// Horizontal sections run across the cheeks. The painted mask follows a
// recessed eye line, a projected nose and the taper of the actual jaw.
function mask(head:T.Group,i:Kind) {
  const face=new Cut()
  const paper=i===3
  const rows=[
    [0,.119,.113],[.2,.157,.145],[.33,.159,.156],[.42,.153,.155],
    [.51,.151,.159],[.59,.136,.163],[.68,.129,.151],[.8,.105,.147],
    [.922,.076,.135],[1,.035,.115]
  ]
  function at(k:number,u:number):Point {
    const [v,w,d]=rows[k]
    const q=2*u-1
    const nose=pow(Math.max(0,1-abs(q*4)),2)*(.046*Math.exp(-72*(v-.57)**2))
    const eye=.019*Math.exp(-60*(v-.42)**2-26*(abs(q)-.4)**2)
    return [q*(paper ? .168 : w),(.42-v)*(paper ? .385 : .356),paper ? .152-.03*abs(q) : d-.088*q*q+nose-eye]
  }
  const n=paper?6:18
  for(let y=0;y<rows.length-1;y++)for(let j=0;j<n;j++){
    const l=j/n,r=(j+1)/n
    face.patch(at(y+1,l),at(y+1,r),at(y,r),at(y,l),0xffffff,
      .97-.22*abs(l-.5)-.08*l,l,1-rows[y+1][0],r,1-rows[y][0])
  }
  face.mount(head,'paintedFace',makeup(i))
}

function hairAndCrown(head:T.Group,i:Kind){
  if(i===3)mask(head,i)
  else head.add(sisterFace(i))
  const h=new Cut()
  const paper=i===3
  if(paper){
    h.loft(black,[[-.223,.24,.15,0,-.018],[.126,.255,.18,0,-.008],[.21,.2,.137],[.224,0,0]],4)
    h.loft(ink,[[.078,.22,.216,0,.007],[.18,.253,.211],[.226,.16,.18],[.23,0,0]],4)
    for(const s of sides){
      h.loft(black,[[-.201,.026,.046,.158*s,.103],[.151,.026,.046,.163*s,.11]],6)
      h.gem(ink,.175*s,.164,0,.107,.105,.113,8)
      h.flower(.178*s,.169,.094,.046,0xcc3841)
    }
  }else{
    h.loft(black,[[-.31,.187,.117,0,-.08],[-.1,.172,.12,0,-.031],
      [.078,.18,.151,0,-.02],[.189,.124,.122],[.209,0,0]],14)
    for(const s of sides){
      for(let j=0;j<5;j++){
        const x=s*(.142+.013*j),z=.098-j*.036
        h.loft(j%3===0?0x27232e:ink,[
          [-.63-.17*sin(j*4+s),0,0,x+.055*s,z+.07],
          [-.42,.027,.019,x+.031*s,z+.064],[-.155,.032,.041,x,z+.009],
          [.08,.034,.048,x,z],[.182,.031,.032,x*.61,z-.024]],6)
      }
      for(let j=0;j<4;j++){
        const x=s*(.107+.014*j)
        h.tri([x,.102,.153],[x+.018*s,.096,.139],[x+.011*s,-.08-.05*j,.128],black)
      }
    }
  }
  if(i===1){
    h.loft(0x173846,[[.079,.203,.183],[.198,.196,.171],[.283,.129,.128],[.31,0,0]],14)
    for(let j=-5;j<=5;j++){
      const a=j*.289,x=sin(a)*.299,y=.114+cos(a)*.176,z=.08+cos(a)*.057
      h.ribbon(gold,[[x*.5,.113,.153],[x,y,z]],.015)
      h.flower(x,y,z,.049,j%2?0xde2052:0x6bccd1)
      h.gem(bone,x,y+.05,z,.017)
    }
    for(const s of sides){
      for(let k=0;k<8;k++){
        const x=s*(.18+.032*k),y=.17+.068*k-.0061*k*k
        h.gem(k%2?0x115064:0x61bcb0,x,y,-.02,.031,.051,.018)
        h.gem(gold,x,y,0,.011)
      }
    }
    h.flower(0,.138,.195,.075,0xe32b41)
  }
  if(i===0||i===2){
    const trim=piping[i]
    const veil=new Cut()
    // A tented crown folds into two irregular side falls and a back train.
    const point=(j:number,t:number):Point=>{
      const a=j/28*TAU
      const w=.218+.064*t
      return [sin(a)*w,.114+.091*(1-t)-.055*abs(sin(a)),
        (.197+.019*t)*cos(a)-.017]
    }
    for(let j=0;j<28;j++){
      const a=point(j,0),b=point(j+1,0),c=point(j+1,1),d=point(j,1)
      veil.tri([0,i===2?.344:.266,-.04],a,b,silk[i],.58+.31*cos(j))
      veil.patch(a,b,c,d,silk[i],.82-.17*sin(j))
      h.ribbon(trim,[d,c],.009)
      if(j<3||j>=25)continue
      function tail(j:number):Point{
        const [x,,z]=point(j,1)
        return [x*1.56,-.448+.081*sin(j*3.3),z*1.35-.107+(j%2)*.064]
      }
      const l=tail(j),r=tail(j+1)
      veil.patch(d,c,r,l,silk[i],j%2?.52:.32)
      h.ribbon(trim,[l,r],.007)
      if(j===3||j===24)h.ribbon(trim,j===3?[d,l]:[c,r],.011)
    }
    veil.mount(head,'ceremonialVeil')
    if(i===0){
      for(let j=-5;j<=5;j++){
        const x=j*.029,y=.12-.26*abs(x)
        h.gem(gold,x,y,.208-.94*x*x,.012,.016,.009)
      }
      h.flower(0,.144,.216,.041,0xae1219)
    }else{
      h.ribbon(ink,[[0,.132,.213],[0,.233,.122],[0,.346,-.04]],.014)
      h.flower(.198,.107,.152,.064,bone)
    }
  }
  if(!paper)for(const s of sides){
    for(let j=0;j<3;j++){
      const x=(.171+j*.029)*s,y=.099-.016*j,z=.183-j*.031
      h.ribbon(piping[i],[[x,y,z],[x,y-.247-j*.041,z]],.002)
      for(let k=0;k<10+j*2;k++)h.gem(k%3===0?piping[i]:i===0?0xad2120:bone,
        x,y-.024*k,z,.008,.012,.009,4)
      h.gem(i===0?gold:bone,x,y-.258-j*.046,z,.016,.032,.015)
    }
  }
  h.mount(head,'fringeAndJewels')
}
function robes(trunk:T.Group,i:Kind){
  const paper=i===3, base=silk[i], edge=piping[i], shadow=lapel[i]
  const coat=new Cut(),trim=new Cut()
  // Trunk pivots a metre above the floor at the belt.
  trim.loft(bone,[[.421,.095,.086],[.704,.087,.086]])
  if(paper){
    coat.loft(base,[[-.751,.432,.274],[.049,.288,.18],[.44,.334,.202],[.5,.16,.101]],4)
    trim.loft(shadow,[[-.756,.443,.279],[-.685,.428,.28]],4)
    trim.loft(bone,[[.035,.315,.2],[.13,.323,.2]],4)
  }else{
    coat.loft(shadow,[[-.976,.313,.275,0,-.06],[-.08,.174,.136]],20,.067,.072)
    coat.loft(base,[[-.943,.395,.311,0,-.073],[-.71,.312,.257,0,-.04],
      [-.286,.245,.208],[.071,.171,.139],[.35,.221,.176],[.44,.269,.141],[.504,.115,.091]],32,.055,.16)
    trim.loft(shadow,[[.02,.201,.169],[.116,.19,.163]],16)
    for(const y of [.023,.111])trim.loft(edge,[[y,.202,.174],[y+.009,.202,.174]],16)
    trim.loft(shadow,[[.476,.149,.106],[.561,.113,.091]],14)
    trim.loft(edge,[[.549,.121,.098],[.565,.117,.096]],14)
    for(let j=-5;j<=5;j++){
      const a=j*.27
      const x=.313*sin(a),z=.273*cos(a)-.041
      trim.gem(edge,x,-.625-.07*cos(j*PI),z,.016,.044,.011)
      trim.gem(edge,x,-.704,z,.008)
    }
    for(const s of sides){
      const ribbon:Point[]=[[.058*s,.064,.174],[.092*s,-.27,.206],[.151*s,-.66,.232],[.162*s,-.878,.243]]
      trim.ribbon(shadow,ribbon,.047);trim.ribbon(edge,ribbon.map(([x,y,z])=>[x+s*.033,y,z+.003]),.004)
      for(let j=0;j<8;j++)trim.gem(edge,s*(.133+.009*j),-.918-.019*cos(j),.243,.004,.061,.004)
      for(let j=0;j<4;j++)trim.gem(edge,s*(.065+.021*j),-.115-.156*j,.223,.014,.044,.009)
    }
  }
  const z=paper?.16:.187
  for(const s of sides){
    const line: Point[]=[[.119*s,.494,.089],[.157*s,.433,z-.048],[.093*s,.323,z],[0,.229,z+.009]]
    if(s===1)line.push([-.116,.178,z-.014],[-.135,.119,z-.057])
    trim.ribbon(shadow,line,.041)
    trim.ribbon(edge,line.map(([x,y,d])=>[x,y,d+.003]),.008)
    trim.gem(base,s*.117,-.934,.011,.078,.066,.155,8)
    trim.loft(paper?bone:ink,[[-.952,.054,.066,s*.117],[-.478,.067,.058,s*.116]],paper?4:8)
    if(!paper){
      trim.flower(s*.151,.38,.155,.044,edge)
      const collar:Point[]=[]
      for(let j=0;j<12;j++){
        const x=s*(.016+.012*j),y=.354+.00095*j*j,d=.197-.00046*j*j
        collar.push([x,y,d])
        trim.gem(j%2===0?edge:bone,x,y,d,.008,.009,.008)
      }
      trim.ribbon(edge,collar,.002)
      for(let j=0;j<4;j++)trim.flower(s*(.087+.012*j),-.125-.146*j,.23,.024,edge)
    }
  }
  trim.flower(0,.065,.183,.051,shadow)
  if(!paper)trim.flower(0,.356,.205,.052,shadow)
  coat.mount(trunk,'pleatedSilk',paper?flat:fabric(i))
  trim.mount(trunk,'collarAndFrogClosures')
}

function arms(trunk:T.Group,i:Kind,s:number){
  const paper=i===3
  const shoulder=joint(trunk,'shoulder',.236*s,.401,0)
  const elbow=joint(shoulder,'elbow',0,-.341,0)
  const wrist=joint(elbow,'wrist',0,-.342,0)
  const upper=new Cut(),sleeve=new Cut(),fingers=new Cut()
  upper.loft(silk[i],[[-.389,.121,.118],[-.14,.108,.109],[.012,.124,.124],[.072,.021,.019]],paper?4:12)
  upper.loft(piping[i],[[-.122,.122,.116],[-.103,.122,.116]],paper?4:12)
  upper.mount(shoulder,'embroideredSleeve',paper?flat:fabric(i))
  const n=paper?4:16
  sleeve.loft(silk[i],[[-.339,.176,.168],[-.214,.144,.139],[-.048,.123,.112],[.036,.123,.118]],n)
  sleeve.loft(lapel[i],[[-.347,.181,.175],[-.262,.162,.157]],n)
  sleeve.loft(piping[i],[[-.35,.183,.176],[-.339,.183,.176]],n)
  sleeve.loft(piping[i],[[-.282,.171,.165],[-.269,.171,.165]],n)
  sleeve.loft(ink,[[-.35,0,0],[-.349,.178,.174]],n)
  if(!paper){
    for(let j=-2;j<=2;j++)sleeve.gem(piping[i],.161*sin(j*.51),-.314,.17*cos(j*.51),.013,.019,.01)
    for(let j=0;j<5;j++){
      const x=s*(.08+j*.017),z=-.135+j*.018
      sleeve.tri([x,-.284,z],[x+.03*s,-.316,z],[x+.044*s,-.406-.13*sin(j*2)**2,z-.088],i===1?bone:silk[i])
    }
  }
  sleeve.mount(elbow,'brocadeCuff')
  fingers.loft(bone,[[-.161,.062,.024],[-.112,.069,.034],[-.048,.039,.032],[.079,.047,.041]],paper?4:8)
  fingers.loft(bone,[[-.203,.011,.013,-s*.097,.046],[-.152,.018,.016,-s*.081,.023],[-.091,.028,.026,-s*.04]],6)
  for(let k=0;k<4;k++){
    const x=s*(k-1.5)*.031
    const y=paper?-.208:-.302+.021*abs(k-1)
    fingers.loft(bone,[[y,.009,.011,x*1.87,.038],[y+.037,.012,.011,x*1.81,.011],
      [-.178,.014,.015,x*1.36,-.007],[-.131,.015,.015,x,0]],5)
    if(!paper)fingers.loft(ink,[[y-.041,0,0,x*2,.071],[y,.011,.01,x*1.87,.033],[y+.023,.012,.009,x*1.83,.014]],5)
  }
  fingers.mount(wrist,'boneFingers')
  if(!paper){
    shoulder.position.y=.428
    shoulder.scale.set(.79,.928,.81)
    wrist.scale.setScalar(.76)
  }
  shoulder.rotation.z=s*(paper?.14:.19)
  elbow.rotation.x=paper?-.11:-.58
  return {shoulder,elbow,wrist,s}
}

function rig(i:Kind) {
  const root=new T.Group()
  root.name=['红衣新娘','戏魂','送纸客','纸扎人'][i]
  const trunk=joint(root,'trunk',0,1)
  const head=joint(trunk,'head',0,.77,.012)
  hairAndCrown(head,i)
  robes(trunk,i)
  const limbs=sides.map(s=>arms(trunk,i,s))
  if(i!==3){
    trunk.scale.set(.89,.95,.87)
    head.position.y=.727
    head.scale.set(.91,.865,.92)
  }
  // Bake the overhead falloff into each joint before posing or cloning it.
  root.updateMatrixWorld(true)
  const p=new T.Vector3()
  root.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    if(o.parent?.name==='sisterFace')return
    const {color,position}=o.geometry.attributes
    if(!color)return
    for(let j=0;j<position.count;j++){
      p.fromBufferAttribute(position,j).applyMatrix4(o.matrixWorld)
      const y=T.MathUtils.clamp(p.y/1.86,0,1)
      const k=o.name==='paintedFace'?.9:(.135+.57*y*y)*(.99-.28*Math.abs(p.x))
      color.setXYZ(j,color.getX(j)*k,color.getY(j)*k*(.77+.22*y),color.getZ(j)*k*(.81+.18*y))
    }
  })
  return {root,trunk,head,limbs,prev:'',start:0}
}

let dollModel:T.Group|undefined
export function paperDoll():T.Group {
  dollModel??=rig(3).root
  return dollModel.clone()
}
export function bride(i:Kind=0):T.Group {
  return rig(i).root
}

function ash(scene:T.Scene){
  const group=joint(scene,'纸钱阵')
  const radius=3.2
  const mark=new Cut()
  const pt=(r:number,a:number):Point=>[sin(a)*r,.028,cos(a)*r]
  for(let j=0;j<36;j++){
    const a=TAU*j/36,b=TAU*(j+.66)/36
    mark.patch(pt(radius,a),pt(radius,b),pt(radius-.145,b),pt(radius-.145,a),0xd2bb8f)
    mark.tri(pt(3,a),pt(3,b),pt(2.8,(a+b)/2),0xd2bb8f)
  }
  const dashes=mark.mount(group,'ashes')
  const locked=new T.Mesh(new T.RingGeometry(radius-.09,radius,80),
    new T.MeshBasicMaterial({color:0xff5e49,side:T.DoubleSide}))
  locked.position.y=.039
  locked.rotation.x=-PI/2
  group.add(locked)
  const money=paint('waste',c=>{
    c.fillStyle='#eed7ab';c.fillRect(0,0,256,256)
    c.lineWidth=12;c.strokeStyle='#9d5938';c.strokeRect(21,21,214,214)
    c.beginPath();c.arc(128,128,72,0,TAU);c.stroke()
    c.fillStyle='#442e21';c.fillRect(94,94,68,68)
  })
  const paper=new T.PlaneGeometry(.163,.185)
  paper.setAttribute('color',new T.Float32BufferAttribute(new Array(12).fill(1),3))
  const slips=new T.InstancedMesh(paper,money,92)
  slips.frustumCulled=false
  group.add(slips)
  const temp=new T.Object3D()
  return (t:number,g?:Girl)=>{
    group.visible=!!g?.visible&&(g.action==='block'||g.action==='ash')
    if(!group.visible||!g)return
    group.position.set(g.x,0,g.z)
    locked.visible=g.action==='block'
    dashes.rotation.y=t*.36
    for(let j=0;j<slips.count;j++){
      const a=j*2.4+t*(1.8+.39*cos(j))
      const f=(j*.183+t*.38)%1,r=(.9+.7*sin(j*173))*(1+f*.86)
      temp.position.set(r*sin(a),.09+(1-f)*3.27,r*cos(a))
      temp.rotation.set(t*2+j,a,t*3+j)
      temp.updateMatrix()
      slips.setMatrixAt(j,temp.matrix)
    }
    slips.instanceMatrix.needsUpdate=true
  }
}

export function createHaunts(scene:T.Scene):(time:number,girls:Girl[])=>void {
  const ghosts=[rig(0),rig(1),rig(2)]
  const money=ash(scene)
  const contact=new T.MeshBasicMaterial({color:0x100b0b,transparent:true,opacity:.53,depthWrite:false})
  const disc=new T.CircleGeometry(.4,20)
  for(const {root} of ghosts){
    const shadow=new T.Mesh(disc,contact)
    shadow.rotation.x=-PI/2;shadow.position.y=.021;shadow.scale.y=.78
    root.add(shadow);scene.add(root)
  }
  return (time,girls)=>{
    money(time,girls[2])
    ghosts.forEach((ghost,i)=>{
      const {root,head,trunk,limbs}=ghost
      const g=girls[i]
      root.visible=!!g?.visible&&g.action!=='ash'
      if(!root.visible){ghost.prev='';return}
      root.position.set(g.x,0,g.z);root.rotation.y=g.yaw
      if(ghost.prev!==g.action || ghost.start>time){ghost.prev=g.action;ghost.start=time}
      const run=g.action==='chase', warn=g.action==='warn', check=g.action==='check', block=g.action==='block'
      const t=time-ghost.start
      const beat=i===1&&warn?Math.min(3,1+Math.floor(t/.8)):0
      const wave=check?0:sin(time*(run?16:2.4)+i)
      trunk.position.y=1.024+(run?.017:.024)*wave+(block?.1:0)
      trunk.rotation.set(run?.393:warn&&i===0?.16:.039,run?.13*wave:0,run?.078*wave:.02*wave)
      head.rotation.x=-trunk.rotation.x+(warn?.13:run?-.021:.027)
      head.rotation.z=warn?(i===0?.64:.19*(beat-2)):run?.155+.094*sin(time*24):check?0:.079*wave
      head.rotation.y=warn||run||check?0:sin(time*1.14)*.21
      for(const {shoulder,elbow,wrist,s} of limbs){
        const lifted=check||(warn&&(s<0||beat===3))
        shoulder.rotation.z=s*(block?1.28:lifted?.39:run?.29:.19+.043*wave)
        shoulder.rotation.x=run?-1.72+s*.19*wave:lifted?-1.49:warn?-.73:-.26+s*.13*wave
        elbow.rotation.x=run?-.37:lifted?-1.42:block?-.55:-.44
        wrist.rotation.x=run?.52+.22*wave:lifted?-.32:0
        wrist.rotation.y=s*(run?.42:lifted?.24:.11)
      }
    })
  }
}
