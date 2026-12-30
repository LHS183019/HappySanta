// Exercise the built HTTP server on loopback with a simulated off-subnet peer.
// The simulated address is compiled into this fixture only, never sent in a header.
import {readFileSync,writeFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const script=readFileSync('dist/lan-host/server.mjs','utf8')
const modified=script.replace(/const addr = req\.socket\.remoteAddress.*?;/,'const addr = "2001:db8:dead:beef::1";').replace('host: "::",','host: "::1",')
assert.ok(modified.includes('const addr = "2001:db8:dead:beef::1"'))
writeFileSync('dist/campus-fixture.mjs',modified)
for(const mode of [[],['--campus']]){
  const server=spawn(process.execPath,['dist/campus-fixture.mjs',...mode],{windowsHide:true,env:{...process.env,SANTA_PORT:'25165'}})
  try{
    let log=''
    while(!log.includes('#'))log+=String((await once(server.stdout,'data'))[0])
    const url=new URL(log.match(/http:\/\/\[::1\].+/)[0].trim())
    const request=(target=url,options={})=>fetch(target,{...options,signal:AbortSignal.timeout(3000)})
    const other=await request(url.origin+'/bad/')
    assert.equal(other.status,403)
    assert.doesNotMatch(await other.text(),/申请编号/)
    const denied=await request()
    assert.equal(denied.status,403)
    if(!mode.length){assert.match(await denied.text(),/同一 .64/);continue}
    assert.match(await denied.text(),/申请编号 1/)
    assert.equal((await request(url.origin+'/events')).status,403)
    server.stdin.write('1\n')
    while(!log.includes('已放行'))log+=String((await once(server.stdout,'data'))[0])
    assert.equal((await request()).status,200)
    assert.equal((await request(url.origin+'/bad/')).status,404)
    assert.equal((await request(url,{headers:{origin:'http://[::1]:25166'}})).status,403)
    assert.notEqual((await request(url.origin+'/control',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({op:'join',code:url.hash.slice(1),name:'visitor'})})).status,200)
  }finally{server.kill();await once(server,'exit')}
}
console.log('Simulated off-subnet peer: closed by default, valid invite, explicit approval, origin and host privilege checks OK')
