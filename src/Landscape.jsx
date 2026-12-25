export default function Landscape() {
  return <svg className="quote-landscape" viewBox="0 0 420 90" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="land-far" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#86aa8d" /><stop offset="1" stopColor="#bed0b1" /></linearGradient>
      <linearGradient id="land-near" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#477956" /><stop offset="1" stopColor="#72936d" /></linearGradient>
    </defs>
    <circle cx="331" cy="20" r="15" fill="#e7ab58" opacity=".9" />
    <path d="m44 90 75-34 35 12 64-53 58 45 31-25 62 40 51-23v38Z" fill="url(#land-far)" />
    <path d="m154 68 64-53-18 32 19-10 31 22-32-44 58 45-30-10-27-22Z" fill="#739a7e" opacity=".75" />
    <path d="m218 15-20 19 17-7 8 7 12 2Z" fill="#d7dfc9" />
    <path d="M0 90c50-8 76-14 112-13s61-19 91-16 51 16 80 10 48-12 71-8 45 8 66 2v25Z" fill="#91ac84" />
    <path d="M111 90c57-8 89-13 123-17s50 2 82-5 59-15 104-13v35Z" fill="url(#land-near)" />
    {[{x:344,y:88,s:1},{x:365,y:90,s:1.25},{x:389,y:89,s:1.55},{x:409,y:90,s:1.1},{x:326,y:90,s:.65},{x:378,y:90,s:.8}].map(({x,y,s}) =>
      <path key={x} transform={'translate('+x+' '+y+') scale('+s+')'} d="M-2 0v-8h-10l8-11h-6l8-12h-4l6-13 6 13H2l8 12H4l8 11H2v8Z" fill="#315f45" />)}
  </svg>
}
