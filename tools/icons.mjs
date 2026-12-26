// Renders the app icons in public/ from the crest drawing used in public/crest.svg.
// Usage: node tools/icons.mjs
import {chromium} from 'playwright-core'
import {fileURLToPath} from 'node:url'
const out=fileURLToPath(new URL('../public',import.meta.url))
const marks='<path d="M26 5C1 4 0 42 26 42Q39 42 43 29C21 45 7 14 26 5" fill="#ffd586"/><path d="M33 6l3 9 8 3-8 3-3 9-3-9-9-3 9-3z" fill="#72fff9"/>'
const round='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect rx="11" width="48" height="48" fill="#081628"/>'+marks+'</svg>'
const full='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="#081628"/><g transform="translate(24 24) scale(.72) translate(-24 -24)">'+marks+'</g></svg>'
const b=await chromium.launch({channel:'chrome',headless:true})
for(const [name,size,svg] of [['icon-192',192,round],['icon-512',512,round],['icon-maskable-512',512,full],['icon-180',180,full]]){
 const p=await b.newPage({viewport:{width:size,height:size},deviceScaleFactor:1})
 await p.setContent('<style>html,body{margin:0;background:transparent}svg{display:block;width:'+size+'px;height:'+size+'px}</style>'+svg)
 await p.screenshot({path:out+'/'+name+'.png',omitBackground:true});await p.close()
}
await b.close()
