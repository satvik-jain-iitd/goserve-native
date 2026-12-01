import sys, pathlib
from playwright.sync_api import sync_playwright
# ponytail: rough checks (font size, overflow, contrast vs nearest opaque bg, pills, overlap); eyes still read the PNG.
JS = r"""
() => {
 const out=[]; const P=s=>s.match(/[\d.]+/g).map(Number);
 const lum=c=>{const [r,g,b]=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
 const bg=e=>{for(;e;e=e.parentElement){const c=P(getComputedStyle(e).backgroundColor);if(c.length<4||c[3]>0.9)if(!(c.length==4&&c[3]==0))return c}return [255,255,255]};
 const vw=innerWidth,vh=innerHeight; const texts=[];
 for(const e of document.body.querySelectorAll('*')){
  const s=getComputedStyle(e), r=e.getBoundingClientRect(); if(!r.width) continue;
  if(r.right>vw+1||r.bottom>vh+1||r.left<-1||r.top<-1) out.push('offscreen '+e.className+' '+e.textContent.slice(0,30));
  const p=e.parentElement; if(p&&p!==document.body&&getComputedStyle(p).overflow=='visible'){const q=p.getBoundingClientRect(); if(r.right>q.right+1.5||r.bottom>q.bottom+1.5||r.left<q.left-1.5||r.top<q.top-1.5) out.push('outside-parent '+e.className+' "'+e.textContent.slice(0,30)+'"')}
  if(parseFloat(s.borderLeftWidth)>=3&&parseFloat(s.borderRightWidth)<1) out.push('accent-border '+e.className);
  if((e.classList.contains('btn')||e.classList.contains('chip'))){ if(s.whiteSpace!='nowrap') out.push('wrap '+e.textContent); if(parseFloat(s.borderTopLeftRadius)>8&&e.classList.contains('btn')) out.push('pill '+e.textContent)}
  const own=[...e.childNodes].some(n=>n.nodeType==3&&n.textContent.trim()); if(!own) continue;
  if(parseFloat(s.fontSize)<12) out.push('small '+s.fontSize+' "'+e.textContent.slice(0,30)+'"');
  const fg=P(s.color), b=bg(e); const L1=lum(fg),L2=lum(b); const cr=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);
  if(cr<4.5) out.push('contrast '+cr.toFixed(2)+' "'+e.textContent.trim().slice(0,30)+'"');
  texts.push([e,r]);
 }
 for(let i=0;i<texts.length;i++)for(let j=i+1;j<texts.length;j++){const[a,ra]=texts[i],[b,rb]=texts[j]; if(a.contains(b)||b.contains(a)) continue;
  const ox=Math.min(ra.right,rb.right)-Math.max(ra.left,rb.left), oy=Math.min(ra.bottom,rb.bottom)-Math.max(ra.top,rb.top); if(ox>2&&oy>2) out.push('overlap "'+a.textContent.slice(0,20)+'" / "'+b.textContent.slice(0,20)+'"')}
 return out;
}"""
d = pathlib.Path(__file__).parent
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
    pg = br.new_page(viewport={'width': 900, 'height': int(sys.argv[2]) if len(sys.argv) > 2 and sys.argv[2].isdigit() else 420})
    for n in sys.argv[1].split(','):
        pg.goto((d / f'M{n}.html').as_uri())
        for m in pg.evaluate(JS): print(n, m)
    br.close()
