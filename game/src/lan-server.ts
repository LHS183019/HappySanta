import {createServer,request,type ServerResponse,type IncomingMessage} from 'node:http'
import {BlockList,isIPv6} from 'node:net'
import {randomBytes} from 'node:crypto'
import {networkInterfaces} from 'node:os'
import {readFileSync,readdirSync} from 'node:fs'
import {join,extname} from 'node:path'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline/promises'
import {initial,member,idle,remove,step,tick,type Input,type Player} from './lan-rules'

const secret=()=>randomBytes(18).toString('hex')
const creator=secret(),invite=secret()
const interfaces=Object.values(networkInterfaces()).flat().filter(a=>a&&a.family==='IPv6'&&!a.internal).map(a=>a!)
const allowed=new BlockList()
allowed.addAddress('::1','ipv6')
for(const a of interfaces){
  const bits=Number(a.cidr?.split('/')[1])||64
  allowed.addSubnet(a.address.split('%')[0],Math.max(64,bits),'ipv6')
}
const port=Number(process.env.SANTA_PORT||12255)
const urls=[...new Set(interfaces.map(a=>a.address.split('%')[0]))]
  .sort((a,b)=>Number(a.startsWith('fe80'))-Number(b.startsWith('fe80')))
  .map(a=>'http://['+a+']:'+port+'/'+invite+'/')
const s=initial()
const inputs=new Map<number,Input>()
type Client={p:Player,last:number,out?:ServerResponse}
const clients=new Map<string,Client>()
let next=1
function reset(){
  const players=s.players.map(p=>Object.assign(p,member(p.id,p.name,p.id===s.owner)))
  Object.assign(s,initial(),{players,owner:s.owner})
  inputs.clear()
}
function leave(key:string){
  const client=clients.get(key)
  if(!client)return
  client.out?.end();clients.delete(key);inputs.delete(client.p.id)
  remove(s,client.p)
  if(!clients.size)reset()
}
function snapshot(p:Player){
  if(s.phase!=='select')return s
  return {...s,players:s.players.map(a=>a.ghost&&!p.ghost?{...a,hero:-1}:a)}
}
function publish(){
  for(const {p,out} of clients.values())if(out&&!out.writableEnded&&out.writableLength<32768)
    out.write('data: '+JSON.stringify(snapshot(p))+'\n\n')
}
function accept(p:Player,v:Record<string,unknown>){
  const old=inputs.get(p.id)??idle()
  const axis=(n:unknown)=>n===-1||n===1?n:0
  const yaw=typeof v.yaw==='number'&&Number.isFinite(v.yaw)?v.yaw%(2*Math.PI):p.yaw
  inputs.set(p.id,{f:axis(v.f),r:axis(v.r),yaw,run:!!v.run,use:!!v.use,
    c:old.c||!!v.c,med:old.med||!!v.med,lamp:old.lamp||!!v.lamp,
    drink:old.drink||!!v.drink,tap:old.tap||!!v.tap,swing:old.swing||!!v.swing})
}
function command(v:Record<string,unknown>,local:boolean){
  const key=String(v.key),client=clients.get(key)
  if(v.op==='join'){
    const host=local&&v.code===creator
    if(!host&&v.code!==invite)throw Error('请使用房主分享的邀请链接')
    if(!host&&!s.players.length)throw Error('请等待房主创建房间')
    if(!['lobby','select'].includes(s.phase))throw Error('对局已经开始')
    if(s.players.length>=4)throw Error('房间已满')
    const name=String(v.name||'').trim().replace(/[\x00-\x1f<>]/g,'').slice(0,12)
    if(!name||s.players.some(p=>p.name===name))throw Error('请输入不重复的名字')
    const token=secret(),p=member(next++,name,!s.players.length)
    if(!s.players.length)s.owner=p.id
    s.players.push(p);clients.set(token,{p,last:Date.now()})
    return {key:token,id:p.id,urls}
  }
  if(!client)throw Error('房间连接已过期')
  const p=client.p,owner=s.owner===p.id
  client.last=Date.now()
  switch(v.op){
    case 'resume':return {key,id:p.id,urls}
    case 'leave':leave(key);break
    case 'start':
      if(owner&&s.phase==='lobby')s.phase='select'
      break
    case 'reset':if(owner)reset();break
    case 'swap':{
      const other=s.players.find(a=>a.id===v.id)
      if(!owner||!other||s.phase!=='select'||p.locked||other.locked)throw Error('只能和未确认的玩家换位')
      const role=p.ghost
      p.ghost=other.ghost;other.ghost=role
      const i=s.players.indexOf(p),j=s.players.indexOf(other)
      s.players[i]=other;s.players[j]=p
      p.hero=other.hero=-1
      break
    }
    case 'choose':
      if(s.phase==='select'&&!p.locked&&typeof v.id==='number'&&Number.isInteger(v.id)
        &&v.id>=0&&v.id<9&&p.ghost===(v.id>=3)){
        p.hero=v.id;p.locked=!!v.lock
      }
      break
    case 'ready':if(s.phase==='loading')p.ready=true;break
    case 'input':if(s.phase==='play')accept(p,v);break
  }
  return {}
}
const directory=join(process.cwd(),'dist','lan')
const assets=new Map<string,Buffer>()
function walk(path:string){
  for(const f of readdirSync(join(directory,path),{withFileTypes:true})){
    const file=path+'/'+f.name
    if(f.isDirectory())walk(file)
    else if(f.isFile())assets.set(file,readFileSync(join(directory,file)))
  }
}
const types:Record<string,string>={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.wav':'audio/wav'}
function serve(req:IncomingMessage,res:ServerResponse){
  const addr=req.socket.remoteAddress?.split('%')[0]||''
  const local=addr==='::1'
  const host=req.headers.host||''
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Frame-Options','DENY')
  if(!allowed.check(addr,'ipv6')||!/^\[[a-f0-9:]+\]:\d+$/i.test(host)||
    (req.headers.origin&&req.headers.origin!=='http://'+host)){
    res.writeHead(403).end();return
  }
  const [path,query]=(req.url||'/').split('?')
  if(req.method==='GET'&&path==='/events'){
    const client=clients.get(new URLSearchParams(query).get('key')||'')
    if(!client){res.writeHead(403).end();return}
    client.out?.end()
    client.out=res
    res.writeHead(200,{'Content-Type':'text/event-stream','Connection':'keep-alive'})
    res.write('retry: 900\n\n')
    res.on('close',()=>{if(client.out===res)client.out=undefined})
    publish();return
  }
  if(req.method==='POST'&&path==='/control'&&req.headers['content-type']==='application/json'){
    let data=''
    req.setEncoding('utf8')
    req.on('data',d=>{data+=d;if(data.length>2048)req.destroy()})
    req.on('end',()=>{
      res.setHeader('Content-Type','application/json')
      try{
        const v=JSON.parse(data),answer=command(v,local)
        if(v.op!=='input'&&v.op!=='ping')publish()
        res.end(JSON.stringify(answer))
      }catch(e){res.writeHead(400).end(JSON.stringify({error:e instanceof Error?e.message:'请求失败'}))}
    })
    return
  }
  const prefix='/'+invite+'/'
  if(!path.startsWith(prefix)){res.writeHead(404).end();return}
  const file=path===prefix?'/lan.html':path.slice(prefix.length-1),body=assets.get(file)
  if(req.method!=='GET'||!body){res.writeHead(404).end();return}
  res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'})
  res.end(body)
}
function launch(link:string){
  console.log('\n'+link+'\n')
  if(process.argv.includes('--open')&&process.platform==='win32')
    spawn('rundll32.exe',['url.dll,FileProtocolHandler',link],{windowsHide:true})
}
function hostGame(){
  walk('')
  const server=createServer(serve)
  server.maxConnections=80
  server.listen({host:'::',port,ipv6Only:true},()=>{
    console.log('房主专用地址，请勿转发。浏览器中创建房间后复制邀请。关闭此窗口结束服务。')
    launch('http://[::1]:'+port+'/'+invite+'/#'+creator)
  })
  let n=0
  setInterval(()=>{
    for(const [k,c] of clients){
      const age=Date.now()-c.last
      if(age>700)inputs.delete(c.p.id)
      if(age>(s.phase==='loading'?90000:20000))leave(k)
    }
    tick(s,inputs)
    if(s.phase==='play'||s.phase==='count'||++n%5===0)publish()
  },step*1000)
}
// Browsers cannot put an interface scope on a link-local IPv6 URL.
// Bind a loopback-only bridge to the single literal address of this invite.
async function bridge(){
  const rl=createInterface({input:process.stdin,output:process.stdout})
  const raw=(await rl.question('粘贴房主的邀请链接后回车 > ')).trim()
  rl.close()
  const m=raw.match(/^http:\/\/\[([a-f0-9:]+)\]:(\d{1,5})\/([a-f0-9]{36})\/?$/i)
  if(!m||!isIPv6(m[1]))throw Error('邀请格式不正确')
  if(!m[1].startsWith('fe80:'))return launch(raw)
  const port=Number(m[2])
  for(const a of interfaces.filter(a=>a.scopeid)){
    const hostname=m[1]+'%'+a.scopeid
    const ok=await new Promise<boolean>(resolve=>{
      const probe=request({hostname,port,path:'/'+m[3]+'/',headers:{host:'['+m[1]+']:'+port}},res=>{
        res.resume();resolve(res.statusCode===200)
      })
      probe.setTimeout(1800,()=>probe.destroy());probe.on('error',()=>resolve(false));probe.end()
    })
    if(!ok)continue
    const server=createServer((req,res)=>{
      const host=req.headers.host
      if(!host?.startsWith('[::1]:')||req.headers.origin&&req.headers.origin!=='http://'+host){
        res.writeHead(403).end();return
      }
      const remote=request({hostname,port,path:req.url,method:req.method,headers:{host,'content-type':req.headers['content-type']||''}},r=>{
        res.writeHead(r.statusCode||502,r.headers);r.pipe(res)
      })
      res.on('close',()=>remote.destroy())
      remote.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end()})
      req.pipe(remote)
    })
    server.listen(0,'::1',()=>{
      const addr=server.address()
      if(addr&&typeof addr==='object')launch('http://[::1]:'+addr.port+'/'+m[3]+'/')
    })
    return
  }
  throw Error('没有找到房主，请确认同一局域网、IPv6 和防火墙设置')
}
if(process.argv.includes('--join'))void bridge()
else hostGame()
