import * as T from 'three'
import { flags, jobs as factoryJobs, notes as factoryNotes } from './factory'
import { jobs as manorJobs, notes as manorNotes } from './estate'

type Pen=CanvasRenderingContext2D
const W=1000,H=1260,ratio=W/H, tau=2*Math.PI
const {sin,cos,abs}=Math
const pen='#292521',green='#17483e',pencil='#404b50',red='#9a2923'
const roman='Georgia,"Times New Roman","Songti SC",SimSun,serif'
const sans='"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif'
const script='"Kaiti SC",KaiTi,"STKaiti",'+sans

function surface(w:number,h:number){
  const page=document.createElement('canvas')
  page.width=w;page.height=h
  const c=page.getContext('2d')!
  const texture=new T.CanvasTexture(page)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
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

function heading(c:Pen,night:boolean,back:boolean,complete:boolean){
  stamp(c,850,158,night,complete)
  const accent=night?red:green
  write(c,night?'沉 灯 渡   /   送 亲 簿':'NORTH POLE    /    № 1225',84,107,31,accent,roman,540)
  write(c,back?(night?'遗落的纸条':'清单背面的字'):(night?'纸嫁夜 · 迎亲单':'Good Kids TODOs'),
    78,205,79,accent,roman,602,night||back?'bold':'italic bold')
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

function front(c:Pen,night:boolean,mask:number){
  const jobs=night?manorJobs:factoryJobs
  const regions=night?['花轿堂','旧戏台','沉灯渡']:['包装厅','货架库','装车站']
  const accent=night?red:green
  for(let zone=0;zone<3;zone++){
    const y=285+zone*193
    c.fillStyle=night?'#9a292311':'#17483e12';c.fillRect(76,y,84,167)
    c.textAlign='center'
    write(c,(night?'壹贰叁':'ABC')[zone],118,y+82,57,accent,roman)
    write(c,regions[zone],118,y+132,24,accent,sans,79)
    c.textAlign='left'
    for(let j=0;j<2;j++){
      const i=zone*2+j,f=flags[i],checked=(mask&f)===f
      const top=y+24+j*91
      c.strokeStyle=accent;c.lineWidth=4;c.strokeRect(203,top,43,43)
      if(checked){
        c.save();c.translate(202,top)
        line(c,'M-4 12 Q10 21 17 42 Q37 1 62 -14',red,9)
        c.restore()
      }
      write(c,jobs[i],284,top+42,51,checked?'#605647':pen,sans,i===2?500:628)
      if(checked){
        const w=Math.min(c.measureText(jobs[i]).width,620)
        line(c,'M280 '+(top+25)+'l'+w+' -12',red,4)
      }
      if(i===2){
        const n=Number(!!(mask&4))+Number(!!(mask&8))
        write(c,n+' / 2',810,top+39,42,red,roman,107)
      }
      c.setLineDash([3,8])
      line(c,'M182 '+(top+65)+'h736','#766b576e',2)
      c.setLineDash([])
    }
  }
  const clue=mask&32?(night?'沿池边回渡口，找乌篷船':'循灯回装车口，找雪橇'):
    mask&16?(night?'绕过水池，拉起尽头的闸':'绕开货箱，闸在车站尽头'):
    (mask&12)===12?(night?'绕到戏台后给纸人换衣':'两联齐了，去库房尽头压签'):
    mask&2?(night?mask&4?'还差白戏服，找戏台另一侧':mask&8?'还差红戏服，找戏台另一侧':'两件戏服分放在戏台两侧':
      mask&4?'还差住址联，找另一头的桌子':mask&8?'还差姓名联，找另一头的桌子':'两联分放在库房两边的长桌上'):
    mask&1?(night?'把鞋送回花轿':'带着星灯回到树下'):
    (night?'绕过花轿，去后面的桌边':'绕过圣诞树，去后面的备件台')
  c.save();c.translate(169,938);c.rotate(-.023)
  write(c,clue,0,0,41,pencil,script,735)
  line(c,'M1 13Q218 6 504 12',pencil,2)
  c.restore()
  sketch(c,night)
  const warnings=['听到笑声，绕过拐角再藏柜','倒数到一，停步等铃响','听到哼声，换一条路']
  warnings.forEach((s,j)=>{
    write(c,String(j+1),168,1027+j*56,30,red,roman)
    write(c,s,211,1027+j*56,37,pen,script,467)
  })
  c.textAlign='right'
  write(c,night?(mask&64?'婚书已焚':'吉 时 已 到'):(mask&64?'存根已剪':'好孩子请签收'),922,1193,29,red,roman,276)
  c.textAlign='left'
}

function back(c:Pen,night:boolean,mask:number){
  const notes=night?manorNotes:factoryNotes
  const found=Object.keys(notes).map(Number).filter(f=>mask&f)
  if(!found.length){
    write(c,night?'轿帘后面夹了一张纸。':'纸上只有一行铅笔字。',99,370,51,pen,script,790)
    write(c,night?'别让她看见你进衣柜。':'绕过大厅的树，去后面的备件台。',99,458,48,pencil,script,795)
    write(c,'找到的线索会记在这里。',104,594,39,pencil,sans,760)
    sketch(c,night)
  }
  const spacing=Math.min(162,888/Math.max(found.length,1))
  for(let j=0;j<found.length;j++){
    const y=321+j*spacing
    const note=notes[found[j]]
    write(c,'0'+(j+1),109,y,35,red,roman,48)
    const lines:string[]=[]
    let row=''
    for(const ch of note){
      if(row.length>=17&&!/^[！」。？、，]/.test(ch)){lines.push(row);row=''}
      row+=ch
    }
    lines.push(row)
    lines.forEach((text,i)=>write(c,text,183,y+i*51,42,pen,script,724))
    line(c,'M97 '+(y+75)+'h808','#61472e50',2)
  }
  write(c,(night?'夜渡拾遗':'夜班拾遗')+'    '+found.length+' / '+Object.keys(notes).length,635,1190,32,red,roman,274)
}

function paint(c:Pen,night:boolean,isBack:boolean,mask:number){
  c.save()
  stock(c,night)
  heading(c,night,isBack,!!(mask&128))
  if(isBack)back(c,night,mask)
  else front(c,night,mask)
  // Creases match the bent vertices below, including the central spine.
  for(const y of [H/3,2*H/3]){
    const g=c.createLinearGradient(0,y-29,0,y+34)
    g.addColorStop(0,'#4b341100');g.addColorStop(.43,'#4b341113');g.addColorStop(.5,'#4b34112b')
    g.addColorStop(.53,'#fffcecca');g.addColorStop(1,'#fffcec00')
    c.fillStyle=g;c.fillRect(0,y-29,W,63)
  }
  const fold=c.createLinearGradient(455,0,543,0)
  fold.addColorStop(0,'#40281200');fold.addColorStop(.49,'#40281224')
  fold.addColorStop(.51,'#fffdf6a1');fold.addColorStop(1,'#fffdf600')
  c.fillStyle=fold;c.fillRect(455,0,88,H)
  const contact=c.createRadialGradient(39,956,10,39,956,177)
  contact.addColorStop(0,'#28160bcc');contact.addColorStop(1,'#28160b00')
  c.fillStyle=contact;c.fillRect(0,743,266,448)
  c.restore()
}

// A single sheet with reversed UVs on the back. The curled corners and two
// cross folds have real depth when the page turns.
function sheet(reverse:boolean,texture:T.CanvasTexture){
  const pos:number[]=[],uv:number[]=[],colors:number[]=[],idx:number[]=[]
  const cols=36, rows=45
  for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
    const u=k/cols,v=j/rows
    const x=u-.5,y=v-.5,corner=Math.max(0,x+y-.911)
    const edge=k===0||k===cols, top=j===0||j===rows
    const z=.075*x*x-.015*abs(x)-.005*abs(sin(v*3*Math.PI))
      +.008*sin(6*x+2*y)+.034*sin(y*3.2)*x+.44*corner
    pos.push(x*ratio+(edge?.0011*sin(j*42):0)-corner*.26,
      y+(top?.0014*sin(k*31):0)-corner*.4,z)
    uv.push(reverse?1-u:u,v)
    const b=.985-.1*Math.max(0,-x)-.06*abs(y)-3.1*corner
    colors.push(b,b,b)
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
  const m=new T.MeshBasicMaterial({map:texture,vertexColors:true,side:reverse?T.BackSide:T.FrontSide,toneMapped:false})
  const page=new T.Mesh(g,m)
  page.name=reverse?'fieldNotes':'taskSheet'
  return page
}

function yarn(){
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
function glove(night:boolean) {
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
    const n=wales?48:16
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

export function heldPaper(night:boolean) {
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-1,1,.5,-.5,.05,8)
  camera.position.z=3
  const root=new T.Group(),page=new T.Group()
  const hand=glove(night)
  const a=surface(W,H),b=surface(W,H)
  page.add(sheet(false,a.texture),sheet(true,b.texture))
  root.add(page,hand)
  const light=new T.DirectionalLight(0xffeed7,2.5)
  light.position.set(.64,1.12,1.8)
  scene.add(root,light,new T.HemisphereLight(0xfff4de,0xbca399,1.29))
  let printed=-1,previousAspect=0
  function draw(renderer:T.WebGLRenderer,aspect:number,lift:number,menu:boolean,flip:number,
    mask:number,time:number,still:boolean) {
    if(lift<=0||aspect<=0)return
    if(printed!==mask){
      paint(a.c,night,false,mask);paint(b.c,night,true,mask)
      a.texture.needsUpdate=b.texture.needsUpdate=true
      printed=mask
    }
    if(aspect!==previousAspect){
      camera.left=-aspect/2;camera.right=aspect/2;camera.updateProjectionMatrix()
      previousAspect=aspect
    }
    const wide=menu&&aspect>1.1
    const x=wide ? .30 : menu ? .5 : .48
    const y=wide ? .48 : menu ? .31 : .46
    // Reserve the projected margin swept by the corners, including slant.
    const size=Math.min(wide ? .80 : menu ? .526 : .772,
      (wide ? .48 : .88)*aspect/(ratio+.071))
    const rise=T.MathUtils.clamp(lift,0,1),rest=1-rise
    const angle=T.MathUtils.clamp(flip,0,1)*Math.PI
    const reach=sin(angle),breath=still ? 0 : sin(time*1.71)
    root.scale.setScalar(size)
    root.position.set((x-.5)*aspect-.18*rest*size,.5-y-1.42*rest+.002*breath,0)
    root.rotation.set(-.052-.51*rest,.032+.29*rest,.044+.004*breath+.178*rest)
    page.rotation.y=angle
    // Rotate the sheet, loosen at the narrow midpoint, regrip the new edge.
    hand.position.set(-ratio*.5*abs(cos(angle))-.025*reach,-.285-.066*reach-.06*rest,
      ratio*.5*reach-.012)
    hand.rotation.set(-.16*rest,-.21*reach,.06+.17*rest-.24*reach)
    const oldClear=renderer.autoClear
    try{
      renderer.autoClear=false
      renderer.clearDepth()
      renderer.render(scene,camera)
    }finally{
      renderer.autoClear=oldClear
    }
  }
  return {draw}
}
