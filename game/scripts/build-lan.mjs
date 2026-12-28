import {build} from 'vite'
await build({configFile:false,base:'./',publicDir:false,build:{
  outDir:'dist/lan',assetsInlineLimit:16384,rollupOptions:{input:'lan.html'}
}})
await build({configFile:false,publicDir:false,build:{
  ssr:'src/lan-server.ts',outDir:'dist/lan-host',rollupOptions:{output:{entryFileNames:'server.mjs'}}
}})
