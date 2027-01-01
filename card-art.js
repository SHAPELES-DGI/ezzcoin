(()=>{"use strict";
const root=new URL("./",document.currentScript.src);let cards={},ids={},pending,partial=false,full=false,more=null;const known=new Set();
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// Revalidated by ETag: an unchanged file costs a few bytes. A forced reload reuses data under 5 minutes old.
async function read(name){if(name==="card-ids.json"&&window.EzzcoinsMarket?.fetchSharedData)return window.EzzcoinsMarket.fetchSharedData(name);const r=await fetch(new URL("data/"+name,root),{cache:"no-cache"});if(!r.ok)throw Error(name);return r.json()}
let loadedAt=0;
async function load(force=false){if(force&&Date.now()-loadedAt>3e5)pending=null;if(!pending)pending=Promise.all([read("card-renders.json"),read("card-ids.json")]).then(([a,b])=>{cards=a;ids=b;loadedAt=Date.now();partial=false;full=true;return a}).catch(e=>{pending=null;throw e});return pending}
// The home page first adds only the pictures its rows show (data/home-cards.json). A card outside that slice
// loads the full list once, then "ezzcoins:card-art" tells the page to draw its rows again.
function add(slice){if(!slice)return;if(slice.bundle===2&&!photoReady){photoCatalogue={...slice.portraits};photoIds={...slice.cardIds};photoNames={...slice.cardNames};}if(full)return;Object.assign(cards,slice.renders||{});Object.assign(ids,slice.cardIds||{});for(const k of Object.keys(slice.renders||{}))known.add(k);for(const k of slice.none||[])known.add(String(k));partial=true}
function loadRest(){if(more)return;more=load(true).then(()=>window.dispatchEvent(new CustomEvent("ezzcoins:card-art"))).catch(()=>{more=null})}
let homeP=null,homeAt=0;
function loadHome(){if(homeP&&Date.now()-homeAt<3e5)return homeP;homeAt=Date.now();return homeP=read("home-cards.json").then(t=>{add(t);return t}).catch(e=>{homeP=null;throw e})}
function get(item,key,special=false){const c=cards[String(item)]||cards[String(ids[key])]||(special?cards["f:"+key]:null)||null;if(!c&&partial&&!full&&item!=null&&!known.has(String(item)))loadRest();return c}
function html(c,cls="fc-render",name=c.name){if(c.url)return '<img class="'+cls+'" src="'+esc(window.EzzCardImg?window.EzzCardImg.local(c.url):c.url)+'" alt="'+esc(name)+' '+esc(c.ovr)+' '+esc(c.version)+' FC 27 card" loading="lazy" decoding="async">';
 const short=c.name.trim().split(/\s+/).pop(),stats=(c.stats||[]).map((n,i)=>'<span><small>'+["PAC","SHO","PAS","DRI","DEF","PHY"][i]+'</small><b>'+esc(n)+'</b></span>').join("");
 return '<div class="'+cls+' ea-item" role="img" aria-label="'+esc(c.name)+' '+esc(c.ovr)+' '+esc(c.version)+' FC 27 card"><img class="ea-frame" src="'+esc(c.frame)+'" alt=""><img class="ea-face" src="'+esc(c.portrait)+'" alt=""><div class="ea-rating">'+esc(c.ovr)+'<small>'+esc(c.pos)+'</small></div><div class="ea-name">'+esc(short)+'</div><div class="ea-stats">'+stats+'</div><div class="ea-type">'+esc(c.version)+'</div></div>'
}
// Reuse the FC 27 player-image URLs already recorded in the site's artwork catalogue.
// Exact variant images take precedence. Only use a base photo when the catalogue explicitly
// maps the special card to that player; never substitute a different player.
let photoPending, photoCatalogue={}, photoIds={}, photoNames={}, photoReady=false;
const portraitURL=url=>typeof url==="string"&&/^https:\/\/game-assets\.fut\.gg\/[^?#]*\/2027\/player-item\/27-\d+\.[0-9a-f]+\.webp$/.test(url)?url:"";
function loadPhotos(){
 if(!photoPending)photoPending=Promise.all([read("card-art.json"),read("card-ids.json"),fetch(new URL("p/cardnames.json",root),{cache:"no-cache"}).then(r=>r.ok?r.json():{}).catch(()=>({}))]).then(([p,i,n])=>{
  photoCatalogue=p||{};photoIds=i||{};photoNames=n||{};photoReady=true;return photoCatalogue;
 }).catch(e=>{photoPending=null;throw e});
 return photoPending;
}
function photoRecord(id,catalogue=photoCatalogue,mapping=photoIds,names=photoNames){
 const n=Number(id);if(!Number.isSafeInteger(n)||n<=0)return null;
 const special=n>=1e9,key=special?n-1e9:n,record=special?names[n]:null;
 const exact=[key,mapping[key],record?.art].map(k=>portraitURL(catalogue[k])).find(Boolean);
 const base=special?portraitURL(catalogue[record?.ph]):"";
 const url=exact||base;
 return url?{id:n,url,exact:Boolean(exact)}:null;
}
function playerPhoto(id){const existing=photoRecord(id);return existing?Promise.resolve(existing):loadPhotos().then(()=>photoRecord(id)).catch(()=>null)}
function photoUrl(id){return photoRecord(id)?.url||""}
function homeFallback(card){
 card.querySelector(".fc-render")?.remove();
 card.classList.remove("has-card-render");
 const existing=card.querySelector(".fc-fallback");
 if(existing){card.classList.add("no-card-render");return;}
 (partial&&known.has(String(Number(card.dataset.id)>=1e9?Number(card.dataset.id)-1e9:Number(card.dataset.id)))?Promise.resolve(photoRecord(card.dataset.id)):playerPhoto(card.dataset.id)).then(photo=>{
  if(!photo||!card.isConnected||card.querySelector(".fc-render,.fc-fallback"))return;
  const img=document.createElement("img");img.className="fc-fallback";img.alt="";img.loading="lazy";img.decoding="async";
  img.addEventListener("error",()=>{img.remove();card.classList.remove("no-card-render")},{once:true});
  card.prepend(img);card.classList.add("no-card-render");img.src=photo.url;
 });
}
// card-img.js handles its local-copy-to-existing-URL retry first. Only the final error reveals
// the original Ezzcoins layout, so a failed artwork request never hides the player information.
document.addEventListener("error",event=>{
 const img=event.target;if(!(img instanceof HTMLImageElement))return;
 const home=img.closest(".fcard[data-id]");
 if(!home)return;
 if(img.classList.contains("fc-fallback")){
  img.remove();home.classList.remove("no-card-render");return;
 }
 if(img.matches(".fc-render,.fc-render .ea-frame,.fc-render .ea-face"))homeFallback(home);
},true);
async function addDetailPhoto(){
 const match=location.pathname.match(/-(\d+)(?:\/index\.html)?\/?$/);if(!match)return;
 const side=document.querySelector(".hero .side");if(!side||side.querySelector(".ezz-portrait"))return;
 const fallback=side.querySelector(".card-fallback .fcard, .fcard.card-xl");
 const prior=fallback?.querySelector(".fc-photo");
 // Old generated pages may still contain a real-life image; remove it immediately.
 if(prior&&!portraitURL(prior.getAttribute("src"))){prior.remove();fallback.classList.remove("has-photo")}
 const photo=await playerPhoto(Number(match[1]));if(!photo||!side.isConnected||side.querySelector(".ezz-portrait"))return;
 const name=document.querySelector("h1")?.textContent.trim()||"Player";
 const figure=document.createElement("figure");figure.className="ezz-portrait";
 const img=document.createElement("img");img.alt="FC 27 player image of "+name;img.width=180;img.height=180;img.loading="lazy";img.decoding="async";
 const caption=document.createElement("figcaption");caption.textContent=photo.exact?"FC 27 player image · FUT.GG":"FC 27 base-player image · FUT.GG";
 img.addEventListener("error",()=>figure.remove(),{once:true});figure.append(img,caption);
 side.append(figure);img.src=photo.url;
 // Keep the fallback card consistent with the exact FC 27 portrait, not a real-life photo.
 if(fallback){
  let face=fallback.querySelector(".fc-photo");
  if(!face){face=document.createElement("img");face.className="fc-photo";face.alt="";face.loading="lazy";face.decoding="async";fallback.prepend(face);}
  face.addEventListener("error",()=>{face.remove();fallback.classList.remove("has-photo")},{once:true});
  fallback.classList.add("has-photo");face.src=photo.url;
 }
}
const style=document.createElement("style");style.textContent=`
.fcard.has-card-render{background:transparent!important;box-shadow:none!important;border-radius:0!important}
.fcard.has-card-render:after,.fcard.has-card-render>.fc-sil,.fcard.has-card-render>.fc-mono,.fcard.has-card-render>.fc-fallback{display:none!important}
.fc-render{object-fit:contain!important;border-radius:0!important}
.ea-item{position:relative;container-type:inline-size;isolation:isolate;color:#fff5c8;font-family:Arial,sans-serif;aspect-ratio:300/420}
.fc-render.ea-item{position:absolute;inset:0;width:100%;height:100%}
.ea-item .ea-frame{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;z-index:0}
.ea-item .ea-face{position:absolute;top:21%;left:24%;width:64%;height:46%;object-fit:contain;object-position:bottom;z-index:1}
.ea-rating{position:absolute;left:12%;top:16%;z-index:2;font-size:12cqw;font-weight:800;line-height:1}
.ea-rating small{display:block;font-size:.53em;margin-top:3px}
.ea-name{position:absolute;left:8%;right:8%;top:65%;text-align:center;z-index:2;font-size:8cqw;font-weight:700;line-height:1}
.ea-stats{position:absolute;left:12%;right:12%;top:74%;display:grid;grid-template-columns:repeat(6,1fr);gap:2px;z-index:2;text-align:center}
.ea-stats small{display:block;font-size:3.8cqw;font-weight:700}.ea-stats b{display:block;font-size:5.8cqw;line-height:1.1}
.ea-type{position:absolute;left:12%;right:12%;top:86%;text-align:center;font-size:3.4cqw;font-weight:bold;z-index:2}
.card-art.ea-item{width:184px;max-width:100%;height:auto;min-height:0}
.ezz-portrait{width:184px;max-width:100%;margin:18px auto 0;text-align:left}
.pl-art img.pl-photo{object-fit:contain!important;object-position:center bottom!important}
.ezz-portrait img{display:block;width:100%;height:auto;aspect-ratio:1;object-fit:contain;object-position:center bottom;border-radius:12px;background:#17223b}
.ezz-portrait figcaption{font-size:11px;line-height:1.4;overflow-wrap:anywhere;margin-top:6px;color:var(--muted,#aab5c9)}
.ezz-portrait a{color:inherit;text-decoration:underline}
`;document.head.append(style);
async function repairDetail(){
 const match=location.pathname.match(/-(\d+)(?:\/index\.html)?\/?$/);if(!match)return;
 const current=document.querySelector(".card-art");if(!current)return;
 // Generated pages already have a complete image and their own fallback. Don't discard it or its
 // error handler merely because the catalogue has finished loading.
 if(current.tagName==="IMG")return;
 await load();
 const id=Number(match[1]),special=id>=1e9,key=special?id-1e9:id;
 const c=get(Number(document.getElementById("px")?.dataset.item)||ids[key]||key,key,special);
 if(!c?.url)return; // keep the existing Ezzcoins-designed fallback for missing artwork
 const next=current.nextElementSibling,box=document.createElement("div");box.innerHTML=html(c,"card-art");
 const replacement=box.firstElementChild;replacement.loading="eager";
 if(next?.classList.contains("card-fallback")){
  replacement.addEventListener("load",()=>{replacement.hidden=false;next.hidden=true},{once:true});
  replacement.addEventListener("error",event=>{if(event.defaultPrevented)return;replacement.hidden=true;next.hidden=false;},{once:true});
  // Show the original layout until the picture has actually loaded.
  replacement.hidden=true;next.hidden=false;
 }
 current.replaceWith(replacement);
 if(replacement.complete&&replacement.naturalWidth){replacement.hidden=false;if(next?.classList.contains("card-fallback"))next.hidden=true}
}
window.EzzcoinsCardArt={load,loadHome,get,html,add,playerPhoto,loadPhotos,photoUrl,get photosReady(){return photoReady},get full(){return full}};
const initDetail=()=>{repairDetail().catch(()=>{});addDetailPhoto().catch(()=>{});};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initDetail,{once:true});else initDetail();
})();

/* Real EA PlayStyle glyphs, sourced from FUT.GG's FC 27 PlayStyle reference. */
(()=>{
 const script=document.currentScript;
 const sprite=new URL('playstyle-icons.svg?v=20261006-1',script?.src||location.href).href;
 const aliases={'game changer':'gamechanger','rush out':'1v1 close down','tiki-taka':'tiki taka','aerial':'aerial fortress','power header':'precision header'};
 const styles={"acrobatic": "acrobatic", "chip shot": "chip-shot", "dead ball": "dead-ball", "finesse shot": "finesse-shot", "gamechanger": "game-changer", "low driven shot": "low-driven-shot", "power shot": "power-shot", "precision header": "precision-header", "incisive pass": "incisive-pass", "inventive": "inventive", "long ball pass": "long-ball-pass", "pinged pass": "pinged-pass", "tiki taka": "tiki-taka", "whipped pass": "whipped-pass", "first touch": "first-touch", "press proven": "press-proven", "rapid": "rapid", "technical": "technical", "trickster": "trickster", "aerial fortress": "aerial-fortress", "anticipate": "anticipate", "block": "block", "intercept": "intercept", "jockey": "jockey", "slide tackle": "slide-tackle", "bruiser": "bruiser", "enforcer": "enforcer", "long throw": "long-throw", "quick step": "quick-step", "relentless": "relentless", "1v1 close down": "rush-out", "cross claimer": "cross-claimer", "deflector": "deflector", "far reach": "far-reach", "far throw": "far-throw", "footwork": "footwork"};
 function key(name){const n=name.replace(/[+✦]/g,'').trim().toLowerCase();return styles[aliases[n]||n];}
 function icon(name,plus){const slug=key(name);if(!slug)return null;const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('playstyle-icon');svg.setAttribute('viewBox','0 0 256 256');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');const use=document.createElementNS('http://www.w3.org/2000/svg','use');use.setAttribute('href',sprite+'#'+slug+(plus?'-plus':''));svg.append(use);return svg;}
 function apply(){
  document.querySelectorAll('.playstyle').forEach(badge=>{if(badge.querySelector('.playstyle-icon'))return;const name=badge.textContent.replace(/✦/g,'').trim();const glyph=icon(name,name.includes('+'));const dot=badge.querySelector('i');if(glyph){if(dot)dot.replaceWith(glyph);else badge.prepend(glyph);}else dot?.remove();});
  const side=document.querySelector('.hero .side');if(!side||side.querySelector('[data-playstyle-plus]'))return;
  const term=Array.from(document.querySelectorAll('dt')).find(e=>e.textContent.trim()==='PlayStyles+');const names=(term?.nextElementSibling?.textContent||'').split(',').map(s=>s.trim()).filter(s=>key(s));if(!names.length)return;
  const row=document.createElement('div');row.className='playstyles';row.dataset.playstylePlus='true';row.setAttribute('aria-label','PlayStyles plus');const title=document.createElement('div');title.className='playstyles-title';title.textContent='PlayStyles+';row.append(title);names.forEach(name=>{const badge=document.createElement('span');badge.className='playstyle playstyle-plus';badge.append(icon(name,true),document.createTextNode(name));row.append(badge);});side.append(row);
 }
 const css=document.createElement('style');css.textContent='.playstyle{gap:6px;padding:5px 8px;font-size:11px;line-height:1.3}.playstyle-icon{width:26px;height:26px;flex:none;display:block;overflow:visible}.playstyle-plus{border-color:#e3c07566;background:#30281b;color:#f8e2b1}.playstyles{gap:7px;margin-top:12px}.playstyles-title{margin:4px 0;font-size:10px}.playstyle i{display:none}';document.head.append(css);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply,{once:true});else apply();
})();
