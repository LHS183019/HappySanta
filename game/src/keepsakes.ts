import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {artifact} from './evidence'
import {boxes,type Box} from './factory'
import {startCart,startShelf,fixtures,fixtureBoxes} from './plant'
import {placeFlashlight} from './lantern'

import {clues,racks,type Spot} from './search-spots'

import {pages as stories} from './setting'
type Kind='cell'|'soda'|'letter'
type Mark={kind:Kind|'lamp',zone:number,id:number,root:T.Group,box:Box,normal?:T.Vector3,support?:Box,label:string}
const cube=new T.BoxGeometry(),tin=new T.CylinderGeometry(.5,.5,1,14)
export function prop(root:T.Group,kind:Exclude<Kind,'letter'>,loose=false){
  const parts:T.BufferGeometry[]=[]
  function add(x:number,y:number,z:number,w:number,h:number,d:number,c:number,g:T.BufferGeometry=cube){
    const geo=g.clone().scale(w,h,d).translate(x,y,z)
    const rgb=[],color=new T.Color(c)
    for(let j=0;j<geo.attributes.position.count;j++)rgb.push(color.r,color.g,color.b)
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));parts.push(geo)
  }
  const gold=0xf8bb55,white=0xf5e8c9,ink=0x211814
  {
    if(!loose){
      add(0,0,0,.47,.49,.045,0x0f3e36)
      add(0,-.235,.112,.49,.054,.316,gold)
      add(0,.233,.031,.49,.044,.063,white)
    }
    if(kind==='cell'){
      for(const s of [-1,1]){
        add(s*.087,-.036,.125,.143,.34,.143,ink,tin)
        add(s*.087,.093,.125,.146,.117,.146,gold,tin)
        add(s*.087,.163,.125,.061,.026,.061,white,tin)
        add(s*.087,.089,.198,.07,.016,.01,ink)
        add(s*.087,.089,.198,.016,.07,.01,ink)
      }
    }else{
      add(0,-.015,.14,.209,.364,.209,0xea291b,tin)
      for(const s of [-1,1])add(0,s*.182-.015,.14,.223,.025,.223,white,tin)
      add(0,.182,.14,.04,.009,.076,ink)
      for(const s of [-1,1]){
        add(0,s*.142-.015,.14,.213,.012,.213,gold,tin)
        for(let j=0;j<5;j++)add(s*(.04-.015*j),s*(.106-.021*j)-.015,.245,.045,.031,.01,white)
      }
      add(0,-.015,.245,.088,.028,.01,white)
    }
  }
  root.add(new T.Mesh(mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true,emissive:loose?0x4d180b:0x1c1106})))
  const beacon=new T.Mesh(new T.OctahedronGeometry(.047),new T.MeshBasicMaterial({color:0xc6ffcf}))
  beacon.position.y=.318;beacon.scale.y=1.55;if(!loose)root.add(beacon)
  return beacon
}
export function keepsakes(scene:T.Scene){
  const pages=stories.map((_,i)=>artifact(i))
  function marker(spot:Spot,zone:number,id:number,kind:Kind):Mark{
    const [x,z,q]=spot,root=new T.Group()
    scene.add(root);root.position.set(x,kind==='letter'?1.49:1.24,z);root.rotation.y=q*Math.PI/2
    const normal=new T.Vector3(0,0,1).applyQuaternion(root.quaternion)
    if(kind==='soda'){
      const box={kind,x,z,w:.223,d:.223}
      for(const shift of [.67,.38,1.1,1.52]){
        box.x=x+shift*normal.x;box.z=z+shift*normal.z
        if(!boxes.some(b=>Math.abs(box.x-b.x)<b.w/2+.14&&Math.abs(box.z-b.z)<b.d/2+.14))break
      }
      root.position.set(box.x-.14*normal.x,.211,box.z-.14*normal.z)
      prop(root,kind,true)
      return {kind,root,box,zone,id,label:'拾取能力饮料'}
    }
    const box={kind,x,z,w:.29,d:.29}
    if(kind==='cell'){
      prop(root,kind)
      return {kind,root,box,zone,id,normal,label:'拾取电池'}
    }
    const item=pages[id],light=new T.Mesh(new T.OctahedronGeometry(.045),new T.MeshBasicMaterial({color:0xffd77d}))
    light.name='unread';light.scale.y=1.55
    root.add(item,light)
    const supportIndex=fixtures.findIndex(([type,a,b,w,d,turn=0])=>{
      if((id===3||id===5)&&type==='terminal')return Math.abs(a-x)<w/2&&Math.abs(b-z)<d/2
      return !id&&type==='lockers'&&turn===1&&Math.abs(b-z)<w/2&&Math.abs(a+d/2-x)<.45
    })
    const desk=(id===2||id===4)?boxes.find(b=>b.kind==='desk'&&Math.abs(b.x-x)<b.w/2&&Math.abs(b.z-z)<b.d/2):undefined
    const support=desk??fixtureBoxes[supportIndex]?.[0]
    if(support){
      if(desk){
        root.position.y=1.014
        item.rotation.set(-Math.PI/2,0,id===2?-.06:.08)
        light.position.y=.14
      }else if(id===0){
        // The label slips into the lowest louvre of the partly opened door.
        root.rotation.y=Math.PI/2+.64
        const [,a,b,w,d]=fixtures[supportIndex],u=w/Math.round(w/.63)
        const hinge=b+w/2-u*(1+Math.floor((b+w/2-z)/u))
        root.position.set(a+d/2+.64*u*Math.sin(.64)+.035,1.483,hinge+.64*u*Math.cos(.64)-.025)
        item.rotation.x=-.074
        light.position.y=.27
        box.x=root.position.x;box.z=root.position.z
      }else{
        root.rotation.y=(fixtures[supportIndex][5]||0)*Math.PI/2
        root.position.y=.914+(id===3?.019:.032)
        item.rotation.set(-Math.PI/2,0,id===3?.14:-.12)
        light.position.y=.17
      }
    }else{
      item.rotation.z=.026*(id%3-1)
      item.position.z=-.055+[.004,.035,.003,.021,.004,.032][id]
      light.position.y=[.23,.39,.52,.29,.51,.34][id]
    }
    return {kind,root,box,zone,id,normal:support?undefined:normal,support,label:'查看'+stories[id].title}
  }
  const notes=clues.map(([spot],i)=>marker(spot,Math.floor(i/2),i,'letter'))
  const box={x:startCart.x-.035,z:startCart.z+.27,w:.39,d:.17,kind:'lamp'}
  const lamp:Mark={kind:'lamp',zone:0,id:0,box,
    support:boxes.find(b=>b.kind==='scenery'&&b.x===startCart.x&&b.z===startCart.z),
    root:placeFlashlight(scene,box.x,box.z),label:'拾取手电筒'}
  // The west rack faces +X. Its leftmost bay on the second shelf is empty.
  const can=new T.Group(),shelfZ=startShelf.z+startShelf.width*2.5/6
  can.position.set(startShelf.x+.19,.14+.593+.042+.2095,shelfZ)
  can.rotation.y=Math.PI/2
  prop(can,'soda',true);scene.add(can)
  const starter:Mark={kind:'soda',zone:0,id:-1,root:can,label:'拾取能力饮料',
    box:{kind:'soda',x:can.position.x+.14,z:shelfZ,w:.223,d:.223},
    normal:new T.Vector3(1,0,0),
    support:boxes.find(b=>b.kind==='scenery'&&b.x===startShelf.x&&b.z===startShelf.z)}
  const stock=racks.map((spots,z)=>spots.map((s,i)=>marker(s,z,i,'cell')))
  const drinks=racks.map((spots,z)=>spots.map((s,i)=>marker(s,z,i,'soda')))
  let selected:Mark[]=[]
  const state={hasLamp:false,charge:100,cells:0,sodas:0,boost:0,found:0,taken:0,order:[] as number[][]}
  function reset(hasLamp=false,snapshot?:typeof state){
    for(const m of [...stock.flat(),...drinks.flat()])m.root.visible=false
    const order=racks.map(spots=>{
      const indices=spots.map((_,i)=>i)
      for(let i=indices.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));[indices[i],indices[j]]=[indices[j],indices[i]]
      }
      return indices.slice(0,3)
    })
    Object.assign(state,snapshot??{charge:100,cells:0,sodas:0,boost:0,found:0,taken:0,order},{hasLamp})
    lamp.root.visible=!hasLamp
    selected=state.order.flatMap((row,z)=>row.map((idx,j)=>j===2?drinks[z][idx]:stock[z][idx]))
    // Append after the nine random supplies to preserve their save bits.
    selected.push(starter)
    selected.forEach((m,i)=>m.root.visible=!(state.taken&(1<<i)))
    notes.forEach(m=>m.root.getObjectByName('unread')!.visible=!(state.found&(1<<m.id)))
  }
  function take(m:Mark){
    if(m.kind==='lamp'){
      state.hasLamp=true
      m.root.visible=false
      return
    }
    if(m.kind==='letter'){
      state.found|=1<<m.id
      m.root.getObjectByName('unread')!.visible=false
      const {title,date,text}=stories[m.id]
      return {title,date,text:text+(stories[m.id].back?'\n\n背面题字\n'+stories[m.id].back:''),id:m.id,mesh:pages[m.id]}
    }
    m.root.visible=false;state.taken|=1<<selected.indexOf(m)
    if(m.kind==='cell')state.cells++
    else state.sodas++
  }
  function restore(raw:string,at:number){
    try{
      const snap=JSON.parse(raw)
      const s=snap.state
      if(snap.stage===at&&['charge','cells','sodas','taken','found'].every(k=>Number.isFinite(s[k]))&&
        s.order.length===3&&s.order.every((row:number[])=>row.length===3&&row.every(i=>Number.isInteger(i)&&i>=0&&i<5))){
        // Saves from before the rack existed already carried a flashlight.
        reset(typeof s.hasLamp==='boolean'?s.hasLamp:at>0,{...s,boost:0});return
      }
    }catch{/* Older saves have no pack. */}
    reset(at>0)
  }
  return {state,reset,restore,take,lamp,get active(){return [lamp,...notes,...selected]},
    get drinkUnlocked(){return state.sodas>0||selected.some((m,i)=>m.kind==='soda'&&!!(state.taken&(1<<i)))},
    get count(){return notes.filter(n=>state.found&(1<<n.id)).length}}
}
