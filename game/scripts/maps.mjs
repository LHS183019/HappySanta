// Run from game/ with Node 22.18+ and CHROME_BIN set for the PNG copies.
import {writeFileSync} from 'node:fs'
import {chromium} from '@playwright/test'
import * as factory from '../src/factory.ts'
import * as estate from '../src/estate.ts'
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN})
try{
for(const manor of [false,true]){
 const {boxes,items}=manor?estate:factory
 const title=manor?'纸嫁夜':'圣诞工厂'
 const zones=manor?estate.zones:['包装大厅','货架库','装车站']
 const starts=manor?[{x:0,z:7},{x:13.4,z:0},{x:37.4,z:0}]:factory.spawns
 const walls=boxes.filter(b=>b.kind==='wall')
 const xmin=Math.min(...walls.map(b=>b.x)),zmin=Math.min(...walls.map(b=>b.z))
 const width=Math.max(...walls.map(b=>b.x))-xmin
 const step=manor?3:5,s=1440/width,X=x=>80+s*(x-xmin),Z=z=>158+s*(z-zmin)
 const ink='#172f30',red='#9d342a',teal='#087c74',sand='#eee6d6',floor='#fdf9ec',base=Z(-zmin)
 const svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="790" viewBox="0 0 1600 790"><style>text{font-family:Consolas,Microsoft YaHei,sans-serif;dominant-baseline:middle}</style>']
 function rect(x,y,w,h,c,props=''){svg.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" '+props+'/>')}
 function text(x,y,t,size=15,c=ink,anchor='middle',weight=500){svg.push('<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+c+'" text-anchor="'+anchor+'" font-weight="'+weight+'">'+t+'</text>')}
 function circle(x,y,r,c,t){svg.push('<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+floor+'" stroke-width="1.4"/>');text(x,y+1,t,14,floor,'middle',700)}
 rect(0,0,1600,790,sand)
 text(76,52,title+'   /   场地平面图',30,ink,'start',700)
 text(1525,52,width+' × '+(-2*zmin)+' m      X 向右   ·   Z 向下      每格 '+step+' m',17,ink,'end')
 rect(80,84,1440,1,ink)
 zones.forEach((n,i)=>text(320+480*i,108,'ABC'[i]+'    '+n,18,ink,'middle',700))
 rect(80,158,1440,base-158,floor)
 for(let x=xmin;x<=width+xmin;x+=step){rect(X(x),158,1,base-158,'#d6d6c8');text(X(x),139,x,14)}
 for(let z=-3*step;z<=3*step;z+=step){rect(80,Z(z),1440,1,z?'#d6d6c8':'#949e92');text(50,Z(z),z);text(1550,Z(z),z)}
 const x0=manor?12:38
 rect(X(x0),Z(-2.3),X(manor?60:59)-X(x0),4.6*s,'#efa71f','opacity=".27"')
 for(const sign of [-1,1])svg.push('<circle cx="'+X(manor?48:80)+'" cy="'+Z(sign*(manor?6:10))+'" r="'+s*3.2+'" fill="#a5322920" stroke="'+red+'" stroke-dasharray="5 5"/>')
 const fills={wall:ink,locker:teal,gate:'#c48526',desk:'#b09a78',rack:'#526973',fence:'#526973',screen:'#526973'}
 for(const b of boxes){
   rect(X(b.x-b.w/2),Z(b.z-b.d/2),s*b.w,s*b.d,fills[b.kind]||'#798987','stroke="#203c392e" stroke-width="1"')
   if(b.kind==='locker')text(X(b.x),Z(b.z)+1,'=',13,floor)
 }
 starts.forEach(({x,z},i)=>circle(X(x),Z(z),10,ink,i?'↻':'S'))
 const tasks=items.filter(t=>t.bit)
 tasks.forEach(({box:b,label},i)=>{
   const n=i+1
   circle(X(b.x),Z(b.z),11,red,n)
   const x=84+(i%4)*370,y=664+Math.floor(i/4)*39
   circle(x,y,12,red,n)
   text(x+22,y,label,16,ink,'start',600)
   text(x+305,y,'('+b.x+', '+b.z+')',16,ink,'end')
 })
 const legend=[['藏柜',teal],['墙体',ink],['门闸','#c48526'],['桌台','#b09a78'],['货架 / 屏障','#526973'],['其他阻挡','#798987'],['查验带','#efbc55'],['落灰范围','#bd7368']]
 legend.forEach(([name,c],i)=>{rect(80+i*155,base+29,18,14,c);text(106+i*155,base+37,name,15,ink,'start')})
 text(1520,base+37,'S  出生点     ↻  续关点',15,ink,'end')
 rect(80,630,1440,1,'#a9a393')
 text(80,754,'按实际碰撞边界绘制，编号为交互目标中心。查验还需视线相通，落灰区交替生效。装饰和移动角色未绘出。',15,ink,'start')
 text(1520,754,'HS    /    '+(manor?'02    ESTATE':'01    FACTORY'),15,ink,'end',700)
 const str=svg.join('\n')+'</svg>',out='../夜班预览/'+title+'平面图'
 writeFileSync(out+'.svg',str)
 const p=await browser.newPage({viewport:{width:1600,height:790},deviceScaleFactor:2})
 await p.setContent('<!doctype html><body style="margin:0">'+str+'</body>')
 await p.screenshot({path:out+'.png'})
 await p.screenshot({path:'artifacts/map'+Number(manor)+'.png',scale:'css'})
 console.log(title,boxes.length,'boxes',tasks.length,'items')
 await p.close()
}
}finally{await browser.close()}
