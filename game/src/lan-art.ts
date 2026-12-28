import * as T from 'three'
import {createWorld} from './world'
import {plantInteriors} from './plant-art'
import {champion,frog} from './champions'
import {model} from './uniform'
import {friend} from './films'
import {starLamp,letter} from './parcels'
import {boxes,cableZ,ventZ,docks,tree,lever,presses,sled,cutters,inVent,gap,solids} from './lan-map'
import {labels,member,type Player,type State} from './lan-rules'
import {distance} from './factory'

const cube=new T.BoxGeometry(),round=new T.SphereGeometry(.5,12,10)
const mats=new Map<number,T.Material>()
function piece(root:T.Object3D,c:number,x:number,y:number,z:number,w:number,h:number,d:number,geo:T.BufferGeometry=cube){
  if(!mats.has(c))mats.set(c,c<0?new T.MeshBasicMaterial({color:-c}):new T.MeshLambertMaterial({color:c}))
  const m=new T.Mesh(geo,mats.get(c))
  m.position.set(x,y,z);m.scale.set(w,h,d);root.add(m)
  return m
}
const gold=-0xffcc76,mint=-0x91e6cb,iron=0x25363b,red=0xac3228
const signs=new Map<string,T.SpriteMaterial>()
function badge(parent:T.Object3D,name:string,x:number,y:number,z:number){
  if(!signs.has(name)){
    const canvas=document.createElement('canvas')
    canvas.width=320;canvas.height=76
    const c=canvas.getContext('2d')!
    c.fillStyle='#112725ea';c.fillRect(0,0,320,68)
    c.fillStyle='#edb45f';c.fillRect(0,64,320,4)
    c.font='bold 36px serif';c.fillStyle='#ffeac2';c.textAlign='center'
    c.fillText(name,160,47,296)
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
    signs.set(name,new T.SpriteMaterial({map,depthWrite:false}))
  }
  const m=new T.Sprite(signs.get(name))
  m.scale.set(1.55,.37,1);m.position.set(x,y,z);parent.add(m)
  return m
}
function actor(id:number){
  const root=new T.Group(),figure=new T.Group(),bag=new T.Group(),carrier=new T.Group()
  root.add(figure,bag,carrier)
  piece(bag,0x30252a,0,.47,0,.79,1.02,.75,round)
  piece(bag,0x634636,0,.99,0,.32,.21,.35,round)
  piece(bag,0xd69553,0,.9,0,.28,.065,.27)
  piece(carrier,red,0,.19,0,.98,.18,.92)
  for(const k of [-1,1]){
    piece(carrier,iron,0,1.53,k*.45,.04,2.72,.04)
    piece(carrier,gold,0,.24,k*.46,.96,.04,.03)
  }
  piece(carrier,iron,0,2.87,0,.44,.24,1.04)
  const shadow=piece(root,0x151317,0,.022,0,.82,.019,.67,round)
  let animate:(t:number,walk:number,p:Player)=>void
  if(id===2){
    const f=frog()
    figure.add(f.root);f.root.position.y=.75
    animate=(t,walk,p)=>{
      f.legs.forEach((leg,i)=>leg.rotation.x=(i?1:-1)*walk*.67)
      f.root.rotation.x=p.action?.25:.05
      f.root.position.y=.75+Math.abs(walk)*.14+.018*Math.sin(t*4)
    }
  }else if(id<2){
    const a=champion(id?'bull':'sigma')
    figure.add(a.root)
    a.root.scale.setScalar(id?.77:.76)
    animate=(t,walk,p)=>{
      a.pose(t,walk,0,p.action?.65+.22*Math.sin(t*8):0,0)
      a.body.rotation.x=p.action?.26:.09
      a.root.position.y=.075*Math.abs(walk)+.014*Math.sin(t*3)
    }
  }else{
    const a=id<6?model(id-3):friend(figure,id-6)
    figure.add(a.root)
    if(id>=6){
      const hand=a.root.getObjectByName('grip')!
      piece(hand,0x713523,0,-.13,0,.036,.42,.036)
      piece(hand,iron,0,-.32,0,.126,.15,.34)
      piece(hand,0xdaaf60,0,-.32,.16,.13,.14,.04)
    }
    animate=(t,walk,p)=>{
      const elapsed=p.recover?(p.hit?3:2)-p.recover:4
      const swing=Math.sin(Math.PI*Math.min(1,elapsed/.52))
      const wipe=p.hit&&elapsed>.52?Math.sin(Math.PI*(elapsed-.52)/2.48):0
      a.body.rotation.x=.08+Math.abs(walk)*.2+swing*.35
      a.body.rotation.y=swing*.6-wipe*.32
      a.head.rotation.x=-a.body.rotation.x
      for(const {s,hip,knee,shoulder,elbow,wrist} of a.arms){
        hip.rotation.x=-s*walk
        knee.rotation.x=Math.max(0,s*Math.cos(t*12))*.8*Math.abs(walk)
        shoulder.rotation.set(.72*s*walk-(s<0?1.85*swing+wipe:.67*wipe),0,s*(.12+.26*wipe+.22*swing))
        elbow.rotation.x=-.34-.89*wipe
        wrist.rotation.z=s<0&&wipe>0?(elapsed-.52)*Math.PI*4/2.48:0
      }
      a.drape(walk)
    }
  }
  return {root,update(t:number,p:Player){
    figure.visible=p.life!=='bag'
    bag.visible=!figure.visible
    carrier.visible=p.ride>0
    shadow.visible=!carrier.visible
    const down=p.life==='down'
    figure.scale.y=p.crouch||p.ride?.6:1
    figure.rotation.x=down?-1.5:0;figure.position.y=down?.32:p.ride?.3:0
    animate(t,p.moving?Math.sin(t*12)*.73:0,p)
  }}
}
function routes(parent:T.Group){
  // The two apertures have physical lintels and fully enclosed ductwork.
  for(const x of [12,29]){
    piece(parent,iron,x,2.26,ventZ,.33,1.8,2)
    piece(parent,mint,x,1.42,ventZ,.39,.07,1.96)
    badge(parent,'C  通风管',x+(x===12?-.21:.21),1.77,ventZ)
  }
  piece(parent,0x465558,20.5,0,ventZ,17,.04,2)
  piece(parent,iron,20.5,1.37,ventZ,17,.12,2)
  for(const s of [-1,1]){
    piece(parent,0x516666,20.5,.66,ventZ+s,17,1.36,.09)
    for(let x=12;x<=29;x++){
      piece(parent,iron,x,.66,ventZ+s*.94,.067,1.33,.065)
      piece(parent,mint,x+.5,.14,ventZ+s*.94,.47,.034,.055)
    }
    piece(parent,iron,57,2.98,cableZ+s*.45,28,.05,.055)
    piece(parent,0x435363,57,-3.1,cableZ+s*1.12,26,12,.1)
    for(let x=45;x<70;x+=2){
      piece(parent,iron,x,0,cableZ+s, .12,6,.15)
      piece(parent,gold,x,1.74,cableZ+s*.91,.14,.29,.07)
    }
  }
  piece(parent,iron,57,3.22,cableZ,26,.12,2.3)
  const benches:T.Group[]=[]
  for(const a of docks){
    const bench=new T.Group()
    parent.add(bench);bench.position.set(a.x,0,a.z);benches.push(bench)
    for(const sign of [-1,1]){
      piece(bench,iron,0,1.54,sign*.45,.044,2.76,.044)
      piece(bench,gold,0,.24,sign*.46,.96,.04,.03)
    }
    piece(bench,red,0,.19,0,.98,.18,.92)
    piece(parent,iron,a.x,.027,a.z,1.64,.042,1.61)
    for(let j=-3;j<=3;j++)piece(parent,gold,a.x+j*.21,.052,a.z,.1,.015,1.47)
    piece(parent,red,a.x,2.91,a.z,.86,.4,1.14)
    badge(parent,'E  悬吊转运',a.x,2.36,a.z)
  }
  for(const b of cutters){
    piece(parent,iron,b.x,.61,b.z,1.5,1.22,1.1)
    piece(parent,0x287462,b.x,1.39,b.z,1.53,.38,1.13)
    piece(parent,0xc3975b,b.x,1.59,b.z,1.57,.058,1.17)
    for(const k of [-1,1]){
      piece(parent,0x121619,b.x,1.35,b.z+.57*k,.89,.13,.04)
      piece(parent,mint,b.x,1.48,b.z+.57*k,.84,.041,.04)
      piece(parent,0xeedaa6,b.x,1.33,b.z+.63*k,.42,.03,.19)
    }
    badge(parent,'剪票根',b.x,1.95,b.z)
  }
  for(const a of presses)badge(parent,'压印机',a.x,2.96,a.z)
  badge(parent,'放行闸',lever.x,2.55,lever.z)
  const tip=badge(parent,'雪橇',sled.x,2.16,sled.z)
  const box=piece(parent,0x3b817c,lever.x,2.24,lever.z,.84,.32,.54)
  const bands=Array.from({length:40},(_,i)=>{
    const a=i*.81,r=1.43-i*.025
    return piece(parent,i%3?gold:-0xff4940,tree.x+Math.cos(a)*r,.78+i*.071,tree.z+Math.sin(a)*r,.17,.17,.17,round)
  })
  return (s:State)=>{
    bands.forEach((m,i)=>m.visible=i<s.tree)
    benches.forEach((bench,i)=>bench.visible=!s.players.some(a=>a.ride&&gap(a,docks[i])<1.1))
    tip.visible=s.launched;box.visible=!!(s.installed&16)
  }
}
function item(k:number){
  const group=new T.Group()
  if(k===0){
    piece(group,-0xf04434,0,0,0,.5,.5,.5,round)
    piece(group,gold,0,.27,0,.12,.1,.1)
    piece(group,gold,0,0,0,.51,.075,.51,round)
  }else if(k===1)group.add(starLamp())
  else if(k<=3)group.add(letter(k===2))
  else if(k===4){
    piece(group,0x197063,0,0,0,.77,.61,.51)
    for(const s of [-1,1]){
      piece(group,gold,s*.22,.34,0,.12,.1,.1)
      piece(group,gold,0,0,.257*s,.34,.052,.02)
    }
  }else if(k===5){
    piece(group,red,0,0,0,.44,.31,.21)
    piece(group,-0xfff0ce,0,0,.11,.22,.066,.02)
    piece(group,-0xfff0ce,0,0,.11,.066,.22,.02)
  }else{
    piece(group,k===6?red:iron,0,0,0,.19,.34,.19,new T.CylinderGeometry(.5,.5,1,12))
    for(const s of [-1,1])piece(group,k===6?gold:mint,0,.128*s,0,.2,.037,.2)
  }
  return group
}
export function stage(canvas:HTMLCanvasElement){
  const renderer=new T.WebGLRenderer({canvas,antialias:false})
  const camera=new T.PerspectiveCamera(64,1,.041,65)
  const scene=new T.Scene()
  scene.add(camera)
  scene.background=new T.Color(0x141b20);scene.fog=new T.FogExp2(0x13171b,.048)
  const world=createWorld(scene,boxes,true),interiors=plantInteriors(scene)
  const set=new T.Group();scene.add(set)
  const updateSet=routes(set)
  scene.add(new T.HemisphereLight(0xffe5ce,0x61758b,.95))
  const fill=new T.PointLight(0xffddae,4,8)
  const beam=new T.SpotLight(0xffefd0,60,18,.42,.55,1.4)
  scene.add(fill,beam,beam.target)
  const people=new Map<number,ReturnType<typeof actor>[]>(),preview=member(-1,'',false)
  const objects:T.Group[]=[]
  function resize(){
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
    const scale=Math.min(1,900/innerWidth,540/innerHeight)
    renderer.setSize(Math.round(innerWidth*scale),Math.round(innerHeight*scale),false)
  }
  resize();addEventListener('resize',resize)
  function load(id:number,index:number){
    if(!people.has(id))people.set(id,[])
    const list=people.get(id)!
    if(!list[index]){list[index]=actor(id);scene.add(list[index].root)}
    return list[index]
  }
  function build(s:State){
    const count=Array(9).fill(0)
    for(const p of s.players)load(p.hero,count[p.hero]++)
    for(const g of objects)g.removeFromParent()
    objects.length=0
    pickups(s,0)
  }
  const templates=labels.map((_,i)=>item(i))
  function pickups(s:State,t:number){
    s.loot.forEach((a,i)=>{
      if(!objects[i]){
        const g=new T.Group();objects.push(g);scene.add(g)
        const m=templates[a.kind].clone()
        g.add(m)
        g.position.set(a.x,a.q===undefined?.61:1.09,a.z)
        if(a.q!==undefined){
          g.rotation.y=a.q*Math.PI/2
          piece(g,iron,0,-.22,0,.65,.055,.39)
          piece(g,mint,0,-.19,.2,.64,.03,.02)
        }
        badge(g,labels[a.kind],0,a.q===undefined?.72:.49,0)
      }
      const g=objects[i]
      g.visible=!a.taken&&gap(camera.position,a)<25
      if(g.visible&&a.q===undefined){
        g.children[0].rotation.y=t*1.35
        g.children[0].position.y=.068*Math.sin(t*3)
      }
    })
  }
  let wasMenu=true
  const friendly=new Map<number,T.Sprite>()
  function draw(s:State,me:Player|undefined,id:number,yaw:number,pitch:number,t:number,dt:number){
    const menu=!me||['lobby','select'].includes(s.phase)
    for(const list of people.values())for(const a of list)if(a)a.root.visible=false
    for(const [id,sprite] of friendly){
      if(!s.players.some(p=>p.id===id)){sprite.removeFromParent();friendly.delete(id)}
      sprite.visible=false
    }
    set.visible=!menu
    beam.visible=false
    if(menu){
      for(const g of objects)g.visible=false
      const select=s.phase==='select'
      camera.position.set(select?0:-2+Math.sin(t*.1)*.45,select?1.08:1.76,select?5.4:6.4)
      camera.lookAt(select?0:-2.3,select?.94:2.04,0)
      if(select){
        const a=load(Math.max(0,id),0)
        a.root.visible=true;a.root.position.set(0,.02,3.25)
        a.root.rotation.y=Math.sin(t*.68)*.34
        a.update(t,preview)
      }
      fill.position.set(-.48,2.07,4.7);fill.intensity=6
    }else{
      const self=me.life==='dead'?s.players.find(p=>!p.ghost&&p.life!=='dead')??me:me
      if(self!==me){yaw=self.yaw;pitch=.2}
      const count=Array(9).fill(0)
      for(const p of s.players){
        const a=load(p.hero,count[p.hero]++),g=a.root
        g.visible=p.life!=='dead'&&p.life!=='aboard'
        const alpha=wasMenu||gap(g.position,p)>2?1:1-Math.exp(-dt*(p===me?28:16))
        g.position.x+=(p.x-g.position.x)*alpha;g.position.z+=(p.z-g.position.z)*alpha
        g.rotation.y=Math.PI-(p===me?yaw:p.yaw)
        a.update(t,p)
        if(p!==self){
          if(!me.ghost&&!p.ghost&&g.visible&&gap(self,p)<18){
            if(!friendly.has(p.id))friendly.set(p.id,badge(scene,p.name,0,0,0))
            const tag=friendly.get(p.id)!
            tag.visible=true;tag.position.set(g.position.x,p.life!=='free'?1.28:p.crouch?1.39:1.98,g.position.z)
          }
          continue
        }
        if(p.ride){
          const direction=p.from?-1:1
          g.rotation.y=direction*Math.PI/2
          camera.position.set(g.position.x-direction*2.1,1.66,cableZ+.44)
          camera.lookAt(g.position.x+direction*2,.86,cableZ)
          fill.position.set(g.position.x,2,cableZ);fill.intensity=6
          continue
        }
        const x=g.position.x,z=g.position.z
        const dx=Math.sin(yaw),dz=-Math.cos(yaw)
        const h=p.life==='bag'||p.life==='down'?.58:p.crouch?.85:p.ghost?1.57:1.27
        let d=0
        if(!inVent(p))for(let r=.08;r<2.95;r+=.08){
          const a=x-dx*r,b=z-dz*r
          if(inVent({x:a,z:b})||solids.some(v=>(s.launched||v!==sled)&&distance(a,b,v)<.19))break
          d=r
        }
        if(d<.79){g.visible=false;d=0}
        camera.position.set(x-dx*d,Math.max(.25,Math.min(2.79,h+d*Math.sin(pitch))),z-dz*d)
        camera.rotation.set(-pitch,-yaw,0,'YXZ')
        fill.position.set(x,h+.12,z);fill.intensity=p.ghost?5:2.7
        beam.visible=p.light
        beam.position.set(x,h,z);beam.target.position.set(x+dx*6,h-Math.sin(pitch)*6,z+dz*6)
      }
      updateSet(s);pickups(s,t)
    }
    wasMenu=menu
    interiors(dt,t,camera.position,false)
    const working=s.players.some(p=>p.action==='打印礼签')
    world(t,2,(menu||s.tree>=40?2:0)|(working&&t%1<.5?16:0)|(s.launched?32:0))
    renderer.render(scene,camera)
  }
  return {draw,build}
}
