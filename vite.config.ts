import {defineConfig} from 'vite'
import {VitePWA} from 'vite-plugin-pwa'

// Installable and playable offline (single player, same keyboard and the Chronicle; online play still needs the server).
// The page itself is fetched from the network first, so a new build shows on the next load instead of the one after.
export default defineConfig({
 build:{rollupOptions:{output:{manualChunks(id){
  if(/\/i18n\/(chronicle|levels|quest|ui|arena)\.ts$/.test(id))return 'arabic-catalog'
 }}}},
 plugins:[VitePWA({
  registerType:'autoUpdate',
  injectRegister:'script',
  includeAssets:[],
  manifest:{
   name:'The Turning Tide',
   short_name:'Turning Tide',
   description:'A two-player puzzle platformer about Fire and Water couriers.',
   theme_color:'#070f22',
   background_color:'#070f22',
   display:'fullscreen',
   display_override:['fullscreen','standalone'],
   orientation:'landscape',
   categories:['games'],
   icons:[
    {src:'/icon-192.png',sizes:'192x192',type:'image/png'},
    {src:'/icon-512.png',sizes:'512x512',type:'image/png'},
    {src:'/icon-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'},
   ],
  },
  workbox:{
   // Code, fonts, art and interface sounds are stored on the first visit. Music is stored as each track is first played.
   globPatterns:['assets/*.{js,css,woff2}','*.{png,svg}','ar.webmanifest','ui/*.{wav,png}','quest/*.png'],
   maximumFileSizeToCacheInBytes:4*1024*1024,
   navigateFallback:null,
   cleanupOutdatedCaches:true,
   clientsClaim:true,
   skipWaiting:true,
   runtimeCaching:[
    {urlPattern:({request})=>request.mode==='navigate',handler:'NetworkFirst',options:{cacheName:'tide-page',networkTimeoutSeconds:4}},
    {urlPattern:({url,sameOrigin})=>sameOrigin&&/^\/[^/]+\.(mp3|wav)$/.test(url.pathname),handler:'StaleWhileRevalidate',options:{cacheName:'tide-music'}},
   ],
  },
 })],
})
