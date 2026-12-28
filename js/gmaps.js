/* Google Maps Platform: mapa, lugares con fotos, rutas reales y peajes */
import {MAPS_KEY,MAP_ID} from './config.js?v=12';
export const G={ok:false,err:null,lib:{}};
export const hasKey=()=>!!MAPS_KEY;
let loading=null;
export function loadMaps(){
  if(loading)return loading;if(!MAPS_KEY){G.err='sin_clave';return Promise.resolve(false);}
  loading=new Promise(res=>{
    window.gm_authFailure=()=>{G.ok=false;G.err='clave';res(false);};
    /* Cargador oficial de Google (bootstrap dinámico) */
    ((g)=>{var h,a,k,p="The Google Maps JavaScript API",c="google",l="importLibrary",q="__ib__",m=document,b=window;b=b[c]||(b[c]={});var d=b.maps||(b.maps={}),r=new Set,e=new URLSearchParams,u=()=>h||(h=new Promise(async(f,n)=>{await (a=m.createElement("script"));e.set("libraries",[...r]+"");for(k in g)e.set(k.replace(/[A-Z]/g,t=>"_"+t[0].toLowerCase()),g[k]);e.set("callback",c+".maps."+q);a.src=`https://maps.${c}apis.com/maps/api/js?`+e;d[q]=f;a.onerror=()=>h=n(Error(p+" could not load."));a.nonce=m.querySelector("script[nonce]")?.nonce||"";m.head.append(a)}));d[l]?console.warn(p+" only loads once. Ignoring:",g):d[l]=(f,...n)=>r.add(f)&&u().then(()=>d[l](f,...n))})({key:MAPS_KEY,v:'weekly',language:'es',region:'FR'});
    Promise.all(['maps','places','marker','geometry','core'].map(l=>google.maps.importLibrary(l))).then(([m,p,mk,ge,co])=>{G.lib={m:Object.assign({},co,m),p,mk,ge,co};G.ok=true;res(true);}).catch(e=>{G.err='carga';res(false);});
  });return loading;
}
/* ---------- Lugares ---------- */
export const placeCache={};
/* Búsqueda: solo campos "Pro" (5,000 gratis al mes). Calificación y resumen ("Enterprise", 1,000 gratis) solo al abrir un lugar */
const SFIELDS=['id','displayName','location','photos','formattedAddress','googleMapsURI','primaryTypeDisplayName'];
const FIELDS=SFIELDS.concat(['rating','userRatingCount','editorialSummary']);
function norm(p){const g=k=>{try{return p[k];}catch(e){return undefined;}};const loc=g('location');const o={id:p.id,n:g('displayName')||'',lat:loc?loc.lat():null,lng:loc?loc.lng():null,rating:g('rating')||null,count:g('userRatingCount')||0,addr:g('formattedAddress')||'',uri:g('googleMapsURI')||'',type:g('primaryTypeDisplayName')||'',summary:g('editorialSummary')||'',_p:p};
  o.photo=photoUrl(p,0,900);o.credit=credit(p,0);placeCache[o.id]=o;return o;}
export function photoUrl(p,i,w){try{const ph=p.photos&&p.photos[i];return ph?ph.getURI({maxWidth:w||900}):'';}catch(e){return '';}}
export function credit(p,i){try{const a=p.photos&&p.photos[i]&&p.photos[i].authorAttributions;return a&&a[0]?a[0].displayName:'';}catch(e){return '';}}
export async function searchPlaces(q,near,max){
  if(!G.ok&&!(await loadMaps()))throw new Error(mapsErr());
  const req={textQuery:q,fields:SFIELDS,maxResultCount:max||12,language:'es'};
  if(near&&near.lat!=null)req.locationBias={center:{lat:+near.lat,lng:+near.lng},radius:Math.min(50000,near.radius||20000)};
  const {places}=await G.lib.p.Place.searchByText(req);return (places||[]).map(norm);}
export async function placeById(id){if(placeCache[id]&&placeCache[id]._full)return placeCache[id];if(!G.ok&&!(await loadMaps()))throw new Error(mapsErr());
  const p=new G.lib.p.Place({id});await p.fetchFields({fields:FIELDS});const o=norm(p);o._full=1;return o;}
export function gallery(o,n,w){const p=o&&o._p;if(!p||!p.photos)return [];return p.photos.slice(0,n||8).map((ph,i)=>({url:photoUrl(p,i,w||1000),credit:credit(p,i)}));}
export const mapsErr=()=>G.err==='sin_clave'?'Falta configurar la clave de Google Maps.':G.err==='clave'?'Google rechazó la clave de Maps (revisa facturación y APIs activas).':'No se pudo cargar Google Maps. Revisa tu conexión.';
/* Refresca la foto de una parada guardada cuando el enlace caduca */
export async function refreshPhoto(s){if(!s.placeId)return '';const o=await placeById(s.placeId);return o.photo||'';}
/* ---------- Rutas (Routes API) ---------- */
const ll=p=>({location:{latLng:{latitude:+p.lat,longitude:+p.lng}}});
export async function computeRoute(pts,avoidTolls){
  if(!MAPS_KEY)throw new Error('sin_clave');if(pts.length<2)throw new Error('pocos_puntos');
  const body={origin:ll(pts[0]),destination:ll(pts[pts.length-1]),intermediates:pts.slice(1,-1).map(ll),travelMode:'DRIVE',routingPreference:'TRAFFIC_UNAWARE',routeModifiers:{avoidTolls:!!avoidTolls},extraComputations:['TOLLS'],languageCode:'es',units:'METRIC'};
  const r=await fetch('https://routes.googleapis.com/directions/v2:computeRoutes',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':MAPS_KEY,'X-Goog-FieldMask':'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.legs.duration,routes.legs.distanceMeters,routes.travelAdvisory.tollInfo'},body:JSON.stringify(body)});
  const j=await r.json();if(!r.ok)throw new Error((j.error&&j.error.message)||('HTTP '+r.status));
  const rt=j.routes&&j.routes[0];if(!rt)throw new Error('Sin ruta posible');
  const sec=x=>parseInt(String(x||'0').replace('s',''),10)||0;
  let toll=0;const tp=rt.travelAdvisory&&rt.travelAdvisory.tollInfo&&rt.travelAdvisory.tollInfo.estimatedPrice;if(tp)tp.forEach(p=>{toll+=(+p.units||0)+(+p.nanos||0)/1e9;});
  return {min:sec(rt.duration)/60,km:(rt.distanceMeters||0)/1000,legs:(rt.legs||[]).map(l=>({min:sec(l.duration)/60,km:(l.distanceMeters||0)/1000})),poly:rt.polyline&&rt.polyline.encodedPolyline||'',toll:Math.round(toll*100)/100,hasToll:!!(rt.travelAdvisory&&rt.travelAdvisory.tollInfo),at:Date.now()};
}
export function decode(poly){if(!poly)return [];if(G.ok)return G.lib.ge.encoding.decodePath(poly).map(p=>({lat:p.lat(),lng:p.lng()}));
  let i=0,lat=0,lng=0,out=[];while(i<poly.length){let b,s=0,r=0;do{b=poly.charCodeAt(i++)-63;r|=(b&31)<<s;s+=5;}while(b>=32);lat+=r&1?~(r>>1):r>>1;s=0;r=0;do{b=poly.charCodeAt(i++)-63;r|=(b&31)<<s;s+=5;}while(b>=32);lng+=r&1?~(r>>1):r>>1;out.push({lat:lat/1e5,lng:lng/1e5});}return out;}
/* ---------- Mapa ---------- */
export function makeMap(el,opts){const dark=document.documentElement.dataset.theme==='dark';
  return new G.lib.m.Map(el,Object.assign({center:{lat:46.6,lng:2.5},zoom:5,mapId:MAP_ID,disableDefaultUI:true,zoomControl:false,gestureHandling:'greedy',clickableIcons:false,colorScheme:dark?'DARK':'LIGHT'},opts||{}));}
export function marker(map,pos,html,z,onClick){const el=document.createElement('div');el.innerHTML=html;const m=new G.lib.mk.AdvancedMarkerElement({map,position:{lat:+pos.lat,lng:+pos.lng},content:el.firstElementChild||el,zIndex:z||1});if(onClick){m.addListener('click',onClick);}return m;}
export function line(map,path,color,w,op){const under=new G.lib.m.Polyline({map,path,strokeColor:'#ffffff',strokeOpacity:op==null?.9:op*.8,strokeWeight:(w||5)+4,zIndex:1});const top=new G.lib.m.Polyline({map,path,strokeColor:color,strokeOpacity:op==null?1:op,strokeWeight:w||5,zIndex:2});return [under,top];}
export function fit(map,pts,pad){if(!pts.length)return;const b=new G.lib.m.LatLngBounds();pts.forEach(p=>b.extend({lat:+p.lat,lng:+p.lng}));if(pts.length===1){map.setCenter(b.getCenter());map.setZoom(12);return;}map.fitBounds(b,pad||40);}

/* ---------- Street View: fotos a nivel de calle mirando hacia el lugar (10,000 gratis al mes) ---------- */
export async function streetViews(pt,n){if(!pt||pt.lat==null||!MAPS_KEY)return [];if(!G.ok&&!(await loadMaps()))return [];
  if(!G.sv){const L=await google.maps.importLibrary('streetView');G.sv=new L.StreetViewService();}
  const target=new G.lib.co.LatLng(+pt.lat,+pt.lng);let d=null;
  for(const r of [60,250,800]){try{const res=await G.sv.getPanorama({location:target,radius:r,source:'outdoor',preference:'nearest'});if(res&&res.data&&res.data.location){d=res.data;break;}}catch(e){}}
  if(!d)return [];const pl=d.location.latLng,sp=G.lib.ge.spherical;
  const far=sp.computeDistanceBetween(pl,target)>12;const h=far?sp.computeHeading(pl,target):((d.tiles&&d.tiles.centerHeading)||0);
  return [h,h-75,h+75,h+180].slice(0,n||3).map((x,i)=>({url:'https://maps.googleapis.com/maps/api/streetview?size=640x400&pano='+encodeURIComponent(d.location.pano)+'&heading='+Math.round(((x%360)+360)%360)+'&fov=85&pitch=3&key='+MAPS_KEY,
    credit:'Google Street View'+(d.imageDate?' · '+d.imageDate:'')+(i?' · otro ángulo':''),src:'sv',i}));}
