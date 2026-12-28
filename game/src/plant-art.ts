import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {suites,fixtures,openings,bays,bayGaps} from './plant'
import {clues} from './search-spots'
import {frog} from './champions'
const iron=0x384140,coal=0x1c2323,enamel=0xd8d3ba,oak=0x805234,brass=0xc3934e,
  berry=0xa02822,pine=0x245348,steel=0x758080,glass=0x456265,ink=0x111618
const pi=Math.PI
const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(.5,.5,1,10),ball=new T.SphereGeometry(.5,10,7)

export function plantInteriors(scene:T.Scene){
  // Static furniture shares one coloured mesh per suite, with small separate
  // light sources and articulated folk figures.
  const glow=new T.MeshBasicMaterial({color:0xffe3af})
  const spaces=[...suites,...bays]
  // Group moved props with the nearest room for distance culling, even out in a hall.
  const owner=fixtures.map(([,x,z])=>{
    const gap=spaces.map(r=>Math.hypot(Math.max(r.l-x,0,x-r.r),Math.max(r.t-z,0,z-r.b)))
    return gap.indexOf(Math.min(...gap))
  })
  const rooms=spaces.map((r,i)=>{
    const x=(r.l+r.r)/2,z=(r.t+r.b)/2,w=r.r-r.l,d=r.b-r.t
    const root=new T.Group(),batch:T.BufferGeometry[]=[]
    scene.add(root)
    const cold=[2,3,6,7,10,11,15,17].includes(i)
    let frame=new T.Matrix4()
    const place=(a:number,b:number,q=0)=>{frame.makeRotationY(q*pi/2).setPosition(a,0,b)}
    const mat=new T.Matrix4(),color=new T.Color()
    function part(a:number,y:number,b:number,W:number,H:number,D:number,c:number,g:T.BufferGeometry=cube,rz=0,rx=0){
      mat.makeRotationFromEuler(new T.Euler(rx,0,rz)).scale(new T.Vector3(W,H,D)).setPosition(a,y,b).premultiply(frame)
      const geo=g.clone().applyMatrix4(mat),rgb=new Float32Array(geo.attributes.position.count*3)
      color.setHex(c)
      for(let k=0;k<rgb.length;k+=3)color.toArray(rgb,k)
      geo.setAttribute('color',new T.BufferAttribute(rgb,3));batch.push(geo)
    }
    const tube=(a:number,y:number,b:number,W:number,H:number,c:number,rz=0,rx=0)=>part(a,y,b,W,H,W,c,cylinder,rz,rx)
    place(x,z)
    // Restrooms and the canteen have tiled flooring. Workshop floors have
    // expansion joints and painted boundary lines.
    const bay=i>=suites.length
    const tile=[4,5,6,7].includes(i),floor=tile?0x8c9588:cold?0x59615f:0x715f50
    if(!bay){
    part(0,-.04,0,w,.1,d,floor)
    const repeat=tile?.6:1.92
    for(let a=-w/2;a<w/2;a+=repeat)part(a,.012,0,.018,.004,d,iron)
    for(let a=-d/2;a<d/2;a+=repeat)part(0,.012,a,w,.004,.016,iron)
    part(0,3.36,0,w,.18,d,cold?0x52625e:0x544945)
    for(let a=-w/2+.6;a<w/2;a+=1.25)part(a,3.24,0,.057,.078,d,iron)
    for(const s of [-1,1])tube(0,3.08,s*.11-d*.33,.083,w,s===1?iron:0x723726,pi/2)
    part(0,3.14,0,1.89,.18,.49,iron)
    }
    const light=new T.Mesh(cube,glow);light.scale.set(1.67,.065,.32);light.position.set(x,3.034,z);if(!bay)root.add(light)
    if(bay)for(const [j,[a,b,v,width]] of bayGaps.entries()){
      if(i-suites.length!==[0,0,1,1,3,2,2,4,4][j])continue
      place(a,b,v?1:0)
      part(0,4.93,0,width,3.34,.28,0x635c51)
      part(0,3.25,0,width,.16,.39,iron)
      for(const s of [-1,1]){
        part(s*(width/2-.045),1.61,0,.098,3.22,.34,iron)
        for(let j=0;j<7;j++)part(s*(width/2-.045),.15+j*.21,0,.109,.1,.355,brass)
      }
    }
    if(!bay)for(const [a,b,vertical,width] of openings){
      if(a<r.l||a>r.r||b<r.t||b>r.b||(vertical?a!==r.r:b!==r.b))continue
      place(a,b,vertical?1:0)
      part(0,2.82,0,width,.97,.28,0x756858)
      part(0,2.32,0,width,.08,.35,iron)
      for(const s of [-1,1])part(s*(width/2-.035),1.16,0,.072,2.32,.344,iron)
      part(0,.019,0,width,.018,.32,brass)
    }
    // Sagging strings and paper stars hang below the service pipes.
    // Wider rooms get two swags, with the last few lamps burnt out.
    const cone=new T.ConeGeometry(.5,1,9)
    const bulbs:T.BufferGeometry[]=[]
    function bulb(a:number,y:number,b:number,size:number){
      bulbs.push(ball.clone().scale(size,size*1.36,size).translate(a,y,b).applyMatrix4(frame))
    }
    if(!bay){
      const across=w>=d
      const span=(across?w:d)-.65, n=Math.ceil(span/.36),swags=span>7?2:1
      place(x,z,across?0:1)
      const sag=(k:number)=>3.17-.42*Math.abs(Math.sin(Math.PI*k*swags/n))
      const offset=(i%2?1:-1)*(across?d:w)*.265
      for(let j=0;j<n;j++){
        const a=span*(j/n-.5),h=sag(j),dy=sag(j+1)-h
        part(a+span/n/2,h+dy*.5,offset,Math.hypot(span/n,dy)+.02,.027,.027,coal,cube,Math.atan2(dy,span/n))
        tube(a,h-.038,offset,.048,.087,iron)
        if((j+i)%5===0)bulb(a,h-.119,offset,.084)
        else part(a,h-.119,offset,.093,.136,.093,[berry,brass,pine,0x9d1811][(i+j)%4],ball)
      }
      if([1,4,8,12,14,18,20].includes(i)){
        const a=-span*.28
        tube(a,2.97,offset,.012,.57,iron)
        for(let j=0;j<8;j++){
          const rad=Math.PI*j/4
          part(a-.177*Math.sin(rad),2.634+.177*Math.cos(rad),offset,.183,.426,.094,j%2?berry:0xeab668,cone,rad)
        }
        bulb(a,2.634,offset,.11)
      }
      if([0,2,3,7,9,11,13,16,19,20].includes(i)){
        // A trail of little clogs ends abruptly in a sweep of dark red.
        place(x,z,i===20?0:i%4)
        for(let j=-3;j<4;j++){
          const k=j%2===0?1:-1
          const a=.135*k+.12*Math.sin(j*.84),b=.37*j
          part(a,.02,b,.118,.009,.216,0x531d14,ball)
          part(a,.02,b+.139,.09,.009,.059,0x3c1913)
          if(j===-3)part(a,.019,b,.39,.01,.68,0x491811,ball)
        }
        for(let j=0;j<13;j++)part(Math.sin(j*6.72)*.41,.02,-1+j*.043,.041+j%3*.017,.006,.039,0x54170d,ball)
        part(.36,.105,-.92,.358,.42,.344,berry,cone,-1.18)
        part(.562,.191,-.92,.095,.094,.093,enamel,ball)
      }
      if(bulbs.length)root.add(new T.Mesh(mergeGeometries(bulbs),glow))
    }
    // Red mail sack split at the seam, with its cord trailing toward the exit.
    if(i===20){
      place(-12.12,20.7)
      part(0,.065,0,1.04,.145,1.88,0x831f1b,ball)
      part(0,.118,-.04,.704,.06,1.39,0x2a1210,ball)
      for(const s of [-1,1]){
        part(s*.374,.146,.021,.205,.149,1.47,s===1?0xae3123:0x851f19,ball)
        part(s*.38,.201,-.441,.193,.048,.096,brass)
      }
      part(0,.124,.724,.943,.162,.254,berry,ball)
      part(.42,.238,-.26,.238,.013,.34,enamel,cube,0,.145)
      for(let k=0;k<18;k++){
        const rad=k*.322
        part(.64+.254*Math.cos(rad),.044,-.63+.264*Math.sin(rad),.11,.045,.066,brass,ball)
      }
      for(let k=0;k<11;k++)part(.75+k*.071,.035,-.84-.041*k+.066*Math.sin(k*.81),.137,.039,.071,brass,ball)
    }
    function bowl(a:number,y:number,b:number){
      part(a,y+.071,b,.316,.167,.316,berry,new T.CylinderGeometry(.5,.29,1,12))
      tube(a,y+.155,b,.298,.016,0xffe6af)
      for(let j=0;j<20;j++)part(a+.094*Math.sin(j),y+.165,b+.09*Math.cos(j*1.78),.065,.024+j%3*.008,.052,[0x636841,0x838054,0x641719,0xddd0a2][j%4],ball)
      tube(a+.12,y+.213,b,.022,.27,oak,-1)
    }
    function mug(a:number,y:number,b:number,c:number){
      tube(a,y+.065,b,.125,.13,c);tube(a,y+.132,b,.102,.006,coal)
      part(a+.071,y+.068,b,.052,.065,.023,c)
    }
    function worktop(W:number,D:number,y=.87){
      part(0,y,0,W,.084,D,oak)
      for(const s of [-1,1])for(const t of [-1,1])part(s*(W/2-.09),y/2,t*(D/2-.09),.074,y,.074,iron)
    }
    const rust=0x783d22,stain=0x551513
    const loop=new T.TorusGeometry(.42,.08,5,10)
    function stroke(x:number,y:number,u:number,v:number,z:number,c:number,width=.02){
      part((x+u)/2,(y+v)/2,z,Math.hypot(x-u,y-v),width,width,c,cube,Math.atan2(v-y,u-x))
    }
    // Tapering, crooked ribs lashed together above head height.
    if(i===2){
      place(-27.6,9.39)
      type Tip=[number,number,number]
      function twig([a,h,b]:Tip,[u,k,v]:Tip,size:number,c:number){
        const dx=u-a,dy=k-h,dz=v-b
        tube((a+u)/2,(h+k)/2,(b+v)/2,size,Math.hypot(dx,dy,dz)+.02,c,
          -Math.atan2(dx,Math.hypot(dy,dz)),Math.atan2(dz,dy))
      }
      const foot=1.99
      const point=(j:number,t:number):Tip=>{
        const a=j*2*pi/3+i*.56+.16*Math.sin(t*7),radius=t*.42
        return [radius*Math.sin(a)+.04*(1-t),3.01-(3.01-foot)*t,radius*Math.cos(a)]
      }
      twig([0,3.28,0],point(0,0),.019,coal)
      for(let j=0;j<3;j++){
        for(let n=1;n<=6;n++){
          const t=n/6,a=point(j,t)
          twig(point(j,t-1/6),a,.036,oak)
          twig(a,point(j+1,t),n===6?.029:.014,n%2?0xb48a56:0x624632)
          if(n%2)twig(a,point(j+1,t+1/6),.016,0x907243)
        }
        const [a,h,b]=point(j,1)
        twig([a,h,b],[1.17*a,h-.087,1.17*b],.024,oak)
        part(a,h,b,.064,.053,.066,0xaa733b,ball)
      }
      {
        twig(point(0,0),[0,foot+.36,0],.012,coal)
        part(0,foot+.302,0,.154,.163,.146,0xb89b73,ball,-.47)
        part(.014,foot+.166,0,.135,.182,.105,berry,cube,-.22)
        for(const s of [-1,1]){
          part(s*.031,foot+.31,.068,.024,.025,.016,ink,ball)
          stroke(.02,foot+.102,s*.074,foot+.024,0,oak,.047)
          stroke(.02,foot+.22,s*.14,foot+.2+s*.055,0,enamel,.031)
        }
      }
    }
    if(i===9){
      // Soot and yellow wash on the return office's uninterrupted south wall.
      const paper=document.createElement('canvas');paper.width=768;paper.height=512
      const ctx=paper.getContext('2d')!
      let seed=721
      const grain=()=>{seed=seed*16807%2147483647;return seed/2147483647}
      const yellow='#d59d30',ash='#171311'
      function scratch(c:string,size:number,...coords:number[]){
        ctx.strokeStyle=c;ctx.lineWidth=size
        for(let k=0;k<3;k++){
          ctx.beginPath()
          for(let j=0;j<coords.length;j+=2)ctx.lineTo(coords[j]+grain()*7,coords[j+1]+grain()*8)
          ctx.stroke()
        }
      }
      for(let j=0;j<86;j++){
        const f=grain()-.5
        scratch(yellow,3,373+f*69,191,369+f*191,319,378+f*318,407+grain()*32)
      }
      for(let j=0;j<150;j++){
        const a=.127*j,radius=102-.58*j
        scratch(ash,4,374+radius*Math.cos(a),134+radius*Math.sin(a),
          374+(radius-1)*Math.cos(a+.15),134+(radius-1)*Math.sin(a+.15))
      }
      for(const s of [-1,1]){
        scratch(ash,6,374,192,374+s*117,233,374+s*174,163,374+s*238,158)
        scratch(yellow,5,374+s*55,113,374+s*111,91,374+s*144,32)
        scratch(yellow,3,374+s*126,65,374+s*99,28)
        for(let j=0;j<3;j++){
          const a=374+s*(201+j*52),b=371-j*32
          scratch(ash,4,a,b,a-10,b-19,a+8,b-25,a,b,a,b+45,a-16,b+72)
          scratch(ash,3,a-23,b-2,a,b+18,a+21,b-8)
          scratch(ash,4,a,b+45,a+16,b+73)
        }
      }
      for(let j=0;j<13500;j++)ctx.clearRect(grain()*768,grain()*512,grain()*8,grain()*4)
      const map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace
      const mural=new T.Mesh(new T.PlaneGeometry(3.15,2.1),new T.MeshLambertMaterial({map,transparent:true,depthWrite:false}))
      mural.rotation.y=pi;mural.position.set(37.72,1.74,r.b-.159);root.add(mural)
    }
    function print(x:number,y:number,z:number,angle:number){
      part(x,y,z,.157,.198,.016,stain,ball,angle)
      for(let j=-2;j<=2;j++){
        const dx=.044*j,dy=.143-.012*j*j
        part(x+dx*Math.cos(angle)-dy*Math.sin(angle),y+dy*Math.cos(angle)+dx*Math.sin(angle),z,.029,.147-.012*j*j,.014,0x6a211b,ball,angle-j*.16)
      }
      for(let j=0;j<3;j++)part(x-.05+j*.045,y-.09,z,.01,.15+.075*Math.sin(50*x+j),.008,stain)
    }
    if([1,7,10,15].includes(i)){
      const warning=document.createElement('canvas');warning.width=768;warning.height=256
      const ctx=warning.getContext('2d')!
      ctx.font='bold 76px KaiTi,serif';ctx.fillStyle=ctx.strokeStyle='#231e19';ctx.lineWidth=6
      ctx.rotate(-.026)
      ctx.fillText(({1:'她有两张脸',7:'别出声',10:'盯住她',15:'别拆礼物'} as Record<number,string>)[i],240,165)
      ctx.beginPath()
      for(let j=0;j<112;j++)ctx.lineTo(118+Math.cos(j*.19)*j*.83,134+Math.sin(j*.19)*j*.77)
      ctx.stroke()
      for(let j=0;j<5000;j++)ctx.clearRect(j*37%768,Math.cos(j*49)*123+128,4,1.8)
      const decal=new T.Mesh(new T.PlaneGeometry(2.65,.88),new T.MeshBasicMaterial({map:new T.CanvasTexture(warning),transparent:true,depthWrite:false}))
      decal.position.set(i===10?28.45:x,1.73,r.t+.155)
      root.add(decal)
    }
    // Each hanging prop has a solid anchor, independent of movable furniture.
    if(i===2){
      place(-28.04,r.b-.156,2)
      part(0,2.14,.014,.73,.119,.06,oak)
      tube(0,2.14,.089,.056,.155,steel,0,pi/2)
      for(const s of [-1,1])stroke(s*.24,1.77,0,2.14,.101,oak,.048)
      part(0,1.35,.101,.57,.93,.034,0x71513a)
      for(let j=0;j<51;j++)part(.235*Math.sin(j*8),1.18+.25*Math.cos(j*1.01),.122,.017+j%4*.016,.027,.014,j%4?stain:brass,cube,j)
    }
    if(i===16){
      place(81.6,r.t+.155)
      for(const s of [-1,1]){
        part(.36*s,2.54,.024,.18,.22,.06,iron)
        tube(.36*s,2.54,.10,.054,.18,steel,0,pi/2)
      }
      for(let j=0;j<=28;j++){
        const a=pi*j/28
        part(-.36*Math.cos(a),2.54-1.31*Math.sin(a),.11,j%2?.067:.118,.197,.14,rust,loop,-Math.atan2(.36*Math.sin(a),-1.31*Math.cos(a)))
      }
    }
    if(i===11){
      place(39.14,r.t+.16)
      const X=-.09,Z=.104
      part(X,2.42,.046,.09,.1,.14,iron)
      for(let j=0;j<6;j++){
        const t=j*pi/3,u=t+2*pi/3
        stroke(X+.56*Math.sin(t),1.6+.56*Math.cos(t),X+.56*Math.sin(u),1.6+.56*Math.cos(u),0,coal,.031)
      }
      for(const s of [-1,1]){
        stroke(X,2.46,X+s*.43,.85,Z,oak,.046)
        stroke(X,1.69,X+s*.31,1.4,Z,0xac7545,.087)
        stroke(X,1.34,X+s*.16,.98,Z,oak,.11)
      }
      stroke(X-.43,.85,X+.43,.85,Z,oak,.048)
      part(X,1.86,Z,.26,.29,.21,oak,ball)
      tube(X,1.51,Z,.247,.46,0x94613b)
      for(let j=0;j<7;j++)part(X,1.32+j*.065,Z,.364,.354,.26,rust,loop,j*.14,pi/2-.13)
    }
    function fallen(a:number,b:number,yaw:number,roll:number,level=0){
      const {root:doll,legs}=frog()
      doll.scale.setScalar(.6)
      doll.rotation.set(-.16,yaw,roll,'YXZ')
      legs[0].rotation.x=.31;legs[1].rotation.x=-.21
      doll.position.set(a,.272+level,b);root.add(doll)
      const red=new T.Mesh(cone,new T.MeshLambertMaterial({color:berry}))
      red.scale.set(.51,.56,.51);red.position.y=.96;doll.add(red)
      const pom=new T.Mesh(ball,new T.MeshLambertMaterial({color:enamel}))
      pom.position.y=1.24;pom.scale.setScalar(.133);doll.add(pom)
      place(a,b,yaw*2/pi)
      part(.08,.027,0,.77,.012,.57,stain,ball)
    }
    function sack(a:number,b:number,yaw:number,level=0){
      place(a,b,yaw)
      part(0,.213+level,0,.92,.413,.54,0x18191d,ball,.03)
      tube(.412,.247+level,0,.155,.066,oak,pi/2)
      part(.505,.26+level,0,.295,.214,.288,0x232428,cone,1.62)
      for(const s of [-1,1])part(.224,.254+level,s*.13,.39,.18,.175,0x212126,ball,s*.18)
    }
    for(const [room,a,b,q] of [[0,-7,-18.3,.15],[2,-24.65,10.67,.52],[8,28.34,-22.74,1.06],
      [11,36.85,-27.8,.91],[15,76.75,-18.38,.36],[17,86.04,13.06,.07],[19,94.28,19.6,1.17]]){
      if(i!==room)continue
      sack(a,b,q)
      sack(a+.57*Math.sin(q*pi/2),b+.57*Math.cos(q*pi/2),q+2.12)
      if(i%2)fallen(a+.21,b+.13,pi*q,-1.67,.32)
      else sack(a+.18,b+.19,q+.42,.344)
    }
    if(i===8)fallen(29.84,-22.88,-.64,1.48)
    if(i===17)fallen(85.24,14.25,.43,-1.52)
    for(const [idx,[kind,a,b,W,D,q=0]] of fixtures.entries()){
      if(owner[idx]!==i)continue
      place(a,b,q)
      part(0,.016,0,W+.04,.006,D+.04,0x302c26)
      const lip=D*.5
      // A kneeling wooden effigy on the dispatch cabinet. All pieces move
      // with the cabinet, including the tied blindfold and forked antlers.
      if(kind==='files'&&i===13){
        const bone=0xbe985d
        part(0,1.55,0,.87,.06,.61,0x36251c)
        part(0,1.946,0,.365,.456,.234,0xb37a22,cone,0,.11)
        part(0,2.248,.054,.285,.314,.254,oak,ball,0,.17)
        part(0,2.257,.068,.307,.082,.264,ink,ball,-.08)
        part(.14,2.124,.015,.045,.294,.047,ink,cube,.22)
        part(0,2.37,.035,.365,.323,.076,0x5d391b,loop,0,pi/2)
        for(const s of [-1,1]){
          part(.106*s,1.638,.01,.125,.116,.42,oak,ball)
          part(.106*s,1.74,.075,.127,.276,.129,oak,cube,0,-.74)
          stroke(.154*s,2.064,.211*s,1.894,.093,oak,.082)
          stroke(.211*s,1.894,.022*s,2.022,.177,oak,.061)
          part(.028*s,2.06,.192,.059,.152,.076,bone,ball)
          stroke(.108*s,2.376,.314*s,2.514,.05,bone,.045)
          stroke(.314*s,2.514,.426*s,2.759,.05,bone,.031)
          stroke(.24*s,2.46,.194*s,2.672,.05,bone,.023)
          stroke(.36*s,2.615,.538*s,2.688,.05,bone,.018)
          stroke(.194*s,2.596,.275*s,2.711,.05,bone,.013)
        }
      }
      if(kind==='table'||kind==='coffee'){
        // Cut-out tin figures with folded feet, pull-tab faces and scraps of enamel.
        const y=kind==='table'?.813:.961
        for(let j=0;j<(kind==='table'?3:1);j++){
          const a=kind==='table'?(j-1)*.218:1.298,b=kind==='table'?.338:.19
          const tin=0xbfc4bc,paint=[berry,0xdaa739,pine][j]
          part(a,y+.154,b,.082,.12,.022,tin)
          part(a,y+.159,b+.013,.078,.05,.008,paint,cube,-.1)
          part(a,y+.244,b,.073,.087,.029,tin,loop,j*.2)
          for(const s of [-1,1]){
            stroke(a+s*.027,y+.11,a+s*.047,y+.008,b,tin,.024)
            part(a+s*.047,y+.006,b+.018,.032,.01,.058,paint)
            stroke(a+s*.032,y+.19,a+s*.097,y+.225+.049*Math.sin(j*3+s),b,tin,.022)
          }
        }
      }

      if(kind==='bench'&&i!==20||kind==='cart'&&i===2){
        const Y=kind==='bench'?.48:.78
        for(let j=0;j<12;j++){
          const x=.04*Math.cos(j),z=.13*Math.sin(j)
          tube(x,Y+.13+.04*Math.cos(j*13),z,.046,1.5+j%5*.092,j%2?0xb19678:oak,pi/2+.08*Math.sin(j))
          for(const s of [-1,1])part(s*(.55+j%3*.08),Y+.19,z,.04,.2,.045,oak,cone,.64*s)
        }
        for(const s of [-1,1])part(s*.36,Y+.13,0,.045,.285,.346,coal)
      }
      if(kind==='bins'||kind==='mail'){
        const x=W*.32
        part(x,.42,lip+.15,.56,.83,.46,0x26221d,ball,.16)
        tube(x-.043,.81,lip+.15,.161,.071,oak)
        part(x-.05,.913,lip+.15,.32,.208,.3,0x27211d,new T.CylinderGeometry(.5,.21,1,8))
      }

      switch(kind){
      case 'files':case 'lockers':case 'power':{
        const n=Math.max(1,Math.round(W/(kind==='power'?1.18:.63))),u=W/n
        for(let j=0;j<n;j++){
          const x=(j-(n-1)/2)*u
          const h=kind==='files'?1.52:kind==='power'?2.32:1.94
          part(x,h/2,0,u-.016,h,D,coal)
          if(kind==='files'){
            for(let k=0;k<4;k++){
              const front=lip+((j+k*3)%9===2?.15:0)
              part(x,.215+k*.37,front-.115,u-.045,.344,.256,j%2?0x726958:0x59615b)
              part(x,.265+k*.37,front+.02,.241,.089,.027,enamel)
              part(x,.162+k*.37,front+.034,.195,.03,.057,coal)
            }
          }else if(kind==='power'){
            part(x,1.17,lip,u-.061,2.22,.078,steel)
            part(x,1.61,lip+.043,.62,.46,.05,coal)
            for(let k=0;k<4;k++){
              part(x-.21+k*.139,1.64,lip+.08,.073,.168,.07,k===2?berry:enamel)
              tube(x-.21+k*.139,1.24,lip+.075,.073,.069,k===j?berry:pine,0,pi/2)
            }
            part(x,.65,lip+.05,.28,.26,.02,brass)
            part(x,.65,lip+.07,.048,.212,.02,ink,cube,-.46)
          }else{
            const [[cx,cz]]=clues[0]
            const ajar=q===1&&Math.abs(b-x-cz)<u/2&&Math.abs(a+lip-cx)<.45
            if(ajar){
              part(x,1,lip,u-.04,1.85,.018,ink)
              frame.multiply(new T.Matrix4().makeTranslation(x+u/2,0,lip))
                .multiply(new T.Matrix4().makeRotationY(.64))
                .multiply(new T.Matrix4().makeTranslation(-x-u/2,0,-lip))
            }
            part(x,1,lip,u-.044,1.85,.043,j%3===1?0x46655b:0x385448)
            for(let k=0;k<4;k++)part(x,1.59+.052*k,lip+.028,u*.5,.018,.016,ink)
            part(x,1.41,lip+.033,.17,.083,.02,enamel)
            part(x-u*.32,1.02,lip+.052,.045,.219,.069,steel)
            if(ajar)place(a,b,q)
          }
        }
        break
      }
      case 'shelves':case 'bins':{
        const n=Math.floor(W/.71)
        for(const s of [-1,1])for(const t of [-1,1])part(s*(W/2-.04),1.25,t*(lip-.04),.064,2.5,.064,iron)
        for(let k=0;k<4;k++){
          const y=.14+k*.593
          part(0,y,0,W,.084,D,steel)
          for(let j=0;j<n;j++){
            if((j+k*3)%11===3)continue
            const x=(j-(n-1)/2)*W/n,h=kind==='bins'?.31:.32+(j*19+k*31)%14*.015
            part(x,y+h/2+.05,0,W/n-.076,h,D*.83,kind==='bins'?(j%3?pine:berry):j%2?0x947044:0xb0875c)
            part(x,y+h*.64,lip*.84,.246,.081,.018,enamel)
            if((j+k+i)%3===1){
              const c=(j+k)%2?berry:pine
              part(x,y+h/2+.049,0,W/n-.063,h+.007,D*.851,c)
              part(x,y+h/2+.051,0,.089,h+.02,D*.87,brass)
              part(x,y+h+.065,0,W/n-.056,.02,.098,brass)
              for(const s of [-1,1])part(x+.071*s,y+h+.12,0,.188,.073,.087,brass,ball,s*.49)
            }
            else if(kind==='shelves')part(x,y+h+.051,0,.09,.012,D*.83,0xc2a473)
            else part(x,y+h*.75,lip*.86,.125,.042,.02,ink)
          }
        }
        break
      }
      case 'table':
        worktop(W,.96,.77)
        bowl(-1,.817,.08)
        bowl(.99,.817,-.13)
        for(const s of [-1,1]){
          part(s*.67,.47,s*.76,.52,.09,.48,pine)
          part(s*.67,.75,s*.976,.53,.55,.081,pine)
          for(const t of [-1,1])part(s*.67+t*.2,.24,s*.76,.04,.48,.37,iron)
          mug(.54*s,.817,.25*s,s===1?enamel:berry)
          tube(.44*s,.823,0,.293,.017,enamel)
        }
        part(0,.956,0,.084,.31,.078,oak)
        for(let k=0;k<3;k++)part(0,1+k*.123,0,.38-k*.092,.38,.38-k*.092,pine,new T.ConeGeometry(.5,1,8))
        break
      case 'sofa':
        part(0,.29,0,W,.46,D,0x48241e)
        part(0,.669,-.34,W,.84,.34,0x6e3825,cube,0,-.1)
        for(const s of [-1,1])part(s*(W/2-.14),.55,0,.28,.55,D,0x5e3023)
        for(let j=-1;j<=1;j++)part(j*.927,.54,.125,.89,.16,.74,0x854836)
        break
      case 'bench':
        worktop(W,D,.433)
        if(i===20){
          for(const s of [-1,1]){
            part(s*.67,.505,0,.36,.066,.52,berry)
            part(s*.67,.497,0,.085,.079,D+.014,brass)
            part(s*.67,.546,.177,.192,.014,.149,enamel)
          }
        }
        break
      case 'sink':
        part(0,.46,0,W,.85,D*.89,0x828981)
        part(0,.91,0,W,.077,D,enamel)
        for(const s of [-1,1]){
          const x=s*W*.238
          const z=-lip+.12
          if(W>4&&s<0)print(x,1.72,z,.31)
          if(W>4&&s>0)for(let j=0;j<6;j++)print(x+.6*Math.sin(j*7.3),1.68+.25*Math.cos(j*9),z,-.47+j*.19)
          if(W<4&&s<0){
            for(let j=0;j<9;j++){
              const u=.23*Math.sin(j*2.4),v=.18*Math.cos(j*2.4)
              stroke(x,1.78,x+u,1.78+v,z,ink,.012)
              stroke(x+u,1.78+v,x+u*2.46+.05,1.78+v*2.6,z,ink,.009)
            }
            part(x,.967,.1,.34,.019,.17,stain,ball)
            for(let j=0;j<10;j++)part(x+.35*Math.sin(j),.025,lip+.48+.31*Math.cos(j),.6,.012,.59,stain,ball)
          }
          part(x,1.74,-lip+.047,W*.438,1.2,.061,steel)
          part(x,1.74,-lip+.089,W*.429,1.15,.034,glass)
          part(x,.95,.04,.66,.014,.4,steel,ball)
          part(x,.96,.04,.55,.012,.33,iron,ball)
          tube(x,1.052,-.226,.052,.23,steel)
          tube(x,1.16,-.129,.057,.234,steel,0,pi/2)
        }
        break
      case 'stall':
        for(let j=-1;j<=1;j++){
          const x=j*W/3
          part(x,.77,-.76,.62,.63,.32,enamel)
          part(x,.295,-.405,.58,.5,.79,enamel,ball)
          tube(x,.23,-.43,.34,.433,enamel)
          part(x,.51,-.353,.565,.061,.7,enamel,ball)
          part(x,.54,-.353,.4,.021,.515,coal,ball)
          part(x-.84,1,-.02,.046,1.97,2.38,0x496358)
          if(j!==0){
            const door=new T.Matrix4().copy(frame)
            frame.multiply(new T.Matrix4().makeTranslation(x-.8,0,1.12)).multiply(new T.Matrix4().makeRotationY(j<0?.57:0))
            part(.764,1.035,0,1.53,1.82,.061,0x597766)
            part(1.35,1.07,.042,.11,.18,.038,brass)
            frame.copy(door)
          }
        }
        part(W/2-.016,1,-.02,.046,1.97,2.38,0x496358)
        break
      case 'fridge':
        part(0,1.01,0,W,2,D,0xc5c0a6)
        part(0,1.42,lip,W,.046,.031,coal)
        part(-.33,1.055,lip+.045,.045,.593,.06,steel)
        part(.13,1.63,lip+.022,.273,.33,.032,enamel,cube,-.14)
        part(.14,1.76,lip+.049,.064,.064,.033,berry,ball)
        break
      case 'coffee':
        part(0,.45,0,W,.9,D,iron);part(0,.93,0,W,.06,D,enamel)
        part(-.58,1.187,0,.843,.454,.54,steel)
        part(-.64,1.187,.284,.55,.344,.04,ink)
        part(.43,1.28,-.173,.425,.626,.34,coal)
        part(.43,1.54,.018,.425,.121,.349,berry)
        mug(.43,.97,.127,enamel);mug(.91,.97,.11,pine)
        break
      case 'cart':case 'cleaning':
        if(kind==='cart'){
          part(0,.215,0,W,.095,D,steel)
          for(const s of [-1,1]){
            for(const t of [-1,1])tube(s*W*.4,.105,t*D*.4,.175,.077,coal,0,pi/2)
            part(-W*.46,.63,s*D*.43,.057,.94,.06,iron)
          }
          part(-W*.46,1.095,0,.06,.057,D,iron)
          part(.12,.51,0,.836,.509,.64,0x9e764d)
          part(.12,.77,0,.105,.02,.64,0xbca980)
        }else{
          for(let k=0;k<3;k++){
            tube(.28+k*.36,.26,0,.312,.502,k?pine:brass)
            tube(-.96+k*.26,1.13,0,.049,2.01,oak,-.14+k*.056)
            part(-1.07+k*.29,.14,0,.315,.206,.495,0xa99979)
          }
        }
        break
      case 'terminal':case 'mail':
        worktop(W,D)
        if(kind==='terminal'){
          const dx=i===13?.31:0
          part(dx-.39,1.237,-.19,.725,.617,.635,0xa69777)
          part(dx-.39,1.244,.142,.58,.469,.07,ink)
          for(let j=0;j<6;j++)part(dx-.47,1.382-.049*j,.18,.294+.062*(j%3),.011,.01,0xa7b58b)
          part(dx-.39,.954,.407,.703,.053,.224,0xb2a989)
          part(i===18?1.2:.74,.967,0,.452,.129,.334,coal)
          part(i===18?1.2:.74,1.06,.085,.523,.084,.119,ink,cube,.09)
          mug(.163+dx,.92,.21,enamel)
        }else{
          part(0,1.46,-lip+.1,W,.975,.17,iron)
          for(let k=0;k<3;k++){
            part(0,1+k*.324,-lip+.23,W,.039,.44,oak)
            for(let j=-3;j<=3;j++){
              part(j*W/7,1.15+k*.324,-lip+.23,.033,.31,.39,oak)
              part((j+.34)*W/7,1.06+k*.324,-lip+.236,.21,.16,.34,(j+k)%3?enamel:0xb69456,cube,.09)
            }
          }
        }
        break
      case 'printer':
        part(0,.64,0,W,1.21,D,0x979681)
        for(let k=0;k<3;k++)part(0,.31+k*.27,lip,W*.85,.055,.053,iron)
        part(.19,1.303,0,.793,.17,.645,coal)
        part(.16,1.39,0,.69,.053,.54,enamel)
        break
      case 'tools':
        worktop(W,D)
        part(0,1.64,-lip+.053,W,1.42,.105,0x775335)
        for(let j=-6;j<=6;j++){
          const x=j*.316
          tube(x,1.61,-.31,.055,.44+(j%3)*.096,j%2?steel:berry,j*.024)
          part(x,1.886+(j%3)*.043,-.31,.186,.068,.065,iron)
        }
        part(1.25,1.165,.096,1.15,.493,.568,berry)
        for(let j=0;j<3;j++)part(1.25,1.05+j*.11,.398,.74,.031,.047,steel)
        break
      case 'boiler':
        tube(0,1.146,0,1.63,2.251,iron)
        for(const h of [.22,1.86,2.19])tube(0,h,0,1.7,.096,steel)
        tube(0,2.71,0,.436,1.02,coal)
        tube(0,1.46,.8,.361,.14,enamel,0,pi/2)
        part(0,1.46,.88,.023,.237,.024,ink,cube,-.634)
        for(const s of [-1,1])tube(.71*s,1.61,.576,.105,3.18,berry)
        break
      case 'clock':
        part(0,1.595,0,W,1.118,.153,oak)
        for(let k=-4;k<5;k++)for(let j=0;j<3;j++){
          part(k*.236,1.267+j*.29,.093,.19,.24,.04,enamel)
          part(k*.236,1.213+j*.29,.12,.207,.109,.031,pine)
        }
        tube(0,2.56,0,.67,.155,ink,0,pi/2)
        tube(0,2.56,.097,.59,.054,enamel,0,pi/2)
        part(0,2.68,.13,.017,.255,.023,ink)
        part(-.045,2.625,.13,.021,.167,.024,berry,cube,.6)
        break
      case 'goat':{
        // A straw julbock bound with red twine.
        for(let k=-3;k<=3;k++)tube(0,.58+k*.043,0,.156,.704,0xb09044+k*0x040300,pi/2)
        for(const s of [-1,1]){
          for(const t of [-1,1]){
            tube(.235*s,.295,t*.1,.101,.571,brass,s*.09)
            tube(.246*s,.18,t*.1,.109,.055,berry,s*.09)
          }
          part(.21*s,.58,0,.065,.431,.209,berry)
          for(let j=0;j<5;j++)tube(.315-j*.075,1.24+.124*Math.sin(j*.77),s*.088,.067,.138,brass,pi/2-j*.32)
        }
        tube(.295,.871,0,.195,.631,brass,-.29)
        tube(.336,1.022,0,.219,.074,berry,-.29)
        part(.421,1.157,0,.337,.165,.167,0xd4af61,cube,-.29)
        break
      }
      case 'nisse':{
        fallen(a,b,q*pi/2+.23*Math.sin(idx),i===3?-1.58:1.54)
        bowl(-.247,.02,.291)
        break
      }
      }
    }
    const geo=mergeGeometries(batch)
    root.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,emissive:0x090706})))
    return {x,z,root,light,cold,dist:0}
  })
  const lamps=[0,1].map(()=>{const l=new T.PointLight(0xffcc83,0,6.5,1.55);scene.add(l);return l})
  const byRange=rooms.slice()
  return (_dt:number,t:number,p:{x:number,z:number},still:boolean)=>{
    for(const r of rooms){
      r.dist=Math.hypot(p.x-r.x,p.z-r.z)
      r.root.visible=r.dist<30
      r.light.visible=still||!r.cold||Math.sin(t*4+r.x)<.977
    }
    byRange.sort((a,b)=>a.dist-b.dist)
    lamps.forEach((l,i)=>{
      const r=byRange[i]
      l.color.setHex(r.cold?0xa0cfc9:0xffc283)
      l.position.set(r.x,2.83,r.z)
      l.intensity=(r.light.visible?5.7:.31)*(1-T.MathUtils.smoothstep(r.dist,6,11))
    })

  }
}
