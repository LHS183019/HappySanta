import * as T from 'three'
import penURL from './receipt-hand.woff2?inline'
const penReady=new FontFace('WorkshopPen','url("'+penURL+'")').load().then(face=>{document.fonts.add(face)}).catch(()=>{})
import { flags, jobs as factoryJobs } from './factory'
import { jobs as manorJobs } from './estate'

type Pen=CanvasRenderingContext2D
const W=1000,H=1260,ratio=W/H, tau=2*Math.PI
const {sin,cos,abs}=Math
const pen='#201915',green='#14432e',pencil='#362a22',red='#9a2923'
const roman='Georgia,"Times New Roman","Songti SC",SimSun,serif'
const sans='"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif'
const script='WorkshopPen,"Kaiti SC",KaiTi,"STKaiti",'+sans

function surface(w:number,h:number){
  const page=document.createElement('canvas')
  page.width=w;page.height=h
  const c=page.getContext('2d')!
  const texture=new T.CanvasTexture(page)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  if(w===W)texture.minFilter=T.LinearMipmapLinearFilter
  return {c,texture}
}

function write(c:Pen,text:string,x:number,y:number,size:number,colour=pen,font=sans,width=W,style='bold'){
  c.fillStyle=colour
  c.font=style+' '+size+'px '+font
  c.fillText(text,x,y,width)
}

function line(c:Pen,d:string,color:string,width=3){
  c.strokeStyle=color;c.lineWidth=width
  c.lineCap='round';c.lineJoin='round'
  c.stroke(new Path2D(d))
}

function circle(c:Pen,x:number,y:number,r:number,colour:string,width=0){
  c.beginPath();c.arc(x,y,r,0,tau)
  if(width){c.strokeStyle=colour;c.lineWidth=width;c.stroke()}
  else {c.fillStyle=colour;c.fill()}
}

function stock(c:Pen,night:boolean){
  let seed=1225
  function random(){
    seed=Math.imul(1664525,seed)+1013904223|0
    return (seed>>>0)/4294967296
  }
  const shade=c.createRadialGradient(458,390,230,W/2,H/2,823)
  shade.addColorStop(0,night?'#f2dec1':'#f9eed3')
  shade.addColorStop(.8,night?'#e5c79e':'#eddbb5')
  shade.addColorStop(1,'#ca9e70')
  c.fillStyle=shade;c.fillRect(0,0,W,H)
  for(let i=0;i<16000;i++){
    c.fillStyle=i%2?'#67390412':'#fff9ec50'
    c.fillRect(random()*W,random()*H,random()*4+1,random()*2+1)
  }
  for(let i=0;i<250;i++){
    const x=random()*W,y=random()*H
    c.strokeStyle='#914c2018';c.lineWidth=random()+.45
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+5,y+4,x+random()*14,y+random()*10);c.stroke()
  }
  // Faint water stains and storage marks along the edges.
  for(const [x,y,r] of [[23,970,128],[W,83,97],[854,1230,109]]){
    const stain=c.createRadialGradient(x,y,0,x,y,r)
    stain.addColorStop(0,'#995b2110');stain.addColorStop(.88,'#8f55210b')
    stain.addColorStop(.97,'#8f55211a');stain.addColorStop(1,'#8f552100')
    c.fillStyle=stain;c.fillRect(x-r,y-r,r*2,r*2)
  }
  if(night){
    c.strokeStyle=red;c.lineWidth=5;c.strokeRect(29,31,W-58,H-62)
    c.lineWidth=2;c.strokeRect(38,40,W-76,H-80)
    for(const x of [48,W-48])for(const y of [50,H-50]){
      c.save();c.translate(x,y);c.rotate(Math.PI/4);c.strokeRect(-11,-11,22,22);c.restore()
    }
  }else{
    for(let j=0;j<2;j++)for(let k=0;k<26;k++){
      c.save();c.translate(59+35*k,j?1217:26);c.transform(1,0,-.69,1,0,0)
      c.fillStyle=k%2?red:green;c.fillRect(0,0,21,16);c.restore()
    }
    for(let j=0;j<27;j++){
      const y=75+j*42
      for(const x of [28,972]){
        circle(c,x,y,6,'#ad8c65');circle(c,x,y+2,5,'#594b38')
      }
    }
  }
}

function stamp(c:Pen,x:number,y:number,night:boolean,complete:boolean){
  c.save();c.translate(x,y);c.rotate(.17);c.globalAlpha=.87
  c.textAlign='center'
  if(night){
    c.lineWidth=8;c.strokeStyle=red;c.strokeRect(-72,-72,144,144)
    c.lineWidth=2;c.strokeRect(-63,-63,126,126)
    write(c,complete?'已渡':'囍',0,complete?19:42,complete?52:110,red,roman,114)
  }else{
    circle(c,0,0,79,red,7);circle(c,0,0,69,red,2)
    write(c,'北 极 邮 局',0,-36,22,red,sans,100)
    line(c,'M-23 12L0 -23L22 12H-23M-13 14L-37 34H36L14 14M0 34V44',red,5)
    write(c,complete?'已寄出':'12 · 25',0,61,18,red,roman)
    for(let j=0;j<3;j++)line(c,'M-155 '+(j*14-13)+' q20 -10 42 0 t42 0 t35 0',red,3)
  }
  c.restore()
}

function heading(c:Pen,night:boolean,complete:boolean){
  stamp(c,850,158,night,complete)
  const accent=night?red:green
  write(c,night?'沉 灯 渡   /   送 亲 簿':'NORTH POLE    /    № 1225',84,107,31,accent,roman,540)
  write(c,night?'纸嫁夜 · 迎亲单':'Good Kids',
    78,205,79,accent,roman,602,night?'bold':'italic bold')
  line(c,'M80 251H920 M80 259H920',accent,3)
}

function sketch(c:Pen,night:boolean) {
  c.save();c.translate(801,1065);c.rotate(-.12)
  if(night){
    line(c,'M-91 12L-65 51L78 51L105 12L-91 12M-57 12Q-34 -91 57 -17L65 12M-36 8Q-29 -53 17 -32M38 9L96 -65M-97 73h129m33 0h37',pencil,5)
  }else{
    line(c,'M-73 -47l26 76 105 0 23 -56 -89 -1 -7 55M-73 -47q-19 -20 -24 3M-38 32v24M39 32v24M-73 56h137q40 0 30 -24M-39 -30v-52h75v52M-6 -82v53M-39 -65h75M-6 -82q-34 -39 -31 -15q6 15 31 15q32 -38 31 -17q-1 18 -31 17',pencil,5)
    line(c,'M-88 67H39 M25 77h60',pencil,3)
  }
  c.restore()
}

// Loose strokes laid down separately from the two-colour press run.
function handwrite(c:Pen,text:string,x:number,y:number,size:number,width:number,ink=pen){
  c.save()
  c.font='400 '+size+'px '+script
  c.fillStyle=c.strokeStyle=ink
  c.lineJoin='round'
  c.textAlign='center'
  // Follow the hand across each line. The same seed is used after a task
  // is checked so existing marks never jump when the canvas is repainted.
  const seed=y*.087+x*.31,letters=Array.from(text)
  const advances=letters.map((ch,i)=>c.measureText(ch).width*
    (ch==='，'?.62:.944+.065*sin(seed+1.83*i)+.038*cos(seed*.73+i)))
  const span=advances.reduce((a,b)=>a+b,0)
  c.translate(x+5+5*cos(seed),y-1)
  c.scale(Math.min(1,(width-19)/span),1)
  let cursor=0
  letters.forEach((ch,i)=>{
    const t=seed+i*1.31,u=cursor/span
    const drift=sin(seed*.79)*.16*(u-.5)+.052*sin(t*.62)+.026*cos(t*2.3)
    c.save()
    c.translate(cursor+advances[i]*.5,drift*size)
    c.rotate(.066*sin(t)+.021*cos(t*3.4))
    c.transform(.99+.04*cos(t),0,-.07+.058*sin(t*1.72),1+.065*sin(t*.9),0,0)
    c.globalAlpha=.94+.055*cos(t*.83)
    c.lineWidth=Math.max(.78,size*(.017+.005*sin(t)))
    c.strokeText(ch,0,0)
    c.fillText(ch,0,0)
    c.restore()
    cursor+=advances[i]
  })
  c.restore()
}
function front(c:Pen,night:boolean,mask:number){
  const jobs=night?manorJobs:factoryJobs
  const regions=night?['轿堂','戏台','渡口']:['大厅','货库','车站']
  const accent=night?red:green
  c.save()
  c.globalCompositeOperation='multiply'
  c.globalAlpha=.77
  // A faint second impression and missing ink keep the rules off the pixel grid.
  function rule(x:number,y:number,X:number,Y:number,w=3){
    const path='M'+x+' '+y+'Q'+((x+X)/2+2*sin(y))+' '+((y+Y)/2+2*cos(x))+' '+X+' '+Y
    line(c,path,accent,w)
    c.save();c.translate(1.5,.9);c.globalAlpha=.24;line(c,path,accent,3);c.restore()
  }
  for(const x of [52,180,818,951])rule(x,279,x-1,848,x===52||x===951?5:3)
  rule(52,279,951,279,4)
  for(let i=0;i<=6;i++)rule(52,332+86*i,951,332+86*i,i%2?2:4)
  c.textAlign='center'
  for(const [x,s] of [[115,'区域'],[498,night?'迎 亲 事 项':'派 送 明 细'],[881,'核对']] as const)
    write(c,s,x,317,33,accent,roman,122+(x===498?240:0))
  for(let i=0;i<6;i++){
    const y=397+86*i
    write(c,regions[i>>1],115,y-5,32,accent,roman,106)
  }
  c.textAlign='left'
  c.restore()
  for(let i=0;i<6;i++){
    const y=397+i*86,checked=(mask&flags[i])===flags[i]
    handwrite(c,jobs[i],203,y,59,595,checked?'#665244':pen)
    if(checked){
      line(c,'M195 '+(y-18)+'q260 -11 574 -9',red,4)
      c.save();c.translate(852,y-33)
      line(c,'M-3 9 Q11 15 21 32 Q44 -8 74 -28',red,9)
      c.restore()
    }else if(i===2)handwrite(c,(Number(!!(mask&4))+Number(!!(mask&8)))+'/2',843,y,46,92,red)
  }
  const clue=mask&32?(night?'沿池边回渡口，找乌篷船':'循灯回装车口，找雪橇'):
    mask&16?(night?'绕过水池，拉起尽头的闸':'绕开货箱，闸在车站尽头'):
    (mask&12)===12?(night?'绕到戏台后给纸人换衣':'两联齐了，去库房尽头压签'):
    mask&2?(night?mask&4?'白戏服在缝衣房':mask&8?'红戏服在梳头间':'推开梳头间和缝衣房的门':
      mask&4?'住址联在绿信槽门后':mask&8?'姓名联在红信槽门后':'找红色信槽门和绿信槽门'):
    mask&1?(night?'把鞋送回花轿':'带着星灯回到树下'):
    (night?'绕过花轿，去后面的桌边':'绕过圣诞树，去后面的备件台')
  c.save();c.translate(169,938);c.rotate(-.023)
  handwrite(c,clue,0,0,42,730,pencil)
  line(c,'M1 13Q218 6 504 12',pencil,2)
  c.restore()
  sketch(c,night)
  const warnings=['听到笑声，绕过拐角再藏柜','倒数到一，停步等铃响','听到哼声，换一条路']
  warnings.forEach((s,j)=>{
    write(c,String(j+1),168,1027+j*56,30,red,roman)
    handwrite(c,s,211,1027+j*56,39,490)
  })
  c.textAlign='right'
  write(c,night?(mask&64?'婚书已焚':'吉 时 已 到'):(mask&64?'存根已剪':'好孩子请签收'),922,1193,29,red,roman,276)
  c.textAlign='left'
}

function paint(c:Pen,night:boolean,mask:number,receipt:HTMLImageElement){
  c.save()
  if(receipt.complete&&receipt.naturalWidth){
    if(!night)c.drawImage(receipt,0,0,W,H)
    else{
      const y=receipt.naturalHeight*.216
      c.drawImage(receipt,0,y,receipt.naturalWidth,receipt.naturalHeight-y,0,0,W,H)
      heading(c,night,!!(mask&128))
    }
  }else{stock(c,night);heading(c,night,!!(mask&128))}
  front(c,night,mask)
  // Creases match the bent vertices below, including the central spine.
  for(const y of [H/3,2*H/3]){
    const g=c.createLinearGradient(0,y-29,0,y+34)
    g.addColorStop(0,'#4b341100');g.addColorStop(.43,'#4b341113');g.addColorStop(.5,'#4b34112b')
    g.addColorStop(.53,'#fffcec36');g.addColorStop(1,'#fffcec00')
    c.fillStyle=g;c.fillRect(0,y-29,W,63)
  }
  const fold=c.createLinearGradient(455,0,543,0)
  fold.addColorStop(0,'#40281200');fold.addColorStop(.49,'#40281224')
  fold.addColorStop(.51,'#fffdf634');fold.addColorStop(1,'#fffdf600')
  c.fillStyle=fold;c.fillRect(455,0,88,H)
  const contact=c.createRadialGradient(39,956,10,39,956,177)
  contact.addColorStop(0,'#28160bcc');contact.addColorStop(1,'#28160b00')
  c.fillStyle=contact;c.fillRect(0,743,266,448)
  c.restore()
}

// Radius is in paper coordinates. UVs stay inside the printed bleed.
function sheet(texture:T.CanvasTexture){
  const pos:number[]=[],uv:number[]=[],colors:number[]=[],idx:number[]=[]
  const steps=(n:number)=>[0,.003,.008,.016,...Array.from({length:n-1},(_,j)=>(j+1)/n),.984,.992,.997,1]
  const us=steps(20),vs=steps(24),cols=us.length-1
  for(let j=0;j<vs.length;j++)for(let k=0;k<=cols;k++){
    const u=us[k],v=vs[j],x=(u-.5)*ratio,y=v-.5
    const a=Math.max(0,abs(x)-ratio*.5+.018),b=Math.max(0,abs(y)-.5+.018)
    const r=Math.hypot(a,b),cut=r>.018?1-.018/r:0
    const px=x-Math.sign(x)*cut*a,py=y-Math.sign(y)*cut*b
    const curl=Math.max(0,px+py-.77)
    const z=.114*px*px-.019*abs(px)-.008*abs(sin(v*3*Math.PI))
      +.009*sin(6*px+2*py)+.048*sin(py*3.2)*px+.17*curl
    pos.push(px,py,z)
    uv.push(.5+px/ratio*.985,.5+py*.987)
    const tone=.98-.16*Math.max(0,-x)-.09*abs(y)-1.2*curl
    colors.push(tone,tone,tone)
    if(j&&k){
      const p=j*(cols+1)+k
      idx.push(p-cols-2,p-cols-1,p,p,p-1,p-cols-2)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(idx)
  g.computeVertexNormals()
  const m=new T.MeshLambertMaterial({map:texture,vertexColors:true})
  const page=new T.Mesh(g,m)
  page.name='taskSheet'
  return page
}

export function yarn(){
  const {c,texture}=surface(128,128)
  c.fillStyle='#b5aaa1';c.fillRect(0,0,128,128)
  for(let x=-8;x<=128;x+=16)for(let y=-12;y<=128;y+=16){
    c.save();c.translate(x,y)
    line(c,'M-6 -5Q-6 3 0 9Q6 3 6 -5','#8e827c',7)
    line(c,'M-6 -6Q-4 3 0 7Q6 3 6 -7','#eee6df',4)
    line(c,'M-6 -6L-4 0','#fff9ee',2)
    c.restore()
  }
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  return texture
}

type Stitch=[x:number,y:number,z:number,radius:number]
export function glove(night:boolean) {
  const hand=new T.Group()
  hand.name='leftGlove'
  const map=yarn()
  const fabric=(color:number)=>new T.MeshLambertMaterial({color,map,side:T.DoubleSide})
  const knit=fabric(night?0x95333a:0x336260)
  const rib=fabric(night?0x77212d:0x23474a)
  const coat=fabric(night?0x372129:0x3a2730)
  const ivory=fabric(0xffe6bb)
  // Build one continuous tube per finger so the grip rounds the left edge.
  function tube(name:string,mat:T.Material,path:Stitch[],depth=1,wales=0) {
    const pos:number[]=[],uv:number[]=[],idx:number[]=[]
    const n=wales?24:10
    let v=0
    const circumference=Math.max(...path.map(p=>p[3]))*tau
    path.forEach(([x,y,z,r],k)=>{
      const lo=path[Math.max(0,k-1)],hi=path[Math.min(k+1,path.length-1)]
      const tilt=Math.atan2(hi[1]-lo[1],hi[0]-lo[0])-Math.PI/2
      if(k)v+=Math.hypot(x-lo[0],y-lo[1],z-lo[2])/.089
      for(let j=0;j<=n;j++){
        const a=tau*j/n
        const w=r*(1+wales*cos(24*a))
        pos.push(x+w*cos(tilt)*sin(a),y+w*sin(tilt)*sin(a),z+w*depth*cos(a))
        uv.push(j/n*Math.max(1,Math.round(circumference/.089)),v)
        if(k&&j){
          const p=k*(n+1)+j
          idx.push(p-n-2,p-n-1,p,p,p-1,p-n-2)
        }
      }
    })
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
    const m=new T.Mesh(g,mat)
    m.name=name;hand.add(m)
  }
  tube('sleeve',coat,[[-.48,-1.12,-.09,.197],[-.287,-.544,-.066,.167],
    [-.204,-.398,-.047,.151],[-.196,-.356,-.048,.156],[-.164,-.303,-.052,.147],
    [-.161,-.26,-.049,.148],[-.131,-.213,-.059,.122]])
  tube('cuff',rib,[[-.164,-.316,-.05,.123],[-.152,-.288,-.056,.142],
    [-.123,-.214,-.056,.131],[-.103,-.162,-.062,.115],[-.093,-.149,-.069,.099]],.96,.034)
  tube('stripe',ivory,[[-.146,-.272,-.055,.143],[-.135,-.247,-.055,.14]],.96,.029)
  tube('thinStripe',ivory,[[-.13,-.231,-.055,.138],[-.126,-.22,-.055,.136]],.96,.023)
  tube('palm',knit,[[-.134,-.226,-.065,.087],[-.097,-.162,-.069,.108],
    [-.06,-.093,-.073,.118],[-.034,-.027,-.078,.119],
    [-.021,.044,-.082,.111],[-.005,.085,-.075,.079],[0,.105,-.067,.038]],.56)
  for(let j=0;j<4;j++){
    const x=-.1+.049*j,y=.101+.026*j-.007*(j-1)**2
    tube('finger'+j,knit,[[x-.013,.019,-.078,.034],[x-.008,.072,-.071,.033],
      [x,y,-.059,.031],[x+.016,y+.035,-.049,.029],[x+.036,y+.049,-.043,.02],[x+.048,y+.056,-.041,.002]])
  }
  // The four fingers support the reverse. The thumb passes around the edge
  // then rests only in the sheet's margin, below the last checkbox.
  tube('thumb',knit,[[-.103,-.118,-.049,.035],[-.087,-.083,-.008,.056],
    [-.061,-.055,.038,.061],[-.021,-.027,.058,.055],[.022,.002,.064,.049],
    [.062,.033,.06,.047],[.088,.052,.054,.039],[.103,.062,.049,.025],[.112,.067,.049,.004]],.81)
  return hand
}

export function heldPaper(night:boolean,receipt:HTMLImageElement) {
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-1,1,.5,-.5,.05,8)
  camera.position.z=3
  const root=new T.Group(),page=new T.Group()
  const hand=glove(night)
  const a=surface(W,H)
  page.add(sheet(a.texture))
  root.add(page,hand)
  const light=new T.DirectionalLight(0xffeed7,2.5)
  light.position.set(.86,1.1,1.85)
  const sky=new T.HemisphereLight(night?0xa4c5cd:0xcbd2ec,0x8c6653,1.4)
  scene.add(root,light,sky)
  let printed=-1,previousAspect=0,sourceWidth=0
  void penReady.then(()=>{printed=-1})
  function print(mask:number){
    if(printed!==mask||sourceWidth!==receipt.naturalWidth){
      sourceWidth=receipt.naturalWidth
      paint(a.c,night,mask,receipt)
      a.texture.needsUpdate=true
      printed=mask
    }
  }

  // The same sheet starts flat on the tiles. In the foreground pass the
  // room camera's inverse puts its fixed world pose in eye coordinates.
  const lens=new T.PerspectiveCamera()
  const flat=new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,.28,0,'YXZ'))
  const held=new T.Quaternion(),wrist=new T.Euler(),target=new T.Vector3()
  const shade=surface(128,160)
  shade.c.filter='blur(4px)'
  shade.c.fillRect(8,8,112,144)
  const shadow=new T.Mesh(new T.PlaneGeometry(ratio*.48,.47),
    new T.MeshBasicMaterial({map:shade.texture,transparent:true,depthWrite:false}))
  shadow.visible=false
  scene.add(shadow)
  function pickup(renderer:T.WebGLRenderer,eye:T.PerspectiveCamera,floor:T.Vector3,
    mask:number,reach:number,rise:number,lower:number,still:boolean){
    print(mask)
    lens.projectionMatrix.copy(eye.projectionMatrix)
    lens.projectionMatrixInverse.copy(eye.projectionMatrixInverse)
    root.position.copy(floor).applyMatrix4(eye.matrixWorldInverse)
    root.quaternion.copy(eye.quaternion).invert().multiply(flat)
    shadow.visible=rise<.38
    shadow.position.copy(root.position)
    shadow.quaternion.copy(root.quaternion)
    shadow.translateZ(-.011)
    shadow.material.opacity=.52*(1-T.MathUtils.smoothstep(rise,0,.38))

    // Lift the near edge first, then straighten the page for a short read.
    const arc=still?0:sin(Math.PI*rise)
    const width=Math.min(1,eye.aspect)
    target.set(-.061*width-.11*lower,.027-.81*lower,-.49-.05*lower)
    root.position.lerp(target,rise)
    root.position.y+=.095*arc
    root.position.x-=.04*arc
    held.setFromEuler(wrist.set(-.1-.46*lower,-.115,.061+.14*lower))
    root.quaternion.slerp(held,rise)
    root.rotateX(.18*arc)
    root.scale.setScalar(T.MathUtils.lerp(.42,Math.min(.424,.58*eye.aspect),rise))
    page.scale.z=.22+.78*rise
    hand.visible=reach>0
    const away=1-reach
    // Pinch the lower corner with a bent wrist. Keep the cuff near the
    // bottom of the frame, then slide to the usual grip as the page rises.
    const floorGrip=1-rise
    hand.position.set(-ratio*.5-.24*away,-.285-.074*floorGrip-.62*away,
      -.012+.17*away+.025*floorGrip)
    hand.rotation.set(-.14*floorGrip-.16*lower,-.08*away,.06-.24*floorGrip+.09*away)
    light.intensity=1.13+.81*rise
    sky.intensity=.92+.5*rise
    renderer.render(scene,lens)
  }
  function draw(renderer:T.WebGLRenderer,aspect:number,lift:number,detail:boolean,
    mask:number,time:number,still:boolean,lit:boolean,stride:number) {
    if(lift<=0||aspect<=0)return
    print(mask)
    shadow.visible=false
    hand.visible=true
    page.scale.z=1
    if(aspect!==previousAspect){
      camera.left=-aspect/2;camera.right=aspect/2;camera.updateProjectionMatrix()
      previousAspect=aspect
    }
    const wide=aspect>1.1,portrait=aspect<.86
    const size=detail?Math.min(.913,aspect*.93/(ratio+.085)):
      Math.min(1.15*(wide?.515:.478),aspect*(portrait?.88:.575)/(ratio+.085))
    const x=detail?.51:.061+size*.47/aspect
    const y=detail?.5:(portrait?.755:.954)-size*.532
    const rest=1-T.MathUtils.clamp(lift,0,1)
    const breath=still?0:sin(time*1.71)
    const bob=still||!stride?0:sin(stride*4)
    light.intensity=(lit?1.94:.78)+breath*.035+bob*.07
    sky.intensity=lit?1.42:1.05
    root.scale.setScalar(size)
    root.position.set((x-.5)*aspect-.16*rest*size,.5-y-(.72)*rest+.002*breath+.004*bob,0)
    root.rotation.set((detail?-.05:-.145)-.44*rest+.015*bob,detail?.04:-.16+.13*rest,
      (detail?.043:.085)+.006*breath+.11*rest+.006*bob)
    hand.position.set(-ratio*.5,-.285-.06*rest,-.012)
    hand.rotation.set(-.16*rest,0,.06+.16*rest)
    renderer.render(scene,camera)
  }
  return {draw,pickup}
}
