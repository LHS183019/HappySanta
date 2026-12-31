const key='hs-mouse-scale'
export let sensitivity=1
try{
  const n=Number(localStorage.getItem(key))
  if(n>=.25&&n<=3)sensitivity=n
}catch{/* session only */}
export function mouseControl(host:HTMLElement){
  host.innerHTML='<label style="color:inherit;font:inherit">鼠标灵敏度　<output></output><br><input aria-label="鼠标灵敏度" type="range" min="25" max="300" step="5" style="width:min(100%,18em);accent-color:#d89c54;cursor:pointer"></label>'
  const slider=host.querySelector('input')!,out=host.querySelector('output')!
  slider.value=String(Math.round(sensitivity*100))
  out.value=slider.value+'%'
  slider.oninput=()=>{
    sensitivity=Number(slider.value)/100;out.value=slider.value+'%'
    try{localStorage.setItem(key,String(sensitivity))}catch{/* session only */}
  }
}
