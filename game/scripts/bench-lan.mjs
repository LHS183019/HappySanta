// Run in game/ after npm run build:lan. Optionally pass a previous bundle for comparison.
import {spawn} from 'node:child_process'
import {setTimeout as sleep} from 'node:timers/promises'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const server=process.argv[2]||'dist/lan-host/server.mjs'
const child=spawn(process.execPath,[server],{windowsHide:true,env:{...process.env,SANTA_PORT:'25124'},stdio:['ignore','pipe','inherit']})
const clock=()=>performance.now()
const clients=[],times=[],echo=[],gaps=[]
let start=0,bytes=0,frames=0,errors=0
try{
  let out=''
  while(!out.includes('#'))out+=String((await once(child.stdout,'data'))[0])
  const url=new URL(out.match(/http:\/\/\[::1\].+/)[0].trim())
  const guest=url.pathname.split('/')[1]
  const html=await fetch(url)
  assert.equal(html.status,200)
  const page=await html.text()
  const script=page.match(/src="([^"]+\.js)"/)?.[1]
  const js=await fetch(new URL(script,url))
  console.log('invite',html.status,'asset',js.status,js.headers.get('content-encoding'),js.headers.get('cache-control'))
  await js.arrayBuffer()
  const post=async(c,op,v={})=>{
    const res=await fetch(url.origin+'/control',{method:'POST',headers:{'content-type':'application/json',origin:url.origin},body:JSON.stringify({op,key:c.key,...v}),signal:AbortSignal.timeout(3000)})
    const data=await res.json()
    assert.equal(res.status,200,data.error)
    return data
  }
  async function watch(c){
    const stream=await fetch(url.origin+'/events?key='+c.key)
    let partial=''
    const decode=new TextDecoder()
    for await(const chunk of stream.body){
      if(start)bytes+=chunk.length
      partial+=decode.decode(chunk,{stream:true})
      const list=partial.split('\n\n');partial=list.pop()
      for(const event of list)if(event.startsWith('data: ')){
        const {changes,...v}=JSON.parse(event.slice(6))
        c.state=changes?{...c.state,...v,players:c.state.players.map((p,i)=>({...p,...changes[i]}))}:v
        if(!start)continue
        frames++
        const now=clock()
        if(c.last)gaps.push(now-c.last)
        c.last=now
        const yaw=c.state.players.find(p=>p.id===c.id).yaw
        if(c.sent.has(yaw)){echo.push(now-c.sent.get(yaw));c.sent.delete(yaw)}
      }
    }
  }
  const count=process.argv.includes('five')?5:4
  for(let i=0;i<count;i++){
    const c=await post({},'join',{code:i?guest:url.hash.slice(1),name:'Client'+i})
    c.sent=new Map();clients.push(c)
    watch(c).catch(()=>{if(start)errors++})
  }
  await post(clients[0],'start')
  for(const [i,c] of clients.entries())await post(c,'choose',{id:[3,0,1,2,0][i],lock:true})
  await sleep(350)
  for(const c of clients)await post(c,'ready')
  const wait=clock()
  while(clients.some(c=>c.state?.phase!=='play')){
    if(clock()-wait>6000)throw Error('did not enter play')
    await sleep(40)
  }
  start=clock()
  let i=0
  const pending=[]
  while(clock()-start<15000){
    const yaw=++i/100
    for(const c of clients){
      const t=clock();c.sent.set(yaw,t)
      pending.push(post(c,'input',{yaw,f:i%80<40?1:-1,run:true}).then(()=>times.push(clock()-t)).catch(()=>errors++))
    }
    await sleep(Math.max(1,start+i*1000/30-clock()))
  }
  await Promise.all(pending)
  const duration=(clock()-start)/1000;start=0
  const stats=v=>{v.sort((a,b)=>a-b);return [.5,.95,.99].map(q=>+v[Math.floor(q*v.length)].toFixed(2))}
  console.log(JSON.stringify({server,duration,clients:count,inputs:times.length,errors,echoes:echo.length,hz:frames/count/duration,bytesPerSecond:bytes/count/duration,rtt:stats(times),inputToEcho:stats(echo),frameGap:stats(gaps)}))
}finally{child.kill()}
