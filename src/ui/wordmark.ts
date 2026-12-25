// Pixel lettering in a ten-unit grid, with a stepped bevel and two enamel colours.
const letters:Record<string,string>={
 T:'M0 0H10V3H7V11H3V3H0Z',
 U:'M0 0H3V8H7V0H10V9H9V10H8V11H2V10H1V9H0Z',
 R:'M0 0H8V1H9V2H10V6H9V7H8V8H9V9H10V11H6V9H5V8H3V11H0ZM3 3V5H7V3Z',
 N:'M0 0H3V2H4V3H5V4H6V5H7V0H10V11H7V9H6V8H5V7H4V6H3V11H0Z',
 I:'M0 0H6V2H5V9H6V11H0V9H1V2H0Z',
 G:'M2 0H9V1H10V3H3V8H7V7H5V5H10V10H9V11H2V10H1V9H0V2H1V1H2Z',
 D:'M0 0H7V1H8V2H9V3H10V8H9V9H8V10H7V11H0ZM3 3V8H6V7H7V4H6V3Z',
 E:'M0 0H9V3H3V4H8V7H3V8H9V11H0Z'
}
function line(word:string,y:number,size:number,face:string,edge:string){
 let x=0
 const shapes=[...word].map(l=>{
  const glyph='<path transform="translate('+x+' 0)" d="'+letters[l]+'"/>'
  x+=(l==='I'?6:l==='E'?9:10)+1
  return glyph
 }).join('')
 return `<g transform="translate(${(100-(x-1)*size)/2} ${y}) scale(${size})" fill-rule="evenodd">
   <g id="${face}">${shapes}</g>
   <use href="#${face}" stroke="#070a28" stroke-width="1.6" y="1.2"/>
   <use href="#${face}" stroke="#070a28" stroke-width="1.6"/>
   <use href="#${face}" fill="${edge}" y="1.15"/>
   <use href="#${face}" fill="url(#${face}-ink)"/>
  </g>`
}
export const wordmark=`<svg viewBox="0 0 100 49" aria-hidden="true">
 <defs>
  <linearGradient id="sun-ink" x2="0" y2="1">
   <stop stop-color="#fffde4"/><stop offset=".5" stop-color="#ffeb98"/><stop offset=".51" stop-color="#ffcf59"/><stop offset="1" stop-color="#ff982d"/>
  </linearGradient>
  <linearGradient id="sea-ink" x2="0" y2="1">
   <stop stop-color="#f6ffff"/><stop offset=".49" stop-color="#99ffff"/><stop offset=".5" stop-color="#59e8ff"/><stop offset="1" stop-color="#18a4fc"/>
  </linearGradient>
  <path id="fin" d="M1 26h10v2h3v2h-4v-1H5v-1H1zm4 5h7v1h2v2H9v-1H5zm5 5h4v3h-2v-1h-2z"/>
 </defs>
 <text x="50.6" y="5" text-anchor="middle" fill="#fff2c4" font-size="6" font-weight="900" letter-spacing="1.2">THE</text>
 <path fill="#ffd06e" d="M17 3h18v-1h2V1h1v1h1v2h-1v1h-1V4h-2v-.5H17zM83 3H65v-1h-2V1h-1v1h-1v2h1v1h1V4h2v-.5h18z"/>
 ${line('TURNING',8,1.32,'sun','#ba4b26')}
 ${line('TIDE',25,1.8,'sea','#3043ad')}
 <g fill="#7df8ff"><use href="#fin"/><use href="#fin" transform="translate(100 0) scale(-1 1)"/></g>
</svg>`
