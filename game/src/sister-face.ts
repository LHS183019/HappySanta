import * as T from 'three'
import photoURL from './face.webp?inline'

// Continuous head rings, including the occiput, close under the chin and cap.
// y, half-width, frontal depth, back depth, corresponding row in the photo
const rings=[
  [.171,0,0,0,0],[.115,.132,.123,-.133,.01],
  [.061,.153,.153,-.161,.08],[.025,.158,.158,-.171,.235],
  [0,.158,.154,-.173,.336],[-.031,.156,.159,-.169,.45],
  [-.058,.15,.162,-.155,.56],[-.078,.144,.153,-.144,.63],
  [-.105,.135,.157,-.129,.731],[-.136,.118,.149,-.107,.85],
  [-.163,.086,.136,-.067,.941],[-.181,.049,.113,.008,.987],
  [-.188,0,.067,.067,.998]
]
const skin=new T.TextureLoader().load(photoURL)
skin.colorSpace=T.SRGBColorSpace
skin.name='眼镜 · 无帽正面'
const cloth=new T.MeshLambertMaterial({map:skin,emissiveMap:skin,emissive:0x898989,vertexColors:true,side:T.DoubleSide})
const hair=new T.MeshBasicMaterial({color:0x21191f,vertexColors:true,side:T.DoubleSide})
function hairPrint(){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=192
  const c=canvas.getContext('2d')!
  c.fillStyle='#221a21';c.fillRect(0,0,256,192)
  for(let i=-12;i<273;i++){
    c.beginPath();c.moveTo(i,0);c.quadraticCurveTo(i+17,94,i-8,192)
    c.strokeStyle=i%7?'#09090d42':'#9b716532';c.stroke()
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide})
}
const painted=hairPrint()
const front=14,back=8,total=front+back
function point(row:number,j:number,extra=0){
  const [y,w,d,b,v]=rings[row]
  if(!w)extra=0
  const a=Math.PI*(j<=front?j/front-.5:.5+(j-front)/back)
  const x=Math.sin(a)*w,side=Math.cos(a)
  const seam=(b+d)*.5
  const nose=side<=0?0:.024*Math.exp(-((x/.026)**2)-(((y+.056)/.038)**2))
  const z=seam+(side>0?Math.pow(side,.72):side)*(d-b)*.5+nose
  const u=.5+Math.sin(a)*.497*Math.min(1,w/.145)
  return {pos:[x+extra*Math.sin(a),y,z+extra*side],u,v,shade:.59+.42*Math.max(0,side)}
}
function shell(kind:'head'|'cap'|'printed',twoSided=false){
  const p:number[]=[],uv:number[]=[],rgb:number[]=[],idx:number[]=[]
  const geometry=new T.BufferGeometry()
  const scalp=kind!=='head',mesh=kind==='cap'
  for(let row=0;row<rings.length;row++)for(let j=0;j<=total;j++){
    const {pos,u,v,shade}=point(row,j,scalp?(mesh?.009:.0015):0)
    // Jane's two portraits meet at the ears on a single skull under the brim.
    if(twoSided&&(j===0||j===front))pos[2]=0
    const col=scalp?(.77+.17*Math.cos(j*3.4)+.13*Math.sin(row)) :shade
    p.push(...pos);rgb.push(col,col,col)
    // The nape samples the unmarked edge below the chin, never the eyes.
    uv.push(...(scalp?[j/total,1-row/12]:[u,j>front&&j<total?.003:1-v]))
    if(!row||!j||(twoSided&&j>front))continue
    if(scalp){
      const edge=Math.min(j-1,front-j)
      const stop=edge<0?9:edge===0?7:edge===1?4:edge===2?3:2
      if(row>stop)continue
    }
    const i=row*(total+1)+j
    idx.push(i-1,i,i-total-1,i-total-1,i-total-2,i-1)
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.setIndex(idx)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry,scalp?(mesh?hair:painted):cloth)
}
const face=shell('head'),cap=shell('cap'),print=shell('printed')
face.name='photographicFace';cap.name='meshHair';print.name='inkHair'
const jane=[shell('head',true),shell('cap',true),shell('printed',true)]
jane.forEach((mesh,i)=>mesh.name=[face,cap,print][i].name)
export function sisterFace(index:number,double=false){
  const group=new T.Group()
  group.name='sisterFace'
  for(const mesh of double?jane:[face,cap,print]){
    const front=mesh.clone()
    front.visible=mesh.name!=='meshHair'
    group.add(front)
    if(double){
      const rear=front.clone()
      rear.rotation.y=Math.PI
      group.add(rear)
    }
  }
  group.scale.x=[1,.972,1.025][index]??1
  return group
}
export function selectHair(root:T.Object3D,ink:boolean){
  root.traverse(m=>{
    if(m.name==='meshHair')m.visible=!ink
    if(m.name==='inkHair')m.visible=ink
  })
}
