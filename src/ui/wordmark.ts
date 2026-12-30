// The title, set in the display face. "Turning" burns and "Tide" runs cold, and a hairline of each element
// sweeps around the other word: the ember stroke falls from the top left, the tide stroke rises from the bottom right.
// The letters are live text in the page's display font, so they stay sharp at every size.
export const wordmark=`<svg viewBox="0 0 200 112" aria-hidden="true">
 <defs>
  <linearGradient id="fire-ink" x2="0" y2="1">
   <stop stop-color="#fff6cf"/><stop offset=".34" stop-color="#ffc35a"/><stop offset=".66" stop-color="#ff6a2b"/><stop offset="1" stop-color="#b81a10"/>
  </linearGradient>
  <linearGradient id="water-ink" x2="0" y2="1">
   <stop stop-color="#f4ffff"/><stop offset=".36" stop-color="#8af3ff"/><stop offset=".68" stop-color="#22a8f6"/><stop offset="1" stop-color="#1c3fc8"/>
  </linearGradient>
  <linearGradient id="fire-line" gradientUnits="userSpaceOnUse" x1="10" y1="20" x2="150" y2="80">
   <stop stop-color="#ffc35a"/><stop offset=".7" stop-color="#ff6a2b"/><stop offset="1" stop-color="#ff6a2b" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="water-line" gradientUnits="userSpaceOnUse" x1="190" y1="96" x2="50" y2="40">
   <stop stop-color="#8af3ff"/><stop offset=".7" stop-color="#22a8f6"/><stop offset="1" stop-color="#22a8f6" stop-opacity="0"/>
  </linearGradient>
 </defs>
 <g fill="none" stroke-linecap="round">
  <g stroke="#05060d" stroke-width="3.4" opacity=".85">
   <path d="M66 12C30 4 4 22 8 44c3 18 26 26 50 22 34-6 70-2 108 8"/>
   <path d="M132 102c38 8 64-8 62-30-2-18-22-28-48-24-36 6-72 2-110-8"/>
  </g>
  <path d="M66 12C30 4 4 22 8 44c3 18 26 26 50 22 34-6 70-2 108 8" stroke="url(#fire-line)" stroke-width="1.5"/>
  <path d="M132 102c38 8 64-8 62-30-2-18-22-28-48-24-36 6-72 2-110-8" stroke="url(#water-line)" stroke-width="1.5"/>
 </g>
 <g font-family="Grenze,Georgia,serif" paint-order="stroke" stroke="#05060d" stroke-linejoin="round">
  <text x="100" y="15" text-anchor="middle" font-size="12" font-weight="700" fill="#f4f0e8" stroke-width="3" letter-spacing="7">THE</text>
  <text x="97" y="60" text-anchor="middle" font-weight="900" fill="url(#fire-ink)" stroke-width="4.5" letter-spacing="1.5"><tspan font-size="56">T</tspan><tspan font-size="41">URNING</tspan></text>
  <text x="106" y="106" text-anchor="middle" font-weight="900" fill="url(#water-ink)" stroke-width="4.5" letter-spacing="3"><tspan font-size="62">T</tspan><tspan font-size="47">IDE</tspan></text>
 </g>
</svg>`
