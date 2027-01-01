// Exercise the real audio graph without changing a user profile or uploading audio.
import {readFileSync,writeFileSync} from 'node:fs'
import {chromium} from '@playwright/test'
import {build} from 'vite'
import assert from 'node:assert/strict'
// A local build avoids hundreds of Vite development requests for inline clips.
const entry='virtual:mix-test'
const resultBundle=await build({configFile:false,logLevel:'error',plugins:[{
  name:'mix-test',
  resolveId:id=>id===entry?entry:null,
  load:id=>id===entry?`
    import '/src/lan.css'
    import {Foley} from '/src/foley.ts'
    import {mixer} from '/src/mixer.ts'
    import {combat,voiceLevel} from '/src/lan-combat.ts'
    import {duelSound} from '/src/duel-sound.ts'
    import {stepInterval,channelGain,profiles,readMix,group} from '/src/lan-sound.ts'
    import {chorus} from '/src/chant.ts'
    window.testAPI={Foley,mixer,combat,voiceLevel,stepInterval,channelGain,profiles,readMix,group,chorus,duelSound}`:null
}],build:{write:false,minify:false,rollupOptions:{input:entry}}})
const output=resultBundle.output
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--no-proxy-server']})
try{
  const page=await browser.newPage({viewport:{width:1280,height:980}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(60000)
  await page.route('http://127.0.0.1/**',route=>{
    const path=new URL(route.request().url()).pathname
    if(path==='/audio/chant.mp3')return route.fulfill({path:'audio/chant.mp3'})
    if(path==='/bundle.js')return route.fulfill({contentType:'application/javascript',body:output.find(a=>a.isEntry).code})
    if(path==='/bank.css')return route.fulfill({contentType:'text/css',body:output.find(a=>a.fileName.endsWith('.css')).source})
    return route.fulfill({contentType:'text/html',body:'<!doctype html><link rel="stylesheet" href="/bank.css"><body><script type="module" src="/bundle.js"></script>'})
  })
  await page.goto('http://127.0.0.1/audio-test.html')
  async function boot(lan){
    await page.evaluate(multiplayer=>{
      const {Foley,mixer}=window.testAPI
      const audio=new Foley()
      const m=window.bank=mixer(audio,false,multiplayer)
      audio.start();m.start()
    },lan)
    await page.waitForFunction(()=>window.bank.stats().loaded)
  }
  await boot(false)
  const manifest=JSON.parse(readFileSync('audio/sources.json','utf8'))
  const missing=await page.evaluate(list=>list.filter(k=>!window.bank.has(k)),Object.keys(manifest).filter(k=>k.endsWith('.mp3')).map(k=>k.slice(0,-4).replace(/^boots1$/,'boot').replace(/^heels1$/,'heel')))
  assert.deepEqual(missing.filter(k=>k!=='chant'),[])
  assert.ok(await page.evaluate(()=>window.bank.has('sip')))
  const playerSounds=await page.evaluate(()=>{
    const bank=window.bank
    const events=['throw','eggHit','roll','eggHit','roll','batHit','batHit','batHit']
    const ids=events.map((event,i)=>{
      const before=bank.stats().plays
      window.testAPI.duelSound(bank,'dash',event,i-5)
      const now=bank.stats().plays
      return Object.keys(now).find(k=>now[k]!==before[k])
    })
    return {ids,launch:bank.duration('egg')}
  })
  assert.ok(Math.abs(playerSounds.launch-.465)<.01)
  assert.equal(playerSounds.ids[0],'egg')
  assert.deepEqual([playerSounds.ids[1],playerSounds.ids[3]].sort(),['eggHit1','eggHit2'])
  assert.deepEqual([playerSounds.ids[2],playerSounds.ids[4]].sort(),['dodge1','dodge2'])
  assert.deepEqual(playerSounds.ids.slice(5),['thud','thud','crack'])
  console.log('Decoded finale sounds', playerSounds)
  assert.ok(await page.evaluate(()=>['battleDash','battleSlash','battleSpin','impact','down2','slash','longSword'].every(k=>window.bank.has(k))))
  const ultra=await page.evaluate(()=>{
    const b=window.bank
    const h={girls:[{},{x:0,z:0},{}],countVoice:3,countTempo:1,giftTime:-1}
    for(const [beat,freeze] of [[1,false],[2,false],[3,false],[3,true],[3,true],[0,false]])
      b.step(1,{x:0,z:1,hidden:false},0,{...h,beats:beat,freeze})
    const plays=b.stats().plays
    return [plays.three3,plays.two3,plays.one3,plays.freeze3||0,plays.freeze||0,b.duration('one3')]
  })
  assert.deepEqual(ultra.slice(0,5),[1,1,1,0,0])
  assert.ok(Math.abs(ultra[5]-.792)<.01)
  console.log('One continuous 一木头人 clip, no extra freeze playback', ultra[5])
  const gift=await page.evaluate(()=>{
    const bank=window.bank,old=bank.stats().plays
    const count=id=>(bank.stats().plays[id]??0)-(old[id]??0)
    const p={x:0,z:1,hidden:false},girl={x:1,z:2,visible:true,action:'idle'}
    const step=(t,box,wait=0,giftBell=false)=>bank.step(t,p,0,{
      girls:[girl,{visible:false},{...girl,visible:box}],giftTime:box?0:-1,giftWait:wait,giftBell})
    for(const t of [10,20,30])step(t,false)
    step(31,true,2,true);step(32,true,1,true);step(33,true);step(34,true)
    step(35,false);step(36,true,10);step(37,true,9);step(47,true);step(48,true)
    return ['giftBell','rattle','zhouHum','surprise','laugh','laugh2','laugh3'].map(count)
  })
  assert.deepEqual(gift,[1,1,1,2,1,1,1])
  await page.reload()
  await boot(true)
  const effects=await page.evaluate(()=>{
    const bank=window.bank
    return ['sip','pileFall','giftPut','giftLift','hatchKey','hatchOpen'].map(id=>{
      const source=bank.play(id,0,.05)
      return [source?.buffer?.duration,source?.loop]
    })
  })
  for(const [i,length] of [.55,2.74,.405,.335,2.96,1.1].entries()){
    assert.ok(Math.abs(effects[i][0]-length)<.01 && effects[i][1]===false,'Interaction clip '+i)
  }
  console.log('Six new SFX decoded and playable',effects)
  assert.ok(await page.evaluate(()=>['chant','warning','freeze','pursuit','attack8c','hit6','execute7','stunShared'].every(k=>window.bank.has(k))&&
    ['battleDash','skyLand','one3','groundBolt1'].every(k=>!window.bank.has(k))))
  const result=await page.evaluate(()=>{
    const bank=window.bank
    const steps=[]
    for(const [x,z] of [[0,13],[-10,-21],[-28,2]]){
      const group=[]
      for(let i=0;i<18;i++){
        const before=bank.stats().plays
        bank.footstep({x,z},0)
        const after=bank.stats().plays
        group.push(Object.keys(after).find(k=>after[k]!==before[k]))
      }
      steps.push(group)
    }
    bank.chase(true);bank.chase(true);bank.chase(false)
    return {steps,count:bank.stats().plays.pursuit}
  })
  assert.equal(result.count,1)
  result.steps.forEach((group,i)=>{
    assert.ok(group.every((key,j)=>key!==group[j-1]&&[/^(hard|walk)/,/^wood/,/^soft/][i].test(key)))
  })
  await page.evaluate(()=>window.bank.edit());await page.keyboard.press('Shift+F3')
  const panel=page.locator('.mix-panel')
  await panel.locator('summary').click()
  await panel.getByText('祈祷轮唱').click()
  await panel.locator('input[name=feet]').fill('-2')
  await page.locator('#audio-edit').evaluate(el=>el.scrollTop=0)
  await page.screenshot({path:'dist/mix-panel.png'})
  await page.evaluate(()=>{
    // Capture the same exported Blob even on machines which disable browser downloads.
    const click=HTMLAnchorElement.prototype.click
    HTMLAnchorElement.prototype.click=function(){
      if(!this.download)return click.call(this)
      window.exported=fetch(this.href).then(res=>res.json())
      HTMLAnchorElement.prototype.click=click
    }
  })
  await panel.getByText('导出配置').click()
  assert.equal((await page.evaluate(()=>window.exported)).offsetDB.ghost.feet,-2)
  await panel.getByText('停止试听').click()
  await panel.getByText('脚步与攻防').click()
  await panel.getByText('停止试听').click()
  await panel.locator('input[name=impact]').fill('-5')
  await panel.getByText('幸存者视角').click()
  assert.equal(await panel.locator('input[name=impact]').inputValue(),'0')
  await panel.locator('input[name=victim]').fill('3')
  await panel.getByText('鬼视角').click()
  assert.equal(await panel.locator('input[name=victim]').inputValue(),'-3')
  assert.equal(await panel.locator('input[name=impact]').inputValue(),'-5')
  const demo=await page.evaluate(async()=>{
    const {chorus}=window.testAPI
    const c=new OfflineAudioContext(2,24000*12,24000)
    const clip=await c.decodeAudioData(await (await fetch('/audio/chant.mp3')).arrayBuffer())
    const g=c.createGain();g.connect(c.destination)
    g.gain.setValueAtTime(1,11);g.gain.linearRampToValueAtTime(0,12)
    const proto=AudioBufferSourceNode.prototype,orig=proto.start,events=[]
    proto.start=function(...args){if(this.context===c)events.push(args);return orig.apply(this,args)}
    const v=chorus(c,g,clip,true,8)
    v.update(.85,0);v.schedule(11.8)
    proto.start=orig
    const buf=await c.startRendering()
    const raw=new Int16Array(buf.length*2)
    let peak=0
    for(let i=0;i<2;i++)buf.getChannelData(i).forEach((x,j)=>{peak=Math.max(peak,Math.abs(x));raw[j*2+i]=Math.round(32767*x)})
    const bytes=new Uint8Array(raw.buffer)
    let bin=''
    for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192))
    return {data:btoa(bin),peak,events:events.sort((a,b)=>a[0]-b[0])}
  })
  assert.ok(demo.peak>.05&&demo.peak<1)
  assert.deepEqual(demo.events.slice(0,3).map(x=>x[0]),[0,.62,1.36])
  assert.equal(new Set(demo.events.slice(0,3).map(x=>x[1])).size,3)
  assert.ok(demo.events.length>6&&demo.events.length<22)
  writeFileSync('dist/chant.pcm',Buffer.from(demo.data,'base64'))
  console.log('3-part chant, 12 s',demo.events.length,'phrases, peak',demo.peak)
  const file=page.locator('[data-track="chant"]')
  await page.locator('#banks button').last().click()
  await file.locator('input').setInputFiles('audio/soft1.wav')
  await file.getByText('soft1.wav').waitFor()
  assert.deepEqual(await page.evaluate(()=>window.bank.stats().custom),[])
  await page.evaluate(()=>{
    const click=HTMLAnchorElement.prototype.click
    HTMLAnchorElement.prototype.click=function(){
      window.backup=fetch(this.href).then(res=>res.json())
      HTMLAnchorElement.prototype.click=click
    }
  })
  await page.click('#export-bank')
  const backup=await page.evaluate(()=>window.backup)
  assert.equal(backup.clips[0].id,'chant')
  assert.deepEqual(Buffer.from(backup.clips[0].data,'base64'),readFileSync('audio/soft1.wav'))
  await file.getByText('还原').click()
  const chooser=page.waitForEvent('filechooser')
  await page.click('#import-bank')
  await (await chooser).setFiles({name:'bank.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))})
  await file.getByText('soft1.wav').waitFor()
  await page.click('#apply-bank')
  await page.getByText('已应用为本机默认音频').waitFor()
  assert.deepEqual(await page.evaluate(()=>window.bank.stats().custom),['chant'])
  const baseline=await page.evaluate(()=>window.bank.stats().plays)
  const counts=await page.evaluate(()=>{
    const bank=window.bank
    for(const hero of [0,1,2])for(const v of ['pain','down'])bank.voice(hero,v)
    for(const v of ['attack','attack','search','idle','idle']){bank.stopIdle();bank.voice(6,v)}
    for(const id of ['calibrate','checkDone','perfectCheck','miss','repair','blunt','impact','whip1','crack','frogCry'])bank.play(id)
    return bank.stats().plays
  })
  for(const key of ['pain0','pain1','pain2','down0','down1','down2','attack6','attack6b','search6','calibrate','checkDone','perfectCheck','miss','repair','blunt','impact','whip1','crack','frogCry'])assert.equal(counts[key]-(baseline[key]??0),1,key)
  assert.equal(Object.keys(counts).filter(key=>key.startsWith('idle6')).length,2)
  const test=await page.evaluate(async()=>{
    const {combat,voiceLevel}=window.testAPI
    const {stepInterval}=window.testAPI
    const b=window.bank,hist=[]
    for(let hero=3;hero<=8;hero++){
      const who={hero,ghost:true,searchTime:0,pack:-1,recover:0,progress:0}
      const play=(old,g)=>combat(b,{...who,...old},{...who,...g},0,1,1,true)
      const before=b.stats().plays
      let old={}
      for(let j=0;j<40;j++){
        const next={channel:'破坏房门',progress:j/40}
        play(old,next);old=next
      }
      const after=b.stats().plays
      const count=k=>(after[k]||0)-(before[k]||0)
      hist.push([count('thud'),count('crack'),count('impact'),count('blunt')+count('slash')+count('whip1')])
      for(const found of [false,true]){
        old={}
        for(let j=57;j>=0;j--){
          const next={found,searchTime:j/20}
          play(old,next);old=next
        }
      }
      for(const hit of [false,true]){
        old={}
        for(let j=0;j<=(hit?80:40);j++){
          const struck=hit&&j>=12
          const next={hit:struck,recover:(struck?4:2)-j/20}
          play(old,next);old=next
        }
      }
    }
    const smashes=[null,'smashXu','smashXub'].map(clip=>{
      const events=[]
      const bank={has:id=>id===clip,stopIdle(){},play:id=>events.push(id),voice:(_,event)=>events.push(event)}
      let old={hero:6,pack:-1}
      for(let n=0;n<40;n++){
        const g={...old,channel:'破坏设备',progress:n/40}
        combat(bank,old,g,0,1,1,false);old=g
      }
      return events
    })
    const g={ghost:true,hero:7}
    return {smashes,hist,plays:b.stats().plays,steps:[{}, {run:true},{crouch:true},{recover:1.9},{recover:3,hit:true,run:true}].map(a=>stepInterval({...g,...a})),
      gain:[voiceLevel(g,3,false),voiceLevel({...g,crouch:true},2,false),voiceLevel({...g,still:10},2,false)]}
  })
  assert.deepEqual(test.smashes,[['thud','thud','slash','attack','thud'],...Array(2).fill(['smash','thud','thud','thud'])])
  assert.deepEqual(test.steps,[.37,.31,.72,.37,.72])
  assert.deepEqual(test.gain,[.5,0,0])
  for(const h of test.hist)assert.deepEqual(h,[3,0,0,3])
  for(const [id,n] of Object.entries({close6:2,search6:2,leave:12,longBlunt:4,longSword:1,whip2:1}))assert.equal(test.plays[id]-(counts[id]||0),n,id)
  const loops=await page.evaluate(()=>{
    const proto=AudioBufferSourceNode.prototype,oldStart=proto.start,oldStop=proto.stop
    let start=0,stop=0,phrases=0,cut=0
    proto.start=function(...a){if(this.loop)start++;else phrases++;return oldStart.apply(this,a)}
    proto.stop=function(...a){if(this.loop)stop++;else cut++;return oldStop.apply(this,a)}
    window.bank.prayer(-1,.5,0);window.bank.prayer(-1,0,0)
    window.bank.prayer(1,.5,.9);window.bank.prayer(1,.8,-.5);window.bank.prayer(1,0,0)
    return {start,stop,phrases,cut}
  })
  assert.deepEqual(loops,{start:1,stop:1,phrases:1,cut:1})
  const saved=await page.evaluate(async()=>{
    const req=indexedDB.open((await indexedDB.databases())[0].name)
    return new Promise(ok=>{req.onsuccess=()=>{
      const get=req.result.transaction('clips').objectStore('clips').get('multiplayerMix')
      get.onsuccess=()=>ok(get.result)
    }})
  })
  assert.equal(saved.ghost.feet,-2)
  assert.equal(saved.ghost.impact,-5)
  assert.equal(saved.survivor.victim,3)
  assert.equal(saved.survivor.feet,0)
  const checks=await page.evaluate(async()=>{
    const {combat,channelGain,profiles,readMix,group}=window.testAPI
    const bank=window.bank,old=bank.stats().plays
    const count=id=>(bank.stats().plays[id]??0)-(old[id]??0)
    bank.stopIdle()
    const ghost={hero:4,ghost:true,recover:0,bites:0,active:5,searchTime:0}
    const act=(a,b)=>combat(bank,a,b,0,1,1,true)
    act(ghost,{...ghost,recover:2})
    act({...ghost,recover:2},{...ghost,recover:1.5})
    act({...ghost,recover:1.5},{...ghost,active:0,bites:1})
    const bite=[count('hit4')+count('hit4b'),count('attack4'),count('attackShared'),count('blunt')]
    const z={...ghost,hero:5,active:0}
    bank.stopIdle()
    act({...z,mutter:0},{...z,mutter:1})
    act(z,{...z,searchTime:2.85})
    const early=count('search5')
    act({...z,searchTime:1.56},{...z,searchTime:1.48})
    const beforeJump=count('jump5')
    act({...z,warpLeft:.05,cool:0},{...z,warpLeft:0,cool:10})
    const zhou=[count('idle5a'),early,count('search5'),beforeJump,count('jump5')]
    const zhouLengths=['idle5a','search5','jump5'].map(id=>bank.duration(id))
    const normal=Math.random
    let pan,first,queued
    try{
      Math.random=()=>.99
      bank.stopIdle()
      bank.voice(8,'windup')
      bank.voice(8,'release')
      bank.stopIdle();bank.voice(8,'windup')
      pan=count('attack8b')
      bank.stopIdle()
      Math.random=()=>0
      // Play a known long line so the hit must wait for the source to end.
      bank.play('attack4')
      first=count('attack4')
      bank.voice(4,'hit')
      queued=count('hit4')+count('hit4b')
    }finally{Math.random=normal}
    await new Promise(ok=>setTimeout(ok,bank.duration('attack4')*1000+350))
    const levels=profiles(),legacy=readMix({feet:-3})
    return {bite,pan,first,queued,done:count('hit4')+count('hit4b'),zhou,zhouLengths,
      channels:['impact','thud','crack','pain1','down0','hit5b'].map(group),
      opposite:['ghost','survivor'].map(side=>channelGain(levels,side,'voice')>channelGain(levels,side,'victim')),
      legacy:[legacy.ghost.feet,legacy.survivor.feet]}
  })
  assert.equal(checks.pan,1)
  assert.deepEqual(checks.bite,[1,0,0,0])
  assert.deepEqual(checks.zhou,[1,1,1,0,1])
  checks.zhouLengths.forEach((n,i)=>assert.ok(Math.abs(n-[10.71,2.8,1.23][i])<.01))
  console.log('Zhou idle, immediate search without retrigger, and independent gift jump OK',checks.zhouLengths)
  assert.deepEqual([checks.first,checks.queued,checks.done],[1,1,2])
  assert.deepEqual(checks.opposite,[true,false])
  assert.deepEqual(checks.legacy,[-3,-3])
  assert.deepEqual(checks.channels,['impact','impact','impact','victim','victim','voice'])
  const panLines=await page.evaluate(()=>{
    const {combat,group}=window.testAPI,b=window.bank
    const base={hero:8,ghost:true,pack:-1,searchTime:0,recover:0,progress:0}
    const act=(from,to,players=[])=>combat(b,{...base,...from},{...base,...to},0,1,1,true,players)
    const changed=fn=>{
      const before=b.stats().plays
      fn()
      return Object.entries(b.stats().plays).filter(([id,n])=>n>(before[id]||0)).map(([id])=>id)
    }
    const packed=()=>changed(()=>act({pack:3,progress:.99},{},[{id:3,life:'bag'}]))
    const breach=()=>changed(()=>act({},{channel:'破坏房门',progress:.01}))
    const ids=['hit8c','breach8','breach8b','packed8b']
    b.stopIdle()
    const hits=[1,2,3].map(take=>changed(()=>b.voice(8,'hit',0,1,take)))
    return {cancel:changed(()=>act({pack:3},{})),packed:[packed(),packed()],breach:[breach(),breach()],hits,
      voice:ids.map(group),durations:['attack8b','search7','tie','down2'].map(id=>b.duration(id)),
      atonement:b.has('penanceStart')}
  })
  const events=await page.evaluate(()=>{
    const {combat,group}=window.testAPI,b=window.bank
    const ids='stunShared stun6 stun7 stun7b stun7c stun7d stun8 execute6 execute7 execute8 hit6 hit6b hit6c breach6 breach6b device6 device6b intro8 attack8c breach8c'.split(' ')
    const lines=[]
    for(let hero=3;hero<=8;hero++){
      b.stopIdle()
      const start={hero,pack:-1,stuck:0,action:'',progress:0}
      let prev=start
      const step=next=>{
        const plays=b.stats().plays
        combat(b,prev,next,0,1,1,true)
        prev=next
        return Object.keys(b.stats().plays).filter(k=>b.stats().plays[k]>(plays[k]||0))
      }
      const move=progress=>step({...start,pack:2,action:'处决',progress})
      lines.push([move(.01),move(.64),move(.706),move(.98),step({...start,stuck:5}),step({...start,stuck:4})])
    }
    return {missing:ids.filter(id=>!b.has(id)||group(id)!=='voice'||!b.duration(id)),lines}
  })
  assert.deepEqual(events.missing,[])
  events.lines.forEach(([start,swing,impact,end,stun,tail],i)=>{
    const hero=i+3
    assert.deepEqual(start,hero<6?[]:['execute'+hero])
    assert.ok(swing.includes(hero===6?'slash':hero===7?'whip1':'blunt'))
    assert.equal(swing.filter(k=>k.startsWith('hit')).length,hero<6?1:0)
    assert.equal(swing.length,hero<6?2:1)
    assert.deepEqual(impact,[hero===6?'impact':hero===7?'crack':'thud'])
    assert.deepEqual(end,[])
    assert.equal(stun.length,1)
    assert.ok(stun[0].startsWith(hero<6?'stunShared':'stun'+hero))
    assert.deepEqual(tail,[])
  })
  console.log('20 new clips, execution fallback, swing, impact and stun voices OK')
  assert.deepEqual(panLines.cancel,[])
  assert.deepEqual(panLines.packed.flat().sort(),['packed8','packed8b'])
  const doorLines=panLines.breach.flat()
  assert.equal(new Set(doorLines).size,2)
  assert.ok(doorLines.every(id=>['breach8','breach8b','breach8c'].includes(id)))
  assert.ok(panLines.hits.flat().includes('hit8c'))
  assert.deepEqual(panLines.voice,Array(4).fill('voice'))
  panLines.durations.forEach((n,i)=>assert.ok(Math.abs(n-[1.133,1.878,.47,1.91][i])<.01))
  assert.ok(panLines.atonement)
  console.log('Pan hit / breach / completed pack rotation, cancellation, voice routing and clip lengths OK')
  assert.deepEqual(errors,[])
  console.log('Three floor families, no immediate repeats, chase loop and combat, cadence, directional prayer, preview and export OK')
}finally{await browser.close()}
