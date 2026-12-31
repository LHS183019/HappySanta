import * as T from 'three'
const {sin,cos,PI}=Math
const round=new T.SphereGeometry(1,16,12)
const fur=0xeaa128,lemon=0xffce44,hoof=0x5a4230,rose=0xe99185,cream=0xffebbd,black=0x1a1514
const paints=new Map<number,T.MeshPhongMaterial>()
function paint(color:number){
  if(!paints.has(color))paints.set(color,new T.MeshPhongMaterial({color,emissive:color,emissiveIntensity:.19,shininess:11,specular:0x19130f}))
  return paints.get(color)!
}
function node(parent:T.Object3D,x=0,y=0,z=0){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
function oval(parent:T.Object3D,c:number,x:number,y:number,z:number,w:number,h:number,d:number){
  const m=new T.Mesh(round,paint(c));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m
}
type Row=[number,number,number,number?,number?]
// Elliptical cross sections in anatomical order from the soles toward the crown.
// Offset the front/back centre independently to shape the muzzle, spine and belly.
function sculpt(parent:T.Object3D,c:number,rows:Row[],belly=false,n=24){
  const xyz:number[]=[],colors:number[]=[],index:number[]=[]
  const white=new T.Color(cream)
  for(let j=0;j<rows.length;j++){
    const [y,w,d,z=0,x=0]=rows[j]
    for(let k=0;k<n;k++){
      const a=k*2*PI/n,X=w*sin(a),Z=cos(a)
      xyz.push(x+X,y,z+d*Z)
      const mix=belly&&Z>0?1-T.MathUtils.smoothstep((X/.342)**2+((y-.041)/.24)**2,.83,1.05):0
      const color=new T.Color(c).lerp(white,mix)
      color.multiplyScalar(.957+.041*sin(173*k+j*335)+.04*j/rows.length)
      colors.push(color.r,color.g,color.b)
      if(!j)continue
      const a0=j*n+k,b0=j*n+(k+1)%n
      index.push(a0-n,b0-n,a0,b0-n,b0,a0)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(index);g.computeVertexNormals()
  const m=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,emissive:c,emissiveIntensity:.16,shininess:9,specular:0x191512}))
  parent.add(m);return m
}
function arc(p:T.Object3D,c:number,r:number,...points:[number,number,number][]){
  const path=new T.CatmullRomCurve3(points.map(t=>new T.Vector3(...t)))
  const m=new T.Mesh(new T.TubeGeometry(path,10,r,6,false),paint(c));p.add(m);return m
}
function eye(p:T.Object3D,s:number,x:number,y:number,z:number,size:number){
  const socket=node(p,x*s,y,z)
  socket.rotation.y=s*.405
  oval(socket,0x91a351,0,0,0,size*.91,size,.52*size)
  oval(socket,0x16261b,-s*.09*size,-.06*size,.4*size,size*.55,size*.62,size*.28)
  oval(socket,0xfffce9,-.235*size,.21*size,.651*size,size*.094,size*.102,size*.05)
}

export function frog(){
  const root=new T.Group()
  sculpt(root,0xfbd25e,[
    [-.348,0,0],[-.322,.15,.127],[-.26,.268,.216],[-.2,.303,.249,.014],
    [-.14,.327,.272,.022],[-.09,.337,.288,.027],[-.02,.341,.302,.031],
    [.055,.338,.307,.03],[.124,.328,.296,.02],[.184,.315,.271,.008],
    [.239,.299,.249,-.008],[.275,.284,.23,-.018],[.304,.276,.216,-.024],
    [.366,.246,.19,-.03],[.441,.195,.161,-.018],[.492,.175,.15,-.002],
    [.55,.16,.157,.021],[.609,.15,.147,.022],[.665,.133,.124,.007],
    [.708,.099,.098],[.729,.057,.057],[.736,0,0]
  ],true,32)
  const legs:T.Group[]=[],flippers:T.Group[]=[]
  const grin=node(root),calm=node(root)
  arc(calm,0x623919,.0047,[-.063,.55,.164],[0,.544,.181],[.063,.55,.164])
  oval(grin,0x391718,0,.532,.168,.074,.068,.028)
  oval(grin,0xfdf0cf,0,.57,.19,.054,.014,.009)
  oval(grin,0xb54b41,0,.5,.191,.037,.014,.008)
  for(const s of [-1,1]){
    eye(calm,s,.09,.627,.13,.041)
    arc(grin,black,.009,[s*.058,.62,.156],[s*.09,.642,.137],[s*.12,.623,.102])
    const arm=node(root,s*.26,.31,-.05);flippers.push(arm)
    const skin=node(arm,-s*.26,-.31,.05)
    sculpt(skin,0xf8c750,[
      [-.219,0,0,.074,s*.365],[-.156,.046,.052,.06,s*.38],[-.026,.066,.079,.015,s*.399],
      [.101,.076,.091,-.02,s*.38],[.221,.084,.093,-.047,s*.333],[.332,.075,.084,-.061,s*.261],
      [.406,0,0,-.063,s*.201]
    ],false,14)
    oval(skin,hoof,s*.365,-.219,.08,.047,.064,.048).rotation.z=-s*.19
    oval(skin,hoof,s*.329,-.225,.107,.019,.031,.018)
    const leg=node(root);legs.push(leg)
    sculpt(leg,0xeab046,[
      [-.692,.026,.041,.008,.215*s],[-.64,.039,.045,-.009,.212*s],
      [-.54,.068,.071,-.017,.194*s],[-.43,.092,.094,-.012,.169*s],
      [-.331,.108,.119,0,.153*s],[-.241,.109,.124,0,.142*s],[-.186,0,0,0,.142*s]
    ],false,16)
    oval(leg,hoof,s*.265,-.706,.045,.076,.036,.147).rotation.y=s*.75
    for(let j=0;j<3;j++)oval(leg,hoof,s*(.32+j*.037),-.727,.173-j*.04,.026,.012,.073).rotation.y=s*.79
  }
  function laugh(amount:number){
    calm.visible=amount<=0;grin.visible=!calm.visible
    grin.rotation.z=.048*Math.sin(amount*30)
  }
  laugh(0)
  return {root,laugh,legs,flippers,grin,calm}
}

// Both rigs face +Z, so the character's left is local +X.
const holly=0x058454,scarlet=0xd51d2a,gold=0xffbc39,snow=0xfff4de
function elfCap(parent:T.Object3D,sigma:boolean){
  const cap=node(parent,0,sigma?.883:.935,sigma?0:.023)
  if(sigma)cap.scale.set(.83,.97,.88)
  // A tapered crown curls back above the horns. Its green hem has a
  // sawtooth edge and brass bells so the silhouette reads from behind.
  sculpt(cap,scarlet,[
    [-.025,.265,.266],[.064,.258,.255],[.14,.216,.218,-.011,.014],
    [.24,.164,.163,-.036,.043],[.34,.113,.112,-.072,.087],
    [.428,.064,.062,-.105,.138],[.49,.027,.028,-.133,.182],[.531,0,0,-.149,.214]
  ])
  const trim=sculpt(cap,holly,[
    [-.046,.26,.266],[-.018,.286,.283],[.026,.28,.279],[.101,.263,.261]
  ])
  const pos=trim.geometry.getAttribute('position')
  for(let k=0;k<24;k++)if(k%3===0){
    const i=72+k
    pos.setY(i,.175)
    oval(cap,gold,pos.getX(i),.175,pos.getZ(i),.021,.021,.021)
  }
  trim.geometry.computeVertexNormals()
  sculpt(cap,snow,[[-.056,.249,.255],[-.045,.282,.283],[-.022,.289,.287],[.002,.282,.282],[.012,.265,.265]])
  oval(cap,snow,.213,.524,-.15,.07,.074,.07)
}

export function milkEgg(){
  const root=new T.Group(),body=node(root)
  // A continuous golden shell, broad and slightly flattened at the base.
  sculpt(body,0xffd46b,[
    [0,0,0],[.012,.18,.18],[.046,.273,.273],[.106,.35,.35],[.185,.413,.413],
    [.28,.46,.46],[.39,.486,.486],[.48,.49,.49],[.59,.48,.48],
    [.70,.451,.451],[.81,.405,.405],[.91,.344,.344],[.986,.278,.278],
    [1.044,.203,.203],[1.081,.117,.117],[1.096,0,0]
  ],false,36)
  const cap=node(body,0,.33,-.028)
  cap.scale.set(1.03,.82,1.06)
  elfCap(cap,false)
  // Set both eyes tangent to the taper of the shell.
  const limbs=[-1,1].map(s=>{
    const eye=node(body,.15*s,.875,.333)
    eye.rotation.order='YXZ';eye.rotation.set(-.52,s*.42,0)
    oval(eye,0x608939,0,0,0,.059,.067,.019)
    oval(eye,0x171919,0,0,.015,.029,.035,.009)
    oval(eye,0xfff9d9,-.012,.022,.022,.006,.006,.003)
    const hand=node(body,s*.48,.6,.126),color=s>0?holly:scarlet
    oval(hand,snow,0,.036,0,.093,.055,.095)
    oval(hand,gold,0,.003,0,.092,.029,.094)
    oval(hand,color,0,-.075,.022,.099,.122,.112)
    oval(hand,color,-s*.077,-.056,.095,.046,.068,.05).rotation.x=.52
    return {s,hand}
  })
  oval(body,0xe9af55,0,.793,.411,.10,.017,.013)
  arc(body,0x92502c,.0037,[-.099,.8,.401],[-.054,.787,.418],[0,.783,.425],[.054,.787,.418],[.099,.8,.401])
  return {body,limbs}
}

export type Champion='bull'|'sigma'
export function champion(kind:Champion){
  const sigma=kind==='sigma',skin=sigma?lemon:fur
  const root=new T.Group(),pelvis=node(root,0,sigma?.94:.83),body=node(pelvis),tail=node(pelvis,0,-.139,-.307)
  if(sigma){
    sculpt(body,lemon,[
      [-.65,0,0],[-.64,.289,.238],[-.58,.304,.25],[-.43,.36,.302],[-.22,.475,.357],
      [.02,.586,.401],[.2,.619,.394],[.33,.53,.32,-.042],[.46,.369,.265,-.033],
      [.61,.279,.222],[.729,.25,.231],[.804,.23,.223],[.897,.187,.179],[.96,.115,.108],[.98,0,0]
    ])
    for(const s of [-1,1]){
      oval(body,lemon,.26*s,.087,.274,.289,.239,.181).rotation.z=.17*s
      oval(body,lemon,.251*s,.217,-.267,.274,.262,.127).rotation.z=.46*s
      oval(body,lemon,.229*s,-.097,-.247,.205,.313,.121).rotation.z=-s*.38
      for(let j=0;j<4;j++)oval(body,cream,.111*s,-.143-j*.115,.303-j*.023,.14,.087,.081)
      eye(body,s,.149,.771,.171,.069)
      oval(body,0xe9b436,s*.112,.556,.147,.118,.131,.079).rotation.z=.53*s
    }
    oval(body,lemon,0,.523,.192,.177,.12,.105)
    arc(body,0x604022,.009,[-.11,.599,.232],[-.013,.619,.25],[.104,.614,.236])
  }else{
    sculpt(body,fur,[
      [-.502,0,0],[-.45,.233,.199],[-.369,.335,.301],[-.21,.389,.382,.021],[-.024,.406,.433,.029],
      [.13,.378,.392,.016],[.317,.34,.313],[.42,.286,.259],[.516,.237,.216],[.53,0,0]
    ])
    const head=node(body,0,.714,.026)
    sculpt(head,fur,[[-.309,0,0],[-.267,.187,.218,.021],[-.138,.275,.26,.02],[.026,.311,.294],[.156,.29,.269],[.258,.228,.22],[.309,.132,.137],[.324,0,0]])
    oval(head,0xda8527,0,-.086,.229,.201,.201,.146)
    oval(head,rose,0,-.14,.331,.17,.128,.096)
    arc(head,0x872f3e,.009,[-.129,-.15,.391],[0,-.162,.43],[.129,-.15,.391])
    for(const s of [-1,1]){
      const horn=node(head,s*.231,.174,-.019)
      sculpt(horn,0xac5f53,[[0,.073,.071],[.063,.064,.062,0,.053*s],[.132,.043,.039,0,.096*s],[.201,.018,.017,0,.123*s],[.227,0,0,0,.127*s]],false,12)
      oval(head,0xde9229,s*.377,.122,0,.146,.059,.073).rotation.z=s*.385
      oval(head,0xbf692d,s*.384,.124,.05,.09,.029,.026).rotation.z=s*.385
      const socket=node(head,.129*s,.052,.263)
      socket.rotation.y=s*.418
      oval(socket,cream,0,0,0,.069,.027,.016)
      oval(socket,0x332117,0,.004,.013,.031,.024,.011)
      oval(socket,0xf0a132,0,.034,.014,.075,.023,.026)
      arc(socket,0x794017,.012,[-s*.087,.068,.007],[s*.009,.088,.011],[s*.091,.072,-.012])
      oval(head,0x773339,.056*s,-.087,.413,.028,.016,.009).rotation.z=-s*.27
    }
    arc(tail,0xd58620,.021,[0,0,0],[.074,-.143,-.161],[.233,-.36,-.232],[.427,-.49,-.195])
    oval(tail,0xb56c24,.452,-.512,-.192,.08,.045,.041).rotation.z=-.52
  }
  elfCap(body,sigma)
  // The small drawstring bag sits on the left scapula, clear of the tail.
  const bag=node(body,sigma?.235:.181,sigma?.035:.105,sigma?-.362:-.31)
  bag.rotation.z=-.19
  for(const s of [-1,1]){
    const x=s*(sigma?.365:.222)
    arc(body,0x663820,.025,[x,.36,-.074],[x,.302,sigma?-.346:-.24],[x*.67,.041,sigma?-.419:-.379],[.18,-.05,-.365])
  }
  sculpt(bag,0xba1b25,[[-.218,0,0],[-.198,.137,.105],[-.13,.198,.128],[.006,.184,.132],[.116,.101,.082],[.18,.163,.112]],false,14)
  oval(bag,holly,0,.107,0,.126,.035,.106)
  oval(bag,snow,0,.174,0,.169,.045,.122)
  for(const s of [-1,1]){
    oval(bag,lemon,s*.056,.202,0,.055,.074,.051)
    oval(bag,gold,s*.053,.105,-.113,.052,.026,.021).rotation.z=s*.5
  }
  oval(bag,gold,0,.072,-.129,.032,.037,.033)
  for(let j=0;j<3;j++)oval(bag,snow,0,-.066,-.129,.011,.077,.009).rotation.z=j*PI/3
  const mouth=node(bag,0,.21,-.045)
  const arms=[-1,1].map(s=>{
    const hip=node(pelvis,.193*s,-.319),knee=node(hip,0,-.228)
    if(!sigma){
      oval(hip,fur,0,-.102,0,.152,.248,.163)
      sculpt(knee,0xe69724,[[-.244,.098,.105,.016],[-.153,.114,.12],[-.03,.135,.151],[.116,.135,.136]],false,16)
      oval(knee,0x813d32,0,-.241,.058,.118,.042,.173)
      for(const t of [-1,1])oval(knee,rose,t*.05,-.207,.115,.06,.05,.1)
    }
    const shoulder=node(body,s*(sigma?.509:.342),sigma?.187:.323,0)
    const elbow=node(shoulder,s*(sigma?.092:.119),sigma?-.399:-.361)
    const wrist=node(elbow,s*(sigma?-.04:.028),-.304,.028)
    if(sigma){
      oval(shoulder,skin,s*.045,-.068,0,.221,.224,.239)
      oval(shoulder,skin,s*.069,-.239,-.033,.186,.264,.219).rotation.z=s*.24
      oval(shoulder,skin,s*.021,-.237,.124,.149,.205,.135)
      oval(elbow,skin,-s*.024,-.103,.027,.167,.255,.168)
    }else{
      oval(shoulder,skin,s*.055,-.161,0,.11,.265,.135).rotation.z=s*.34
      oval(elbow,skin,s*.021,-.086,0,.101,.246,.113)
    }
    const glove=s>0?holly:scarlet
    const radius=sigma?.147:.111
    oval(wrist,snow,0,.003,0,radius,.06,radius+.006)
    oval(wrist,gold,0,-.027,0,radius*.94,.042,radius*.98)
    oval(wrist,glove,0,-.096,.025,.098,.129,.116)
    oval(wrist,glove,-s*.077,-.083,.1,.047,.068,.048).rotation.x=.5
    node(wrist,-.044,-.072,.017).name='grip'
    return {s,hip,knee,shoulder,elbow,wrist}
  })
  // In the inspection pose the wrist reaches across the chest. Build the
  // flexed volumes along shoulder–elbow–knuckle landmarks in torso space.
  const folded=node(body)
  if(sigma){
    type P=[number,number,number]
    function muscle(a:P,b:P,width:number,depth:number,c=lemon){
      const u=new T.Vector3(...a),v=new T.Vector3(...b),mid=u.clone().lerp(v,.5)
      const m=oval(folded,c,mid.x,mid.y,mid.z,width,u.distanceTo(v)*.5+width*.43,depth)
      m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize())
    }
    for(const s of [-1,1]){
      oval(folded,lemon,s*.515,.082,.018,.221,.234,.266)
      muscle([s*.564,.06,.046],[s*.478,-.263,.376],.181,.185)
      muscle([s*.498,.035,.187],[s*.459,-.229,.398],.138,.148)
    }
    muscle([.484,-.257,.351],[.152,-.398,.514],.172,.154)
    muscle([.241,-.395,.516],[-.23,-.356,.464],.141,.146)
    muscle([-.21,-.358,.459],[-.399,-.323,.407],.109,.117,holly)
    oval(folded,snow,-.184,-.362,.465,.058,.143,.151).rotation.z=-.15
    muscle([-.441,-.239,.397],[-.132,.212,.478],.173,.155)
    muscle([-.28,-.044,.466],[-.097,.31,.395],.126,.117)
    oval(folded,snow,-.143,.214,.456,.148,.059,.149).rotation.z=-.41
    oval(folded,scarlet,-.071,.357,.381,.119,.133,.103)
    for(let j=0;j<3;j++)oval(folded,scarlet,-.012,.295+j*.048,.436,.066,.035,.044)
    muscle([-.099,.417,.394],[.047,.481,.314],.047,.044,scarlet)
  }
  function pose(t:number,stride:number,swing:number,throwing:number,roar:number,preview=false,wind=0,charge=0){
    tail.rotation.y=.22*sin(t*4)+stride*.28
    for(const {s,hip,knee,shoulder,elbow} of arms){
      hip.rotation.x=s*stride
      knee.rotation.x=Math.max(0,s*cos(t*14)*Math.abs(stride))
      shoulder.rotation.set(0,0,0)
      elbow.rotation.set(0,0,0)
      folded.visible=sigma&&preview
      shoulder.visible=!folded.visible
      if(!preview){
        if(s<0){
          shoulder.rotation.set(-.68-swing*.97-roar*1.65-charge*.42,0,-.216-.19*swing)
          elbow.rotation.x=-.56
        }else{
          shoulder.rotation.set(.14+.93*wind-1.61*throwing+swing-.26*stride-charge*.46,.36*wind,.216+.19*swing+.38*throwing-.3*wind)
          elbow.rotation.x=-.32+1.69*wind+.28*throwing-.7*charge
        }
      }
    }
  }
  pose(0,0,0,0,0,true)
  return {root,pelvis,body,arms,pose,mouth,folded}
}
