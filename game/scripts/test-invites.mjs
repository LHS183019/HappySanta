import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const start=(...args)=>spawn(process.execPath,['dist/lan-host/server.mjs',...args],{windowsHide:true,env:{...process.env,SANTA_PORT:'25123'}})
async function read(c){
  let out=''
  while(!out.includes('http://'))out+=String((await Promise.race([once(c.stdout,'data'),once(c,'exit').then(()=>{throw Error('server unavailable')})]))[0])
  return new URL(out.match(/http:\/\/\[::1\].+/)[0].trim())
}
const host=start()
const post=(url,data)=>fetch(url.origin+'/control',{method:'POST',headers:{origin:url.origin,'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(3500)})
async function connect(url,id){
  const html=await fetch(url,{signal:AbortSignal.timeout(3500)})
  const guest=await post(url,{op:'join',code:url.pathname.split('/')[1],name:'guest'+id})
  const data=await guest.json()
  assert.equal(html.status,200);assert.equal(guest.status,200)
  const stream=await fetch(url.origin+'/events?key='+data.key,{signal:AbortSignal.timeout(3500)})
  assert.equal(stream.status,200)
  const reader=stream.body.getReader()
  const first=await reader.read()
  assert.ok(first.value?.length)
  await reader.cancel()
  await post(url,{op:'leave',key:data.key})
  console.log(id,html.status,guest.status,stream.status)
}
try{
  const link=await read(host)
  const {urls}=await (await post(link,{op:'join',code:link.hash.slice(1),name:'Host'})).json()
  for(const [i,raw] of urls.entries()){
    if(!raw.includes('fe80:'))await connect(new URL(raw),'direct '+i)
    const bridge=start('--join')
    try{
      bridge.stdin.end(raw+'\n')
      const url=await read(bridge)
      await connect(url,'bridge '+i)
    }finally{bridge.kill()}
  }
}finally{host.kill()}
