import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false},logLevel:'error'})
try{
  const {member,initial,tick,idle,prepare}=await vite.ssrLoadModule('/src/lan-rules.ts')
  const {danger}=await vite.ssrLoadModule('/src/lan-powers.ts')
  const {hall,shrines,tree,lever,presses,cutters,thresholds,docks,sleds,free,clear,gap}=await vite.ssrLoadModule('/src/lan-map.ts')
  const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)
  const arena =hall.find(a=>[1,2,3].every(i=>free(a.x,a.z-i,false,true)&&clear(a,{x:a.x,z:a.z-i})))
  assert.ok(arena)
  const at=(p,b,d=0)=>Object.assign(p,{x:b.x,z:b.z-d})
  function room(h,role=1){
    const s=initial(),g=member(1,'鬼',true),p=member(2,'幸存者',false),q=member(3,'伙伴',false)
    g.hero=h;p.hero=role;q.hero=2;s.players=[g,p,q];prepare(s);s.phase='play'
    at(g,arena);at(p,arena,1.2);at(q,hall.at(-1));s.loot=[]
    const a=idle(),b=idle(),c=idle(),inputs=new Map([[1,a],[2,b],[3,c]])
    const run=n=>{for(let i=0;i<n;i++)tick(s,inputs)}
    return {s,g,p,q,a,b,c,run}
  }
  {
    const {g,s,a,run}=room(6)
    s.time=13;run(2);assert.equal(g.mutter,0)
    a.f=1;run(1)
    const first=g.mutter
    assert.ok(first>0&&first<=3&&g.nextLine-s.time>=16&&g.nextLine-s.time<=31)
    g.nextLine=s.time;run(1);assert.notEqual(g.mutter,first)
    console.log('Walking voice selection, delay and no consecutive repeat OK')
  }
  {
    const {s,p,g,q,a,b,run}=room(3,2)
    p.hp=1;b.med=true;run(80);assert.ok(p.heal>0)
    b.f=1;run(1);assert.equal(p.heal,0);assert.equal(p.med,1)
    b.f=0;b.med=true;run(119);assert.equal(p.hp,1);run(1);assert.equal(p.hp,2)
    at(p,arena,1.2);at(g,arena);at(q,hall.at(-1))
    p.hp=1;p.med=1;p.tool=7;p.has=3
    for(let n=0;n<80;n++){
      a.swing=true;run(19);assert.equal(p.life,'down')
      assert.equal(s.loot.length,4)
      b.med=true;run(160);assert.equal(p.life,'free')
      for(let i=0;i<3;i++){b.tap=true;run(1)}
      assert.equal(p.has,3);assert.equal(p.tool,7)
      p.med=1
    }
    s.loot=[];prepare(s);assert.equal(s.loot.filter(a=>a.kind>=5).length,10)
    console.log('Medical cancel/restart, 80 drop and recover cycles, conserved tool time, 10 supplies OK')
  }
  {
    const {s,p,b,run}=room(3)
    at(p,tree,-tree.d/2-.6);s.installed=3;p.hp=p.med=1
    b.med=b.tap=b.use=true;run(1);assert.ok(p.heal&&!p.working)
    b.use=false;run(119);close(s.tree,0);assert.equal(p.hp,2)
    b.tap=true;run(40);close(s.tree,1.25)
    b.r=1;run(1);close(s.tree,1.25);assert.ok(!p.working)
    console.log('E + 2 starts only healing, tap work latches, motion cancels')
  }
  {
    const {s,g,p,q,a,b,run}=room(3)
    assert.equal(s.doors.filter(v=>v===0).length,6)
    const i=thresholds.findIndex(t=>t.d<t.w&&free(t.x,t.z+1,false,false)&&free(t.x,t.z-1,false,false))
    assert.ok(i>=0);s.doors[i]=0
    const t=thresholds[i];at(p,t,-1);at(g,t,1);a.yaw=Math.PI
    b.tap=true;run(1);assert.equal(s.doors[i],1);assert.ok(!clear(p,g))
    a.tap=b.tap=true;run(1);assert.equal(g.channel,'破坏房门');assert.equal(s.doors[i],1)
    run(30);assert.equal(s.doors[i],2);run(32);assert.equal(s.doors[i],3);run(57)
    assert.equal(s.doors[i],4);assert.ok(clear(p,g));assert.equal(g.channel,'')
    at(p,docks[0]);b.tap=true;run(1);close(s.cableCD,20)
    run(200);close(s.cableCD,15);b.tap=true;run(1);assert.equal(p.ride,0)
    s.launched=true;s.print=[10,10];s.cut=[18,18];at(p,sleds[1],-sleds[1].d/2-.5);b.tap=true;run(1)
    assert.equal(p.life,'aboard');assert.equal(p.seat,1)
    for(const a of [p,q]){a.life='bag';a.ttl=25}
    run(1);assert.equal(s.phase,'end');assert.equal(s.win,false)
    console.log('Door priority, damage, cable cooldown, second sled and all bagged OK')
  }
  {
    const {g,p,a,b,run}=room(3)
    b.f=-1;run(20);assert.ok(gap(g,p)>=.62&&gap(g,p)<.67);b.f=0
    at(p,g,4);a.swing=true;run(39);at(p,g,1);run(45);assert.equal(p.hp,2)
    a.swing=true;run(18);assert.equal(p.hp,2);run(1);assert.equal(p.hp,1)
    console.log('Cylinder separation and live attack window OK')
  }
  {
    const {s,g,a,run}=room(6)
    at(g,cutters[0],-cutters[0].d/2-.55);s.cut=[.025,0];s.cutAt=[0];a.skill=true
    run(1);assert.equal(g.channel,'破坏设备');run(119);close(s.cut[0],0)
    console.log('Xu can sabotage first tick of partially cut ticket')
  }
  for(const hero of [3,4,5,6,7,8]){
    for(const runKey of [false,true])for(const duck of [false,true]){
      const {g,a,run}=room(hero)
      a.f=1;a.c=duck;a.run=runKey;run(1)
      close(gap(g,arena),(duck?3.85:5.65)*(hero===8?1.15:1)/40)
      assert.equal(g.run,false)
    }
  }
  console.log('Ghost movement independent of shift with slower crouch OK')
  {
    const {s,p,b,run}=room(3)
    at(p,tree,-tree.d/2-.6);s.installed=3;b.tap=true;run(40);close(s.tree,1.25)
    p.tool=20;run(40);close(s.tree,2.8125);close(p.tool,19)
    console.log('Bull work and tool stacking OK')
  }
  {
    const {p,a,b,run}=room(3,0)
    a.swing=true;run(19);close(p.boost,6);run(142);a.swing=true;run(19);close(p.grace,10)
    b.f=1;run(399);assert.equal(p.life,'free');run(1);assert.equal(p.life,'down')
    p.med=1;b.med=true;run(120);assert.equal(p.life,'down')
    console.log('Sigma 10s delay and no self-revival OK')
  }
  {
    const {q,p,b,c,run}=room(3)
    assert.equal(q.med,1)
    Object.assign(q,{hp:0,life:'down'});c.med=true;run(119);assert.equal(q.hp,0)
    run(1);assert.equal(q.hp,1);assert.equal(q.med,0);assert.equal(q.life,'free')
    at(p,q,-1);p.med=1;b.med=true;run(10);at(p,hall[0]);run(120);assert.equal(p.med,1)
    at(p,q,-1);b.med=true;run(120);assert.equal(q.hp,2);assert.equal(p.med,0)
    q.hp=1;q.med=1;c.med=true;run(120);assert.equal(q.hp,2)
    console.log('Frog starter kit, self-revival, ally healing and interruptions OK')
  }
  {
    const {g,a,run}=room(3)
    a.skill=true;a.run=true;a.f=1;run(1);close(gap(g,arena),5.65*1.5/40)
    a.f=0;a.swing=true;run(1);run(80);assert.ok(g.recover>0);run(27);assert.equal(g.recover,0)
    run(372);close(g.cool,50);run(2000);close(g.cool,0)
    console.log('Jane speed, accelerated hit recovery, 12s frenzy and 50s cooldown OK')
  }
  {
    const {g,p,a,b,run,s}=room(4)
    a.skill=true;a.f=1;run(1);close(gap(g,arena),5.65*2.5/40);assert.ok(s.neck.length)
    a.f=0;a.swing=true;run(19);close(gap(g,arena),0);close(p.stuck,5);assert.equal(g.bites,1);assert.equal(g.recover,0);close(g.cool,45)
    b.f=1;const pos={...p};run(199);close(gap(p,pos),0);run(1);assert.ok(p.moving)
    run(1600);a.skill=true;run(1001);close(g.cool,45);close(g.active,0)
    console.log('Qing reach, hit return, immobilization and timeout OK')
  }
  {
    const {s,g,a,run}=room(5)
    a.skill=true;run(73);assert.equal(s.gifts[0],null);run(100);assert.ok(s.gifts[0]);assert.equal(g.alarm,1)
    a.hold=false;run(1);at(g,hall.at(-1));a.skill=true;run(120);assert.ok(s.gifts[1])
    a.hold=false;a.warpKey=1;run(32);a.warpKey=0;run(1);close(g.warpLeft,0)
    a.warpKey=1;run(79);assert.ok(gap(g,arena)>1)
    run(1);close(gap(g,s.gifts[0]),0);close(g.cool,8)
    a.warpKey=0;run(320);close(gap(g,s.gifts[0]),0);a.warpKey=2;run(80);close(gap(g,s.gifts[1]),0)
    a.skill=true;run(120);assert.equal(s.gifts[1],null)
    console.log('Zhou tap, alarm, both teleports, wind-up, cooldown and reclaim OK')
  }
  {
    const {g,p,a,s,run}=room(6)
    at(p,g,2.8);a.swing=true;run(19);assert.equal(p.hp,1);run(160)
    at(g,tree,-tree.d/2-.6);s.tree=32;a.skill=true;run(119);close(s.tree,32);run(1);close(s.tree,17);close(g.cool,30)
    a.hold=false;run(1200);a.skill=true;s.tree=40;run(120);close(s.tree,40);close(g.cool,0)
    at(g,lever,-lever.d/2-.6);s.wire=7;a.skill=true;run(120);close(s.wire,0)
    a.hold=false;run(1200);a.skill=true;at(g,presses[1],-presses[1].d/2-.6)
    s.print=[10,7];s.pressAt=[1,1];run(120);assert.deepEqual(s.print,[10,0])
    console.log('Xu reach, rollback and completed machine/ticket protection OK')
  }
  {
    const {g,p,a,run}=room(7)
    run(400);close(g.still,10);at(p,g,9);close(danger(p,g),0)
    at(p,g,4);close(danger(p,g),.5);a.c=true;run(1);close(danger(p,g),0);at(p,g,2);close(danger(p,g),.5)
    a.f=1;run(1);close(g.still,0);close(g.reveal,3);a.f=0;run(60);close(g.reveal,1.5);run(60);close(g.reveal,0);at(p,g,4);g.hero=5;close(danger(p,g),1-gap(p,g)/16)
    console.log('Wang fade, movement reveal and 4m crouched warning OK')
  }
  {
    const {g,p,a,b,run,s}=room(8)
    a.f=1;run(1);close(gap(g,arena),5.65*1.15/40);a.f=0
    assert.equal(shrines.length,6)
    for(const shrine of shrines)assert.ok(free(shrine.x,shrine.z,false,true,1.8))
    at(p,shrines[0]);p.tool=20;p.faith=90;b.tap=true;run(40);close(p.faith,94)
    b.f=1;run(1);b.f=0;run(94*40-1);close(p.penance,60)
    at(p,tree,-tree.d/2-.6);s.installed=3;b.use=true;run(40);close(s.tree,0);close(p.penance,59)
    at(p,shrines[0]);b.tap=true;run(599);close(p.penance,59);run(1);close(p.penance,0);close(p.faith,45);close(p.tool,20)
    b.f=1;run(1);b.f=0;run(180*40);assert.equal(p.life,'down')
    console.log('Pan speed, faith gain, timed atonement, work block and failure OK')
  }
}finally{await vite.close()}
