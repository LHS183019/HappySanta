import * as T from 'three'
import { sisterPhoto } from './sister-photo'

const faces = new Map<number,T.Mesh>()
let photoMaterial:T.MeshBasicMaterial | undefined

function material() {
  if (photoMaterial) return photoMaterial
  const texture = new T.TextureLoader().load(sisterPhoto)
  texture.name = '三胞胎 · three photographic crops'
  texture.colorSpace = T.SRGBColorSpace
  texture.magFilter = T.NearestFilter
  texture.minFilter = T.LinearMipMapLinearFilter
  photoMaterial = new T.MeshBasicMaterial({map:texture,side:T.DoubleSide})
  return photoMaterial
}

// Coordinates in each original 160px tile. The front surface follows the
// brow, cheeks and chin. Preserve the source expressions, glasses and skin.
// Each row holds local height, width radius, centre depth and image row.
const sections = [
  [.125,.129,.133,13], [.073,.149,.154,14],
  [.042,.153,.162,22], [.019,.155,.16,33],
  [0,.156,.155,42], [-.026,.155,.161,54],
  [-.052,.152,.164,66], [-.072,.147,.162,76],
  [-.086,.143,.161,83], [-.104,.136,.159,91],
  [-.127,.122,.162,102], [-.146,.106,.157,111],
  [-.162,.087,.148,114], [-.177,.057,.127,115],
  [-.186,.018,.096,116]
]
function buildFace(tile:number) {
  const positions:number[]=[], uv:number[]=[], indices:number[]=[]
  const steps=22
  sections.forEach(([y,w,d,v],row)=>{
    for(let j=0;j<=steps;j++){
      const a=(j/steps-.5)*Math.PI
      const q=Math.sin(a),x=q*w
      const nose=.033*Math.exp(-((x/.021)**2)-(((y+.068)/.04)**2))
      const bridge=.012*Math.exp(-((x/.014)**2)-(((y+.017)/.053)**2))
      const z=.025+(d-.025)*Math.pow(Math.max(0,Math.cos(a)),.65)+nose+bridge
      positions.push(x,y,z)
      const u=80+x*448
      uv.push((tile*160+u)/480,1-v/160)
      if(!j||!row)continue
      const p=row*(steps+1)+j
      indices.push(p-1,p,p-steps-1,p-steps-1,p-steps-2,p-1)
    }
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const mesh=new T.Mesh(geometry,material())
  mesh.name='photographicFace'
  return mesh
}

/** Eye pivot at local y=0, facing positive Z. Works with either costume rig. */
export function sisterFace(index:number):T.Group {
  // Left hat, right hat, central pointed hat.
  const tile=[0,2,1][index]??0
  let mesh=faces.get(tile)
  if(!mesh){
    mesh=buildFace(tile)
    faces.set(tile,mesh)
  }
  const group=new T.Group()
  group.name='sisterFace'
  group.add(mesh.clone())
  return group
}
