import {mouseControl} from './mouse'
import basic from './skill-descriptions.json'
import {roster,type State} from './lan-rules'

const skillKey='santa-skills-1'
function validate(value:unknown){
  if(Array.isArray(value)&&value.length===9)value=[...value,basic[9]]
  if(!Array.isArray(value)||value.length!==basic.length||basic.some((rows,i)=>
    !Array.isArray(value[i])||value[i].length!==rows.length||rows.some((_,j)=>{
      const pair=value[i][j]
      return !Array.isArray(pair)||pair.length!==2||pair.some((v,k)=>typeof v!=='string'||!v.trim()||v.length>(k?180:24))
    })))throw Error('技能配置格式不正确')
  return value as string[][][]
}
export let skills=basic
try{
  skills=validate(JSON.parse(localStorage.getItem(skillKey)||'null'))
  // Migrate only the previous default. Keep individually written descriptions.
  if(skills[0][0][1]==='受击额外多 1 秒加速；\n致命一击后还能行动 10 秒才倒地。')
    skills[0][0][1]=basic[0][0][1]
}catch{/* use defaults */}
const popup=document.createElement('dialog')
popup.className='nightBook'
document.body.append(popup)
export function dismiss(){popup.close()}
export function openSheet(html:string){
  popup.innerHTML='<button class="bookClose" aria-label="关闭">×</button>'+html
  popup.querySelector('button')!.onclick=dismiss
  if(!popup.open)popup.showModal()
}
export const bookIcon='<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg>'
export function mouseDialog(){
  openSheet('<h2>视角设置</h2><div id="mouse-scale"></div><small>默认 100%　·　自动保存在本机</small>')
  mouseControl(popup.querySelector('#mouse-scale')!)
}
export function manual(){
  openSheet('<div class="seal">Nº 1225　 /　 夜班手册</div><h2>圣诞夜班</h2>'+
    '<h3>幸存者</h3><p>找球和星灯装饰树，或装大电箱接电，再拉闸。收齐姓名联和住址联，每人印一张礼签、剪一次票，一起乘雪橇逃走。</p>'+
    '<p>点 E 工作，空格依次命中两段黄条。移动取消。按 2 治疗，长按 E 三秒救出袋中同伴。</p>'+
    '<h3>追捕者</h3><p>左键攻击，满血两刀倒地。按 E 搜柜、破门或装袋。被救过的幸存者再次倒地后可处决。阻止所有人逃走。</p>'+
    '<small>WASD 移动　 C 蹲下　 Tab 地图</small>')
}
export function editSkills(refresh:()=>void){
  openSheet('<h2>选角文案</h2><p>仅修改本机显示的技能名称和说明。导出 JSON 可分享给其他玩家。</p><form></form><footer><button>保存</button><button>导出</button><button>导入</button><button>还原默认</button></footer><output></output>')
  const form=popup.querySelector('form')!,out=popup.querySelector('output')!
  function fill(data:string[][][]){
    form.replaceChildren()
    data.forEach((rows,i)=>{
      const h=document.createElement('h3');h.textContent=roster[i];form.append(h)
      for(const pair of rows)pair.forEach((v,k)=>{
        const field=document.createElement(k?'textarea':'input')
        field.value=v;field.maxLength=k?180:24
        field.setAttribute('aria-label',roster[i]+(k?'说明':'技能名'))
        form.append(field)
      })
    })
  }
  fill(skills)
  const actions=popup.querySelectorAll<HTMLButtonElement>('footer button')
  const read=()=>{
    let index=0
    return validate(basic.map(rows=>rows.map(row=>row.map(()=>(form.elements[index++] as HTMLInputElement).value.trim()))))
  }
  actions[0].onclick=()=>{try{
    const data=read()
    localStorage.setItem(skillKey,JSON.stringify(data));skills=data;refresh();dismiss()
  }catch{out.textContent='无法保存，请检查空白项或浏览器存储权限。'}}
  actions[1].onclick=()=>{try{
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(read(),null,2)],{type:'application/json'}))
    a.download='HappySanta-skills.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }catch{out.textContent='请填完所有技能。'}}
  actions[2].onclick=()=>{
    const f=document.createElement('input');f.type='file';f.accept='.json'
    f.onchange=async()=>{try{fill(validate(JSON.parse(await f.files![0].text())));out.textContent='已导入，点击保存生效。'}catch{out.textContent='无法读取技能配置。'}}
    f.click()
  }
  actions[3].onclick=()=>{fill(basic);out.textContent='已填入默认值，点击保存生效。'}
}
export const reactions=['👋','😂','😭','😱','❤️','👍','🌹','💣','🍌']
export function react(s:State,id:number,send:(op:string,data:object)=>unknown,details:string,manage:string){
  const to=s.players.find(p=>p.id===id)
  if(!to)return
  openSheet('<div class="seal">夜班邮局</div><h3></h3><p>'+details+'</p><div class="gestures">'+reactions.map((v,i)=>'<button aria-label="'+['挥手','大笑','哭泣','惊恐','爱心','赞','送花','炸弹','香蕉'][i]+'">'+v+'</button>').join('')+'</div>'+manage)
  popup.querySelector('h3')!.textContent='发给 '+to.name
  popup.querySelectorAll<HTMLButtonElement>('.gestures button').forEach((b,i)=>b.onclick=()=>{send('react',{id,i});dismiss()})
}
export function showMail(s:State,old:State){
  for(const p of s.players){
    if(!p.mail||p.mail===old.players.find(a=>a.id===p.id)?.mail)continue
    const to=s.players.find(a=>a.id===p.recipient)
    if(!to)continue
    const tag=document.querySelector('[data-op="react-'+to.id+'"]')?.parentElement
    if(!tag)continue
    let stack=tag.querySelector<HTMLElement>('.giftStack')
    if(!stack){
      stack=document.createElement('div')
      stack.className='giftStack'
      stack.dataset.recipient=String(to.id)
      tag.append(stack)
    }
    const bubble=document.createElement('div')
    bubble.className='postmark'
    const icon=document.createElement('span'),sender=document.createElement('small')
    icon.textContent=reactions[p.symbol]
    sender.textContent=p.name
    bubble.append(icon,sender)
    if(stack.childElementCount>=2)stack.firstElementChild?.remove()
    stack.append(bubble)
    setTimeout(()=>bubble.remove(),2600)
  }
}
