// Only the dev server exposes the existing LAN actor for these local stills.
import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
const out='../wiki/images'
mkdirSync(out,{recursive:true})
const vite=await createServer({server:{host:'127.0.0.1',port:25437},logLevel:'error',plugins:[{
  name:'cast-stills',enforce:'pre',
  transform(code,id){if(id.endsWith('/src/lan-art.ts'))return code+'\nexport {actor}\n'},
  configureServer(v){v.middlewares.use('/stills.html',(_,res)=>{res.setHeader('Content-Type','text/html');res.end('<body></body>')})}
}]})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-proxy-server','--enable-unsafe-swiftshader']})
try{
  await vite.listen()
  const page=await browser.newPage()
  await page.goto(vite.resolvedUrls.local[0]+'stills.html')
  await page.evaluate(async()=>{
    const [T,{actor},{member}]=await Promise.all([import('/node_modules/three/build/three.module.js'),import('/src/lan-art.ts'),import('/src/lan-rules.ts')])
    const render=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.05,40)
    const light=new T.DirectionalLight(0xffebd4,2.25)
    light.position.set(-4,5,3)
    const rim=new T.DirectionalLight(0xffbe69,3)
    rim.position.set(4,3,-3)
    scene.add(light,rim,new T.HemisphereLight(0xfff8e5,0x8f7290,1.56))
    window.pose=(id,action)=>{
      const a=actor(id),p=member(1,'',id>=3&&id<=8)
      Object.assign(p,{hero:id,moving:action&&id!==3,run:action&&id!==3})
      scene.add(a.root)
      a.root.rotation.y=action?([.23,-.36,.38,-.12,0,0,0,0,0,-.25][id]):.16
      a.update(action?1.553:1.5,p)
      a.root.updateMatrixWorld()
      const bounds=new T.Box3(),tmp=new T.Box3()
      a.figure.traverseVisible(m=>{
        if(!m.isMesh)return
        if(m.isSkinnedMesh){m.computeBoundingBox();tmp.copy(m.boundingBox)}
        else{m.geometry.computeBoundingBox();tmp.copy(m.geometry.boundingBox)}
        bounds.union(tmp.applyMatrix4(m.matrixWorld))
      })
      const h=Math.max(bounds.max.y-bounds.min.y,bounds.max.x-bounds.min.x)*.55
      const x=(bounds.min.x+bounds.max.x)/2,y=(bounds.min.y+bounds.max.y)/2
      camera.position.set(x,y+.06,6);camera.lookAt(x,y,0)
      camera.top=camera.right=h;camera.left=camera.bottom=-h;camera.updateProjectionMatrix()
      for(const o of a.root.children)if(o!==a.figure)o.visible=false
      render.setSize(action?1440:600,action?1440:600)
      render.render(scene,camera);scene.remove(a.root)
      return render.domElement.toDataURL('image/png').split(',')[1]
    }
  })
  for(const i of [0,1,2,3,4,5,6,7,8,9])for(const mode of i<4||i===9?[false,true]:[false]){
    const png=await page.evaluate(([i,m])=>window.pose(i,m),[i,mode])
    writeFileSync((mode?'dist/pose-':out+'/hero-')+i+'.png',Buffer.from(png,'base64'))
    console.log(i,mode,png.length)
  }
}finally{await browser.close();await vite.close()}
