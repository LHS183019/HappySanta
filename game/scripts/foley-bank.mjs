// Dry single-event cues for the tape editor. Each row is start, length,
// pitch at onset/release, peak, and low-passed noise mix.
import {writeFileSync} from 'node:fs'
const rate=24000
let seed=870
function clip(id,...rows){
  const n=Math.ceil(rate*Math.max(...rows.map(([t,d])=>t+d)))
  const wave=new Float32Array(n)
  for(const [at,len,f,g,level,noise=0] of rows){
    let phase=0,air=0
    for(let i=0;i<len*rate;i++){
      const t=i/(len*rate),hz=f*(g/f)**t
      phase+=hz*2*Math.PI/rate
      seed=seed*16807%2147483647
      air+=(seed/1073741824-1-air)*Math.min(.99,hz*.00029)
      const env=Math.min(1,i/95)*(1-t)**2
      wave[i+Math.floor(at*rate)]+=level*env*(Math.sin(phase)*(1-noise)+air*noise*2.4)
    }
  }
  const buf=Buffer.alloc(n*2+44)
  buf.write('RIFF');buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8)
  buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22)
  buf.writeUInt32LE(rate,24);buf.writeUInt32LE(rate*2,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34)
  buf.write('data',36);buf.writeUInt32LE(n*2,40)
  wave.forEach((s,i)=>buf.writeInt16LE(Math.round(31000*Math.tanh(s)),44+i*2))
  writeFileSync(new URL('../audio/'+id+'.wav',import.meta.url),buf)
}
const rustle=(t=.01,f=3200,d=.16)=>[t,d,f,520,.21,1]
const knock=(t=0,f=124)=>[t,.215,f,46,.6,.28]
const metal=(t,f)=>[t,.59,f,f*.994,.24,.02]
clip('walk',knock(0,149),rustle(.024,960))
clip('boot',knock(),knock(.085,220),rustle(.01,1480),metal(.11,2280))
clip('heel',knock(0,320),rustle(.01,1880),[.017,.12,1430,518,.38,.17])
clip('drag',rustle(.01,640,.58),knock(.3,82),metal(.34,590))
clip('gate',knock(),...Array.from({length:10},(_,i)=>knock(.13+i*.096,243-i*11)),rustle(.12,1320,1.48),metal(.32,410),knock(1.17,70))
clip('light',rustle(0,5100,.071),knock(.045,440))
clip('tree',metal(0,1390),metal(.052,2760),rustle(.04,3200,.52))
clip('star',rustle(),metal(.044,1520),metal(.08,3050))
clip('name',rustle(),rustle(.073,5400,.12))
clip('address',rustle(.01,1180,.34),rustle(.12),rustle(.24,3800,.095))
clip('cut',rustle(.02,5300,.089),[0,.083,3500,700,.24,.3],knock(.12,484))
clip('lever',knock(),metal(.133,355),knock(.25,90))
clip('leave',rustle(.05,980,.49),[.03,.34,280,630,.133,.21],knock(.31))
clip('fold',rustle(.005,4200,.19),rustle(.068,2780,.26),knock(.185,175))
clip('lid',knock(),rustle(.04,2670,.43),knock(.21,93),metal(.22,917))
clip('blade',rustle(0,900,.45),rustle(.114,3300,.23),metal(.18,2340),knock(.19,80))
clip('egg',rustle(.01,1350,.31),[.02,.24,655,122,.24,.1])
clip('slam',knock(0,208),rustle(.02,2700,.46),[.01,.68,109,31,.68,.3])
clip('door',knock(0,441),[.028,.83,301,108,.24,.09],rustle(.04,1100,.71),knock(.58))
clip('boat',knock(.01,90),rustle(.24,1340,.82),[.178,.79,164,57,.26,.68])
