import type {State,Player} from './lan-rules'

// SSE is ordered. A new stream and every phase begin with a complete keyframe.
export type Patch=Partial<Omit<State,'players'>>&{changes:Partial<Player>[]}
export function delta(last:State|undefined,next:State):Patch|State{
  if(!last||last.phase!==next.phase||last.players.length!==next.players.length||
    last.players.some((p,i)=>next.players[i].id!==p.id))return next
  const patch:Patch={changes:next.players.map((p,i)=>{
    const prev=last.players[i],diff:Partial<Player>={}
    for(const key in p){
      const k=key as keyof Player
      if(prev[k]!==p[k])Reflect.set(diff,k,p[k])
    }
    return diff
  })}
  for(const k of Object.keys(next) as (keyof State)[]){
    if(k==='players')continue
    const a=last[k],b=next[k]
    if(a!==b&&(!Array.isArray(b)||!Array.isArray(a)||a.length!==b.length||b.some((v,i)=>v!==a[i])))Reflect.set(patch,k,b)
  }
  return patch
}
export function merge(last:State,msg:State|Patch):State{
  if('players' in msg)return msg
  const {changes,...fields}=msg
  return {...last,...fields,players:last.players.map((p,i)=>(Object.keys(changes[i]).length?{...p,...changes[i]}:p))}
}
