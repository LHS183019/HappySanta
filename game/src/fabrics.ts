import * as T from 'three'
import cloth from './winter-fabrics.webp?inline'

const atlas=new T.TextureLoader().load(cloth)
atlas.colorSpace=T.SRGBColorSpace
const swatches=new Map<number,T.MeshLambertMaterial>()
export function winter(i:number){
  if(!swatches.has(i)){
    const map=atlas.clone()
    map.repeat.set(.484,.484)
    map.offset.set(.008+(i%2)*.5,.008+(i<2?.5:0))
    swatches.set(i,new T.MeshLambertMaterial({map,side:T.DoubleSide}))
  }
  return swatches.get(i)!
}
export function dress(mesh:T.Mesh,i:number){
  // Work on a copy so changing a costume cannot change the studio's UVs.
  mesh.geometry=mesh.geometry.clone()
  const uv=mesh.geometry.getAttribute('uv')
  for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*2%1,uv.getY(k)*2%1)
  mesh.material=winter(i)
}
const outfits=new Map<number,T.MeshLambertMaterial>()
// Both halves are cut from the same fabric. Keep lettering off the sleeves.
export function uniform(mesh:T.Mesh,id:number,part:'coat'|'sleeve'|'shorts'|'number'='coat'){
  const key=id*4+['coat','sleeve','shorts','number'].indexOf(part)
  if(!outfits.has(key)){
    const canvas=document.createElement('canvas')
    canvas.width=1024;canvas.height=512
    const c=canvas.getContext('2d')!,map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    function patch(color:string,...points:number[]){
      c.fillStyle=color;c.beginPath()
      for(let k=0;k<points.length;k+=2)c.lineTo(points[k],points[k+1])
      c.closePath();c.fill()
    }
    function print(value:string,x:number,y:number,font:string,color='#f9f7ec'){
      c.font=font;c.fillStyle=color;c.fillText(value,x,y)
    }
    const paint=()=>{
      const mint='#89ebdc',navy='#151e38',cream='#fff7df',brown='#874122'
      c.textAlign='center'
      c.fillStyle=[navy,'#f5f1e7',part==='sleeve'?cream:brown][id]
      c.fillRect(0,0,1024,512)
      if(part==='shorts'||part==='number'){
        c.fillStyle='#171a25';c.fillRect(0,224,1024,155)
        c.fillStyle='#ece9dd';c.fillRect(0,379,1024,133)
        c.fillStyle=mint
        for(const x of [0,512]){
          c.fillRect(x,208,512,16)
          patch(mint,x,64,x+80,224,x,224)
          patch(mint,x+512,64,x+432,224,x+512,224)
        }
        if(part==='number'){
          c.save();c.scale(2.6,1);print('20',98,183,'bold 65px Arial');c.restore()
        }
      }else if(part==='sleeve'){
        c.fillStyle=id===1?'#dedbd4':'#eacb90';c.fillRect(0,444,1024,10)
        c.fillStyle=id===1?'#fbf8ee':'#fff1be';c.fillRect(0,454,1024,58)
      }else if(id===0){
        for(const x of [0,512]){
          patch(mint,x,76,x+68,239,x+36,370,x,352)
          patch(mint,x+512,76,x+444,239,x+476,370,x+512,352)
          patch(navy,x,142,x+42,235,x,289)
          patch(navy,x+512,142,x+470,235,x+512,289)
        }
        patch(mint,142,0,256,85,370,0)
        patch('#13131f',155,0,256,69,357,0)
        print('老 许',768,132,'bold 54px SimHei')
        print('20',768,338,'bold 230px Arial')
        c.strokeStyle='#f3f5ed';c.lineWidth=6;c.lineJoin='round'
        c.stroke(new Path2D('M197 165L194 126L231 144Q252 136 280 144L311 126L308 165Q345 224 254 227Q163 224 197 165Z M219 224L213 275L282 275L286 224 M236 177V193 M274 177V193 M244 202Q254 211 264 202 M278 250L341 191 M312 206L336 231'))
        c.beginPath();c.arc(187,252,23,0,Math.PI*2);c.stroke()
        print('NIGHT SHIFT',253,310,'bold 22px Arial')
      }else if(id===1){
        patch('#fffef4',166,0,345,0,314,512,183,512)
        for(let j=0;j<9;j++)for(let k=0;k<3;k++)print((j+k)%2?'Y':'N',201+k*50+j%2*13,51+j*54,'italic bold 30px Georgia',navy)
        for(const x of [163,341]){
          c.fillStyle='#bfbcb3';c.fillRect(x,0,7,512)
          c.fillStyle='#fffef4';c.fillRect(x-11,0,8,512)
        }
        print('101',390,177,'italic bold 34px Arial','#7c2227')
        c.fillStyle=navy;c.fillRect(383,186,28,4)
      }else{
        patch(cream,112,0,399,0,293,211,219,211)
        for(const x of [45,448,557,960]){
          c.fillStyle='#522418';c.fillRect(x,0,10,512)
          c.fillStyle='#deb276';c.fillRect(x+4,0,2,512)
        }
        c.fillStyle='#49241f';c.fillRect(221,210,70,302)
        for(let i=0;i<7;i++){
          const y=211+i*42
          patch('#e7ba7a',214,y,214,y+6,297,y+41,297,y+35)
          patch('#e7ba7a',297,y,297,y+6,214,y+41,214,y+35)
        }
        c.fillStyle='#41231c';c.fillRect(0,352,1024,43)
        c.strokeStyle='#f0bb66';c.lineWidth=9;c.strokeRect(215,350,82,48)
      }
      if(atlas.image?.width){
        c.globalCompositeOperation='soft-light';c.globalAlpha=.6
        for(const x of [0,512])c.drawImage(atlas.image,520,8,496,496,x,0,512,512)
        c.globalCompositeOperation='source-over';c.globalAlpha=1
      }
      map.needsUpdate=true
    }
    paint()
    if(!atlas.image?.width){const image=new Image();image.onload=paint;image.src=cloth}
    outfits.set(key,new T.MeshLambertMaterial({map,side:T.DoubleSide}))
  }
  // Preserve the position buffer held by drape() while remapping this rig's UVs.
  const uv=mesh.geometry.getAttribute('uv')
  if(part==='coat'||part==='sleeve')for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*2)
  mesh.material=outfits.get(key)!
}
