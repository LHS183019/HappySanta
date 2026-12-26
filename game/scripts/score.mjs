// Render the Web Audio prototype's original score and voice placeholders into
// replaceable one-shots. No network, samples or instrument libraries.
import {writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const hz=24000, tau=2*Math.PI, sin=Math.sin
const dir='artifacts/score/'
mkdirSync(dir,{recursive:true})
let seed=12341234
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296-.5}
function save(id,buf){
  let peak=.01
  for(const v of buf)peak=Math.max(peak,Math.abs(v))
  const bytes=Buffer.alloc(buf.length*2)
  buf.forEach((v,i)=>bytes.writeInt16LE(Math.round(25500*v/peak),2*i))
  writeFileSync(dir+id+'.pcm',bytes)
  execFileSync('ffmpeg',['-loglevel','error','-y','-f','s16le','-ar','24000','-ac','1','-i',dir+id+'.pcm','-b:a','64k','audio/'+id+'.mp3'])
}
const bed=new Float32Array(hz*48)
function add(track,time,duration,f){
  const offset=Math.round(time*hz)
  for(let i=0;i<duration*hz;i++)track[(i+offset)%track.length]+=f(i/hz,i/(duration*hz))
}
// A bent felt piano against a slow, close bowed interval. Let several bars
// nearly disappear, leaving room for positional sound. Reverb wraps the seam.
for(const [j,base] of [55,41.2034,51.913,36.708,43.6535,51.913].entries()){
  add(bed,j*8,14,(t,u)=>{
    const phi=tau*base*t+.32*sin(t*1.37)+.08*sin(t*5)
    return Math.pow(sin(Math.PI*u),1.65)*(.29*sin(phi)+.09*sin(2*phi+.6)+.07*sin(3.011*phi)+.053*sin(phi*5-.5)+.03*sin(phi*6.12))
  })
}
for(const [t,f,k] of [[.32,220,.35],[3.5,329.63,.24],[4.8,349.23,.14],[12.5,207.65,.19],[13.68,293.66,.24],[17.15,246.94,.15],[23.8,164.81,.38],[25.91,174.61,.28],[32.2,349.23,.18],[35,329.63,.12],[35.8,164.81,.24],[43.5,103.826,.38]]){
  add(bed,t,9,(x,u)=>{
    const p=tau*x*f+.032*sin(9*x)
    return k*(1-Math.exp(-x*32))*(1-u)**2*Math.exp(-.36*x)*
      (.67*sin(p)+.44*sin(p*1.003)+.21*sin(2.011*p)+.21*sin(3.017*p)*Math.exp(-3*x)+random()*.13*Math.exp(-64*x))
  })
}
for(const [delay,amt] of [[.14,.21],[.327,.26],[.699,.14],[1.413,.11]]){
  const copy=bed.slice()
  for(let i=0;i<bed.length;i++)bed[(i+Math.round(delay*hz))%bed.length]+=copy[i]*amt
}
save('score',bed)
// An original wordless, closed-mouth vocalise. Formants move with the breath.
const hum=new Float32Array(hz*6)
for(const [offset,notes] of [[.07,[196,196,233.08,220,196]],[3.15,[174.61,164.81,164.81,146.83]]]){
  let phase=0
  add(hum,offset,2.63,(t,u)=>{
    const a=u*(notes.length-1),i=Math.floor(a),q=(a-i)**4
    const f=notes[i]*(1-q)+notes[i+1]*q+1.8*sin(32*t)+.8*sin(23*t)-5*Math.exp(-13*t)
    phase+=tau*f/hz
    const env=Math.pow(sin(Math.PI*u),.64)*(.84+.09*sin(t*7.5))
    return env*(sin(phase)+.48*sin(phase*2)+.17*sin(phase*3)+.08*sin(phase*5)+.043*sin(phase*6)+random()*.014)
  })
}
save('hum',hum)
for(const [id,duration] of [['paper',.63],['hinge',.86],['press',.54]]){
  const clip=new Float32Array(Math.round(hz*duration))
  let z=0
  add(clip,0,duration,(t,u)=>{
    const n=random()
    z+=.19*(n-z)
    if(id==='paper')return (n-z)*(.07+.3*(sin(t*17)+sin(t*25))**2)*sin(Math.PI*u)*(.25+.75*Math.abs(sin(t*137)))
    const impact= Math.exp(-t*44)+.76*Math.exp(-Math.abs(t-.34)*48)
    const creak=sin(1380*t+20*sin(t*13))*Math.sin(Math.PI*u)**2
    return (sin(524*t+6*sin(31*t))+z*8)*impact+(id==='hinge'?.29*creak:0)
  })
  save(id,clip)
}
