import * as THREE from 'three'

type Girl = { x: number; z: number; yaw: number; visible: boolean; action: string }
type Ring = [height: number, widthRadius: number, depthRadius: number, x?: number, z?: number]
type XYZ = [number, number, number]
const red = 0xbf222b, wine = 0x721328, fur = 0xffecd3, soot = 0x231920
const hair = 0x29141c, brass = 0xf3b755, skin = 0xf7dfc9, ink = 0x0d090f
const tau = Math.PI * 2

// All the cuts, seams and trims of a rigid joint share a single vertex buffer.
class Part {
  private positions: number[] = []
  private colors: number[] = []
  private tint = new THREE.Color()

  face(a: XYZ, b: XYZ, c: XYZ, color: number, shade = 1) {
    this.positions.push(...a, ...b, ...c)
    const t = this.tint.setHex(color).multiplyScalar(shade)
    for (let i = 0; i < 3; i++) this.colors.push(t.r, t.g, t.b)
  }

  loft(color: number, rings: Ring[], n = 10) {
    let last: XYZ[] = []
    for (const [y, w, d, x = 0, z = 0] of rings) {
      const row: XYZ[] = []
      for (let i = 0; i < n; i++) {
        const a = (i + .5) * tau / n
        row.push([x + Math.sin(a) * w, y, z + Math.cos(a) * d])
      }
      if (last.length) for (let i = 0; i < n; i++) {
        const j = (i + 1) % n
        const shade = .88 + ((i * 7) % 5) * .04
        this.face(last[i], last[j], row[j], color, shade)
        this.face(last[i], row[j], row[i], color, shade)
      }
      last = row
    }
  }

  oval(color: number, x: number, y: number, z: number, w: number, h: number, d: number, n = 7) {
    this.loft(color, [[y-h,0,0,x,z],[y-h*.37,w,d,x,z],[y+h*.37,w,d,x,z],[y+h,0,0,x,z]], n)
  }

  mount(parent: THREE.Object3D, name: string, mat: THREE.Material, x = 0, y = 0, z = 0) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    g.computeVertexNormals()
    const mesh = new THREE.Mesh(g, mat)
    mesh.name = name
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
}

function portrait(i: number) {
  const head = new Part()
  // The same lacquered mask sits under three differently folded hats.
  head.loft(hair, [[-.22,.16,.105,0,-.08],[-.04,.196,.18,0,-.032],
    [.13,.19,.17,0,-.03],[.19,.06,.08]], 12)
  head.loft(skin, [[-.169,.04,.065,0,.058],[-.122,.106,.116,0,.045],
    [-.028,.156,.145,0,.038],[.11,.158,.16,0,.025],[.155,.09,.1]], 12)
  head.loft(0xc69887, [[-.05,0,0,0,.18],[-.04,.022,.022,0,.186],
    [.032,0,0,0,.174]], 5)
  for (const s of [-1,1]) {
    head.loft(0x41202a, [[-.31,0,0,.18*s,.01],[-.16,.041,.04,.147*s,.048],
      [.03,.048,.056,.152*s,.085],[.119,.05,.045,.123*s,.094]], 6)
    head.oval(0x7a423e,.067*s,.007,.163,.067,.055,.024)
    head.oval(ink,.066*s,.011,.173,.058,.039,.026)
    head.oval(0xfff5ca,.06*s,.012,.199,.009,.012,.004,5)
    head.oval(0x983a42,.11*s,-.044,.14,.029,.023,.012,6)
    head.face([.06*s,-.018,.187],[.082*s,-.016,.178],[.075*s,-.079,.163],wine)
    head.face([.022*s,.061,.187],[.125*s,.084,.141],[.042*s,.072,.186],ink)
    head.oval(brass,.176*s,-.133,.098,.014,.027,.014)
  }
  // A fixed, upturned split grin. The teeth follow the curvature of the jaw.
  const lip = (u: number, down: number): XYZ => [
    .119*u, -.075 + .043*u*u - down*(1-u*u), .18 - .036*u*u - .28*down
  ]
  for (let k = 0; k < 12; k++) {
    const a = k/6-1, b = (k+1)/6-1
    head.face(lip(a,0),lip(b,0),lip(a,.048),ink)
    head.face(lip(a,.048),lip(b,0),lip(b,.048),ink)
    const tooth = lip((a+b)/2,.034)
    tooth[2] += .005
    head.face(lip(a+.01,0),lip(b-.01,0),tooth,fur)
  }
  head.loft(fur, [[.082,.17,.166],[.093,.212,.202],[.164,.207,.20],[.176,.18,.17]], 14)
  for (let j=0;j<12;j++) {
    const a = j*tau/12
    head.oval(j%3 ? fur : 0xdbc8ae, .173*Math.sin(a), .119, .17*Math.cos(a), .057,.05,.052,5)
  }
  if (i === 0) {
    head.loft(red, [[.14,.19,.18],[.26,.156,.15,-.046],[.334,.105,.104,-.132],[.35,.022,.046,-.21]])
    head.loft(red, [[.073,.013,.018,-.289],[.22,.062,.067,-.252],
      [.298,.071,.075,-.208],[.35,.031,.046,-.192]])
    head.oval(fur,-.292,.066,0,.069,.075,.07)
  } else if (i === 1) {
    head.loft(red, [[.142,.19,.18],[.224,.17,.151,.019],[.283,.102,.092,.063],[.295,.015,.02,.075]])
    head.loft(wine, [[.157,.021,.033,-.04,.16],[.237,.062,.05,0,.109],[.293,.027,.03,.059,.044]])
    head.oval(fur,-.046,.165,.189,.047,.052,.05)
  } else {
    head.loft(red, [[.142,.19,.18],[.25,.141,.136],[.397,.076,.078],[.578,0,0]])
    head.oval(0xcfc2a7,0,.57,0,.043,.049,.042)
  }
  return head
}

function coat(i: number) {
  const body = new Part()
  const hem = i===2 ? -.63 : -.345
  body.loft(wine, [[hem,.297,.223],[-.095,.22,.169],[.11,.147,.111]], 14)
  body.loft(red, [[hem+.054,.301,.231],[-.081,.221,.174],[.109,.16,.123],
    [.333,.21,.16,0,.016],[.453,.24,.142],[.492,.135,.102]], 14)
  body.loft(fur, [[hem-.016,.286,.219],[hem,.313,.24],[hem+.063,.304,.236],[hem+.069,.287,.213]], 14)
  body.loft(soot, [[.042,.193,.149],[.129,.172,.135]], 14)
  body.oval(brass,0,.086,.145,.063,.045,.012,8)
  body.oval(ink,0,.086,.158,.043,.027,.007,8)
  body.loft(skin, [[.439,.075,.073],[.625,.069,.074]])
  for (let j = 0; j < 14; j++) {
    const a = j*tau/14
    body.oval(j%2 ? fur : 0xe2ceaf, .194*Math.sin(a),.478-.038*Math.cos(a),
      .139*Math.cos(a),.075,.077,.071)
  }
  for (const x of i===1 ? [-.057,.057] : [0]) for(let k=0;k<4;k++) {
    body.oval(brass,x,.174+.062*k,.146+Math.sin(k*.72)*.028,.014,.016,.011)
  }
  body.oval(brass,0,.399,.20,.043,.043,.026)
  body.oval(ink,0,.387,.225,.01,.013,.004)
  return body
}

function limbs(parent: THREE.Mesh, side: number, i: number, mat: THREE.Material) {
  const sleeve = new Part()
  sleeve.loft(red,[[-.334,.082,.083],[-.14,.087,.087],[.016,.107,.112],[.082,.022,.021]],8)
  const shoulder = sleeve.mount(parent,'upperSleeve',mat,side*.231,.415,0)
  const arm = new Part()
  arm.loft(red,[[-.292,.105,.107],[-.12,.08,.078],[.03,.082,.081]],8)
  const torn = i===0 && side===1
  arm.loft(torn ? 0xc19781 : fur,[[-.32,.083,.083],[-.306,.117,.116],[-.228,.109,.109],[-.215,.092,.094]])
  arm.oval(0xdfccba,0,-.363,0,.065,.091,.038)
  for (let f=0; f<4; f++) {
    const x = (f-1.5)*.029
    const h = .50-.016*Math.abs(f-1.35)
    arm.loft(fur,[[-h,.01,.01,x*1.67],[-.443,.013,.016,x*1.23],[-.39,.016,.016,x]],5)
    if (torn) arm.face([x,-.24,.108],[x+.018,-.281,.111],[x,-.342,.083],wine)
  }
  arm.oval(fur,-side*.072,-.378,0,.024,.053,.024)
  const elbow = arm.mount(shoulder,'wristAndFingers',mat,0,-.299,0)
  const leg = new Part()
  leg.loft(soot,[[-.508,.056,.066],[-.33,.081,.084],[0,.092,.093]],8)
  const hip = leg.mount(parent.parent!,'stocking',mat,side*.112,-.024,0)
  const boot = new Part()
  boot.loft(0x382129,[[-.4,.082,.127,0,.038],[-.319,.074,.071],[-.18,.08,.08],[.045,.073,.077]],8)
  boot.oval(soot,0,-.357,.058,.085,.081,.162)
  boot.loft(i===2 ? 0xb4a599 : ink,[[-.424,.081,.15,0,.063],[-.386,.087,.157,0,.064]],8)
  boot.loft(wine,[[-.156,.085,.084],[-.105,.087,.087]],8)
  const knee = boot.mount(hip,'boot',mat,0,-.398,0)
  return {shoulder, elbow, hip, knee, side}
}

function ashMark(scene: THREE.Scene) {
  const mark = new THREE.Group()
  scene.add(mark)
  const radius = 3.2
  const signal = new THREE.MeshBasicMaterial({color:0xffdfaa,side:THREE.DoubleSide})
  const ring = new THREE.Mesh(new THREE.RingGeometry(radius-.11,radius,80),signal)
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
  const dashes = warning.mount(mark,'ashWarning',new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}))
  const ashes = new THREE.BufferAttribute(new Float32Array(160*3),3)
  const dustGeo = new THREE.BufferGeometry()
  dustGeo.setAttribute('position',ashes)
  const dust = new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xe5d4c2,size:.055}))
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

export function createActors(scene: THREE.Scene): (time:number,girls:Girl[]) => void {
  const wool = new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})
  const glaze = new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})
  const contact = new THREE.MeshBasicMaterial({color:0x0b0509,transparent:true,opacity:.57,depthWrite:false})
  const shadow = new THREE.CircleGeometry(.41,16)
  const rigs = [0,1,2].map(i=>{
    const root = new THREE.Group(), pelvis = new THREE.Group()
    root.name=['催件员','验件员','派件员'][i]
    scene.add(root)
    root.add(pelvis)
    const shade = new THREE.Mesh(shadow,contact)
    shade.rotation.x=-Math.PI/2
    shade.position.y=.026
    shade.scale.y=.72
    root.add(shade)
    const body=coat(i).mount(pelvis,'uniform',wool)
    const head=portrait(i).mount(body,'porcelainMask',glaze,0,.685,.017)
    const sides=[-1,1].map(s=>limbs(body,s,i,wool))
    return {root,pelvis,body,head,sides}
  })
  const ash = ashMark(scene)
  return (time, girls) => {
    ash(time,girls[2])
    rigs.forEach(({root,pelvis,body,head,sides},i)=>{
      const g=girls[i]
      root.visible=!!g?.visible && g.action!=='ash'
      if (!root.visible) return
      root.position.set(g.x,0,g.z)
      root.rotation.y=g.yaw
      const run=g.action==='chase', walk=g.action==='walk', warn=g.action==='warn'
      const stop=g.action==='check', block=g.action==='block'
      const stride=run?.76:walk?.42:0
      const phase=time*(run?15:7)+i
      const swing=Math.sin(phase)*stride
      pelvis.position.y=.853-.076*Math.abs(swing)
      body.rotation.x=run?.29:warn&&i===0?.16:.018
      body.rotation.y=.15*swing
      head.rotation.x=-body.rotation.x+(warn?.1:0)
      head.rotation.z=warn?.29:run?-.14:stop?-.035:.054*Math.sin(time*1.8+i)
      head.rotation.y=warn||stop||run ? 0 : Math.sin(time*1.1+i)*.23
      for (const {shoulder,elbow,hip,knee,side} of sides) {
        const raise=(warn||stop) && side===-1
        shoulder.rotation.z=side*(block?1.23:raise?.43:.173)
        shoulder.rotation.x=raise?-1.56:run?-.94+side*swing:-.08+side*swing
        elbow.rotation.x=raise?-1.48:run?-.65:block?-.12:-.28
        hip.rotation.x=-side*swing
        knee.rotation.x=stride*Math.max(0,side*Math.cos(phase))*.95
      }
    })
  }
}
