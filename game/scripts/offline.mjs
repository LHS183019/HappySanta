import {readFileSync,writeFileSync} from 'node:fs'
import {build} from 'vite'
let html=readFileSync('dist/index.html','utf8')
const file=asset=>readFileSync('dist/'+asset.replace(/^\.?\//,''),'utf8')
html=html.replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/,(_,url)=>'<style>'+file(url)+'</style>')
html=html.replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/,(_,url)=>{
  const code=file(url).replace(/\/\/# sourceMappingURL=.*$/gm,'').replace(/<\/script/gi,'<\\/script')
  return '<script type="module">'+code+'</script>'
})
if(!html.includes('<style>')||html.length<100000)throw Error('Expected a single JS and CSS bundle')
const license=readFileSync('node_modules/three/LICENSE','utf8')+'\n\nReceipt lettering / Ma Shan Zheng subset\n'+readFileSync('src/MaShanZheng-OFL.txt','utf8')
writeFileSync('../index.html',html+'\n<!--\n'+license+'\n-->\n')
writeFileSync('../无敌恐怖圣诞杀手.html',html+'\n<!--\n'+license+'\n-->\n')
// A direct, self-contained entry to the extra chapter, including the factory switch.
writeFileSync('../纸嫁夜.html',html.replace('<body>','<body data-start="manor">')+'\n<!--\n'+license+'\n-->\n')
writeFileSync('../终战预览.html',html.replace('<body>','<body data-start="duel">')+'\n<!--\n'+license+'\n-->\n')
// The extra tools run from file:// without a server or external assets.
for(const [template,entry,target] of [
  ['showcase','showcase','三姐妹造型室'],
  ['map-editor','map-editor','地图编辑器'],
  ['style-lab','style-lab','画面调节器'],
  ['failure-editor','failure-editor','失败文案编辑器']
]){
  const [{output}]=await build({configFile:false,logLevel:'error',build:{
    write:false,lib:{entry:'src/'+entry+'.ts',name:'HappySantaTool',formats:['iife']}
  }})
  const html=readFileSync(template+'.html','utf8').replace('<script type="module" src="./src/'+entry+'.ts"></script>',
    ()=>'<script>'+output[0].code.replace(/<\/script/gi,'<\\/script')+'</script>')
  writeFileSync('../'+target+'.html',html+'\n<!--\n'+license+'\n-->\n')
}
