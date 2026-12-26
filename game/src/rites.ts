import * as T from 'three'
import {paperDoll} from './haunts'
import {items} from './estate'
import {ready} from './factory'

function painted(draw:(g:CanvasRenderingContext2D)=>void){
  const c=document.createElement('canvas');c.width=c.height=256
  draw(c.getContext('2d')!)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  return map
}
function silk(white=false){
  const map=painted(g=>{
    g.fillStyle=white?'#dfd0b7':'#9d0e19';g.fillRect(0,0,256,256)
    for(let i=0;i<256;i+=3){g.fillStyle='#1a050726';g.fillRect(0,i,256,1)}
    const gold=white?'#804a35':'#eaba66'
    g.strokeStyle=gold;g.lineWidth=3
    for(const y of [9,17,225,243])g.strokeRect(-5,y,267,1)
    for(let j=0;j<2;j++){
      g.save();g.translate(j?192:64,125);g.scale(j?-1:1,1)
      g.beginPath();g.moveTo(-56,78);g.bezierCurveTo(79,23,-49,-26,46,-83);g.stroke()
      for(const [x,y,r] of [[0,0,33],[35,-72,14],[-35,62,18]]){
        g.save();g.translate(x,y)
        for(let i=0;i<6;i++){
          g.rotate(Math.PI/3);g.fillStyle=white?'#822021':'#d4302b'
          g.beginPath();g.ellipse(0,r*.7,r*.42,r*.76,0,0,7);g.fill();g.stroke()
        }
        g.fillStyle=gold;g.beginPath();g.arc(0,0,r*.4,0,7);g.fill();g.restore()
      }
      g.restore()
    }
  })
  return new T.MeshPhongMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.36,side:T.DoubleSide,flatShading:true})
}
export function rites(scene:T.Scene){
  const red=silk(),white=silk(true)
  const black=new T.MeshLambertMaterial({color:0x180e10})
  const gold=new T.MeshBasicMaterial({color:0xd59a4e})
  const root=new T.Group();scene.add(root)
  const mesh=(parent:T.Object3D,g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number)=>{
    const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o
  }
  const cube=new T.BoxGeometry()
  function bar(parent:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,a=0){
    const o=mesh(parent,cube,m,x,y,z);o.scale.set(w,h,d);o.rotation.z=a;return o
  }
  const shoes=new T.Group()
  const ball=new T.SphereGeometry(1,14,9)
  for(const sign of [-1,1]){
    const o=new T.Group();shoes.add(o)
    o.position.set(sign*.215,0,sign*.055);o.rotation.y=-1.21+sign*.17
    mesh(o,ball,white,0,.05,0).scale.set(.34,.047,.132)
    mesh(o,ball,red,0,.139,0).scale.set(.34,.119,.14)
    mesh(o,ball,red,.214,.19,0).scale.set(.145,.095,.136)
    mesh(o,ball,black,-.11,.223,0).scale.set(.16,.04,.083)
    const ring=mesh(o,new T.TorusGeometry(.101,.011,5,18),gold,-.11,.236,0)
    ring.rotation.x=Math.PI/2;ring.scale.set(1.53,.9,.86)
    for(let k=0;k<6;k++){
      const a=k*Math.PI/3
      mesh(o,ball,white,.235+Math.cos(a)*.05,.28,Math.sin(a)*.05).scale.set(.028,.016,.027)
    }
    mesh(o,ball,gold,.235,.292,0).scale.setScalar(.025)
  }
  function gown(cloth:T.Material){
    const o=new T.Group()
    const waist=mesh(o,new T.CylinderGeometry(.19,.38,.89,14,1,true),cloth,0,.45,0)
    waist.scale.z=.59
    bar(o,black,0,.99,0,.05,.34,.05)
    bar(o,gold,0,1.09,0,1.47,.022,.025)
    bar(o,cloth,0,.87,0,.52,.43,.24)
    for(const s of [-1,1]){
      bar(o,cloth,s*.485,.81,0,.53,.49,.25,-s*.21)
      bar(o,white,s*.68,.49,.006,.19,.46,.21,-s*.08)
      bar(o,gold,s*.117,.93,.128,.029,.38,.022,-s*.65)
      bar(o,gold,s*.275,.43,0,.021,.87,.02,-s*.214)
    }
    bar(o,black,0,.69,0,.49,.096,.293)
    bar(o,gold,0,.69,.15,.118,.087,.018)
    return o
  }
  const contract=new T.MeshBasicMaterial({map:painted(g=>{
    g.fillStyle='#8f1012';g.fillRect(0,0,256,256)
    g.strokeStyle=g.fillStyle='#ffcd80';g.lineWidth=3
    for(const r of [9,17])g.strokeRect(r,r,256-r*2,256-r*2)
    g.textAlign='center';g.font='bold 94px SimSun,serif';g.fillText('囍',128,124)
    g.font='bold 35px SimSun,serif';g.fillText('合 婚 书',128,185)
    g.fillRect(41,205,174,1)
  }),side:T.DoubleSide})
  const scroll=new T.Group()
  bar(scroll,contract,0,.426,0,.58,.78,.04)
  for(const s of [-1,1])bar(scroll,gold,0,.426+s*.393,0,.68,.03,.052)
  const artifacts=[shoes,gown(red),gown(white),scroll]
  const tags=artifacts.map((art,i)=>{
    const item=items.find(it=>it.bit===[1,4,8,64][i])!
    const {x,z}=item.box
    root.add(art);art.position.set(x,1.014,z)
    const marker=mesh(root,new T.OctahedronGeometry(.064),gold,x,i===0?1.77:2.48,z)
    return {art,item,marker}
  })
  const figures=[-1,1].map(s=>{
    const doll=paperDoll(),robe=gown(s<0?red:white)
    root.add(doll,robe);doll.rotation.y=robe.rotation.y=-Math.PI/2
    doll.scale.setScalar(.78);robe.scale.setScalar(1.03)
    doll.position.set(34,.85,s*.52);robe.position.set(33.92,.96,s*.52)
    return {doll,robe}
  })
  const money=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,alphaTest:.44,depthWrite:false,
    map:painted(g=>{
      g.fillStyle='#c8ab79';g.beginPath();g.arc(128,128,119,0,7);g.fill()
      g.clearRect(94,94,68,68);g.lineWidth=6;g.strokeStyle='#564024'
      g.beginPath();g.arc(128,128,109,0,7);g.stroke();g.strokeRect(91,91,74,74)
      g.fillStyle='#51402d';g.font='bold 32px SimSun,serif';g.textAlign='center'
      for(const char of '阴司通宝'){g.fillText(char,128,77);g.translate(128,128);g.rotate(Math.PI/2);g.translate(-128,-128)}
    })})
  const flakes=new T.InstancedMesh(new T.PlaneGeometry(.15,.15),money,132)
  root.add(flakes);flakes.frustumCulled=false
  const tr=new T.Object3D()
  let burnt=-5,prev=0
  return (t:number,mask:number,stage:number,x:number,z:number,still:boolean)=>{
    if(t===0||!(mask&64))burnt=-5
    else if(!(prev&64))burnt=t
    prev=mask
    const u=still?0:t
    for(const {art,item,marker} of tags){
      const {bit,box}=item,dx=x-box.x,dz=z-box.z
      art.visible=item.zone<=stage&&ready(bit,mask)
      if(bit===1&&mask&2){art.visible=true;art.position.set(0,.025,1.52);art.rotation.y=0}
      else{
        art.position.set(box.x,1.016,box.z)
        art.rotation.y=bit===64?Math.PI:bit===1?.41:box.z<0?0:Math.PI
      }
      marker.visible=art.visible&&!(mask&bit)&&Math.hypot(dx,dz)>3
      marker.scale.y=1.55+Math.sin(u*2)*.5
    }
    for(const {doll,robe} of figures){
      robe.visible=!!(mask&16)
      doll.rotation.y=robe.rotation.y=mask&16?Math.atan2(x-34,z-doll.position.z):-Math.PI/2
    }
    for(let i=0;i<flakes.count;i++){
      const air=i%4===0,r=i*61.3
      const ash=i<16&&t-burnt<1.65&&!still
      const h=ash?t-burnt:air?5.5-((r+.59*u)%5.5):0
      tr.position.set(ash?48+.29*Math.cos(r+h):24+34*Math.sin(r)+(air?.4*Math.sin(r+u):0),
        ash?1+h*(1+Math.cos(r)*.46):h+.025+(i%7)*.001,
        ash?8.4+.28*Math.sin(r):8.88*Math.sin(r*7.2))
      tr.rotation.set(air||ash?u*1.7+r:-Math.PI/2,air||ash?u+r:0,r+(air?u:0))
      tr.scale.setScalar(ash?1-h/1.65:.8+.28*Math.cos(r))
      tr.updateMatrix();flakes.setMatrixAt(i,tr.matrix)
    }
    flakes.instanceMatrix.needsUpdate=true
  }
}
