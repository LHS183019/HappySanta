import {dress} from './fabrics'
import * as T from 'three'
import {sisterFace} from './sister-face'
import {locks} from './locks'
import textile from './shift.webp?inline'
import holiday from './velvet.webp?inline'
import denim from './twill.webp?inline'

// Top row = front and back of the uniform. Bottom = knitted cardigan.
// Use the back panel for the sleeves to keep hardware on the torso alone.
const atlas=new T.TextureLoader().load(textile)
atlas.colorSpace=T.SRGBColorSpace
atlas.anisotropy=4
const fabric=new T.MeshLambertMaterial({map:atlas,emissiveMap:atlas,emissive:0x626262,side:T.DoubleSide})
const costume=new T.TextureLoader().load(holiday)
costume.colorSpace=T.SRGBColorSpace
costume.anisotropy=4
const velvet=new T.MeshLambertMaterial({map:costume,emissiveMap:costume,emissive:0x777777,side:T.DoubleSide})
// Keep the embroidery, wool, brass and the other sisters' ribbons untouched.
const scarlet=velvet.clone()
export const coatDefault=58
const redLevel={value:coatDefault/100}
scarlet.onBeforeCompile=shader=>{
  shader.uniforms.redLevel=redLevel
  shader.fragmentShader='uniform float redLevel;\n'+shader.fragmentShader.replace(
    '#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      // Scarlet pile, with neutral fur and the buckle protected from the dye.
      vec3 base=diffuseColor.rgb;
      float dye=smoothstep(.065,.23,sqrt(base.r)-sqrt(max(base.g,base.b)));
      diffuseColor.rgb=base*(1.+vec3(3.75,.58,.43)*redLevel*dye);
      totalEmissiveRadiance=emissive*diffuseColor.rgb;
    `)
}
export function setCoatRed(value:number){
  redLevel.value=T.MathUtils.clamp(value/100,0,1)
}
const fleece=velvet.clone()
fleece.color.setRGB(1.23,1.36,1.52)
const pine=velvet.clone()
pine.color.setRGB(1.2,2.3,1.7)
pine.emissive.setRGB(.45,.75,.55)
function dye(color:number){
  return new T.MeshLambertMaterial({color,emissive:new T.Color(color).multiplyScalar(.105),side:T.DoubleSide})
}
const rib=dye(0x501721),gold=dye(0xe5b355),antler=dye(0x986044)
const twill=new T.TextureLoader().load(denim)
twill.colorSpace=T.SRGBColorSpace
twill.anisotropy=4
const slacks=new T.MeshLambertMaterial({map:twill,color:0xcad2de,emissiveMap:twill,emissive:0x54576a,side:T.DoubleSide})
const skin=dye(0xc68d75),rubber=dye(0x19171b),brass=dye(0xa5834c)
type Section=[y:number,halfWidth:number,halfDepth:number,x?:number,z?:number]
type Panel='coat'|'jumper'|'sleeve'|'knitSleeve'|'santa'|'red'|'fur'|'pine'
function joint(parent:T.Object3D,name:string,x=0,y=0,z=0){
  const pivot=new T.Bone()
  pivot.name=name
  pivot.position.set(x,y,z)
  parent.add(pivot)
  return pivot
}

// Two UV islands share lighting across both side seams. Keep the fastening
// straight on the centreline even when the garment tapers at the waist.
function cut(rows:Section[],n:number,panel?:Panel){
  const p:number[]=[],uv:number[]=[],indices:number[]=[]
  const half=n/2,stride=half+1,count=rows.length*stride
  const knit=panel==='jumper'||panel==='knitSleeve'
  const sleeve=panel==='sleeve'||panel==='knitSleeve'
  const low=rows[0][0],height=rows[rows.length-1][0]-low
  for(let side=0;side<2;side++){
    rows.forEach(([y,w,d,x=0,z=0],r)=>{
      for(let j=0;j<=half;j++){
        const a=Math.PI*j/half,f=(1-Math.cos(a))/2,sign=side?-1:1
        p.push(x+sign*w*(2*f-1),y,z+sign*d*Math.sin(a))
        const h=(y-low)/height
        if(!panel){
          // Front and back each fill half of the full-height trouser scan.
          uv.push(.5*side+.005+.49*f,.005+.99*h)
        }else if(panel==='santa'&&!side){
          // Place the photographed buckle at the waist independently of coat length.
          const v=y<.067?.119*(y-low)/(.067-low):.119+.881*(y-.067)/(.577-.067)
          uv.push(.008+.484*f,.508+.484*v)
        }else if(panel==='fur'||panel==='red'||panel==='santa'||panel==='pine'){
          uv.push((panel==='pine'?0:.5)+.01+.48*f,
            (panel==='fur'||panel==='pine'?0:.5)+.01+.48*h)
        }else uv.push(sleeve?.575+.19*(side?1-f:f):.5*side+.008+.484*f,
          (knit?0:.5)+.008+.484*h)
        if(!j||!r)continue
        const b=p.length/3-1
        if(rows[r-1][1])indices.push(b-stride-1,b-stride,b-1)
        if(w)indices.push(b-1,b-stride,b)
      }
    })
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  const normal=g.attributes.normal,v=new T.Vector3(),other=new T.Vector3()
  for(let k=0;k<count;k+=stride)for(const j of [0,half]){
    const l=k+j,r=count+k+half-j
    v.fromBufferAttribute(normal,l).add(other.fromBufferAttribute(normal,r)).normalize()
    for(const i of [l,r])normal.setXYZ(i,v.x,v.y,v.z)
  }
  return g
}

function garment(parent:T.Object3D,material:T.Material,rows:Section[],n=8,panel?:Panel){
  const mesh=new T.Mesh(cut(rows,n,panel),material)
  parent.add(mesh)
  return mesh
}

// A single continuous piece bends through the elbow or knee. Two blended
// rows at the joint avoid the gap between independently rotated cylinders.
function bend(top:T.Bone,hinge:T.Bone,rows:Section[],panel?:Panel){
  const g=cut(rows,8,panel),pos=g.attributes.position
  const weights:number[]=[],bones:number[]=[]
  for(let i=0;i<pos.count;i++){
    const w=T.MathUtils.smoothstep(pos.getY(i)-hinge.position.y,-.095,.095)
    weights.push(w,1-w,0,0)
    bones.push(0,1,0,0)
  }
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4))
  const cloth=new T.SkinnedMesh(g,panel==='red'?velvet:panel?fabric:slacks)
  top.add(cloth)
  top.updateWorldMatrix(true,true)
  cloth.bind(new T.Skeleton([top,hinge]))
  cloth.frustumCulled=false
}

// Sweep a low-sided tube along a silhouette in the character's local XY
// plane. All strips of one trim share one draw call and one atlas region.
type Knot=[x:number,y:number,z:number,width:number,depth?:number]
function trim(parent:T.Object3D,material:T.Material,name:string,paths:Knot[][],n=4){
  const p:number[]=[],uv:number[]=[],idx:number[]=[]
  for(const path of paths)path.forEach(([x,y,z,w,d=w],k)=>{
    const prev=path[Math.max(k-1,0)],next=path[Math.min(k+1,path.length-1)]
    const a=Math.atan2(next[1]-prev[1],next[0]-prev[0])
    for(let j=0;j<=n;j++){
      const angle=j*Math.PI*2/n,offset=w*Math.cos(angle)
      p.push(x-offset*Math.sin(a),y+offset*Math.cos(a),z+d*Math.sin(angle))
      uv.push(.51+.48*j/n,(material===velvet?.51:.01)+.48*k/(path.length-1))
      if(!j||!k)continue
      const b=p.length/3-1
      if(path[k-1][3])idx.push(b-n-2,b-n-1,b)
      if(w)idx.push(b-n-2,b,b-1)
    }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,material)
  mesh.name=name
  parent.add(mesh)
}

function whiskers(head:T.Bone,i:number){
  // Stay below the lip line. The elastic and whiskers are costume pieces,
  // independent of the portrait and of the hairline.
  const beard=new T.Group()
  beard.name='stageBeard'
  head.add(beard)
  const sides=[-1,1]
  if(i===1){
    trim(beard,fleece,'翘须',sides.map(s=>[
      [s*.003,-.085,.159,.014],[s*.049,-.092,.164,.024,.018],
      [s*.104,-.104,.141,.019],[s*.138,-.087,.127,.014],[s*.15,-.051,.119,0]
    ]),6)
  }else if(i===0){
    garment(beard,fleece,[[-.326,0,0,0,.137],[-.297,.073,.051,0,.138],
      [-.241,.115,.077,0,.126],[-.172,.128,.064,0,.106],
      [-.136,.085,.028,0,.124],[-.128,0,0,0,.14]],10,'fur')
    trim(beard,fleece,'腮须',sides.map(s=>[
      [s*.128,-.065,.08,0],[s*.128,-.11,.08,.026,.037],
      [s*.098,-.169,.128,.046,.048],[s*.085,-.236,.148,.032],
      [s*.045,-.29,.166,0]
    ]),6)
  }else{
    trim(beard,fleece,'双尖长须',sides.map(s=>[
      [s*.117,-.103,.091,0],[s*.085,-.153,.136,.032],
      [s*.042,-.19,.153,.054,.044],[s*.041,-.303,.191,.052,.038],
      [s*.058,-.436,.22,.031],[s*.039,-.55,.252,0]
    ]),6)
  }
}

function cap(head:T.Bone,i:number){
  head.add(sisterFace(i,i===0))
  locks(head,i)
  whiskers(head,i)
  const pom=joint(head,'pom')
  if(i===0){
    // A folded velvet cap. Its tassel hangs beside the left temple.
    garment(head,velvet,[[.068,.174,.177],[.159,.163,.156,-.018,-.021],
      [.232,.123,.101,-.08,-.023],[.282,.061,.058,-.137,-.025],
      [.29,0,0,-.152,-.025]],10,'red')
    trim(head,velvet,'垂帽',[[[-.111,.211,-.032,.07,.084],[-.189,.217,-.03,.064,.071],
      [-.232,.148,-.012,.048],[-.262,.026,.016,.023]]],6)
    garment(head,fleece,[[.039,.19,.192],[.06,.198,.2],[.114,.187,.19],[.126,.158,.163]],12,'fur')
    pom.position.set(-.262,.026,.016)
    garment(pom,fleece,[[-.105,0,0],[-.079,.047,.047],[-.031,.053,.053],[.007,0,0]],8,'fur')
  }else if(i===1){
    // Antlers sprout from a velvet Alice band over the centre part.
    const horns:Knot[][]=[],bands:Knot[][]=[]
    for(const s of [-1,1]){
      horns.push([[s*.112,.095,.008,.023],[s*.179,.199,0,.028],
        [s*.249,.244,-.014,.02],[s*.286,.345,-.01,0]],
        [[s*.18,.188,0,.019],[s*.155,.273,.005,.015],[s*.17,.327,.01,0]],
        [[s*.225,.224,0,.014],[s*.309,.247,.009,0]])
      bands.push([[s*.134,-.14,-.029,.017,.076],[s*.183,-.152,-.033,.026,.071],
        [s*.217,-.135,-.025,.017,.051]])
    }
    trim(head,antler,'鹿角',horns,5)
    bands.push([[-.161,.006,0,.014],[-.137,.108,0,.018],[-.084,.151,0,.017],
      [0,.17,0,.017],[.084,.151,0,.017],[.137,.108,0,.018],[.161,.006,0,.014]])
    trim(head,velvet,'发箍与发绳',bands)
    for(const s of [-1,1]){
      garment(pom,gold,[[.065,.03,.03,s*.26,.008],[.107,.021,.021,s*.26,.008],
        [.121,.004,.004,s*.26,.008],[.264,.003,.003,s*.26,.008]],6)
    }
  }else{
    // A gift bow with an old gold centre and two uneven folded tails.
    garment(head,pine,[[.065,.173,.173],[.13,.177,.172],[.175,.119,.119],[.192,0,0]],10,'pine')
    const bow:Knot[][]=[]
    for(const s of [-1,1]){
      bow.push([[0,.179,.106,.032,.04],[s*.114,.218,.078,.083,.056],
        [s*.202,.246,.085,.098,.043],[s*.226,.255,.093,0]],
        [[s*.049,.19,.066,.029],[s*.183,.136,.048,.041],
        [s*.228,.049,.036,.052],[s*.259,-.062+s*.044,.041,.037]])
    }
    trim(head,velvet,'礼物结',bow,6)
    garment(head,gold,[[.127,0,0,0,.129],[.151,.047,.046,0,.129],
      [.206,.047,.046,0,.129],[.226,0,0,0,.129]],6)
  }
  return pom
}

// All three tools use the same handle axis. The hand wraps around it and the
// prop's impact point travels with the wrist, even during a close-up.
export function grip(wrist:T.Bone,i:number){
  const hand=joint(wrist,'grip',0,-.077,.007)
  garment(hand,skin,[[-.041,0,0,-.017],[-.031,.027,.032,-.016],
    [.023,.029,.035,-.015],[.056,.032,.028,-.004],[.084,.029,.024,0,-.007]],6)
  // Curled fingertips cross in front of the shaft. The thumb closes from behind.
  const fingers:Knot[][]=[]
  for(let n=0;n<4;n++){
    const y=.03-.02*n
    fingers.push([[-.031,y,.013,.01],[-.008,y,.023,.011],[.017,y,.019,.011],
      [.03,y-.002,.004,.01],[.023,y-.005,-.012,0]])
  }
  fingers.push([[-.011,.043,-.017,.014],[.021,.033,-.024,.016],
    [.031,.012,-.011,.015],[.031,.002,.014,.011],[.023,-.006,.024,0]])
  trim(hand,skin,'握指',fingers,5)
  const prop=joint(hand,['报到铃','验件槌','星灯杖'][i])
  const end=[-.121,-.163,-.2][i]
  garment(prop,i===1?antler:rubber,[[end,.014,.014],[-.047,.012,.012],[.034,.012,.012]],8)
  garment(prop,gold,[[-.063,.015,.015],[-.052,.015,.015]],8)
  if(i===0){
    garment(prop,brass,[[-.181,.064,.064],[-.164,.055,.055],[-.126,.04,.04],
      [-.112,.019,.019],[-.101,.015,.015]],10)
    garment(prop,gold,[[-.184,.067,.067],[-.175,.065,.065]],10)
    garment(prop,rubber,[[-.177,0,0],[-.177,.061,.061]],10)
    garment(prop,brass,[[-.207,0,0],[-.193,.018,.018],[-.174,.011,.011]],6)
    joint(prop,'impact',0,-.185)
  }else if(i===1){
    const head=joint(prop,'红漆木槌',0,end)
    head.rotation.z=Math.PI/2
    garment(head,rib,[[-.105,0,0],[-.105,.05,.05],[-.094,.059,.059],
      [.094,.059,.059],[.105,.05,.05],[.105,0,0]],10)
    for(const s of [-1,1]){
      const y=s*.078
      garment(head,gold,[[y-.008,.06,.06],[y+.008,.06,.06]],10)
    }
    joint(prop,'impact',0,end)
  }else{
    const star=joint(prop,'树顶星',0,end)
    // Both tips and the grip run along the same local Y axis.
    const verts:number[]=[]
    function edge(j:number){
      const a=j*Math.PI/5,r=j%2?.044:.106
      return [Math.sin(a)*r,-Math.cos(a)*r,0]
    }
    for(let j=0;j<10;j++){
      verts.push(0,0,.041,...edge(j),...edge(j+1),0,0,-.041,...edge(j+1),...edge(j))
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
    g.computeVertexNormals()
    star.add(new T.Mesh(g,gold))
    garment(star,rib,[[-.023,0,0,0,.038],[0,.023,.018,0,.038],[.023,0,0,0,.038]],6)
    joint(prop,'impact',0,end)
  }
}

// The basketball outfit uses a relaxed free hand and a lower, laced court shoe.
export function courtDetails(wrist:T.Bone,knee:T.Bone){
  const accent=new T.MeshLambertMaterial({color:0x78dacb})
  if(!wrist.getObjectByName('grip')){
    for(const m of wrist.children.slice())if(m instanceof T.Mesh&&m.material===skin)m.removeFromParent()
    garment(wrist,skin,[[-.095,.023,.013,0,.009],[-.078,.038,.022,0,.005],
      [-.05,.037,.025],[-.018,.027,.023],[.012,.03,.027]])
    const fingers:Knot[][]=[]
    for(let j=0;j<4;j++){
      const x=(j-1.5)*.017,h=[.143,.154,.148,.132][j]
      fingers.push([[x,-.077,.009,.011],[x,-.105,.009,.01],[x*.91,-h+.011,.022,.009],
        [x*.83,-h,.031,.006],[x*.8,-h-.002,.034,0]])
    }
    fingers.push([[-.021,-.037,.008,.015],[-.04,-.069,.025,.014],[-.038,-.098,.035,.01],[-.032,-.105,.038,0]])
    trim(wrist,skin,'放松的手指',fingers,6)
  }
  for(const m of knee.children.slice())if(m instanceof T.Mesh&&m.material===rubber)m.removeFromParent()
  garment(knee,accent,[[-.467,0,0,0,.038],[-.466,.071,.141,0,.041],[-.446,.074,.147,0,.041]],12)
  garment(knee,rubber,[[-.446,.074,.147,0,.041],[-.42,.073,.14,0,.038],
    [-.403,.068,.118,0,.022],[-.37,.062,.08,0,-.009],[-.327,.059,.068,0,-.018]],12)
  trim(knee,accent,'交叉鞋带',[-1,1].map(s=>[
    [-s*.035,-.403,.133,.004],[s*.03,-.388,.104,.005],[-s*.028,-.373,.079,.004]
  ]),5)
}

function limb(pelvis:T.Bone,body:T.Bone,i:number,s:number){
  const hip=joint(pelvis,'hip',s*.086)
  const knee=joint(hip,'knee',0,-.443,.012)
  bend(hip,knee,[
    [-.846,i===0?.048:.072,i===0?.05:.072,0,-.004],
    [-.799,i===0?.05:.082,i===0?.05:.084,0,i===0?-.004:-.021],
    [-.62,.073,.081,0,i===0?-.005:-.017],[-.49,.076,.079],[-.439,.082,.091,0,.012],
    [-.388,.078,.088,0,.013],[-.217,.081,.087],[-.07,.076,.08],[.039,.067,.06]
  ])
  garment(knee,rubber,[[-.467,0,0,0,.034],[-.465,.079,.144,0,.036],
    [-.42,.078,.143,0,.036],[-.392,.073,.127,0,.028],[-.35,.063,.073,0,-.018],
    [-.326,.059,.064,0,-.02]])
  const shoulder=joint(body,'shoulder',s*(i===1?.177:.192),.468,.002)
  const elbow=joint(shoulder,'elbow',0,-.306,-.018)
  const wrist=joint(elbow,'wrist',0,-.269,.018)
  bend(shoulder,elbow,[
    [-.56,.044,.048],[-.524,.067,.065],[-.404,.064,.073,0,-.008],
    [-.351,.066,.072,0,-.016],[-.303,.074,.08,0,-.02],[-.257,.069,.073,0,-.016],
    [-.116,.076,.09],[-.008,.077,.104,-s*.009],[.05,.06,.081,-s*.022],[.078,0,0,-s*.046]
  ],i===0?'red':i===1?'knitSleeve':'sleeve')
  if(i===0){
    garment(wrist,fleece,[[-.016,.051,.051],[.002,.068,.067],[.072,.073,.074]],8,'fur')
    garment(knee,rubber,[[-.375,.072,.079,0,-.02],[-.178,.083,.093,0,-.019],
      [-.137,.093,.103,0,-.014]],8)
  }else garment(wrist,rib,[[-.012,.044,.046],[.039,.051,.053]],8)
  if(s===-1){
    grip(wrist,i)
    wrist.rotation.set(-.39,-.21,0)
  }else{
    garment(wrist,skin,[[-.174,0,0,0,.017],[-.14,.033,.018,0,.012],
      [-.079,.044,.027],[-.039,.041,.026],[.009,.03,.025]],8)
    garment(wrist,skin,[[-.108,0,0,-s*.032,.035],[-.083,.015,.014,-s*.044,.029],
      [-.04,.02,.021,-s*.029,.005]],6)
    wrist.rotation.y=s*1.15
  }
  shoulder.rotation.z=s*.094
  elbow.rotation.x=-.16
  return {shoulder,elbow,wrist,hip,knee,s}
}

export const neutralFit={upper:100,shoulders:100,legs:100,hips:100,head:100}
export const fitDefaults={upper:80,shoulders:102,legs:135,hips:80,head:113}
export function fitSister(root:T.Group,fit=fitDefaults){
  const pelvis=root.getObjectByName('pelvis')!,body=root.getObjectByName('body')!
  const head=root.getObjectByName('head')!
  const height=.91*fit.legs/100
  pelvis.position.y=height
  pelvis.userData.standing=height
  body.scale.set(fit.shoulders/100,.875*fit.upper/100,1)
  head.scale.set(.754/body.scale.x,.81/body.scale.y,.799).multiplyScalar(fit.head/100)
  for(const hip of pelvis.children)if(hip.name==='hip'){
    hip.position.x=Math.sign(hip.position.x)*.086*fit.hips/100
    hip.scale.set(fit.hips/100,fit.legs/100,1)
  }
}
export function model(i:number){
  const root=new T.Group()
  root.name=['催件员','验件员','派件员'][i]
  const pelvis=joint(root,'pelvis',0,.91)
  const body=joint(pelvis,'body')
  const head=joint(body,'head',0,.77,.04)
  body.scale.y=.875
  head.scale.set(.754,.81/body.scale.y,.799)
  const pom=cap(head,i)
  const hem=[-.19,-.18,-.235][i],width=[.227,.202,.222][i]
  const fit=[1,.935,1.055][i]
  garment(body,skin,[[.512,.074,.073],[.645,.063,.062,0,.019],[.75,.067,.066,0,.034]]).name='neck'
  const coat=garment(body,i===0?velvet:fabric,[
    [hem,width,.164,0,.019],[hem+.052,width-.004,.161,0,.016],[.018,.186,.137],[.067,.174,.121],
    [.128,.165*fit,.115],[.241,.18*fit,.128,0,.006],[.361,.207*fit,.137,0,.012],
    [.465,.213*fit,.111],[.524,.173*fit,.092,0,-.004],[.577,.077,.072]
  ],12,i===0?'santa':i===1?'jumper':'coat')
  const skirts=[coat]
  if(i===0){
    skirts.push(garment(body,fleece,[[hem-.012,.228,.164,0,.019],[hem+.007,.237,.173,0,.019],
      [hem+.067,.23,.166,0,.016]],12,'fur'))
    garment(body,fleece,[[.488,.166,.121,0,.017],[.546,.132,.114,0,.019],[.596,.084,.098]],10,'fur')
    // Continue the belt around the back without covering the brass buckle.
    const belt=cut([[.066,.178,.124],[.16,.174,.127]],12)
    belt.setIndex(Array.from(belt.index!.array.slice(36)))
    body.add(new T.Mesh(belt,rubber))
  }else if(i===2){
    garment(body,pine,[[.232,.332,.204],[.431,.328,.188],[.501,.288,.164],[.55,.206,.141],
      [.594,.105,.094],[.63,.091,.085]],16,'pine')
    garment(body,fleece,[[.212,.338,.208],[.236,.34,.21],[.252,.334,.207]],14,'fur')
    garment(body,gold,[[.423,0,0,0,.19],[.459,.027,.018,0,.178],[.492,0,0,0,.171]],8)
  }else garment(body,rib,[[.557,.108,.09],[.592,.078,.077,0,.009]],12)
  const arms=[-1,1].map(s=>limb(pelvis,body,i,s))
  if(i===2){
    dress(coat,3)
    for(const {shoulder} of arms)for(const m of shoulder.children)if(m instanceof T.SkinnedMesh)dress(m,3)
  }
  if(i===0)root.traverse(m=>{
    if(m instanceof T.Mesh&&m.material===velvet)m.material=scarlet
  })
  body.rotation.x=.062+i*.024
  head.rotation.x=-body.rotation.x
  // Let each half of the hem follow its thigh without moving the belt.
  const panels=skirts.map(mesh=>{
    const pos=mesh.geometry.getAttribute('position')
    return {pos,rest:pos.array.slice()}
  })
  function drape(swing:number){
    for(const {pos,rest} of panels){
      for(let j=0;j<pos.count;j++){
        const x=rest[j*3],y=rest[j*3+1],z=rest[j*3+2]
        if(y>=0)continue
        const side=T.MathUtils.clamp(x/.087,-1,1)
        const follow=body.rotation.x+side*swing
        pos.setZ(j,z-y*(follow-.1+Math.sign(z)*.46*Math.abs(swing)))
      }
      pos.needsUpdate=true
    }
  }
  fitSister(root)
  return {root,pelvis,body,head,coat,pom,arms,drape,previous:'',since:0}
}
