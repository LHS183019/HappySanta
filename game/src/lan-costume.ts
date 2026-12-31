import * as T from 'three'

// The ellipsoids in champions.ts share geometry and have emissive = color.
// Preserve that relationship when diffuse color moves into instanceColor.
const cloth=new T.MeshPhongMaterial({emissive:0xffffff,emissiveIntensity:.19,shininess:11,specular:0x19130f})
cloth.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;')
}

// Only bake offsets within a rigid joint. In particular, hands, folding arms
// and changing expressions remain independent and can still be raycast.
export function batchCostume(root:T.Group,joints:T.Group[]){
  const boundaries=new Set(joints)
  for(const parent of [root,...joints]){
    const parts:T.Mesh<T.SphereGeometry,T.MeshPhongMaterial>[]=[]
    parent.updateWorldMatrix(true,true)
    const visit=(p:T.Object3D)=>{
      for(const child of p.children){
        if(child instanceof T.Group&&boundaries.has(child))continue
        if(child instanceof T.Mesh&&child.geometry instanceof T.SphereGeometry&&
          child.material instanceof T.MeshPhongMaterial&&!child.material.map&&
          child.material.emissive.equals(child.material.color)&&child.material.emissiveIntensity===.19&&
          (!parts.length||parts[0].geometry===child.geometry))parts.push(child)
        visit(child)
      }
    }
    visit(parent)
    if(parts.length<3)continue
    const inverse=parent.matrixWorld.clone().invert(),local=new T.Matrix4()
    const batch=new T.InstancedMesh(parts[0].geometry,cloth,parts.length)
    parts.forEach((part,i)=>{
      batch.setMatrixAt(i,local.multiplyMatrices(inverse,part.matrixWorld))
      batch.setColorAt(i,part.material.color)
      part.removeFromParent()
    })
    parent.add(batch)
  }
}
