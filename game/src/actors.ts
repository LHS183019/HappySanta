import * as T from 'three'
import { sisterFace } from './sister-face'

type Girl = { x: number; z: number; yaw: number; visible: boolean; action: string }
type XYZ = [number,number,number]
type Ring = [height:number,width:number,depth:number,x?:number,z?:number]
type Bend = [x:number,y:number,z:number,radius:number]
const {sin,cos,PI,abs,max} = Math
const tau=PI*2
const red=0xc31b24, berry=0x891322, fur=0xffe8cd, fleece=0xebc8ad
const brass=0xebaf52, boot=0x37232a, hair=0x271920, soot=0x130f15
const cloth=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})

// Sew adjacent sections into a surface, batching all trims into their joint.
// Bake a soft overhead light into the facets to keep the red legible in fog.
class Part {
  private positions:number[]=[]
  private colors:number[]=[]
  private tint=new T.Color()
  face(a:XYZ,b:XYZ,c:XYZ,color:number,shade=1) {
    this.positions.push(...a,...b,...c)
    const t=this.tint.setHex(color).multiplyScalar(shade)
    for(let k=0;k<3;k++)this.colors.push(t.r,t.g,t.b)
  }
  private stitch(lower:XYZ[],upper:XYZ[],color:number){
    for(let j=0;j<lower.length;j++){
      const k=(j+1)%lower.length
      const a=lower[j],b=lower[k],c=upper[k],d=upper[j]
      const x=b[0]-d[0],y=b[1]-d[1],z=b[2]-d[2]
      const u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2]
      const nx=y*w-z*v, ny=z*u-x*w, nz=x*v-y*u
      const exposure=(.32*nx+.75*ny+.56*nz)/(Math.hypot(nx,ny,nz)||1)
      const l=.49+.47*exposure+.14*abs(exposure)
      this.face(a,b,c,color,l);this.face(a,c,d,color,l)
    }
  }
  // Horizontal sections. The fold amplitude narrows at fitted seams.
  loft(color:number,rings:Ring[],n=14,fold=0,tilt=0){
    let prev:XYZ[]=[]
    rings.forEach(([y,w,d,x=0,z=0],k)=>{
      const row:XYZ[]=[]
      for(let j=0;j<n;j++){
        const a=tau*(j+.5)/n
        const r=1+fold*(.58*sin(a*6+y*3)+.42*cos(a*10-y*4))
        row.push([x+w*r*sin(a),y+tilt*cos(a)+fold*.043*sin(a*2+k*.7),z+d*r*cos(a)])
      }
      if(k)this.stitch(prev,row,color)
      prev=row
    })
  }
  // Follow a curved centreline in the costume's frontal plane. Used for
  // drooping hats, the beard's rolled wool, curved boots and buckle corners.
  curl(color:number,path:Bend[],depth=1,n=9){
    let prev:XYZ[]=[]
    path.forEach(([x,y,z,r],k)=>{
      const lo=path[max(k-1,0)],hi=path[Math.min(path.length-1,k+1)]
      const a=Math.atan2(hi[1]-lo[1],hi[0]-lo[0])-PI/2
      const row:XYZ[]=[]
      for(let j=0;j<n;j++){
        const theta=tau*j/n
        row.push([x+r*sin(theta)*cos(a),y+r*sin(theta)*sin(a),z+r*cos(theta)*depth])
      }
      if(k)this.stitch(prev,row,color)
      prev=row
    })
  }
  oval(c:number,x:number,y:number,z:number,w:number,h:number,d:number,n=8){
    this.loft(c,[[-1,0],[-.67,.76],[0,1],[.67,.76],[1,0]].map(([v,r])=>[y+h*v,w*r,d*r,x,z]),n)
  }
  mount(parent:T.Object3D,name:string,material:T.Material=cloth,x=0,y=0,z=0){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    const mesh=new T.Mesh(g,material)
    mesh.name=name
    mesh.position.set(x,y,z)
    parent.add(mesh)
    return mesh
  }
}

function pivot(parent:T.Object3D,name:string,x=0,y=0,z=0){
  const joint=new T.Group()
  joint.name=name
  joint.position.set(x,y,z)
  parent.add(joint)
  return joint
}

function hatAndBeard(head:T.Group,i:number){
  head.add(sisterFace(i))
  const p=new Part()
  p.loft(hair,[[-.204,.094,.062,0,-.064],[-.144,.153,.106,0,-.055],
    [-.047,.169,.122,0,-.035],[.064,.172,.133,0,-.027],[.13,.151,.123]],18,.043)
  for(const s of [-1,1]){
    // Locks curl around the temples without painting over the photo.
    for(let k=0;k<4;k++){
      const x=s*(.145+k*.006)
      p.curl(k%2?hair:0x191116,[[x,-.12+k*.013,.043,.001],[x+s*.007,-.063,.051-k*.018,.014],
        [x,.006,.06-k*.02,.016],[x,.088,.065-k*.02,.023]],1.35,6)
    }
  }

  // The beard is a costume piece, set below the real mouth.
  p.loft(fur,[[-.374,.026,.02,0,.143],[-.325,.108,.047,0,.149],
    [-.274,.156,.077,0,.13],[-.18,.173,.088,0,.105],[-.148,.128,.052,0,.108]],20,.065)
  for(const s of [-1,1]){
    p.curl(fur,[[s*.029,-.303,.157,.038],[s*.132,-.237,.121,.065],
      [s*.162,-.167,.068,.055],[s*.153,-.086,.029,.039],[s*.162,-.061,.027,.008]],1.3)
    for(let j=0;j<4;j++){
      const x=s*(.054+.037*j),y=-.327+.038*j,z=.184-.01*j
      p.curl(j%2?fleece:fur,[[x-s*.025,y+.076,z-.012,.027],[x+s*.006,y+.022,z,.03],
        [x+s*.027,y,z,.022],[x+s*.011,y-.028,z,.016],[x-s*.012,y-.023,z+.011,.01],
        [x-s*.014,y-.007,z+.013,.003]],.83,6)
    }
    p.curl(fur,[[0,-.162,.184,.016],[s*.037,-.168,.182,.027],[s*.085,-.182,.17,.025],
      [s*.118,-.169,.156,.02],[s*.132,-.144,.144,.015],[s*.121,-.133,.14,.004]],1.16)
  }
  p.loft(fur,[[.018,.163,.161],[.025,.189,.187],[.041,.201,.198],
    [.088,.204,.202],[.126,.196,.191],[.135,.17,.174]],26,.017,.028)
  // Each hat bends in a different direction like the three poses in the source.
  const dir=i===0?-1:1
  if(i===2){
    p.loft(red,[[.104,.187,.187],[.155,.188,.184],[.206,.16,.161,-.012],
      [.274,.124,.123],[.36,.077,.068,-.012],[.422,.04,.045],[.46,.008,.009]],24,.055)
    p.curl(berry,[[-.155,.138,.071,.009],[-.117,.23,.082,.014],
      [-.039,.319,.067,.009],[.009,.362,.038,.001]],.62)
  }else{
    p.loft(red,[[.106,.187,.18],[.158,.181,.18],[.198,.165,.16],
      [.252,.106,.104,.032*dir],[.268,.04,.061,.063*dir]],24,.049)
    p.curl(red,[[0,.149,-.018,.134],[dir*.059,.207,.005,.099],
      [dir*.155,.181,.024,.083],[dir*.225,.089,.03,.062],
      [dir*.283,-.026,.055,.047],[dir*.305,-.116,.066,.022]],1.04,15)
    p.curl(berry,[[dir*.031,.263,.077,.005],[dir*.132,.223,.098,.009],
      [dir*.173,.181,.104,.011],[dir*.201,.104,.101,.004]],.82)
  }
  p.mount(head,'capAndBeard')
  const pom=pivot(head,'pomCord',i===2?0:dir*.303,i===2?.436:-.088,i===2?0:.065)
  const puff=new Part()
  puff.oval(fur,0,i===2?.027:-.065,0,.058,.065,.059,11)
  puff.mount(pom,'pomPom')
  return pom
}

function jacket(body:T.Group,i:number){
  const p=new Part()
  const hem=i===2?-.457:-.267
  p.loft(red,[[hem,.282,.226],[hem+.068,.306,.235],[-.103,.286,.23],
    [.013,.265,.221],[.074,.24,.198],[.184,.224,.18],[.228,.25,.193],
    [.331,.267,.207],[.456,.269,.202],[.538,.283,.177],[.591,.245,.146],[.633,.121,.11]],28,.055)
  p.loft(fur,[[hem-.012,.263,.207],[hem,.31,.235],[hem+.025,.321,.251],
    [hem+.068,.319,.248],[hem+.084,.302,.236]],24,.032)
  p.loft(fur,[[.489,.179,.157],[.529,.243,.197],[.586,.254,.185],
    [.626,.23,.153],[.657,.135,.122],[.659,.078,.082]],24,.048,-.026)
  p.loft(0xc18568,[[.587,.098,.089],[.754,.097,.102]])
  p.curl(fur,[[0,hem+.045,.24,.027],[0,-.059,.234,.031],[0,.139,.194,.028],
    [0,.346,.217,.031],[0,.532,.199,.036]],.62)
  for(const x of i===1?[-.075,.075]:[0]){
    for(const [y,z] of [[-.101,.249],[.273,.228],[.381,.24],[.471,.221]])
      p.oval(brass,x,y,z-(x?.019:0),.021,.021,.011)
  }
  p.loft(boot,[[.057,.254,.214],[.067,.265,.228],[.18,.25,.216],[.187,.236,.187]],20,.009)
  p.curl(brass,[[-.069,.069,.234,.009],[.066,.069,.234,.009],[.08,.08,.229,.01],
    [.08,.158,.229,.01],[.068,.17,.234,.01],[-.069,.17,.234,.01],[-.081,.158,.229,.01],
    [-.081,.08,.229,.01],[-.069,.069,.234,.01]],1,6)
  p.curl(brass,[[-.08,.116,.236,.006],[.011,.116,.24,.006]],1,6)
  p.mount(body,'woolCoatAndBelt')
}

function limbs(pelvis:T.Group,body:T.Group,s:number,i:number){
  const shoulder=pivot(body,'shoulder',s*.264,.501)
  const elbow=pivot(shoulder,'elbow',0,-.339)
  const wrist=pivot(elbow,'wrist',0,-.293)
  const hip=pivot(pelvis,'hip',s*.121,-.016)
  const knee=pivot(hip,'knee',0,-.404)
  const upper=new Part(), lower=new Part(), hand=new Part(), pants=new Part(), shoe=new Part()
  upper.loft(red,[[-.369,.079,.084],[-.331,.099,.11],[-.282,.103,.106],
    [-.245,.09,.108],[-.209,.117,.117],[-.121,.115,.119],[-.016,.122,.13],
    [.054,.105,.103],[.093,.069,.072],[.107,.021,.029]],16,.052)
  upper.mount(shoulder,'puffedSleeve')
  lower.loft(red,[[-.285,.092,.104],[-.21,.119,.124],[-.152,.108,.116],
    [-.129,.115,.12],[-.091,.102,.109],[.013,.093,.103],[.043,.072,.076]],16,.067)
  lower.loft(fur,[[-.312,.084,.085],[-.309,.106,.1],[-.281,.121,.121],
    [-.228,.127,.128],[-.202,.118,.124],[-.196,.101,.104]],16,.023)
  lower.mount(elbow,'cuff')
  hand.loft(fur,[[-.136,.051,.027],[-.1,.074,.034],[-.071,.069,.041],
    [-.041,.053,.042],[.01,.048,.044]],12)
  for(let j=0;j<4;j++){
    const x=s*(j-1.5)*.033,y=-.211+.021*abs(j-1)
    hand.loft(fur,[[y,0,0,x*1.32,.026],[y+.009,.013,.014,x*1.28,.021],
      [y+.033,.015,.014,x*1.16,.007],[-.115,.016,.017,x]],7)
  }
  hand.curl(fur,[[-s*.036,-.065,0,.022],[-s*.075,-.11,.013,.021],
    [-s*.081,-.143,.028,.012],[-s*.081,-.151,.03,.001]])
  if(i===0&&s===-1){
    // Swinging handbell for the two-beat warning.
    hand.curl(boot,[[0,-.115,.034,.016],[s*.142,-.115,.034,.016]])
    hand.loft(brass,[[-.226,.071,.074,s*.143,.034],[-.21,.075,.077,s*.143,.034],
      [-.17,.052,.055,s*.143,.034],[-.131,.044,.045,s*.143,.034],[-.115,.021,.021,s*.143,.034]])
    hand.oval(boot,s*.143,-.224,.034,.069,.01,.072)
    hand.oval(brass,s*.143,-.238,.04,.022,.022,.023)
  }
  hand.mount(wrist,'gloves')
  pants.loft(berry,[[-.446,.078,.079],[-.392,.105,.104],[-.361,.101,.096],
    [-.299,.109,.117],[-.135,.121,.132],[.036,.124,.121]],14,.046)
  pants.mount(hip,'woolTrousers')
  shoe.loft(boot,[[-.381,.085,.152,0,.052],[-.352,.092,.153,0,.055],
    [-.308,.09,.131,0,.048],[-.269,.078,.102,0,.014],[-.199,.071,.081],
    [-.145,.085,.091],[-.057,.101,.102],[.022,.098,.096]],15,.027)
  shoe.loft(i===2?0x888880:soot,[[-.42,.075,.142,0,.057],[-.41,.096,.174,0,.067],
    [-.381,.096,.174,0,.067],[-.364,.091,.165,0,.066]],14)
  shoe.oval(boot,0,-.339,.142,.093,.055,.097)
  shoe.loft(soot,[[-.082,.107,.111],[-.071,.118,.119],[.011,.112,.114],[.02,.102,.101]])
  shoe.oval(brass,s*.092,-.047,.07,.016,.019,.016)
  shoe.mount(knee,'snowBoots')
  shoulder.rotation.z=s*.21
  elbow.rotation.x=-.17
  return {shoulder,elbow,wrist,hip,knee,s}
}

function model(i:number){
  const root=new T.Group()
  root.name=['催件员','验件员','派件员'][i]
  const pelvis=pivot(root,'pelvis',0,.84)
  const body=pivot(pelvis,'body')
  const head=pivot(body,'head',0,.92,.015)
  const pom=hatAndBeard(head,i)
  jacket(body,i)
  const arms=[-1,1].map(s=>limbs(pelvis,body,s,i))
  return {root,pelvis,body,head,pom,arms,previous:'',since:0}
}

/** Faces +Z. Eye height 1.76, camera distance about .52m at 68° vertical FOV. */
export function portraitSister(index=0):T.Group{
  return model(index).root
}

function ashMark(scene: T.Scene) {
  const mark = new T.Group()
  scene.add(mark)
  const radius = 3.2
  const signal = new T.MeshBasicMaterial({color:0xffdfaa,side:T.DoubleSide})
  const ring = new T.Mesh(new T.RingGeometry(radius-.11,radius,80),signal)
  ring.rotation.x = -Math.PI/2
  ring.position.y=.036
  mark.add(ring)
  const warning = new Part()
  const xy = (r:number,a:number): XYZ => [r*Math.sin(a),.033,r*Math.cos(a)]
  for (let k=0;k<24;k++) {
    const a=k*tau/24,b=(k+.69)*tau/24
    warning.face(xy(radius,a),xy(radius,b),xy(radius-.24,a),fur)
    warning.face(xy(radius-.24,a),xy(radius,b),xy(radius-.24,b),fur)
  }
  const dashes = warning.mount(mark,'ashWarning',new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  const ashes = new T.BufferAttribute(new Float32Array(160*3),3)
  const dustGeo = new T.BufferGeometry()
  dustGeo.setAttribute('position',ashes)
  const dust = new T.Points(dustGeo,new T.PointsMaterial({color:0xe5d4c2,size:.055}))
  dust.frustumCulled=false
  mark.add(dust)
  return (t:number,g?:Girl) => {
    mark.visible=!!g?.visible && (g.action==='ash'||g.action==='block')
    if (!mark.visible || !g) return
    mark.position.set(g.x,0,g.z)
    ring.visible=g.action==='block'
    dashes.visible=!ring.visible
    dashes.rotation.y=t*.34
    for (let j=0;j<ashes.count;j++) {
      const a=j*2.4+t*.54, r=(.2+((j*37)%101)/101)*2.5
      ashes.setXYZ(j,r*Math.sin(a),3.2-((j*.153+t*.97)%3.2),r*Math.cos(a))
    }
    ashes.needsUpdate=true
  }
}

export function createActors(scene:T.Scene):(time:number,girls:Girl[])=>void {
  const contact=new T.MeshBasicMaterial({color:0x0b0509,transparent:true,opacity:.57,depthWrite:false})
  const shadow=new T.CircleGeometry(.41,16)
  const rigs=[0,1,2].map(model)
  for(const {root} of rigs){
    const shade=new T.Mesh(shadow,contact)
    shade.rotation.x=-PI/2
    shade.position.y=.026
    shade.scale.y=.72
    root.add(shade)
    scene.add(root)
  }
  const ash=ashMark(scene)
  return (time,girls)=>{
    ash(time,girls[2])
    rigs.forEach((rig,i)=>{
      const {root,pelvis,body,head,arms,pom}=rig
      const g=girls[i]
      root.visible=!!g?.visible&&g.action!=='ash'
      if(!root.visible){rig.previous='';return}
      if(rig.previous!==g.action||time<rig.since){
        rig.since=time;rig.previous=g.action
      }
      const t=time-rig.since
      root.position.set(g.x,0,g.z)
      root.rotation.y=g.yaw
      const run=g.action==='chase',walk=g.action==='walk',warn=g.action==='warn'
      const stop=g.action==='check',block=g.action==='block'
      const stride=run ? .76 : walk ? .41 : 0
      const phase=time*(run ? 15 : 7)+i
      const swing=sin(phase)*stride
      const count=warn&&i===1 ? Math.min(3,1+Math.floor(t/.8)) : 0
      const arc=warn&&i===0 ? sin(Math.min(1,t/.73)*tau*2) : 0
      pelvis.position.y=.84-.064*abs(swing)
      body.rotation.x=run ? .255 : warn&&i===0 ? .106 : .016
      body.rotation.y=.17*swing
      head.rotation.x=-body.rotation.x+(warn ? .064 : .023)
      head.rotation.z=count ? (count-2)*.086 : stop||run ? 0 : .032*sin(time*1.8+i)
      head.rotation.y=warn||stop||run ? 0 : sin(time*1.1+i)*.16
      pom.rotation.x=.6*swing+.26*arc
      for(const {shoulder,elbow,wrist,hip,knee,s} of arms){
        const lift=stop||(warn&&(s===-1||count===3))
        shoulder.rotation.z=s*(block ? 1.29 : lift ? .51 : .216)
        shoulder.rotation.x=lift ? -1.64+.28*arc : run ? -.46+1.21*s*swing : -.08+s*swing
        elbow.rotation.x=lift ? -1.46 : run ? -1.18 : block ? -.18 : -.27
        wrist.rotation.x=lift ? -.1+.42*arc : run ? .41 : .056
        wrist.rotation.y=s*(lift ? .2 : .96)
        hip.rotation.x=-s*swing
        knee.rotation.x=stride*max(0,s*cos(phase))*.95
      }
    })
  }
}
