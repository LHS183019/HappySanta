import * as T from 'three'
// Cross-sections from the hairline down to the chin in model texels.
const profile=[
  [17,8,5,0],[39,111,100,0],[84,179,161,0],[149,216,203,0],
  [218,233,224,0],[275,235,229,0],[321,232,218,0],[350,229,217,0],
  [384,225,224,0],[421,222,228,0],[450,217,227,0],[475,212,209,15],
  [503,205,190,31],[536,190,177,44],[569,172,150,65],[598,148,111,94],
  [623,119,87,117],[646,83,62,141],[659,48,44,154],[665,5,7,161]
]
export function portraitSurface(i:number){
  const {PI,sin,cos}=Math,unit=.00083,columns=37,sister=i<0
  const pos:number[]=[],uv:number[]=[],tris:number[]=[]
  const isXu=i===0,noseY=sister?448:[450,449,474][i]
  for(const [row,[v,width,depth,offset]] of profile.entries()){
    const cheek=isXu||sister?Math.exp(-(((v-516)/91)**2)):0
    for(let j=0;j<columns;j++){
      const a=PI*(j/(columns-1)-.5),x=width*sin(a)*(isXu?1+.093*cheek:.957)
      const nose=(isXu?29:35)*Math.exp(-((x/(isXu?49:39))**2+((v-noseY)/50)**2))
      const lift=cheek*17*Math.exp(-(((Math.abs(x)-119)/54)**2))
      const scalp=sister?T.MathUtils.smoothstep(350-v,0,190):0
      pos.push(x*unit*(1-.13*scalp),(350-v)*unit*(isXu?.96:1)*(1-.14*scalp),
        (offset+depth*cos(a)+nose+lift)*unit*(1-.19*scalp))
      // Align the new square portrait at the bridge and chin. Wang and Pan
      // still share the original wide texture.
      if(sister){
        // Align the close crop to the same glasses, nose and chin landmarks.
        uv.push(.5+x/463,1-Math.max(0,(v-193)/472))
      }else if(isXu)uv.push(.513+x/652,1-(.495+(v-350)/667))
      else uv.push(((i===1?1086:1814)+x)/2172,1-v/724)
      if(row && j){
        const k=row*columns+j
        tris.push(k-columns-1,k-1,k-columns,k-columns,k-1,k)
      }
    }
  }
  const face=new T.BufferGeometry()
  face.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  face.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  face.setIndex(tris);face.computeVertexNormals()
  if(sister){
    face.scale(.86,.69,.835).translate(0,-.007,0)
    const colors=new Float32Array(pos.length).fill(1)
    face.setAttribute('color',new T.BufferAttribute(colors,3))
  }
  return face
}
