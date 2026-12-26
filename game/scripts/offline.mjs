import {readFileSync,writeFileSync} from 'node:fs'
let html=readFileSync('dist/index.html','utf8')
const file=asset=>readFileSync('dist/'+asset.replace(/^\.?\//,''),'utf8')
html=html.replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/,(_,url)=>'<style>'+file(url)+'</style>')
html=html.replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/,(_,url)=>{
  const code=file(url).replace(/\/\/# sourceMappingURL=.*$/gm,'').replace(/<\/script/gi,'<\\/script')
  return '<script type="module">'+code+'</script>'
})
if(!html.includes('<style>')||html.length<100000)throw Error('Expected a single JS and CSS bundle')
const license=readFileSync('node_modules/three/LICENSE','utf8')
writeFileSync('../index.html',html+'\n<!--\n'+license+'\n-->\n')
writeFileSync('../无敌恐怖圣诞杀手.html',html+'\n<!--\n'+license+'\n-->\n')
// A direct, self-contained entry to the extra chapter, including the factory switch.
writeFileSync('../纸嫁夜.html',html.replace('<body>','<body data-start="manor">')+'\n<!--\n'+license+'\n-->\n')
