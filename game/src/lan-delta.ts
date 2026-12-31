import type {State,Player} from './lan-rules'

// SSE is ordered. The publisher owns a single baseline, never a reference to
// mutable simulation arrays. Loot, gifts and neck points are replaced on write.
export type Patch=Partial<Omit<State,'players'>>&{changes:Partial<Player>[]}
const empty:Partial<Player>=Object.freeze({})
export function delta(last:State|undefined,next:State,advance=false):Patch|State{
  if(!last||last.phase!==next.phase||last.players.length!==next.players.length||
    last.players.some((p,i)=>next.players[i].id!==p.id))return next
  const changes:Partial<Player>[]=[]
  for(let i=0;i<next.players.length;i++){
    const p=next.players[i],prev=last.players[i]
    let diff:Partial<Player>|undefined
    for(const key in p){
      const k=key as keyof Player,v=p[k]
      if(prev[k]===v)continue
      // Only the transmitted position is rounded, never the host collision or aim.
      const value=advance&&(k==='x'||k==='z')?Math.round((v as number)*1000)/1000:v
      Reflect.set(diff??={},k,value)
      if(advance)Reflect.set(prev,k,v)
    }
    changes.push(diff??empty)
  }
  const patch:Patch={changes}
  for(const key in next){
    const k=key as keyof State
    if(k==='players')continue
    const a=last[k],b=next[k]
    if(a===b)continue
    if(Array.isArray(b)&&Array.isArray(a)){
      let i=0
      if(b.length===a.length){
        while(i<b.length&&a[i]===b[i])i++
        if(i===b.length)continue
      }
      if(advance){
        a.length=b.length
        for(;i<b.length;i++)a[i]=b[i]
      }
    }else if(advance)Reflect.set(last,k,b)
    Reflect.set(patch,k,b)
  }
  return patch
}
export function baseline(s:State):State{
  const base={...s}
  for(const k in s){
    const v=s[k as keyof State]
    if(Array.isArray(v)&&k!=='players')Reflect.set(base,k,v.slice())
  }
  base.players=s.players.map(p=>({...p}))
  return base
}
export function merge(last:State,msg:State|Patch):State{
  if('players' in msg)return msg
  const {changes,...fields}=msg
  const players=last.players.slice()
  for(let i=0;i<changes.length;i++){
    const diff=changes[i]
    for(const _ in diff){players[i]={...players[i],...diff};break}
  }
  return {...last,...fields,players}
}
