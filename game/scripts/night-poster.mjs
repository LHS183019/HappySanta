// Compose the original cast renders from cast-portraits.mjs into two press layouts.
import {chromium} from '@playwright/test'
import {readFileSync,mkdirSync} from 'node:fs'
const out='../docs/art/'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-proxy-server']})
const sprites={}
for(const i of [0,1,2,3,9])sprites[i]='data:image/png;base64,'+readFileSync('dist/pose-'+i+'.png').toString('base64')
try{
  for(const wide of [false,true]){
    const W=wide?1440:900,H=wide?600:1350
    let seed=22
    const rand=()=>((seed=1664525*seed+1013904223>>>0)/4294967296)
    const mark=(x,y,r,color)=>'<path transform="translate('+x+' '+y+') scale('+r+')" fill="'+color+'" d="M0 -1 Q.09 -.1 .72 0 Q.09 .1 0 1 Q-.09 .1 -.72 0 Q-.09 -.1 0 -1Z"/>'
    const group=(i,x,b,w)=>'<img style="left:'+(x-w/2)+'px;top:'+(b-w*.956)+'px;width:'+w+'px" alt="" src="'+sprites[i]+'">'
    const cx=wide?1040:450,cy=wide?292:667,R=wide?242:313
    const layer=s=>'<svg width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'">'+s+'</svg>'
    let stars='',forest='',gold='#ffd98b'
    for(let i=0;i<360;i++){
      const x=rand()*W,y=rand()*H
      stars+=i%16?'<circle fill="#fff7cd" opacity="'+(.2+rand()*.65)+'" cx="'+x+'" cy="'+y+'" r="'+(rand()*1.65+.35)+'"/>':mark(x,y,3+rand()*9,gold)
    }
    for(let j=0;j<3;j++)for(let i=0;i<28;i++){
      const x=W*i/27,base=wide?550:1010
      const height=(wide?280:490)*(rand()*.55+.54)*(Math.min(1,Math.abs(x-cx)/R)*.74+.26)*(1-j*.17)
      const c=['#285254','#0c3639','#06262c'][j]
      for(let t=0;t<4;t++){
        const y=base-height*(1-t*.19),w=height*(.09+.037*t)
        forest+='<path fill="'+c+'" d="M'+x+' '+y+'l-'+w+' '+height*.46+'q'+w+' -18 '+(2*w)+' 0Z"/>'
      }
    }
    const moon=layer('<defs><linearGradient id="light" x2="0" y2="1"><stop stop-color="#ffb35a"/><stop offset=".42" stop-color="#e54c35"/><stop offset="1" stop-color="#5b1422"/></linearGradient></defs><circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" fill="url(#light)"/><circle cx="'+cx+'" cy="'+cy+'" r="'+(R+11)+'" fill="none" stroke="#ecb764" stroke-width="1.3"/><circle cx="'+cx+'" cy="'+cy+'" r="'+(R+20)+'" fill="none" stroke="#ecb764" stroke-width="2" stroke-dasharray="1 9"/>'+stars+forest)
    const frame=layer('<rect x="23" y="23" width="'+(W-46)+'" height="'+(H-46)+'" fill="none" stroke="#ebc685" opacity=".82"/>'+[23,W-23].flatMap(x=>[23,H-23].map(y=>mark(x,y,16,gold))).join(''))
    const paper=layer('<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".76" numOctaves="3" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#grain)" opacity=".145" style="mix-blend-mode:overlay"/>')
    const actors=wide?
      group(3,1040,985,978)+group(0,865,541,283)+group(1,1204,545,274)+group(2,974,565,206)+group(9,1105,567,213):
      group(3,450,1590,1320)+group(0,236,1030,396)+group(1,684,1042,375)+group(2,354,1110,318)+group(9,546,1120,325)
    const page=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:wide?1.5:3})
    await page.setContent(`<style>
      *{box-sizing:border-box}body{margin:0;overflow:hidden;background:radial-gradient(ellipse at 50% 53%,#185156,#041c22 73%);color:#fff2cc;text-align:center;font-family:"STZhongsong","SimSun",serif}
      svg,img,.shade,header,footer,.bank{position:absolute;inset:0}img{filter:drop-shadow(1px 10px 7px #00101988)}
      .bank{top:${wide?515:990}px;background:linear-gradient(173deg,#143b40,#031a21 50%);clip-path:ellipse(74% 100% at 53% 100%)}
      .shade{background:${wide?'linear-gradient(90deg,#011c22 6%,#011c22ef 35%,transparent 62%)':'linear-gradient(transparent 44%,#031a2155 51%,#041c22 71%)'}}
      header{inset:${wide?'113px auto auto 64px':'53px 0 auto'};width:${wide?'630px':'auto'}}
      .small{font:700 17px Georgia;letter-spacing:6px;color:#efc586}h1{font:900 ${wide?122:162}px/1.12 STZhongsong,SimSun;letter-spacing:7px;margin:17px 0 14px;text-shadow:2px 3px #902229,4px 6px #902229,6px 9px #471b1e;transform:skewY(-3deg)}
      .sub{letter-spacing:10px;font-size:22px;color:#ffdb99}
      footer{top:${wide?'389px':'1156px'};left:${wide?64:0}px;width:${wide?'630px':'auto'}}
      .tag{font:700 ${wide?34:51}px STKaiti,KaiTi;letter-spacing:6px}
      .fine{font:17px "Microsoft YaHei";letter-spacing:4px;margin-top:28px;color:#f9d199}
    </style>${moon}${actors.slice(0,actors.indexOf('<img',5))}<div class="shade"></div><div class="bank"></div>${actors.slice(actors.indexOf('<img',5))}
      <header><div class="small">✦　 HAPPY SANTA　 /　 Nº 1225　 ✦</div><h1>圣诞夜班</h1><div class="sub">无敌恐怖圣诞杀手</div></header>
      <footer><div class="tag">铃声一响，别回头。</div><div class="fine">单人故事　 ✦　 2–5 人局域网追逃</div></footer>${paper}${frame}`)
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
    await page.screenshot({path:out+(wide?'cover.jpg':'poster.png'),...(wide?{quality:94}:{})})
    await page.screenshot({path:'dist/'+(wide?'cover':'poster')+'-review.jpg',quality:89,scale:'css'})
    await page.close()
  }
}finally{await browser.close()}
