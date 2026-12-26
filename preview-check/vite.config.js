import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
export default { plugins: [{ name:'preview-cloud', enforce:'pre',
  resolveId(source, importer) { if(source==='./cloud' && importer?.replaceAll('\\','/').includes('/src/')) return '\0preview-cloud' },
  load(id) { if(id==='\0preview-cloud') return readFileSync(resolve('preview-check/mock-cloud.js'),'utf8') }
},react()] }
