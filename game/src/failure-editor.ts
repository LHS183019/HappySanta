import {scenes as failures,captions,subtitle,original,encode,decode,readLines,limit} from './failure-lines'
import css from './failure-editor.css?inline'

const key='HappySanta.failures.1'
export const lines=readLines(key)
export const caption=(source:string)=>subtitle(lines,source)
const scenes=[...failures,...captions]

function mount(host:HTMLElement,dialog?:HTMLDialogElement){
  const storageKey=dialog?key:key+'.draft'
  let draft=dialog?{...lines}:readLines(storageKey)
  let selected=0
  const root=host.attachShadow({mode:'open'})
  root.innerHTML=`<style>${css}</style>
    <section>
      <header><div><small>HAPPY SANTA　 /　 文字工作室</small><h1>失败文案与字幕</h1></div>
        <div class="actions"><input hidden type="file" accept=".json,application/json">
          <button id="load">导入 JSON</button><button id="save">导出 JSON ↓</button>
          ${dialog?'<button id="apply">应用到游戏</button><button id="close" aria-label="关闭">×</button>':''}</div>
      </header>
      <div class="workspace">
        <aside><div class="tabs"><button id="loss">失败文案</button><button id="sub">游戏字幕</button></div><nav aria-label="场景"></nav></aside>
        <main>
          <div class="stage">
            <h2></h2><p></p><div><span></span><span></span></div>
          </div>
          <div class="form">
            <div class="caption"><b></b><button id="reset">还原本条提示</button></div>
            <label><span id="scope"></span><input id="heading" type="text"></label>
            <label><span id="entry">失败提示</span><textarea rows="2" id="hint"></textarea></label>
            <div class="pair"><label>重试按钮 · 全部场景<input type="text" id="retry"></label>
              <label>返回按钮 · 全部场景<input type="text" id="home"></label></div>
          </div>
        </main>
      </div>
      <footer><span role="status"></span><button id="defaults">恢复全部默认</button></footer>
    </section>`
  const find=<T extends HTMLElement=HTMLElement>(q:string)=>root.querySelector<T>(q)!
  const status=find('[role=status]')
  const file=find<HTMLInputElement>('input[type=file]')
  const nav=find('nav')
  const fields=['heading','hint','retry','home'].map(k=>find<HTMLInputElement|HTMLTextAreaElement>('#'+k))
  const outputs=[find('h2'),find('.stage p'),...root.querySelectorAll<HTMLElement>('.stage span')]
  const buttons=scenes.map(([group,label,,name],i)=>{
    if(!i||scenes[i-1][0]!==group){
      const h=document.createElement('h3')
      h.textContent=label
      nav.append(h)
    }
    const b=document.createElement('button')
    b.textContent=name
    b.dataset.number=String(i+1).padStart(2,'0')
    b.onclick=()=>select(i)
    nav.append(b)
    return b
  })
  const message=(s:string)=>{status.textContent=s}
  const tips=dialog?'应用后在本机生效。关闭会放弃未应用的修改。':'导出后，在单人游戏的「游戏设置 → 文案与字幕」中导入并应用。'
  find('#loss').onclick=()=>select(0)
  find('#sub').onclick=()=>select(failures.length)
  function select(i:number){
    const sub=i>=failures.length
    find('#loss').setAttribute('aria-pressed',String(!sub))
    find('#sub').setAttribute('aria-pressed',String(sub))
    find('main').classList.toggle('subtitle',sub)
    find('#entry').textContent=sub?'字幕正文':'失败提示'
    const groups=new Set<string>(failures.map(row=>row[1]))
    for(const h of nav.querySelectorAll('h3'))h.hidden=groups.has(h.textContent!)===sub
    buttons.forEach((b,j)=>b.hidden=(j>=failures.length)!==sub)
    if(i===0||i===failures.length)nav.scrollTop=nav.scrollLeft=0
    selected=i
    const [group,label,id,name]=scenes[i]
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
    find('.caption b').textContent=label+'　/　'+(sub?original[id]:name)
    find('#scope').textContent='失败标题 · '+label+'共用'
    ;[group,id,'retry','home'].forEach((k,j)=>{
      if(sub&&j!==1)return
      const field=fields[j]
      field.maxLength=limit(k)
      field.value=outputs[j].textContent=draft[k]
      field.oninput=()=>{
        outputs[j].textContent=draft[k]=field.value
        changed()
      }
    })
  }
  function changed(){
    if(dialog){message(tips);return}
    try{
      decode(encode(draft))
      localStorage.setItem(storageKey,encode(draft))
      message('草稿已保存。'+tips)
    }catch{message('未保存草稿，请检查空白项或导出备份。')}
  }
  function valid(){
    for(const [i,[group,,id]] of scenes.entries()){
      const j=[group,id,'retry','home'].findIndex((k,n)=>(i<failures.length||n===1)&&!draft[k].trim())
      if(j<0)continue
      select(i);fields[j].focus();message('请补全这项文字。');return false
    }
    return true
  }
  find('#reset').onclick=()=>{
    const id=scenes[selected][2]
    draft[id]=original[id];select(selected);changed()
  }
  find('#defaults').onclick=()=>{
    if(!confirm('恢复所有失败文案和字幕的默认值？'))return
    draft={...original};select(selected);changed()
  }
  find('#load').onclick=()=>file.click()
  file.onchange=async()=>{
    const f=file.files?.[0];if(!f)return
    file.value=''
    try{
      draft=decode(await f.text());select(selected);changed()
      if(dialog)message('已载入 '+f.name+'，点击「应用到游戏」生效。')
    }catch{message('无法导入，请选择由失败文案编辑器导出的完整 JSON。')}
  }
  find('#save').onclick=()=>{
    if(!valid())return
    const a=document.createElement('a')
    a.download='HappySanta-failures.json'
    a.href=URL.createObjectURL(new Blob([encode(draft)],{type:'application/json'}))
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
    message(tips)
  }
  if(dialog){
    find('#close').onclick=()=>dialog.close()
    find('#apply').onclick=()=>{
      if(!valid())return
      Object.assign(lines,draft)
      try{localStorage.setItem(key,encode(lines));message('已应用并保存到本机。')}
      catch{message('已应用到本次游戏。浏览器无法保存，请另行导出。')}
    }
  }
  select(0);message(tips)
}
export function openEditor(){
  const dialog=document.createElement('dialog')
  dialog.id='failure-dialog'
  dialog.setAttribute('aria-label','失败文案编辑器')
  const host=document.createElement('div')
  dialog.append(host)
  dialog.onkeydown=e=>e.stopPropagation()
  dialog.onclose=()=>dialog.remove()
  document.body.append(dialog)
  mount(host,dialog)
  dialog.showModal()
}
const page=document.getElementById('failure-page')
if(page)mount(page)
