/* Fotos de varias fuentes:
   - Wikimedia Commons (gratis, sin límite): búsqueda por nombre + fotos tomadas cerca del punto
   - Google Imágenes: Google no ofrece una API abierta para esto, así que se abre la búsqueda
     y la foto elegida se trae con "Pegar" (link o imagen copiada) o "Subir"
   - Google Maps (Places) vive en gmaps.js */
import {hav} from './core.js?v=19';
const WM='https://commons.wikimedia.org/w/api.php';
const strip=h=>String(h||'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
const BAD=/(\bmap\b|\bmapa\b|\bcarte\b|\bplan\b|logo|blason|coat of arms|\bflag\b|drapeau|diagram|\.svg|signature|panneau|\bicon|locator|location map|relief map|plaque)/i;
const STOP=new Set(['de','del','la','le','les','des','du','el','los','las','y','et','en','au','aux','sur','the','of','aire','parking','camping','car','mirador','vista','point','punto']);
const words=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\(.*?\)/g,' ').split(/[^a-z0-9]+/).filter(w=>w.length>3&&!STOP.has(w));

async function wmq(params){
  const u=new URL(WM);
  Object.entries(Object.assign({action:'query',format:'json',origin:'*',prop:'imageinfo',iiprop:'url|extmetadata|mime|size',iiurlwidth:'1100',iiextmetadatafilter:'Artist|LicenseShortName|GPSLatitude|GPSLongitude'},params)).forEach(([k,v])=>u.searchParams.set(k,v));
  const r=await fetch(u);if(!r.ok)throw new Error('Wikimedia '+r.status);const j=await r.json();
  const pages=j.query&&j.query.pages?Object.values(j.query.pages):[];
  return pages.map(p=>{const ii=p.imageinfo&&p.imageinfo[0];if(!ii)return null;
    if(!/jpeg|png|webp/.test(ii.mime||''))return null;if((ii.width||0)<600||(ii.height||0)<400)return null;if(BAD.test(p.title))return null;
    const m=ii.extmetadata||{};const lat=m.GPSLatitude?parseFloat(m.GPSLatitude.value):null,lng=m.GPSLongitude?parseFloat(m.GPSLongitude.value):null;
    const who=strip(m.Artist&&m.Artist.value).slice(0,50);
    return {url:ii.thumburl||ii.url,full:ii.url,page:ii.descriptionurl||'',credit:(who?who+' · ':'')+'Wikimedia'+(m.LicenseShortName?' · '+strip(m.LicenseShortName.value):''),
      title:p.title.replace(/^File:/,'').replace(/\.[a-z0-9]+$/i,''),lat:isFinite(lat)?lat:null,lng:isFinite(lng)?lng:null,idx:p.index||0,src:'wm'};
  }).filter(Boolean);}

/* Fotos de Wikimedia para un lugar. Ordena: coinciden con el nombre → tomadas más cerca */
export async function wikiPhotos(s,n,query){
  n=n||14;const q=String(query||s.q||s.n||'').replace(/\(.*?\)/g,' ').replace(/\s+/g,' ').trim();
  const has=s&&s.lat!=null&&s.lng!=null&&isFinite(+s.lat);
  const [txt,geo]=await Promise.all([
    q?wmq({generator:'search',gsrnamespace:'6',gsrsearch:q,gsrlimit:String(n+6)}).catch(()=>[]):[],
    has&&!query?wmq({generator:'geosearch',ggsnamespace:'6',ggscoord:(+s.lat)+'|'+(+s.lng),ggsradius:'1200',ggslimit:String(n)}).catch(()=>[]):[]]);
  const kw=words(q);
  const T=txt.map(x=>{const near=has&&x.lat!=null?hav(x,{lat:+s.lat,lng:+s.lng}):null;const hit=kw.filter(w=>words(x.title).includes(w)).length;return Object.assign(x,{near,hit});})
    .filter(x=>query?true:(x.near!=null?x.near<20:x.hit>0)).sort((a,b)=>(b.hit-a.hit)||(a.idx-b.idx));
  const Gs=geo.map(x=>Object.assign(x,{near:x.lat!=null?hav(x,{lat:+s.lat,lng:+s.lng}):9})).sort((a,b)=>a.near-b.near);
  const out=[],seen=new Set();[...T,...Gs].forEach(x=>{if(!seen.has(x.full)){seen.add(x.full);out.push(x);}});
  return out.slice(0,n);}

/* Mejor foto automática (solo si es confiable) */
export async function bestWiki(s){const l=await wikiPhotos(s,10);const kw=words(s.q||s.n),need=kw.length<=2?kw.length:Math.ceil(kw.length*.6);
  const food=/Antojo|Comida|Restaurante|Mercado/i.test(s.cat||'');
  const x=l.find(p=>need>0&&p.hit>=need&&(p.near!=null?p.near<15:(kw.length>=2&&p.hit>=kw.length)))||(!food&&l.find(p=>p.hit==null&&p.near!=null&&p.near<0.8));return x||null;}

/* Google Imágenes: búsqueda abierta en el navegador */
export function gImagesUrl(q){return 'https://www.google.com/search?tbm=isch&q='+encodeURIComponent(q);}

/* Limpia links copiados desde Google Imágenes */
export function cleanImgUrl(u){u=String(u||'').trim();if(!u)return '';
  try{const x=new URL(u);const p=x.searchParams.get('imgurl')||x.searchParams.get('mediaurl')||x.searchParams.get('url');if(p&&/^https?:/i.test(p))u=p;}catch(e){return '';}
  u=u.replace(/^http:\/\//i,'https://');return /^https:\/\//i.test(u)?u:'';}

/* Comprueba que el link realmente sea una imagen que carga */
export function probeImg(u,ms){return new Promise(res=>{const im=new Image();let done=false;const end=v=>{if(!done){done=true;res(v);}};
  im.onload=()=>end(im.naturalWidth>40);im.onerror=()=>end(false);setTimeout(()=>end(false),ms||9000);im.referrerPolicy='no-referrer';im.src=u;});}

/* Achica una imagen (archivo o portapapeles) a JPEG liviano para guardarla en tu cuenta */
export async function shrink(blob,max,q){max=max||1280;q=q||.8;
  const url=URL.createObjectURL(blob);try{
    const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url;});
    let w=im.naturalWidth,h=im.naturalHeight;const k=Math.min(1,max/Math.max(w,h));w=Math.round(w*k);h=Math.round(h*k);
    const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,0,0,w,h);
    let d=c.toDataURL('image/jpeg',q);while(d.length>650000&&q>.45){q-=.1;d=c.toDataURL('image/jpeg',q);}return d;
  }finally{URL.revokeObjectURL(url);}}

/* Lee el portapapeles: primero una imagen copiada, si no, un link */
export async function readClip(){
  if(navigator.clipboard&&navigator.clipboard.read){try{const items=await navigator.clipboard.read();
    for(const it of items){const ty=it.types.find(t=>t.startsWith('image/'));if(ty)return {blob:await it.getType(ty)};
      if(it.types.includes('text/plain')){const t=await (await it.getType('text/plain')).text();if(t)return {text:t};}}}catch(e){}}
  if(navigator.clipboard&&navigator.clipboard.readText){try{const t=await navigator.clipboard.readText();if(t)return {text:t};}catch(e){}}
  return null;}

export const SRCN={maps:'Google Maps',wm:'Wikimedia',web:'Google Imágenes',user:'Tu Foto',sv:'Street View',fl:'Flickr',ov:'Openverse'};

/* ---------- Flickr: fotos de viajeros tomadas en el lugar (clave gratis) ---------- */
const enc=encodeURIComponent;
export async function flickrPhotos(s,key,n,query){if(!key)return [];n=n||15;
  const has=s&&s.lat!=null&&isFinite(+s.lat);const q=String(query||s.q||s.n||'').replace(/\(.*?\)/g,' ').replace(/\s+/g,' ').trim();
  const base='https://api.flickr.com/services/rest/?method=flickr.photos.search&format=json&nojsoncallback=1&api_key='+enc(key)+'&media=photos&content_type=1&safe_search=1&extras='+enc('url_l,url_c,owner_name,geo,tags')+'&per_page='+n;
  const urls=[];if(q)urls.push(base+'&text='+enc(q)+'&sort=relevance'+(has&&!query?'&lat='+(+s.lat)+'&lon='+(+s.lng)+'&radius=8&radius_units=km':''));
  if(has&&!query)urls.push(base+'&lat='+(+s.lat)+'&lon='+(+s.lng)+'&radius=0.6&radius_units=km&sort=interestingness-desc');
  const kw=words(q);const out=[],seen=new Set();
  for(const u of urls){let j;try{const r=await fetch(u);j=await r.json();}catch(e){continue;}
    if(j.stat!=='ok'){if(j.code===100)throw new Error('La clave de Flickr no es válida');continue;}
    (j.photos&&j.photos.photo||[]).forEach(p=>{const url=p.url_l||p.url_c;if(!url||seen.has(url))return;seen.add(url);
      const lat=+p.latitude||null,lng=+p.longitude||null,near=has&&lat?hav({lat,lng},{lat:+s.lat,lng:+s.lng}):null;
      const hit=kw.filter(w=>words((p.title||'')+' '+(p.tags||'')).includes(w)).length;
      out.push({url,full:url,page:'https://www.flickr.com/photos/'+p.owner+'/'+p.id,title:p.title||'',credit:(p.ownername?p.ownername+' · ':'')+'Flickr',lat,lng,near,hit,src:'fl'});});}
  return out.slice(0,n+6);}

/* ---------- Openverse: fotos libres de muchos sitios (sin clave) ---------- */
export async function openversePhotos(s,n,query){const q=String(query||s.q||s.n||'').replace(/\(.*?\)/g,' ').replace(/\s+/g,' ').trim();if(!q)return [];
  let j;try{const r=await fetch('https://api.openverse.org/v1/images/?q='+enc(q)+'&page_size='+(n||16)+'&mature=false');if(!r.ok)return [];j=await r.json();}catch(e){return [];}
  const kw=words(q);
  return (j.results||[]).filter(x=>(x.width||900)>=600&&x.url&&/^https:/i.test(x.url)).map(x=>({url:x.url,full:x.url,page:x.foreign_landing_url||'',title:x.title||'',
    credit:(x.creator?String(x.creator).slice(0,40)+' · ':'')+(x.source||'Openverse')+(x.license?' · CC '+String(x.license).toUpperCase():''),
    hit:kw.filter(w=>words((x.title||'')+' '+((x.tags||[]).map(t=>t.name).join(' '))).includes(w)).length,src:'ov'}));}

/* Mejor foto gratis: Flickr (si hay clave) y luego Wikimedia */
export async function bestFree(s,flKey){
  if(flKey){try{const l=await flickrPhotos(s,flKey,12);const kw=words(s.q||s.n),need=kw.length<=2?kw.length:Math.ceil(kw.length*.6);
    const x=l.find(p=>need>0&&p.hit>=need&&(p.near==null||p.near<10))||l.find(p=>p.near!=null&&p.near<0.4&&!/Antojo|Comida|Servicio/.test(s.cat||''));if(x)return x;}catch(e){}}
  const w=await bestWiki(s);return w;}
