import * as T from 'three'

// A dense root, broad reflected bands and a combed-out tip. A cutout
// rather than blended transparency keeps overlapping strands depth-sorted.
function strands(){
  const c=document.createElement('canvas')
  c.width=256;c.height=512
  const ctx=c.getContext('2d')!
  const light=ctx.createLinearGradient(0,0,0,512)
  for(const [y,col] of [[0,'#171219'],[.17,'#38313a'],[.3,'#241f27'],[.56,'#18151d'],[.72,'#312a34'],[.94,'#171317']] as const)
    light.addColorStop(y,col)
  ctx.fillStyle=light
  ctx.fillRect(0,0,256,415)
  for(let j=-9;j<265;j++){
    const end=456+25*Math.sin(j*.105)+17*Math.cos(j*.33)+13*Math.sin(j*43)
    const bend=8*Math.sin(.07*j)+4*Math.cos(j*3)
    ctx.beginPath()
    ctx.moveTo(j,0)
    ctx.bezierCurveTo(j+bend,190,j-1.7*bend,320,j+bend,end)
    ctx.lineWidth=2.5
    ctx.strokeStyle=light
    ctx.stroke()
    ctx.lineWidth=j%4?.85:2
    ctx.strokeStyle=j%9===0?'#967f734d':j%5?'#08050d52':'#b6a9b128'
    ctx.stroke()
  }
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=T.RepeatWrapping
  const mat=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x909099,
    alphaTest:.43,vertexColors:true,side:T.DoubleSide})
  return mat
}
let hair:T.MeshLambertMaterial|undefined
type Row=[x:number,y:number,z:number,halfWidth:number,depth?:number]

// The back follows the nape, then clears the shoulder blades. Split the
// front into smaller curved cards, so the glasses stay clear at every angle.
export function locks(head:T.Bone,index:number){
  const p:number[]=[],uv:number[]=[],rgb:number[]=[],tri:number[]=[]
  const twins=index===1,long=index===2
  function vertex(x:number,y:number,z:number,u:number,v:number,tint:number){
    p.push(x,y,z);uv.push(u,1-v);rgb.push(tint,tint,tint)
  }
  function stitch(n:number){
    const b=p.length/3-1
    tri.push(b-n-2,b-1,b,b,b-n-1,b-n-2)
  }
  const back=[
    [.116,.14,.134,-.006],[.024,.177,.193,.009],[-.125,.181,.188,.002],
    ...(twins?[[-.23,.121,.092,-.023]]:
      [[-.308,.199,.212,long?-.131:-.099],[-.484,.224,.192,long?-.26:-.155],
        [long?-.91:-.631,.213,.128,long?-.403:-.218]])
  ]
  if(index!==0)back.forEach(([y,w,d,z],k)=>{
    for(let j=0;j<=8;j++){
      const a=(j/8-.5)*Math.PI
      const tip=k===back.length-1
      vertex(w*Math.sin(a),y+(tip?.037*Math.sin(j*4):0),z-d*Math.cos(a),
        j*.56,tip?1:.74*k/(back.length-2),.82+.16*Math.cos(j*3))
      if(k&&j)stitch(8)
    }
  })
  for(const sign of [-1,1]){
    function lock(path:Row[],tone=1,n=2){
      path.forEach(([x,y,z,w,d=0],k)=>{
        for(let j=0;j<=n;j++){
          const f=j/n*2-1
          vertex(sign*(x+w*f),y,z+d*f+(1-f*f)*w*.42,
            j/n+tone*2.3,k/(path.length-1),tone*(1-.29*Math.abs(f)))
          if(k&&j)stitch(n)
        }
      })
    }
    // Off-centre fringe, ending just outside the frames.
    const part=long?.007:-.042
    lock([[sign*part,.118,.124,.032],[.068,.063,twins?.153:.135,.057,-.02],
      [.123,.024,.118,.039,-.043],[.151,-.115,.099,.013,-.026]],1.2)
    lock([[.114,.086,.094,.034,-.032],[.154,.015,.088,.028,-.055],
      [.15,-.133,.083,.041,-.052],[.144,-.245,.12,.017,-.025]],.89)
    if(twins){
      lock([[.151,-.014,.01,.027,-.082],[.158,-.098,.014,.026,-.083],
        [.169,-.184,-.033,.024,-.055]],.83)
      // Gather behind each ear. Two crossed strips keep the tails substantial in profile.
      lock([[.14,-.024,-.033,.023,-.077],[.172,-.143,-.04,.033,-.022],
        [.21,-.226,-.008,.071,-.051],[.23,-.364,.08,.064,-.036],
        [.19,-.505,.16,.046,-.012],[.211,-.594,.182,.021]],1.17)
      lock([[.17,-.138,-.032,.019,.019],[.215,-.258,-.012,.019,.104],
        [.216,-.383,.081,.038,.062],[.171,-.535,.184,.04,.016]],.9)
      continue
    }
    const drop=long?-.84:-.602+sign*.033
    lock([[.134,.068,.05,.018,-.043],[.171,-.09,.046,.025,-.091],
      [.176,-.229,.033,.041,-.116],[.19,-.351,.03,.063,-.151],
      [.234,-.421,.004,.032,-.184]],.85)
    lock([[.129,.06,.074,.024,-.031],[.167,-.13,.091,.039,-.038],
      [.153,-.284,.139,.054,-.031],[long?.169:.207,-.403,.171,.081,-.023],
      [long?.18:.169,drop+.042,.211,.057],[.194,drop-.055,.208,.021]],1.26)
    lock([[.151,-.058,.096,.018,-.02],[.149,-.236,.151,.022,-.024],
      [.155,-.363,.212,.033],[.12,drop+.039,.243,.024]],.95)
    lock([[.193,-.232,.034,.012,-.039],[.236,-.366,.108,.041,-.057],
      [long?.23:.249,drop+.06,.153,.032,-.033],[.202,drop,.197,.012]],1.04)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(tri)
  g.computeVertexNormals()
  const tresses=new T.Mesh(g,hair??=strands())
  tresses.name=['披肩发','低双马尾','长直发'][index]
  head.add(tresses)
  if(index===0){
    // Match the parted fringe and side locks on both faces, leaving the
    // centre clear instead of pushing the second face through a hair sheet.
    const rear=tresses.clone()
    rear.name='后侧刘海与披肩发'
    rear.rotation.y=Math.PI
    head.add(rear)
  }
}

