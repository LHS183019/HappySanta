import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import photoURL from './face.webp?inline'
import type {Box} from './factory'

// Spot = wall anchor and clockwise quarter-turns from +Z into the room.
type Spot=[number,number,number]
const letters:[Spot,string,string,string][]=[
  [[-28,5.80,2],'夹在柜门里的纸条','23 DEC　／　夜班第 17 人',
    '救命。她们把人装进红袋，从后门运进来。\n\n有个戴眼镜的姑娘帮我割开了袋子。跑到走廊又碰见她，我以为她来带路。\n\n她笑了。刚才那一个明明还在我身后。'],
  [[10.8,-23.1,3],'相框背面的字','24 DEC 1998　／　第一次值夜班',
    '左边是我，中间是青蒸，右边是大姐周静怡。爸爸说，总算有一张能分清我们仨的照片了。\n\n他给我一只铃，给二姐一块表，给大姐一把剪票钳。\n\n—— Jane'],
  [[37.25,-23.8,0],'港口晚报剪报','27 DEC 1998　／　特罗姆瑟地方版',
    '雪夜停电，三名女工失踪\n\n工厂称三人已搭乘末班车离开。司机却记得，那晚他只运过三只会动的邮袋。\n\n家属送来的三张寻人启事，被邮局以同一个理由退回。收件人已签收。'],
  [[36.2,19.15,1],'青蒸的值班日记','24 DEC 1999　／　凌晨 03:00',
    '停电时我数到三，流水线就停了。等我把手从封口机底下抽出来，表针又回到三点。\n\n今晚试了四十一次。数到一的时候，只有站着不动的人不会被装袋。\n\nJane 还在找那个拉闸的人。'],
  [[87.8,-22.4,3],'维修单上的铅笔字','24 DEC　／　故障重复发生',
    '大姐说别再修了。每次重启，机器都会先印出她们三个的名字。\n\n她把自己的名字剪了，第二天，妈妈不记得生过她。她又把那截纸粘了回去。\n\n剪票钳藏在维修间的桌上。'],
  [[93.2,20.25,1],'没有寄出的回信','25 DEC　／　周静怡　致下一班司机',
    '今年的第四个袋子是我绑的。那个人醒了，问我能不能回家。\n\n我说，能。只要在上雪橇前，剪掉礼签下方那截明年的存根。\n\n千万别告诉我的妹妹们。她们还在等人来换班。']
]
const racks:Spot[][]=[
  [[-4.2,-21.6,3],[-28.7,-5.8,0],[16.3,-19.3,3],[1.5,17.2,0],[-23.8,6.2,0]],
  [[33.7,-23.8,0],[43,-17.2,2],[29.2,21,1],[43.8,21.5,3],[45.3,17.2,0]],
  [[77.8,-20.65,3],[87.8,-19.4,3],[82.2,13.1,1],[90.2,12,1],[97.3,17.2,0]]
]
type Kind='cell'|'soda'|'letter'
type Mark={kind:Kind,zone:number,id:number,root:T.Group,box:Box,normal:T.Vector3,label:string}
const cube=new T.BoxGeometry(),tin=new T.CylinderGeometry(.5,.5,1,14)
function prop(root:T.Group,kind:Kind){
  const parts:T.BufferGeometry[]=[]
  function add(x:number,y:number,z:number,w:number,h:number,d:number,c:number,g:T.BufferGeometry=cube){
    const geo=g.clone().scale(w,h,d).translate(x,y,z)
    const rgb=[],color=new T.Color(c)
    for(let j=0;j<geo.attributes.position.count;j++)rgb.push(color.r,color.g,color.b)
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));parts.push(geo)
  }
  const gold=0xf8bb55,white=0xf5e8c9,ink=0x211814
  if(kind==='letter'){
    add(0,0,0,.73,.867,.046,0x68371c)
    add(0,0,.026,.67,.81,.018,gold)
    add(0,0,.042,.64,.78,.018,0xbfa16e)
    add(0,.291,.084,.069,.07,.045,0xa71b11,tin)
  }else{
    add(0,0,0,.47,.49,.045,0x0f3e36)
    add(0,-.235,.112,.49,.054,.316,gold)
    add(0,.233,.031,.49,.044,.063,white)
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
      for(let i=-2;i<3;i++)add(.036*i,.025*i,.24-.006*i*i,.046,.067,.026,white)
    }
  }
  root.add(new T.Mesh(mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true,emissive:0x1c1106})))
  const beacon=new T.Mesh(new T.OctahedronGeometry(.047),new T.MeshBasicMaterial({color:kind==='letter'?0xffd77d:0xc6ffcf}))
  beacon.position.y=kind==='letter'?.513:.318;beacon.scale.y=1.55;root.add(beacon)
  return beacon
}
function print(i:number){
  const canvas=document.createElement('canvas')
  canvas.width=420;canvas.height=510
  const c=canvas.getContext('2d')!,map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  c.fillStyle=i===2?'#d0b992':'#ecd7ad';c.fillRect(0,0,420,510)
  for(let j=0;j<8900;j++){
    c.fillStyle=j%2?'#641e0c12':'#fff5dd33';c.fillRect((j*619.3)%420,(j*j*7.31)%510,2,2)
  }
  const [,title,date,body]=letters[i]
  c.textAlign='center';c.fillStyle='#611e16';c.font='bold 28px SimSun,serif';c.fillText(title,210,78)
  c.fillRect(29,95,362,2)
  c.font='16px Georgia,serif';c.fillText(date,210,123)
  if(i===1){
    c.fillStyle='#352626';c.fillRect(26,147,368,272)
    const photo=new Image()
    photo.onload=()=>{
      c.save();c.filter='sepia(.75) contrast(.86)'
      for(let j=0;j<3;j++){
        const x=94+115*j,y=272+(j===1?8:-5)
        c.fillStyle=['#712319','#6b7050','#46261b'][j]
        c.beginPath();c.ellipse(x,y+119,67,74,0,0,Math.PI*2);c.fill()
        c.fillStyle='#171318';c.beginPath();c.ellipse(x,y,57,88,0,0,Math.PI*2);c.fill()
        c.save();c.translate(x,y);c.rotate((j-1)*.085)
        c.beginPath();c.ellipse(0,0,46,60,0,0,Math.PI*2);c.clip()
        c.drawImage(photo,-51,-68,102,136);c.restore()
      }
      c.restore();map.needsUpdate=true
    }
    photo.src=photoURL
    c.font='italic 21px Georgia';c.fillText('Tromsø   •   1998',210,484)
  }else{
    c.fillStyle='#34261a';c.textAlign='left';c.font='21px KaiTi,serif'
    let y=169
    for(const line of body.split('\n')){
      for(let j=0;j<line.length;j+=16){c.fillText(line.slice(j,j+16),33,y);y+=32}
      if(!line)y+=13
    }
  }
  return {map,canvas}
}

export function keepsakes(scene:T.Scene){
  const pages=letters.map((_,i)=>print(i))
  function marker(spot:Spot,zone:number,id:number,kind:Kind):Mark{
    const [x,z,q]=spot,root=new T.Group()
    scene.add(root);root.position.set(x,kind==='letter'?1.49:1.24,z);root.rotation.y=q*Math.PI/2
    const normal=new T.Vector3(0,0,1).applyQuaternion(root.quaternion)
    const light=prop(root,kind)
    if(kind==='letter'){
      const map=pages[id].map
      const printout=new T.Mesh(new T.PlaneGeometry(.601,.731),new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x806d54}))
      printout.position.z=.061;printout.rotation.z=.034*(id%3-1);root.add(printout)
      light.name='unread'
    }
    return {kind,root,box:{kind,x,z,w:.29,d:.29},zone,id,normal,
      label:kind==='cell'?'拾取电池':kind==='soda'?'拾取提神饮料':'查看'+letters[id][1]}
  }
  const notes=letters.map(([spot],i)=>marker(spot,Math.floor(i/2),i,'letter'))
  const stock=racks.map((spots,z)=>spots.map((s,i)=>marker(s,z,i,'cell')))
  const drinks=racks.map((spots,z)=>spots.map((s,i)=>marker(s,z,i,'soda')))
  let selected:Mark[]=[]
  const state={charge:100,cells:1,sodas:0,boost:0,found:0,taken:0,order:[] as number[][]}
  function reset(snapshot?:typeof state){
    for(const m of [...stock.flat(),...drinks.flat()])m.root.visible=false
    const order=racks.map(spots=>{
      const indices=spots.map((_,i)=>i)
      for(let i=indices.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));[indices[i],indices[j]]=[indices[j],indices[i]]
      }
      return indices.slice(0,3)
    })
    Object.assign(state,snapshot??{charge:100,cells:1,sodas:0,boost:0,found:0,taken:0,order})
    selected=state.order.flatMap((row,z)=>row.map((idx,j)=>j===2?drinks[z][idx]:stock[z][idx]))
    selected.forEach((m,i)=>m.root.visible=!(state.taken&(1<<i)))
    notes.forEach(m=>m.root.getObjectByName('unread')!.visible=!(state.found&(1<<m.id)))
  }
  function take(m:Mark){
    if(m.kind==='letter'){
      state.found|=1<<m.id
      m.root.getObjectByName('unread')!.visible=false
      const [,title,date,text]=letters[m.id]
      return {title,date,text,photo:m.id===1?pages[m.id].canvas:null}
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
        reset({...s,boost:0});return
      }
    }catch{/* Older saves have no pack. */}
    reset()
  }
  return {state,reset,restore,take,get active(){return [...notes,...selected]},
    get count(){return notes.filter(n=>state.found&(1<<n.id)).length}}
}
