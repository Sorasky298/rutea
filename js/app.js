import {S,setHooks,hist,trip,plan,planId,plansOf,trips,change,undo,touch,openTrip,closeTrip,createTrip,newScenario,useScenario,renameScenario,deleteScenario,deleteTrip,importTrip,newEmptyTrip,initFirebase,login,loginWithIdToken,logout,photoPut,fbReady,saveSettings,snapshotAll,restoreAll} from './store.js?v=20';
import {CATS,CAT,DAYC,catOf,clone,esc,safeUrl,uid,toMin,fmt,dur,DOW,MON,dateOf,dlabel,isoOf,hasPt,hav,gmapsQ,parseCoords,migrateTrip,nightOf,toOf,fromOf,drivePts,routeKey,routeOk,calc,stopTimes,statusOf,lvlColor,lvlIcon,budget,money,money2,dirUrl,newDay} from './core.js?v=20';
import {wikiPhotos,bestWiki,bestFree,flickrPhotos,openversePhotos,gImagesUrl,cleanImgUrl,probeImg,shrink,readClip,SRCN} from './photos.js?v=20';
import {G,hasKey,loadMaps,searchPlaces,placeById,placeCache,gallery,photoUrl,streetViews,mapsErr,computeRoute,decode,makeMap,marker,line,fit} from './gmaps.js?v=20';
import {ask,aiReady} from './ai.js?v=20';
import {APP_NAME,GOOGLE_CLIENT_ID} from './config.js?v=20';
const $=id=>document.getElementById(id);
let mediaFail=false;const FBC={};
const U={screen:S.tripId?'trip':'home',view:'dia',day:0,mapDay:null,exp:{q:'',cat:'Miradores',res:[],busy:false,err:'',near:null},chat:[],aiBusy:false,steps:[],draft:'',sheet:null,rseg:'viaje',allPlaces:false};
const MOB=()=>!matchMedia('(min-width:1000px)').matches;
/* ---------- Utilidades de interfaz ---------- */
let tt;function toast(m,undoBtn){const t=$('toast');t.innerHTML='<span>'+esc(m)+'</span>'+(undoBtn?'<button data-act="undo">Deshacer</button>':'');t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,undoBtn?4500:2400);}
function theme(){const th=S.settings.theme||'auto',dark=th==='dark'||(th==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=dark?'dark':'light';document.querySelector('meta[name=theme-color]').content=dark?'#0b1118':'#f4f2ee';}
const sw=(on,attrs,label)=>'<button class="sw" role="switch" aria-checked="'+(!!on)+'" aria-label="'+esc(label||'Incluir')+'" '+attrs+'></button>';
const img=(o,emoji)=>{const u=safeUrl(o&&o.photo);return u?'<img src="'+esc(u)+'" alt="" loading="lazy" decoding="async"'+(o.placeId&&(!o.photoSrc||o.photoSrc==='maps')?' data-pid="'+esc(o.placeId)+'"':'')+(o&&o.lat!=null&&isFinite(+o.lat)?' data-fb="'+esc((+o.lat).toFixed(5)+','+(+o.lng).toFixed(5)+'|'+String(o.q||o.n||'').slice(0,80))+'"':'')+' style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">':'<span>'+(emoji||'📍')+'</span>';};
const bgOf=o=>{const c=catOf(o);return safeUrl(o&&o.photo)?'':'background:linear-gradient(135deg,'+c[1]+','+c[1]+'aa)';};
const T=()=>trip();
function dayPhoto(i){const t=T(),d=t.days[i],n=nightOf(d),P=x=>x&&safeUrl(x.photo);if(P(n))return n;const s=d.stops.find(x=>x.on&&P(x)&&x.atDest)||d.stops.find(x=>x.on&&P(x))||d.stops.find(P);return s||(P(d.end)?d.end:null);}
/* ---------- Render ---------- */
function render(o){o=o||{};theme();const y=window.scrollY;{const tt=S.tripId&&T();if(tt&&migrateTrip(tt))touch();}
  const app=$('app');
  if(U.screen==='trip'&&!T()){U.screen='home';}
  if(U.screen==='home'){app.innerHTML=viewHome();$('nav').hidden=true;}
  else{const t=T();U.day=Math.max(0,Math.min(U.day,t.days.length-1));$('nav').hidden=false;
    document.querySelectorAll('#nav [data-nav]').forEach(b=>b.setAttribute('aria-current',b.dataset.nav===U.view?'page':'false'));
    app.innerHTML=(U.view==='mapa'?'':topBar())+(U.view==='dia'?viewDay():U.view==='mapa'?viewMap():U.view==='explorar'?viewExplore():U.view==='resumen'?viewResumen():viewIA());}
  placeMaps();gsiRender();setTimeout(wantFree,0);if(U.screen==='trip'&&U.view==='dia')setTimeout(loadWx,0);
  if(o.keep)window.scrollTo(0,y);
  if(o.toast)toast(o.toast,!!o.toast&&hist.length>0);
  if(U.view==='ia'&&U.screen==='trip'&&o.chat){const e=$('chatEnd');if(e)e.scrollIntoView({block:'end'});}
  if(U.view==='dia'){const a=document.querySelector('.dc[aria-current="true"]');if(a)a.scrollIntoView({inline:'center',block:'nearest'});}
  if(U.sheet&&U.sheet.refresh)U.sheet.refresh();
}
function topBar(){const p=plan(),t=T();return '<header class="top"><button class="ib" data-act="home" aria-label="Mis viajes">‹</button><div class="t"><h1 class="clip">'+esc(t.name)+'</h1><button class="pill" data-act="scen"><i></i><span class="clip">'+esc(p.name)+'</span> ▾</button></div><span class="sync '+S.sync.mode+'" id="sync" title="'+esc(S.sync.msg)+'"></span><button class="ib" data-act="undo" aria-label="Deshacer"'+(hist.length?'':' disabled')+'>↶</button><button class="ib" data-act="settings" aria-label="Ajustes">⚙️</button></header>';}
/* ---------- INICIO ---------- */
function viewHome(){const ts=trips();
  let h='<div class="scr"><div class="hello row sp nw"><div><div class="mut b">'+esc(APP_NAME)+'</div><h1>Mis Viajes</h1></div><button class="ib" data-act="settings" aria-label="Ajustes">⚙️</button></div>';
  if(fbReady()&&!S.user)h+='<div class="pad" style="margin:8px 0 16px"><div class="card row sp nw"><div><b>Entra Con Google</b><div class="sm mut">Tus viajes en el celular y la PC, siempre iguales.</div></div><div class="gsi" style="min-height:40px"></div></div></div>';
  h+='<div class="pad"><div class="tgrid">';
  ts.forEach(x=>{const p=Object.values(S.plans).find(q=>q.tripId===x.tripId);const t=p.trip;let ph=null;for(let i=0;i<t.days.length&&!ph;i++){const d=t.days[i];const n=nightOf(d);if(n&&safeUrl(n.photo))ph=safeUrl(n.photo);else{const s=d.stops.find(z=>safeUrl(z.photo));if(s)ph=safeUrl(s.photo);}}
    h+='<div class="tcard" data-act="open" data-id="'+esc(x.tripId)+'" role="button" tabindex="0">'+(ph?'<img src="'+esc(ph)+'" alt="" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">':'')+'<div class="in"><div class="row" style="margin-bottom:6px"><span class="chip k">'+t.days.length+' días</span><span class="chip k">'+dlabel(dateOf(t,0))+'</span></div><h2>'+esc(t.name)+'</h2></div></div>';});
  h+='<button class="tcard new" data-act="newTrip"><div style="text-align:center"><div style="font-size:40px">＋</div><b>Nuevo Viaje</b><div class="sm mut">O importa uno</div></div></button></div></div></div>';
  return h;}
/* ---------- DÍA ---------- */
function viewDay(){const t=T(),i=U.day,c=calc(t,i),d=c.d,st=statusOf(t,c),tms=stopTimes(t,c),ph=dayPhoto(i);
  let h='<div class="scr"><div class="days">'+t.days.map((x,k)=>{const dt=dateOf(t,k),s=statusOf(t,calc(t,k));return '<button class="dc" data-act="day" data-i="'+k+'" aria-current="'+(k===i)+'"><small>'+DOW[dt.getUTCDay()]+'</small><b>'+dt.getUTCDate()+'</b><i style="background:'+lvlColor(s.lvl)+'"></i></button>';}).join('')+'<button class="dc add" data-act="addDay" aria-label="Añadir día">＋</button></div><div class="dayw"><div>';
  h+='<section class="hero">'+(ph?img(ph):'')+'<div class="tp"><span class="chip k">Día '+(i+1)+' · '+dlabel(c.dt)+'</span>'+(hasKey()?'<span class="chip k">'+(c.real?'🛰️ Ruta Real':'⏳ Calculando')+'</span>':'')+'</div><div class="bt"><h2>'+esc(d.title)+'</h2><div class="ft">'+esc(c.from?c.from.n:'Sin salida')+' → '+esc(c.to?c.to.n:'Sin destino')+'</div><div class="kp"><label><div class="l">Salida</div><input type="time" data-ch="dayStart" value="'+esc(d.start)+'" aria-label="Hora de salida"></label><div><div class="l">Llegada</div><div class="v">'+fmt(c.arrive)+'</div></div><div><div class="l">Sol</div><div class="v">'+(c.ss!=null?fmt(c.ss):'—')+'</div></div><div><div class="l">'+(d.mode==='city'?'A Pie':Math.round(c.km)+' km')+'</div><div class="v">'+dur(c.drive)+'</div></div></div></div></section>';
  h+='<div class="sect"><div class="status '+st.lvl+'"><span>'+lvlIcon(st.lvl)+'</span><div>'+esc(st.msg)+(st.extra?'<span class="sub">'+esc(st.extra)+'</span>':'')+'</div></div>';
  const rp=[c.from].concat(c.sel.filter(hasPt)).concat([c.to]).filter(hasPt);
  h+='<div id="wxSlot" class="wx"></div>';
  h+='<div class="row nw">'+(rp.length>1?'<a class="btn grn" style="flex:1" href="'+esc(dirUrl(drivePts(t,i)))+'" target="_blank" rel="noopener">🧭 Navegar</a>':'')+'<button class="btn acc" style="flex:1" data-act="aiDay">✦ Ajustar Con IA</button></div>';
  if(d.mode!=='city')h+='<div class="card row sp nw" style="padding:12px 14px"><div><b>'+(d.avoidTolls?'Sin Peajes':'Con Peajes')+'</b><div class="sm mut">'+(c.real&&!d.avoidTolls&&c.tollCost?'Peajes estimados '+money2(t,c.tollCost):d.avoidTolls?'Google evita autopistas de pago':'Ruta más rápida')+(d.tollAlt&&d.tollAlt.key===routeKey(t,i).replace(/^./,d.avoidTolls?'t':'n')?' · la otra opción: '+dur(d.tollAlt.min)+(d.tollAlt.toll?' · '+money2(t,d.tollAlt.toll):''):'')+'</div></div><div class="row nw">'+(hasKey()?'<button class="btn s out" data-act="cmpTolls">Comparar</button>':'')+sw(!d.avoidTolls,'data-act="tolls"','Usar peajes')+'</div></div>';
  if(d.note)h+='<div class="card sm" style="padding:12px 14px">📝 '+esc(d.note)+'</div>';
  /* línea de tiempo */
  h+='<div class="sh"><h3>Ruta Del Día</h3><button class="btn s" data-act="explore">＋ Añadir</button></div><div class="tl">';
  h+='<div class="pt tap" data-act="editStart" role="button" tabindex="0"><div class="ic">🚐</div><div class="clip" style="flex:1"><div class="xs mut b">SALIDA · '+esc(d.start)+'</div><b class="clip">'+esc(c.from?c.from.n:'Define la salida')+'</b></div><span class="chip">✏️ Cambiar</span></div>';
  let li=0;const legs=c.legs||[];
  c.en.forEach(s=>{if(hasPt(s)){const lg=legs[li++];h+='<div class="leg">'+(lg?dur(lg.min)+' · '+Math.round(lg.km)+' km':'')+'</div>';}else h+='<div class="leg"></div>';h+=stopCard(i,s,tms[s.id]);});
  const lg=legs[li];h+='<div class="leg">'+(lg?dur(lg.min)+' · '+Math.round(lg.km)+' km':'')+'</div>';
  const n=c.night;h+='<div class="pt dark" '+(n?'data-act="openNight" data-id="'+esc(n.id)+'" role="button" style="cursor:pointer"':'')+'><div class="ic">🏁</div><div style="flex:1;min-width:0"><div class="xs b" style="opacity:.7">LLEGADA · '+fmt(c.arrive)+'</div><b class="clip" style="display:block">'+esc(c.to?c.to.n:'Elige dónde dormir')+'</b></div>'+(n?'<span class="chip '+priceCls(n)+'">'+priceTxt(t,n)+'</span>':'')+'</div>';
  c.ad.forEach(s=>{h+='<div class="leg">En destino</div>'+stopCard(i,s,tms[s.id]);});
  h+='</div>';
  /* opciones con foto */
  const off=d.stops.filter(s=>!s.on);
  h+='<div class="sh" style="margin-top:6px"><h3>Más Opciones</h3><span class="chip">'+off.length+'</span></div>';
  h+=off.length?'<div class="rail">'+off.map(s=>optCard(i,s)).join('')+'</div>':'<div class="empty sm">Busca lugares con fotos en Explorar y añádelos aquí.</div>';
  /* pernoctes */
  h+='<div class="sh" style="margin-top:6px"><h3>Dónde Dormir</h3><button class="btn s" data-act="exploreNight">＋ Buscar</button></div>';
  h+=(d.nights||[]).length?'<div class="rail">'+d.nights.map(x=>'<div class="oc'+(x.id===d.night?' sel':'')+'" data-act="openNight" data-id="'+esc(x.id)+'" role="button" tabindex="0"><div class="ph" style="'+bgOf(x)+'">'+img(x,'🛏️')+'<button class="add" data-act="pickNight" data-id="'+esc(x.id)+'" aria-label="Elegir">'+(x.id===d.night?'✓':'＋')+'</button></div><div class="bd"><div class="nm">'+esc(x.n)+'</div><div class="row" style="margin-top:6px"><span class="chip '+priceCls(x)+'">'+priceTxt(t,x)+'</span>'+(x.rating?'<span class="chip">★ '+x.rating+'</span>':'')+'</div></div></div>').join('')+'</div>':(d.end?'<div class="card sm">Fin del viaje en <b>'+esc(d.end.n)+'</b></div>':'<div class="empty sm">Sin pernocte. Toca Buscar.</div>');
  h+=dayEditor(i,c);
  h+='</div></div><div class="side" style="padding:16px 16px 0"><div id="miniSlot" class="minimap"></div></div></div></div>';
  return h;}
const priceUnk=x=>x&&(x.price===null||x.price===''||x.price===undefined&&x.priceUnk);
const priceTxt=(t,x)=>priceUnk(x)?'€ ?':(+x.price?money2(t,x.price):'Gratis');const priceCls=x=>priceUnk(x)?'':(+x.price?'a':'g');
function stopCard(i,s,tm){const t=T(),k=t.days[i].stops.indexOf(s);
  return '<div class="sc'+(s.must?' must':'')+'" data-act="openStop" data-id="'+esc(s.id)+'" role="button" tabindex="0"><div class="ph" style="'+bgOf(s)+'">'+img(s,catOf(s)[0])+(tm!=null?'<span class="tm">'+fmt(tm)+'</span>':'')+(s.star?'<span class="star" aria-hidden="true">✦</span>':'')+'</div><div class="bd"><div class="nm">'+esc(s.n)+'</div><div class="row" style="gap:5px">'+(s.rating?'<span class="chip">★ '+s.rating+'</span>':'')+'<span class="chip">'+catOf(s)[0]+' '+esc(s.cat||'')+'</span>'+(+s.cost?'<span class="chip a">'+money(t,s.cost)+'</span>':'')+(s.warn?'<span class="chip y">⚠️</span>':'')+'</div><div class="ct"><span class="step"><button data-act="stay" data-id="'+esc(s.id)+'" data-d="-15" aria-label="Menos tiempo">−</button><span>'+dur(+s.stay)+'</span><button data-act="stay" data-id="'+esc(s.id)+'" data-d="15" aria-label="Más tiempo">+</button></span>'+sw(true,'data-act="toggle" data-id="'+esc(s.id)+'"','Quitar')+'</div></div></div>';}
function optCard(i,s){const t=T();return '<div class="oc" data-act="openStop" data-id="'+esc(s.id)+'" role="button" tabindex="0"><div class="ph" style="'+bgOf(s)+'">'+img(s,catOf(s)[0])+(s.star?'<span class="star" aria-hidden="true">✦</span>':'')+'<button class="add" data-act="toggle" data-id="'+esc(s.id)+'" aria-label="Incluir">＋</button></div><div class="bd"><div class="nm">'+esc(s.n)+'</div><div class="row" style="margin-top:6px;gap:5px">'+(s.rating?'<span class="chip">★ '+s.rating+'</span>':'')+'<span class="chip">'+dur(+s.stay)+'</span>'+(+s.cost?'<span class="chip a">'+money(t,s.cost)+'</span>':'')+'</div></div></div>';}
function dayEditor(i,c){const d=c.d,t=T();const sel=(f,o)=>'<select data-ch="dayF" data-f="'+f+'">'+o.map(x=>'<option value="'+x[0]+'"'+(d[f]===x[0]?' selected':'')+'>'+x[1]+'</option>').join('')+'</select>';
  return '<details class="card" style="margin-top:4px"><summary class="b" style="cursor:pointer">⚙️ Ajustes Del Día</summary><div class="form" style="margin-top:12px"><label class="f w">Título<input type="text" data-ch="dayF" data-f="title" value="'+esc(d.title)+'"></label><label class="f">Tipo'+sel('mode',[['drive','Manejo'],['city','Ciudad (A Pie)']])+'</label><label class="f">Llegada'+sel('arrival',[['luz','Con Luz'],['libre','Da Igual'],['hora','Antes De Una Hora']])+'</label>'+(d.arrival==='hora'?'<label class="f">Hora Límite<input type="time" data-ch="dayF" data-f="deadline" value="'+esc(d.deadline||'18:00')+'"></label>':'')+'<label class="f w">Nota<input type="text" data-ch="dayF" data-f="note" value="'+esc(d.note||'')+'"></label>'+(i===0?'<label class="f w">Punto De Salida (Link De Maps O Coordenadas)<input type="text" data-ch="dayFrom" placeholder="'+esc(c.from?c.from.n:'')+'"></label>':'')+'</div><div class="row" style="margin-top:12px"><button class="btn s" data-act="mvDay" data-d="-1"'+(i===0?' disabled':'')+'>◀ Antes</button><button class="btn s" data-act="mvDay" data-d="1"'+(i===t.days.length-1?' disabled':'')+'>Después ▶</button><button class="btn s" data-act="dupDay">Duplicar</button><button class="btn s dan" data-act="delDay">Eliminar</button></div></details>';}
/* ---------- MAPA ---------- */
function viewMap(){const t=T(),sel=U.mapDay;
  return '<div class="mapw"><div id="bigSlot" style="position:absolute;inset:0"></div><div class="mtop"><button class="ib" data-act="home" style="background:var(--surface);box-shadow:var(--sh)">‹</button><button class="btn s" style="background:var(--surface)" data-act="mapAll">🗺️ Todo</button><button class="btn s" style="background:var(--surface)" data-act="mapPlaces">'+(U.allPlaces?'✓ ':'')+'Opciones</button></div><div class="mcards">'+t.days.map((d,i)=>{const c=calc(t,i),p=dayPhoto(i),st=statusOf(t,c);return '<button class="mc" data-act="mapDay" data-i="'+i+'" aria-current="'+(sel===i)+'"><div class="ph" style="position:relative;overflow:hidden;background:'+DAYC[i%DAYC.length]+'">'+(p&&p.photo?img(p):'')+'<span style="position:relative;text-shadow:0 1px 6px rgba(0,0,0,.5)">'+(i+1)+'</span></div><div style="min-width:0"><b class="clip" style="display:block">'+esc(d.title)+'</b><span class="xs mut">'+dlabel(c.dt)+' · '+Math.round(c.km)+' km · '+lvlIcon(st.lvl)+' '+fmt(c.arrive)+'</span></div></button>';}).join('')+'</div></div>';}
/* Mapas de Google persistentes: se crean una vez y se mueven entre vistas (cada carga de mapa cuenta) */
const MP={big:null,mini:null,bigEl:null,miniEl:null,ov:{big:[],mini:[]}};
function clearOv(k){MP.ov[k].forEach(o=>{if(o.setMap)o.setMap(null);else if(o.map!==undefined)o.map=null;});MP.ov[k]=[];}
async function placeMaps(){
  const bs=$('bigSlot'),ms=$('miniSlot');if(!bs&&!ms)return;
  if(!hasKey()){const el=bs||ms;el.innerHTML='<div class="empty" style="margin:16px;background:var(--surface)">El mapa de Google se activa al configurar la clave.</div>';return;}
  if(!G.ok){const ok=await loadMaps();if(!ok){(bs||ms).innerHTML='<div class="empty" style="margin:16px">'+esc(mapsErr())+'</div>';return;}}
  if(bs){if(!MP.bigEl){MP.bigEl=document.createElement('div');MP.bigEl.style.cssText='position:absolute;inset:0';MP.big=makeMap(MP.bigEl);}if($('bigSlot')){$('bigSlot').appendChild(MP.bigEl);drawBig();}}
  if(ms){if(!MP.miniEl){MP.miniEl=document.createElement('div');MP.miniEl.style.cssText='width:100%;height:100%';MP.mini=makeMap(MP.miniEl,{gestureHandling:'cooperative'});}if($('miniSlot')){$('miniSlot').appendChild(MP.miniEl);drawMini();}}
}
const pathOf=(t,i)=>{const d=t.days[i];return routeOk(t,i)&&d.route.poly?decode(d.route.poly):drivePts(t,i).map(p=>({lat:+p.lat,lng:+p.lng}));};
const photoMk=(s,off)=>'<div class="mkp'+(off?' off':'')+'" style="'+(safeUrl(s.photo)?'background-image:url(\''+esc(safeUrl(s.photo))+'\')':'background:'+catOf(s)[1])+'">'+(safeUrl(s.photo)?'':catOf(s)[0])+'</div>';
function drawMini(){const t=T(),i=U.day,m=MP.mini;clearOv('mini');const col=DAYC[i%DAYC.length],path=pathOf(t,i),pts=[];
  if(path.length>1)MP.ov.mini.push(...line(m,path,col,5));path.forEach(p=>pts.push(p));
  const c=calc(t,i);c.d.stops.filter(hasPt).forEach(s=>{MP.ov.mini.push(marker(m,s,photoMk(s,!s.on),s.on?50:10,()=>openStop(s.id)));if(s.on)pts.push(s);});
  if(hasPt(c.from))MP.ov.mini.push(marker(m,c.from,'<div class="mk" style="background:#141b24">S</div>',60));
  if(hasPt(c.to))MP.ov.mini.push(marker(m,c.to,'<div class="mk" style="background:'+col+'">'+(i+1)+'</div>',70));
  fit(m,pts,30);}
function drawBig(){const t=T(),m=MP.big,sel=U.mapDay;clearOv('big');const all=[];
  t.days.forEach((d,i)=>{const act=sel==null||sel===i,path=pathOf(t,i);if(path.length>1){MP.ov.big.push(...line(m,path,DAYC[i%DAYC.length],act?5:3,act?1:.3));}
    if(sel==null||sel===i)path.forEach(p=>all.push(p));
    if(sel===i||U.allPlaces)d.stops.filter(s=>hasPt(s)&&(s.on||U.allPlaces||sel===i)).forEach(s=>{MP.ov.big.push(marker(m,s,photoMk(s,!s.on),s.on?50:10,()=>{U.day=i;openStop(s.id);}));if(sel===i)all.push(s);});
    const to=toOf(t,i);if(hasPt(to))MP.ov.big.push(marker(m,to,'<div class="mk" style="background:'+DAYC[i%DAYC.length]+';opacity:'+(sel==null||sel===i?1:.55)+'">'+(i+1)+'</div>',100+i,()=>{U.mapDay=i;render();}));});
  const f=fromOf(t,0);if(hasPt(f))MP.ov.big.push(marker(m,f,'<div class="mk" style="background:#141b24">S</div>',90));
  fit(m,all,{top:70,bottom:170,left:30,right:30});}
/* ---------- EXPLORAR ---------- */
const PRESETS=[['Miradores','🏔️','mirador vista panorámica'],['Pueblos','🏘️','pueblo bonito con encanto'],['Comida Típica','🍽️','restaurante comida típica local'],['Cafés Y Dulces','🥐','pastelería café'],['Naturaleza','🌲','lago cascada parque natural'],['Castillos','🏰','castillo'],['Áreas Camper','🚐','área de autocaravanas aire camping-car'],['Campings','⛺','camping'],['Gasolineras','⛽','gasolinera estación de servicio'],['Súper','🛒','supermercado']];
function expNear(){const t=T();const p=U.exp.near||toOf(t,U.day)||fromOf(t,U.day);return p&&hasPt(p)?p:null;}
function viewExplore(){const t=T(),e=U.exp,nr=expNear(),inDay=new Set(t.days[U.day].stops.map(s=>s.placeId).filter(Boolean));
  let h='<div class="scr"><div class="pad" style="display:flex;flex-direction:column;gap:12px"><form class="search" data-act="expSearch"><span>🔎</span><input type="search" id="expQ" placeholder="Busca Lugares, Comida, Áreas Camper…" value="'+esc(e.q)+'" enterkeyhint="search"><button class="btn s acc" type="submit">Buscar</button></form>';
  h+='<div class="row nw" style="overflow-x:auto;scrollbar-width:none"><span class="sm mut b" style="flex:0 0 auto">Cerca De</span><select data-ch="expDay" style="width:auto;flex:0 0 auto;padding:8px 12px">'+t.days.map((d,k)=>{const p=toOf(t,k);return '<option value="'+k+'"'+(k===U.day?' selected':'')+'>Día '+(k+1)+' · '+esc(p?p.n:d.title)+'</option>';}).join('')+'</select></div>';
  h+='<div class="seg">'+PRESETS.map(p=>'<button data-act="preset" data-v="'+esc(p[0])+'" aria-pressed="'+(e.cat===p[0])+'">'+p[1]+' '+esc(p[0])+'</button>').join('')+'</div>';
  if(!hasKey())h+='<div class="status w"><span>⚠️</span><div>Las fotos y búsquedas de Google se activan al configurar la clave de Maps.</div></div>';
  if(e.err)h+='<div class="status c"><span>⚠️</span><div>'+esc(e.err)+'</div></div>';
  h+='<div class="pgrid">';
  if(e.busy)for(let k=0;k<6;k++)h+='<div class="pc"><div class="ph skel"></div></div>';
  else if(e.res.length)h+=e.res.map(o=>{const isIn=inDay.has(o.id),dk=nr?hav(nr,o):null;return '<div class="pc'+(isIn?' in':'')+'" data-act="openPlace" data-id="'+esc(o.id)+'" role="button" tabindex="0"><div class="ph">'+(o.photo&&!mediaFail?'<img src="'+esc(o.photo)+'" alt="" loading="lazy"'+(o&&o.lat!=null&&isFinite(+o.lat)?' data-fb="'+esc((+o.lat).toFixed(5)+','+(+o.lng).toFixed(5)+'|'+String(o.q||o.n||'').slice(0,80))+'"':'')+' style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">':'<img alt="" data-dead="1" data-want="1"'+(o&&o.lat!=null&&isFinite(+o.lat)?' data-fb="'+esc((+o.lat).toFixed(5)+','+(+o.lng).toFixed(5)+'|'+String(o.q||o.n||'').slice(0,80))+'"':'')+' style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0">')+'</div>'+(o.rating?'<span class="rt chip k">★ '+o.rating+' · '+o.count+'</span>':'')+'<button class="add" data-act="quickAdd" data-id="'+esc(o.id)+'" aria-label="Añadir">'+(isIn?'✓':'＋')+'</button><div class="ov"><b>'+esc(o.n)+'</b><span class="xs" style="opacity:.85">'+esc(o.type||'')+(dk!=null?' · '+(dk<1?Math.round(dk*1000)+' m':dk.toFixed(dk<10?1:0)+' km'):'')+'</span></div></div>';}).join('');
  h+='</div>';if(!e.busy&&!e.res.length&&!e.err)h+='<div class="empty">Elige una categoría o escribe qué buscas.</div>';
  return h+'</div></div>';}
async function runSearch(q){const e=U.exp;e.busy=true;e.err='';render({keep:true});
  try{const nr=expNear();e.res=await searchPlaces(q+(nr&&nr.n?' cerca de '+nr.n:''),nr?{lat:nr.lat,lng:nr.lng,radius:25000}:null,16);}catch(err){e.err=err.message||'No se pudo buscar';e.res=[];}
  e.busy=false;render({keep:true});}
/* ---------- RESUMEN ---------- */
function viewResumen(){let h='<div class="scr"><div class="pad"><div class="seg" style="margin-bottom:14px">'+[['viaje','🧭 Viaje'],['gastos','💶 Gastos'],['escenarios','🔀 Escenarios']].map(s=>'<button data-act="rseg" data-v="'+s[0]+'" aria-pressed="'+(U.rseg===s[0])+'">'+s[1]+'</button>').join('')+'</div>';
  h+=U.rseg==='gastos'?viewGastos():U.rseg==='escenarios'?viewScen():viewViaje();return h+'</div></div>';}
function viewViaje(){const t=T(),b=budget(t),n=t.days.length;
  let h='<div class="tiles"><div class="tile"><div class="l">Recorrido</div><div class="v">'+Math.round(b.km).toLocaleString('es-PE')+' km</div><div class="xs mut">'+n+' días</div></div><div class="tile"><div class="l">Al Volante</div><div class="v">'+dur(b.drive)+'</div><div class="xs mut">≈ '+dur(b.drive/Math.max(1,t.days.filter(d=>d.mode!=='city').length))+' por día</div></div><div class="tile"><div class="l">Total</div><div class="v">'+money(t,b.total)+'</div><div class="xs mut">'+(b.pending?'Faltan montos':'Estimado')+'</div></div><div class="tile"><div class="l">De Noche</div><div class="v" style="color:'+(b.dark?'var(--red)':'var(--green)')+'">'+b.dark+'</div><div class="xs mut">Llegadas tras el atardecer</div></div></div>';
  h+='<div class="card chart" style="margin-top:14px"><div class="row sp"><b class="h3">Llegada Vs Atardecer</b><span class="xs mut">Barras: horas al volante</span></div>'+chart()+'</div>';
  const maxKm=Math.max(1,...t.days.map((d,i)=>calc(t,i).km));
  h+='<div style="display:flex;flex-direction:column;gap:10px;margin-top:14px">'+t.days.map((d,i)=>{const c=calc(t,i),st=statusOf(t,c),p=dayPhoto(i);return '<div class="dr" data-act="goDay" data-i="'+i+'" role="button"><div class="ph" style="overflow:hidden;background:'+DAYC[i%DAYC.length]+'">'+(p?img(p):'')+'<b>'+(i+1)+'</b></div><div style="flex:1;min-width:0"><b class="clip" style="display:block">'+esc(d.title)+'</b><span class="xs mut">'+dlabel(c.dt)+' · '+Math.round(c.km)+' km · '+c.sel.length+' paradas</span><div class="bar"><i style="width:'+(c.km/maxKm*100).toFixed(1)+'%;background:'+DAYC[i%DAYC.length]+'"></i></div></div><div style="text-align:right"><div>'+lvlIcon(st.lvl)+'</div><b class="num sm">'+fmt(c.arrive)+'</b></div></div>';}).join('')+'</div>';
  const pts=[];t.days.forEach((d,i)=>{if(i===0&&hasPt(fromOf(t,0)))pts.push(fromOf(t,0));const x=toOf(t,i);if(hasPt(x)&&!(pts.length&&hav(pts[pts.length-1],x)<.5))pts.push(x);});const ch=[];for(let k=0;k<pts.length-1;k+=9)ch.push(pts.slice(k,k+10));
  h+='<div class="card" style="margin-top:14px"><b class="h3">Exportar</b><div class="row" style="margin-top:10px">'+ch.map((p,k)=>'<a class="btn s grn" href="'+esc(dirUrl(p))+'" target="_blank" rel="noopener">🧭 Ruta Completa'+(ch.length>1?' '+(k+1):'')+'</a>').join('')+'<button class="btn s" data-act="exportJson">⬇️ Descargar Viaje</button><button class="btn s" data-act="copyTsv">📋 Copiar Para Excel</button></div></div>';
  return h;}
function chart(){const t=T(),n=t.days.length,W=640,H=220,L0=44,R0=10,T0=12,B0=30,x=i=>L0+(i+.5)*((W-L0-R0)/n),t0=8*60,t1=22*60,y=m=>T0+(H-T0-B0)*(1-(Math.min(t1,Math.max(t0,m))-t0)/(t1-t0));
  const bw=Math.min(30,(W-L0-R0)/n*.55);let g='',b='',d='',l='',ss='';for(let hh=8;hh<=22;hh+=2){const yy=y(hh*60);g+='<line x1="'+L0+'" x2="'+(W-R0)+'" y1="'+yy+'" y2="'+yy+'" stroke="var(--line)"/><text x="'+(L0-6)+'" y="'+(yy+4)+'" font-size="11" text-anchor="end">'+hh+':00</text>';}
  const mx=Math.max(60,...t.days.map((q,i)=>q.mode==='city'?0:calc(t,i).drive));
  t.days.forEach((q,i)=>{const c=calc(t,i),st=statusOf(t,c),xx=x(i);if(q.mode!=='city'){const bh=c.drive/mx*(H-T0-B0)*.55;b+='<rect x="'+(xx-bw/2)+'" y="'+(H-B0-bh)+'" width="'+bw+'" height="'+bh+'" rx="6" fill="'+DAYC[i%DAYC.length]+'" opacity=".25"/>';}
    if(c.ss!=null)ss+=(ss?'L':'M')+xx+' '+y(c.ss);d+='<circle cx="'+xx+'" cy="'+y(c.arrive)+'" r="7" style="fill:'+lvlColor(st.lvl)+'" stroke="var(--surface)" stroke-width="2.5"/>';l+='<text x="'+xx+'" y="'+(H-B0+18)+'" font-size="11" text-anchor="middle" font-weight="600">'+(i+1)+'</text>';});
  return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Llegada y atardecer por día">'+g+b+(ss?'<path d="'+ss+'" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-dasharray="6 5"/>':'')+d+l+'</svg><div class="xs mut" style="margin-top:4px"><b style="color:var(--accent)">- - -</b> Atardecer · ● Llegada (verde con luz, ámbar última luz, rojo de noche)</div>';}
function viewGastos(){const t=T(),b=budget(t),cap=t.budgetCap||[0,0],S2=t.settings,hasCap=+cap[1]>0,max=Math.max(b.total,+cap[1]||0)*1.12||1;
  const parts=[['Combustible',b.fuel,'#e4572e'],['Pernoctes',b.nights,'#2f6fe0'],['Fijos',b.fixed,'#9b4dca'],['Paradas Y Comidas',b.acts,'#1d9160'],['Peajes',b.tolls,'#e0a82e']];
  const col=hasCap&&b.total>cap[1]?'var(--red)':hasCap&&b.total>cap[0]?'var(--gold)':'var(--green)';
  let h='<div class="card"><div class="xs mut b">TOTAL ESTIMADO</div><div style="font-family:var(--f-d);font-size:46px;font-weight:700;line-height:1;color:'+col+'">'+money(t,b.total)+'</div>'+(hasCap?'<div class="gauge"><i style="width:'+(b.total/max*100).toFixed(1)+'%;background:'+col+'"></i><s style="left:'+(cap[0]/max*100).toFixed(1)+'%"></s><s style="left:'+(cap[1]/max*100).toFixed(1)+'%"></s></div><div class="sm b">Tope '+money(t,cap[0])+' – '+money(t,cap[1])+' · '+(b.total>cap[1]?'te pasas por '+money(t,b.total-cap[1]):'te sobran '+money(t,cap[1]-b.total))+'</div>':'')+(b.pending?'<div class="status w" style="margin-top:10px"><span>⚠️</span><div>Hay gastos sin monto (en amarillo abajo).</div></div>':'')+'</div>';
  h+='<div class="card" style="margin-top:12px;display:grid;grid-template-columns:150px minmax(0,1fr);gap:14px;align-items:center">'+donut(parts,b.total,t)+'<div class="leg2">'+parts.map(p=>'<div><s style="background:'+p[2]+'"></s><span>'+p[0]+'</span><b class="num">'+money(t,p[1])+'</b></div>').join('')+'</div></div>';
  h+='<div class="card" style="margin-top:12px"><div class="row sp"><b class="h3">⛽ Combustible</b><span class="chip">'+Math.round(b.km)+' km</span></div><div class="form" style="margin-top:10px"><label class="f">Precio Por Litro<input type="number" step="0.01" data-ch="set" data-f="fuel" value="'+esc(S2.fuel)+'"></label><label class="f">Consumo L/100 km<input type="number" step="0.5" data-ch="set" data-f="cons" value="'+esc(S2.cons)+'"></label></div></div>';
  h+='<div class="card" style="margin-top:12px"><div class="row sp" style="margin-bottom:10px"><b class="h3">📌 Gastos Fijos</b><button class="btn s" data-act="addCost">＋</button></div>'+(t.costs||[]).map((x,k)=>'<div class="crow"><input type="text" data-ch="cost" data-k="'+k+'" data-f="n" value="'+esc(x.n)+'"><input type="number" step="0.01" data-ch="cost" data-k="'+k+'" data-f="amount" value="'+esc(x.amount)+'"'+(x.pending&&!+x.amount?' style="box-shadow:0 0 0 2px var(--gold)"':'')+'><button class="ib" data-act="delCost" data-k="'+k+'" aria-label="Quitar">✕</button></div>').join('')+'</div>';
  if(t.vehicle&&(t.vehicle.n||t.vehicle.deposit))h+='<div class="card" style="margin-top:12px"><b class="h3">🚐 Vehículo</b><div style="margin-top:6px"><b>'+esc(t.vehicle.n)+'</b><div class="sm mut">'+esc(t.vehicle.notes||'')+'</div>'+(+t.vehicle.deposit?'<div class="sm" style="margin-top:4px">Fianza '+money(t,t.vehicle.deposit)+' bloqueada (no suma al total)</div>':'')+'</div></div>';
  h+='<div class="card tbl" style="margin-top:12px"><table><tr><th>Día</th><th class="r">Km</th><th class="r">Comb.</th><th class="r">Peajes</th><th class="r">Noche</th><th class="r">Paradas</th></tr>'+t.days.map((d,i)=>{const c=calc(t,i);return '<tr><td><b>'+(i+1)+'</b> · '+c.dt.getUTCDate()+' '+MON[c.dt.getUTCMonth()]+'</td><td class="r num">'+Math.round(c.km)+'</td><td class="r num">'+money(t,c.km*S2.cons/100*S2.fuel)+'</td><td class="r num">'+(c.tollCost?money(t,c.tollCost):'—')+'</td><td class="r num">'+(c.night&&+c.night.price?money(t,c.night.price):'—')+'</td><td class="r num">'+(c.cost?money(t,c.cost):'—')+'</td></tr>';}).join('')+'</table></div>';
  return h;}
function donut(parts,total,t){const R=68,r=44,cx=75,cy=75;let a=-Math.PI/2,s='<svg viewBox="0 0 150 150" role="img" aria-label="Reparto del gasto">';const tot=parts.reduce((x,p)=>x+p[1],0)||1;
  parts.forEach(p=>{if(p[1]<=0)return;const f=p[1]/tot,e=a+f*Math.PI*2-.0001,l=f>.5?1:0,P=(g,rr)=>[cx+rr*Math.cos(g),cy+rr*Math.sin(g)];const [x1,y1]=P(a,R),[x2,y2]=P(e,R),[x3,y3]=P(e,r),[x4,y4]=P(a,r);s+='<path d="M'+x1+' '+y1+'A'+R+' '+R+' 0 '+l+' 1 '+x2+' '+y2+'L'+x3+' '+y3+'A'+r+' '+r+' 0 '+l+' 0 '+x4+' '+y4+'Z" fill="'+p[2]+'"/>';a=e;});
  return s+'<text x="75" y="80" text-anchor="middle" font-size="17" font-weight="700" fill="var(--ink)" style="font-family:var(--f-d)">'+money(t,total)+'</text></svg>';}
function viewScen(){const ids=plansOf(S.tripId),act=planId();
  let h='<div class="card"><b class="h3">Escenarios</b><p class="sm mut" style="margin:6px 0 12px">Versiones completas del viaje para probar cambios grandes sin tocar el plan principal.</p><div class="row"><button class="btn pri" data-act="newScen">＋ Duplicar El Actual</button><button class="btn acc" data-act="aiScen">✦ Crear Con IA</button></div></div>';
  h+=ids.map(([id,p])=>{const keep=p.trip,b=budget(keep),on=id===act;let dark=b.dark;return '<div class="card" style="margin-top:12px;'+(on?'box-shadow:var(--sh),inset 0 0 0 3px var(--green)':'')+'"><div class="row sp nw"><div class="clip"><b class="h3 clip">'+esc(p.name)+'</b><div class="xs mut">'+keep.days.length+' días · '+Math.round(b.km)+' km</div></div>'+(on?'<span class="chip g">✓ Activo</span>':'<button class="btn s grn" data-act="useScen" data-id="'+esc(id)+'">Usar</button>')+'</div><div class="tiles" style="margin-top:10px"><div class="tile" style="box-shadow:none;background:var(--surface2)"><div class="l">Total</div><div class="v" style="font-size:22px">'+money(keep,b.total)+'</div></div><div class="tile" style="box-shadow:none;background:var(--surface2)"><div class="l">Volante</div><div class="v" style="font-size:22px">'+dur(b.drive)+'</div></div><div class="tile" style="box-shadow:none;background:var(--surface2)"><div class="l">Paradas</div><div class="v" style="font-size:22px">'+keep.days.reduce((a,d)=>a+d.stops.filter(s=>s.on).length,0)+'</div></div><div class="tile" style="box-shadow:none;background:var(--surface2)"><div class="l">De Noche</div><div class="v" style="font-size:22px;color:'+(dark?'var(--red)':'var(--green)')+'">'+dark+'</div></div></div><div class="row" style="margin-top:10px"><button class="btn s" data-act="renScen" data-id="'+esc(id)+'">Renombrar</button><button class="btn s" data-act="dupScen" data-id="'+esc(id)+'">Duplicar</button>'+(ids.length>1?'<button class="btn s dan" data-act="delScen" data-id="'+esc(id)+'">Eliminar</button>':'')+'</div></div>';}).join('');
  return h;}
/* ---------- IA ---------- */
const SUGS=['¿Llegamos De Día Todos Los Días?','Busca Un Mirador Bonito Para Hoy','Agrega Un Antojo Típico Y Barato Hoy','Busca Un Área Camper Para Esta Noche','Haz Este Día Más Relajado','Crea Un Escenario Más Barato'];
function viewIA(){const st=S.settings,pv=st.aiProvider==='claude'?'Claude':'Gemini';
  let h='<div class="scr" style="padding-bottom:230px"><div class="pad" style="margin-bottom:12px"><div class="card" style="background:var(--ink);color:var(--bg)"><div class="row sp nw"><div><b class="h3">✦ Asistente</b><div class="sm" style="opacity:.8;margin-top:4px">Pídele cambios: busca lugares reales en Google, los añade con foto, mueve paradas, cambia pernoctes y arma escenarios.</div></div>'+(U.chat.length?'<button class="btn s glass" data-act="clearChat">Nueva</button>':'')+'</div><div class="row" style="margin-top:10px"><span class="chip k">'+pv+'</span><span class="chip k">Día '+(U.day+1)+'</span><span class="chip k">'+esc(plan().name)+'</span></div></div></div>';
  if(!aiReady())h+='<div class="pad"><div class="status w"><span>🔑</span><div>Falta tu clave de '+pv+'.<span class="sub"><button class="btn s" data-act="settings">Abrir Ajustes</button></span></div></div></div>';
  h+='<div class="chat">';if(!U.chat.length)h+='<div class="msg a">Dime qué quieres cambiar del viaje. Ej.: "busca 3 miradores con nieve cerca del destino del día 6 y añádelos como opciones".</div>';
  U.chat.forEach(m=>{h+='<div class="msg '+(m.role==='user'?'u':'a')+'">'+esc(m.text)+(m.changes&&m.changes.length?'<ul class="chg">'+m.changes.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+'</div>';});
  if(U.aiBusy)h+='<div class="msg a"><span class="dots"><i></i><i></i><i></i></span><div class="steps">'+U.steps.slice(-5).map(s=>'<span>• '+esc(s)+'</span>').join('')+'</div></div>';
  if(U.aiSnap&&!U.aiBusy)h+='<button class="btn s out" style="align-self:center" data-act="aiUndo">↶ Deshacer Lo Que Hizo La IA</button>';
  h+='<div id="chatEnd"></div></div></div><div class="comp">'+(U.aiBusy?'':'<div class="sugs">'+SUGS.map(s=>'<button data-act="sug" data-v="'+esc(s)+'">'+esc(s)+'</button>').join('')+'</div>')+'<div class="box"><textarea id="aiIn" rows="1" placeholder="Escribe O Dicta…" aria-label="Mensaje">'+esc(U.draft)+'</textarea>'+(window.webkitSpeechRecognition||window.SpeechRecognition?'<button class="ib mic'+(U.rec?' on':'')+'" data-act="mic" aria-label="Dictar">🎙️</button>':'')+(U.aiBusy?'<button class="btn s dan" data-act="aiStop">Detener</button>':'<button class="btn s acc" data-act="send">Enviar</button>')+'</div></div>';
  return h;}
async function aiSend(text){text=String(text||'').trim();if(!text||U.aiBusy)return;if(!aiReady()){toast('Configura tu clave de IA en Ajustes');openSettings();return;}
  U.chat.push({role:'user',text});U.draft='';U.aiBusy=true;U.steps=[];const snap=snapshotAll();U.abort=new AbortController();render({chat:true});
  try{const r=await ask(U.chat,U.day,s=>{U.steps.push(s);routesSoon();render({keep:true,chat:true});},U.abort.signal);U.chat.push({role:'assistant',text:r.text,changes:r.changes});if(r.changes.length){U.aiSnap=snap;hist.push(JSON.stringify(snap.plans[planId()]?snap.plans[planId()].trip:trip()));}}
  catch(e){U.chat.push({role:'assistant',text:e.name==='AbortError'?'Detenido.':'No pude terminar: '+e.message});}
  U.aiBusy=false;routesSoon();render({chat:true});}
let recog=null;function mic(){const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return;if(U.rec&&recog){recog.stop();return;}
  recog=new R();recog.lang='es-PE';recog.interimResults=true;recog.continuous=false;const base=U.draft?U.draft+' ':'';
  recog.onresult=e=>{let s='';for(const r of e.results)s+=r[0].transcript;U.draft=base+s;const el=$('aiIn');if(el)el.value=U.draft;};
  recog.onend=()=>{U.rec=false;render({keep:true});};recog.onerror=()=>{U.rec=false;};U.rec=true;recog.start();render({keep:true});}
/* ---------- Hojas ---------- */
function sheet(html,o){$('sheet').innerHTML='<div class="scrim" data-act="closeSheet"><div class="sheet" role="dialog" aria-modal="true">'+html+'</div></div>';document.body.style.overflow='hidden';U.sheet=o||{};}
function closeSheet(){$('sheet').innerHTML='';document.body.style.overflow='';U.sheet=null;}
const findStop=id=>{const t=T();for(let i=0;i<t.days.length;i++){const k=t.days[i].stops.findIndex(s=>s.id===id);if(k>=0)return {i,k,d:t.days[i],s:t.days[i].stops[k]};}return null;};
function galHtml(o,list,title,sub,emoji){const g=list&&list.length?list:(o&&o.photo?[{url:o.photo,credit:''}]:[]);
  return '<div class="gwrap"><button class="ib x glass" data-act="closeSheet" aria-label="Cerrar" style="background:rgba(0,0,0,.35);color:#fff">✕</button>'+(g.length>1?'<span class="chip k cnt">'+g.length+' fotos ›</span>':'')+'<div class="gal">'+(g.length?g.map(x=>'<div class="g"><img src="'+esc(x.url)+'" alt="" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">'+(x.credit?'<span>Foto: '+esc(x.credit)+'</span>':'')+'</div>').join(''):'<div class="g ph-empty" style="'+bgOf(o)+'">'+(emoji||'📍')+'</div>')+'</div><div class="ttl"><div class="xs b" style="opacity:.85">'+esc(sub||'')+'</div><h2>'+esc(title)+'</h2></div></div>';}
async function withGallery(o,draw){const cov=safeUrl(o&&o.photo),key=o&&o.id;const L={mp:[],fl:[],sv:[],wk:[],ov:[]};let pl;
  const base=cov?[{url:cov,credit:o.photoCredit||SRCN[o.photoSrc]||''}]:[];
  const merged=()=>{const seen=new Set(),out=[];const add=(l,k)=>{let c=0;for(const x of l){if(out.length>=5||c>=k)break;if(x&&x.url&&!seen.has(x.url)){seen.add(x.url);out.push(x);c++;}}};
    add(base,1);add(L.mp,2);add(L.fl,2);add(L.sv,1);add(L.wk,2);add(L.ov,2);add(L.fl,5);add(L.wk,5);add(L.mp,5);return out;};
  const live=()=>U.sheet&&U.sheet.id===key;draw(base);const up=()=>{if(live())draw(merged(),pl);};
  const cat=o&&o.cat||'',minor=/Servicio|Traslado|Descanso|Antojo|Comida/.test(cat),fk=S.settings.flickrKey;
  const jobs=[];
  if(!minor)jobs.push(wikiPhotos(o,12).then(l=>{L.wk=l.filter(x=>x.hit>0||(x.near!=null&&x.near<0.6));up();}).catch(()=>{}));
  if(!minor)jobs.push(openversePhotos(o,12).then(l=>{L.ov=l.filter(x=>x.hit>0).slice(0,6);up();}).catch(()=>{}));
  if(fk&&!/Traslado|Descanso/.test(cat))jobs.push(flickrPhotos(o,fk,12).then(l=>{L.fl=l.filter(x=>x.hit>0||(x.near!=null&&x.near<0.8)).slice(0,8);up();}).catch(()=>{}));
  if(hasKey()&&hasPt(o)&&!/Traslado|Descanso/.test(cat))jobs.push(streetViews(o,1).then(l=>{L.sv=l;up();}).catch(()=>{}));
  if(o&&o.placeId&&hasKey())jobs.push(placeById(o.placeId).then(p=>{pl=p;if(mediaFail)return;const skip=(!o.photoSrc||o.photoSrc==='maps')?(o.photoIdx||0):-1;L.mp=gallery(p,3,1200).filter((x,k)=>k!==skip);up();}).catch(()=>{}));
  await Promise.all(jobs);}
/* Orden de la ruta dentro de la hoja: se ve toda la ruta y la parada actual resaltada */
function grpOf(d,s){return d.stops.filter(x=>x.on===s.on&&!!x.atDest===!!s.atDest);}
function orderBox(i,id){const t=T(),c=calc(t,i),d=c.d,tms=stopTimes(t,c),f=findStop(id);if(!f)return '';const s=f.s;
  if(!s.on)return '<div class="box2 sm mut">Es una opción: actívala con el interruptor para ponerla en la ruta.</div>';
  const g=grpOf(d,s),k=g.indexOf(s);const row=(x,n)=>'<div class="orow'+(x.id===id?' me':'')+'"><span class="on">'+n+'</span><span class="clip" style="flex:1">'+catOf(x)[0]+' '+esc(x.n)+'</span><span class="xs mut">'+(tms[x.id]!=null?fmt(tms[x.id]):'')+'</span></div>';
  let h='<div class="box2"><div class="row sp"><b>Orden En La Ruta</b><span class="xs mut">'+(s.atDest?'En destino':'En ruta')+'</span></div><div class="olist">';
  if(!s.atDest){h+='<div class="orow fix"><span class="on">🚐</span><span class="clip" style="flex:1">Salida · '+esc(c.from?c.from.n:'—')+'</span><span class="xs mut">'+esc(d.start)+'</span></div>';g.forEach((x,n)=>{h+=row(x,n+1);});h+='<div class="orow fix"><span class="on">🏁</span><span class="clip" style="flex:1">Llegada · '+esc(c.to?c.to.n:'—')+'</span><span class="xs mut">'+fmt(c.arrive)+'</span></div>';}
  else{h+='<div class="orow fix"><span class="on">🏁</span><span class="clip" style="flex:1">Llegada · '+esc(c.to?c.to.n:'—')+'</span><span class="xs mut">'+fmt(c.arrive)+'</span></div>';g.forEach((x,n)=>{h+=row(x,n+1);});}
  h+='</div><div class="row nw" style="margin-top:10px"><button class="btn" style="flex:1" data-act="mv2" data-id="'+esc(id)+'" data-d="-1"'+(k<=0?' disabled':'')+'>▲ Subir'+(k>0?'<span class="xs mut" style="display:block;font-weight:500">antes de '+esc(g[k-1].n.slice(0,22))+'</span>':'')+'</button><button class="btn" style="flex:1" data-act="mv2" data-id="'+esc(id)+'" data-d="1"'+(k>=g.length-1?' disabled':'')+'>▼ Bajar'+(k<g.length-1?'<span class="xs mut" style="display:block;font-weight:500">después de '+esc(g[k+1].n.slice(0,22))+'</span>':'')+'</button></div></div>';
  return h;}
function mv2(id,dir){const f=findStop(id);if(!f)return;const g=grpOf(f.d,f.s),k=g.indexOf(f.s),o=g[k+dir];if(!o)return;
  change(()=>{const a=f.d.stops.indexOf(f.s),b=f.d.stops.indexOf(o);f.d.stops[a]=o;f.d.stops[b]=f.s;},'Orden cambiado');
  if(U.sheet&&U.sheet.type==='stop'&&U.sheet.id===id)openStop(id);}
function editStart(){const t=T(),i=U.day,d=t.days[i],c=calc(t,i),first=i===0||!!d.from;
  let h='<div class="grab"></div><div class="hd2"><h2>Salida · Día '+(i+1)+'</h2><button class="ib" data-act="closeSheet">✕</button></div><div class="sb">';
  h+='<div class="box2"><div class="row sp nw"><b>Hora De Salida</b><span class="step big"><button data-act="startStep" data-d="-15">−15</button><input type="time" data-ch="dayStart" value="'+esc(d.start)+'" aria-label="Hora de salida"><button data-act="startStep" data-d="15">+15</button></span></div><div class="sm mut" style="margin-top:8px">Llegada estimada: <b>'+fmt(c.arrive)+'</b>'+(c.ss!=null?' · atardecer '+fmt(c.ss):'')+'</div></div>';
  h+='<div class="box2"><b>Desde</b><div style="margin:6px 0 10px">🚐 '+esc(c.from?c.from.n:'Sin definir')+(first?'':' <span class="xs mut">(donde durmieron el día anterior)</span>')+'</div><label class="f w">Cambiar punto de salida<input type="search" data-ch="ntSearch" id="ntO" placeholder="Busca un lugar…"></label><div id="ntRes" class="row" style="margin-top:8px"></div><div class="row nw" style="margin-top:10px"><button class="btn pri" style="flex:1" data-act="setFrom">Usar Este Lugar</button>'+(d.from&&i>0?'<button class="btn" data-act="clearFrom">Salir De Donde Durmieron</button>':'')+'</div></div>';
  h+='<div class="sm mut">Para recoger a alguien o hacer algo antes de arrancar, añádelo como actividad con ＋ Añadir: así cuenta su tiempo.</div></div>';
  sheet(h,{type:'start'});}
function openStop(id){let f=findStop(id);if(!f)return;const draw=(g,p)=>{f=findStop(id);if(!f)return closeSheet();const {s,i,d,k}=f,t=T();
  let h=galHtml(s,g,s.n,'Día '+(i+1)+' · '+(s.cat||''),catOf(s)[0])+'<div class="sb">';
  h+='<div class="row sp nw"><div class="row">'+(s.rating?'<span class="chip">★ '+s.rating+(s.ratingN?' · '+s.ratingN:'')+'</span>':'')+(s.atDest?'<span class="chip b">En Destino</span>':'<span class="chip">En Ruta</span>')+(+s.cost?'<span class="chip a">'+money(t,s.cost)+'</span>':'')+'</div><div class="row nw"><span class="sm b">'+(s.on?'En El Plan':'Opción')+'</span>'+sw(s.on,'data-act="toggle" data-id="'+esc(s.id)+'"')+'</div></div>';
  h+='<button class="btn blk phbtn" data-act="photos" data-id="'+esc(s.id)+'">📷 Elegir Foto · Google Imágenes, Maps, Wikimedia</button>';
  if(s.warn)h+='<div class="status w"><span>⚠️</span><div>'+esc(s.warn)+'</div></div>';
  if(s.d||(p&&p.summary))h+='<p style="margin:0">'+esc(s.d||p.summary)+'</p>';
  if((s.acts||[]).length||s.when)h+='<div class="box2">'+((s.acts||[]).length?'<div class="xs mut b">QUÉ HACER</div><ul class="do">'+s.acts.map(a=>'<li>'+esc(a)+'</li>').join('')+'</ul>':'')+(s.when?'<div style="margin-top:8px"><span class="xs mut b">MEJOR MOMENTO</span><div>'+esc(s.when)+'</div></div>':'')+'</div>';
  h+='<div class="row sp nw"><span class="b">Tiempo Aquí</span><span class="step"><button data-act="stay" data-id="'+esc(s.id)+'" data-d="-15">−</button><span>'+dur(+s.stay)+'</span><button data-act="stay" data-id="'+esc(s.id)+'" data-d="15">+</button></span></div>';
  h+='<div class="acts">'+(hasPt(s)?'<a class="btn grn" href="'+esc(safeUrl(s.gmaps)||gmapsQ(s.lat,s.lng))+'" target="_blank" rel="noopener">📍 Maps</a>':'')+'<button class="btn" data-act="atDest" data-id="'+esc(s.id)+'">'+(s.atDest?'↩ En Ruta':'🏁 En Destino')+'</button></div>';
  h+=orderBox(i,s.id);
  h+='<label class="f">Mover A Otro Día<select data-ch="moveTo" data-id="'+esc(s.id)+'"><option value="">Elige un día…</option>'+t.days.map((x,j)=>j===i?'':'<option value="'+j+'">Día '+(j+1)+' · '+esc(x.title)+'</option>').join('')+'</select></label>';
  h+='<button class="btn acc blk" data-act="aiStop1" data-id="'+esc(s.id)+'">✦ Preguntar A La IA</button>';
  h+='<details class="box2"><summary class="b" style="cursor:pointer">✏️ Editar</summary><div class="form" style="margin-top:10px"><label class="f w">Nombre<input type="text" data-ch="stopF" data-id="'+esc(s.id)+'" data-f="n" value="'+esc(s.n)+'"></label><label class="f">Categoría<select data-ch="stopF" data-id="'+esc(s.id)+'" data-f="cat">'+CATS.map(x=>'<option'+(x===s.cat?' selected':'')+'>'+x+'</option>').join('')+'</select></label><label class="f">Costo<input type="number" step="0.5" data-ch="stopF" data-id="'+esc(s.id)+'" data-f="cost" value="'+esc(s.cost||0)+'"></label><label class="f w">Descripción<textarea rows="2" data-ch="stopF" data-id="'+esc(s.id)+'" data-f="d">'+esc(s.d||'')+'</textarea></label><label class="f w">Qué Hacer (Uno Por Línea)<textarea rows="3" data-ch="stopActs" data-id="'+esc(s.id)+'">'+esc((s.acts||[]).join('\n'))+'</textarea></label><label class="f w">Mejor Momento<input type="text" data-ch="stopF" data-id="'+esc(s.id)+'" data-f="when" value="'+esc(s.when||'')+'"></label><label class="f w">Aviso<input type="text" data-ch="stopF" data-id="'+esc(s.id)+'" data-f="warn" value="'+esc(s.warn||'')+'"></label><label class="f w">Ubicación (Link De Maps O Coordenadas)<input type="text" data-ch="stopLoc" data-id="'+esc(s.id)+'" placeholder="'+(hasPt(s)?(+s.lat).toFixed(4)+', '+(+s.lng).toFixed(4):'')+'"></label></div><button class="btn dan blk" style="margin-top:12px" data-act="delStop" data-id="'+esc(s.id)+'">Eliminar Lugar</button></details></div>';
  const sh=document.querySelector('.sheet');const sc=sh?sh.scrollTop:0;
  if(sh&&U.sheet&&U.sheet.type==='stop'&&U.sheet.id===id){sh.innerHTML=h;sh.scrollTop=sc;}else sheet(h,{type:'stop',id,pid:s.placeId,refresh:()=>draw(U.sheet.g||[],U.sheet.p)});
  U.sheet.g=g;U.sheet.p=p;};
  withGallery(f.s,draw);}
function openNight(id){const t=T(),d=t.days[U.day],n=(d.nights||[]).find(x=>x.id===id);if(!n)return;
  const draw=(g)=>{const nn=(T().days[U.day].nights||[]).find(x=>x.id===id);if(!nn)return closeSheet();const sel=T().days[U.day].night===id;
    let h=galHtml(nn,g,nn.n,'Pernocte · Día '+(U.day+1),'🛏️')+'<div class="sb"><div class="row"><span class="chip '+(+nn.price?'a':'g')+'">'+(+nn.price?money2(t,nn.price):'Gratis')+'</span>'+(nn.rating?'<span class="chip">★ '+nn.rating+'</span>':'')+(nn.checkin?'<span class="chip b">Desde '+esc(nn.checkin)+'</span>':'')+(nn.latest?'<span class="chip y">Antes De '+esc(nn.latest)+'</span>':'')+'</div>'+(nn.d?'<p style="margin:0">'+esc(nn.d)+'</p>':'')+
    '<button class="btn blk phbtn" data-act="photos" data-id="'+esc(nn.id)+'">📷 Elegir Foto · Google Imágenes, Maps, Wikimedia</button><button class="btn '+(sel?'grn':'pri')+' blk" data-act="pickNight" data-id="'+esc(nn.id)+'">'+(sel?'✓ Aquí Duermen':'Dormir Aquí')+'</button><div class="acts">'+(hasPt(nn)?'<a class="btn" href="'+esc(safeUrl(nn.gmaps)||gmapsQ(nn.lat,nn.lng))+'" target="_blank" rel="noopener">📍 Maps</a>':'')+(safeUrl(nn.url)?'<a class="btn" href="'+esc(safeUrl(nn.url))+'" target="_blank" rel="noopener">🔗 Fuente</a>':'')+(hasPt(nn)?'<a class="btn" href="'+esc('https://park4night.com/en/search?lat='+nn.lat+'&lng='+nn.lng)+'" target="_blank" rel="noopener">🚐 Park4night</a>':'')+'</div><label class="f">Precio Por Noche<input type="number" step="0.5" data-ch="nightPrice" data-id="'+esc(nn.id)+'" value="'+esc(nn.price||0)+'"></label><button class="btn dan blk" data-act="delNight" data-id="'+esc(nn.id)+'">Quitar Opción</button></div>';
    const sh=document.querySelector('.sheet');if(sh&&U.sheet&&U.sheet.type==='night'&&U.sheet.id===id){const sc=sh.scrollTop;sh.innerHTML=h;sh.scrollTop=sc;}else sheet(h,{type:'night',id,pid:n.placeId,refresh:()=>draw(U.sheet.g||[])});U.sheet.g=g;};
  withGallery(n,draw);}
function openPlace(id){const o=placeCache[id];if(!o)return;const t=T();
  const g=gallery(o,10,1200);let h=galHtml(o,g,o.n,o.type||'Lugar','📍')+'<div class="sb"><div class="row">'+(o.rating?'<span class="chip">★ '+o.rating+' · '+o.count+' opiniones</span>':'')+'</div>'+(o.summary?'<p style="margin:0">'+esc(o.summary)+'</p>':'')+(o.addr?'<div class="sm mut">'+esc(o.addr)+'</div>':'')+
   '<label class="f">Día<select id="apDay">'+t.days.map((d,k)=>'<option value="'+k+'"'+(k===U.day?' selected':'')+'>Día '+(k+1)+' · '+esc(d.title)+'</option>').join('')+'</select></label><div class="acts"><button class="btn pri" data-act="addPlace" data-id="'+esc(id)+'" data-m="ruta">＋ En Ruta</button><button class="btn" data-act="addPlace" data-id="'+esc(id)+'" data-m="destino">🏁 En Destino</button><button class="btn" data-act="addPlace" data-id="'+esc(id)+'" data-m="opcion">☆ Como Opción</button><button class="btn" data-act="addPlace" data-id="'+esc(id)+'" data-m="noche">🛏️ Dormir Aquí</button></div>'+(o.uri?'<a class="btn out blk" href="'+esc(safeUrl(o.uri))+'" target="_blank" rel="noopener">Ver En Google Maps</a>':'')+'</div>';
  sheet(h,{type:'place',id});}
function addPlace(o,day,mode){change(t=>{const d=t.days[day];
  if(mode==='noche'){const n={id:uid('n'),n:o.n,price:0,lat:o.lat,lng:o.lng,placeId:o.id,photo:o.photo,rating:o.rating,gmaps:o.uri,d:o.addr||''};d.nights=d.nights||[];d.nights.push(n);d.night=n.id;return;}
  const cat=/restaur|café|cafe|bakery|panader|pastel|comida|bar /i.test(o.type)?'Comida':/camping|parking|aire|autocaravana/i.test(o.type+o.n)?'Servicio':/castle|castillo|château/i.test(o.type+o.n)?'Castillo':/park|lake|lago|cascada|parque|natural/i.test(o.type)?'Naturaleza':/museum|museo|church|iglesia|monument|catedral/i.test(o.type)?'Monumento':/city|town|pueblo|village|locality/i.test(o.type)?'Pueblo':'Mirador';
  d.stops.push({id:uid('s'),n:o.n,cat,d:o.summary||'',lat:o.lat,lng:o.lng,placeId:o.id,photo:o.photo,rating:o.rating,ratingN:o.count,gmaps:o.uri,det:0,km:0,stay:cat==='Comida'?60:30,cost:0,on:mode!=='opcion',atDest:mode==='destino',acts:[],when:'',warn:''});},
  mode==='noche'?o.n+': pernocte del día '+(day+1):o.n+' añadido al día '+(day+1));}
function openSettings(){const st=S.settings,t=S.screen==='trip'||U.screen==='trip'?T():null;
  let h='<div class="grab"></div><div class="hd2"><h2>Ajustes</h2><button class="ib" data-act="closeSheet">✕</button></div><div class="sb">';
  h+='<div class="box2">'+(S.user?'<div class="login">'+(S.user.photo?'<img src="'+esc(S.user.photo)+'" alt="">':'')+'<div style="flex:1;min-width:0"><b class="clip">'+esc(S.user.name||'')+'</b><div class="xs mut clip">'+esc(S.user.email||'')+'</div></div><button class="btn s" data-act="logout">Salir</button></div>':fbReady()?'<div class="row sp nw"><div><b>Sin Sesión</b><div class="xs mut">Entra para sincronizar celular y PC</div></div><div class="gsi" style="min-height:40px"></div></div><button class="btn s out" style="margin-top:8px" data-act="login">Otra Forma De Entrar</button>':'<div class="sm mut">Guardado en este dispositivo.</div>')+'</div>';
  h+='<div class="box2"><b>Asistente IA</b><div class="seg" style="margin:10px 0"><button data-act="prov" data-v="gemini" aria-pressed="'+(st.aiProvider!=='claude')+'">Gemini</button><button data-act="prov" data-v="claude" aria-pressed="'+(st.aiProvider==='claude')+'">Claude</button></div><div class="form">'+(st.aiProvider==='claude'?'<label class="f w">Clave De Claude API<input type="password" data-ch="setS" data-f="claudeKey" value="'+esc(st.claudeKey)+'" placeholder="sk-ant-…" autocomplete="off"></label><label class="f w">Modelo<input type="text" data-ch="setS" data-f="claudeModel" value="'+esc(st.claudeModel)+'"></label><div class="xs mut w">Se consigue en <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener" style="text-decoration:underline">console.anthropic.com</a>. Pago por uso.</div>':'<label class="f w">Clave De Gemini<input type="password" data-ch="setS" data-f="geminiKey" value="'+esc(st.geminiKey)+'" placeholder="Pega tu clave (AQ.… o AIza…)" autocomplete="off"></label><label class="f w">Modelo<input type="text" data-ch="setS" data-f="geminiModel" value="'+esc(st.geminiModel)+'"></label><div class="xs mut w">Se consigue en <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" style="text-decoration:underline">aistudio.google.com</a>.</div>')+'</div><div class="xs mut" style="margin-top:8px">Tus claves se guardan solo en tu cuenta.</div></div>';
  h+='<details class="box2"><summary class="b" style="cursor:pointer">📸 Flickr (Opcional, Solo Cuentas Pro)</summary><div class="form" style="margin-top:10px"><label class="f w">Clave De Flickr<input type="password" data-ch="setS" data-f="flickrKey" value="'+esc(st.flickrKey||'')+'" placeholder="Solo si tienes Flickr Pro" autocomplete="off"></label><div class="xs mut w">Flickr ya no da claves a cuentas gratis. No hace falta: Street View, Wikimedia y Openverse (que incluye fotos libres de Flickr) funcionan sin clave.</div></div></details>';
  h+='<div class="box2"><b>Apariencia</b><div class="seg" style="margin-top:10px">'+[['auto','Automático'],['light','Claro'],['dark','Oscuro']].map(x=>'<button data-act="theme" data-v="'+x[0]+'" aria-pressed="'+((st.theme||'auto')===x[0])+'">'+x[1]+'</button>').join('')+'</div></div>';
  if(t){const S2=t.settings;h+='<div class="box2"><b>Este Viaje</b><div class="form" style="margin-top:10px"><label class="f w">Nombre<input type="text" data-ch="tripF" data-f="name" value="'+esc(t.name)+'"></label><label class="f">Inicio<input type="date" data-ch="tripF" data-f="startDate" value="'+esc(t.startDate)+'"></label><label class="f">Moneda<input type="text" data-ch="tripF" data-f="currency" value="'+esc(t.currency||'€')+'"></label><label class="f">Horas UTC (Atardecer)<input type="number" step="0.5" data-ch="tripF" data-f="utcOffset" value="'+esc(t.utcOffset!=null?t.utcOffset:1)+'"></label><label class="f">Holgura Manejo %<input type="number" data-ch="set" data-f="bufPct" value="'+esc(S2.bufPct)+'"></label><label class="f">Holgura Parada Min<input type="number" data-ch="set" data-f="bufStop" value="'+esc(S2.bufStop)+'"></label><label class="f">Tope Mín.<input type="number" data-ch="cap" data-k="0" value="'+esc((t.budgetCap||[0,0])[0])+'"></label><label class="f">Tope Máx.<input type="number" data-ch="cap" data-k="1" value="'+esc((t.budgetCap||[0,0])[1])+'"></label><label class="f w">Vehículo<input type="text" data-ch="veh" data-f="n" value="'+esc((t.vehicle||{}).n||'')+'"></label><label class="f w">Notas Del Vehículo<input type="text" data-ch="veh" data-f="notes" value="'+esc((t.vehicle||{}).notes||'')+'"></label><label class="f">Fianza<input type="number" data-ch="veh" data-f="deposit" value="'+esc((t.vehicle||{}).deposit||0)+'"></label></div><div class="row" style="margin-top:12px"><button class="btn s" data-act="photosAll">📷 Traer Fotos De Google</button><button class="btn s" data-act="exportJson">⬇️ Descargar</button><label class="btn s">📥 Reemplazar Días Con Archivo<input type="file" accept=".json,application/json" data-ch="patchFile" hidden></label><button class="btn s dan" data-act="delTrip">Eliminar Viaje</button></div></div>';}
  h+='</div>';sheet(h,{type:'settings'});gsiRender();}
function newTripSheet(){sheet('<div class="grab"></div><div class="hd2"><h2>Nuevo Viaje</h2><button class="ib" data-act="closeSheet">✕</button></div><div class="sb"><div class="form"><label class="f w">Nombre<input type="text" id="ntN" placeholder="Ej. Roadtrip Por Los Alpes"></label><label class="f">Inicio<input type="date" id="ntD" value="'+isoOf(new Date())+'"></label><label class="f">Días<input type="number" id="ntC" value="5" min="1" max="60"></label><label class="f w">Desde Dónde Salen<input type="text" id="ntO" placeholder="Ciudad o dirección" data-ch="ntSearch"></label></div><div id="ntRes" class="row"></div><button class="btn pri blk" data-act="createTrip">Crear Viaje</button><div class="row sp"><span class="sm mut">¿Ya tienes un viaje guardado?</span><label class="btn s">⬆️ Importar Archivo<input type="file" accept=".json,application/json" data-ch="importFile" hidden></label></div></div>',{type:'new'});}
function promptSheet(title,val,act,extra){sheet('<div class="grab"></div><div class="hd2"><h2>'+esc(title)+'</h2></div><div class="sb"><input type="text" id="pIn" value="'+esc(val||'')+'"><div class="row"><button class="btn pri" data-act="'+act+'"'+(extra?' data-id="'+esc(extra)+'"':'')+'>Guardar</button><button class="btn" data-act="closeSheet">Cancelar</button></div></div>');setTimeout(()=>{const p=$('pIn');if(p){p.focus();p.select();}},60);}
function confirmSheet(title,text,act,label,id){sheet('<div class="grab"></div><div class="hd2"><h2>'+esc(title)+'</h2></div><div class="sb"><p style="margin:0">'+esc(text)+'</p><div class="row"><button class="btn dan" data-act="'+act+'"'+(id?' data-id="'+esc(id)+'"':'')+'>'+esc(label)+'</button><button class="btn" data-act="closeSheet">Cancelar</button></div></div>');}
function scenSheet(){const ids=plansOf(S.tripId),act=planId();sheet('<div class="grab"></div><div class="hd2"><h2>Escenarios</h2><button class="ib" data-act="closeSheet">✕</button></div><div class="sb">'+ids.map(([id,p])=>{const b=budget(p.trip);return '<button class="card" style="border:0;text-align:left;cursor:pointer;'+(id===act?'box-shadow:var(--sh),inset 0 0 0 3px var(--green)':'')+'" data-act="useScen" data-id="'+esc(id)+'"><b>'+esc(p.name)+'</b><div class="xs mut">'+money(p.trip,b.total)+' · '+Math.round(b.km)+' km · '+p.trip.days.length+' días · '+b.dark+' de noche</div></button>';}).join('')+'<div class="row"><button class="btn pri" data-act="newScen">＋ Duplicar El Actual</button><button class="btn" data-act="goScen">Comparar</button></div></div>');}
/* ---------- Acceso con Google (Google Identity Services) ---------- */
let gsiP=null;
function gsiLoad(){if(gsiP)return gsiP;gsiP=new Promise(res=>{const sc=document.createElement('script');sc.src='https://accounts.google.com/gsi/client';sc.async=true;sc.onload=()=>{try{google.accounts.id.initialize({client_id:GOOGLE_CLIENT_ID,callback:async r=>{try{await loginWithIdToken(r.credential);closeSheet();toast('Sesión iniciada');}catch(e){toast('No se pudo entrar: '+(e.code||e.message));}},ux_mode:'popup',auto_select:false,itp_support:true,use_fedcm_for_button:false});res(true);}catch(e){res(false);}};sc.onerror=()=>res(false);document.head.appendChild(sc);});return gsiP;}
async function gsiRender(){const els=[...document.querySelectorAll('.gsi')].filter(e=>!e.dataset.done);if(!els.length||S.user||!fbReady())return;if(!(await gsiLoad()))return;
  els.forEach(el=>{el.dataset.done='1';try{google.accounts.id.renderButton(el,{type:'standard',theme:document.documentElement.dataset.theme==='dark'?'filled_black':'outline',size:'large',shape:'pill',text:'signin_with',locale:'es'});}catch(e){el.innerHTML='<button class="btn pri s" data-act="login">Entrar</button>';}});}

/* ---------- Elegir foto: Google Imágenes, Google Maps, Wikimedia o tu propia foto ---------- */
const findAny=id=>{const f=findStop(id);if(f)return f.s;const t=T();if(!t)return null;for(const d of t.days){const n=(d.nights||[]).find(x=>x.id===id);if(n)return n;}return null;};
const PS={};
function openPhotos(id){const o=findAny(id);if(!o)return;
  const st=PS[id]||(PS[id]={q:String(o.q||o.n||'').replace(/\(.*?\)/g,' ').replace(/\s+/g,' ').trim(),maps:null,wiki:null,mErr:'',wBusy:false,mBusy:false,custom:false});
  const draw=()=>{const s=findAny(id);if(!s)return closeSheet();const cur=safeUrl(s.photo);
    const grid=(list,src)=>'<div class="phgrid">'+list.map((x,k)=>'<button class="phi'+(cur&&x.url===cur?' sel':'')+'" data-act="phPick" data-id="'+esc(id)+'" data-src="'+src+'" data-k="'+k+'" aria-label="Usar esta foto"><img src="'+esc(x.url)+'" alt="" loading="lazy" referrerpolicy="no-referrer">'+(cur&&x.url===cur?'<span class="ok">✓</span>':'')+'</button>').join('')+'</div>';
    let h='<div class="grab"></div><div class="hd2"><h2>Elegir Foto</h2><button class="ib" data-act="closeSheet" aria-label="Cerrar">✕</button></div><div class="sb">';
    h+='<div class="phcur">'+(cur?'<img src="'+esc(cur)+'" alt="" referrerpolicy="no-referrer">':'<span class="ph0">📷</span>')+'<div class="cap"><b>'+esc(s.n)+'</b><span>'+(cur?'Portada · '+esc(SRCN[s.photoSrc]||'Google Maps'):'Sin portada: elige una abajo')+'</span></div></div>';
    h+='<div class="row nw"><input type="search" id="phQ" value="'+esc(st.q)+'" aria-label="Buscar fotos de" placeholder="¿Qué foto buscas?" style="flex:1"><button class="btn pri" data-act="phSearch" data-id="'+esc(id)+'">Buscar</button></div>';
    h+='<div class="box2 gimg"><div class="row sp"><b>🔎 Google Imágenes</b></div><div class="sm mut" style="margin:4px 0 10px">Ábrelo, mantén presionada la foto que te guste → <b>Copiar Imagen</b> (o <b>Copiar Dirección De Imagen</b>) y vuelve a tocar <b>Pegar</b>. En la PC también puedes usar Ctrl+V aquí.</div>'+
      '<div class="acts"><a class="btn pri" href="'+esc(gImagesUrl(st.q))+'" target="_blank" rel="noopener">🔎 Abrir Google Imágenes</a><button class="btn grn" data-act="phPaste" data-id="'+esc(id)+'">📋 Pegar</button><label class="btn">⬆️ Subir Foto<input type="file" accept="image/*" data-ch="phFile" data-id="'+esc(id)+'" hidden></label></div>'+
      '<div class="row nw" style="margin-top:10px"><input type="url" id="phUrl" placeholder="…o pega aquí el link de la imagen" style="flex:1"><button class="btn" data-act="phUrl" data-id="'+esc(id)+'">Usar</button></div></div>';
    h+='<div class="row sp"><b>📍 Google Maps</b><span class="xs mut">'+(st.maps&&st.maps.length?st.maps.length+' fotos · ':'')+'Tope diario</span></div>';
    if(st.mBusy)h+='<div class="sm mut">Cargando fotos de Google Maps…</div>';else if(st.maps&&st.maps.length)h+=grid(st.maps,'maps');else if(st.mErr)h+='<div class="sm mut">'+esc(st.mErr)+'</div>';else h+='<button class="btn out blk" data-act="phMaps" data-id="'+esc(id)+'">📍 Cargar Fotos De Google Maps</button>';
    h+='<div class="row sp"><b>🛣️ Street View</b><span class="xs mut">10,000 gratis al mes</span></div>';
    if(st.svBusy)h+='<div class="sm mut">Buscando la calle más cercana…</div>';else if(st.sv&&st.sv.length)h+=grid(st.sv,'sv');else if(st.sv)h+='<div class="sm mut">No hay Street View cerca de este punto.</div>';
    if(S.settings.flickrKey){h+='<div class="row sp"><b>📸 Flickr</b><span class="xs mut">Fotos de viajeros</span></div>';
    if(st.flBusy)h+='<div class="sm mut">Buscando en Flickr…</div>';else if(st.fl&&st.fl.length)h+=grid(st.fl,'fl');else if(st.flErr)h+='<div class="sm mut">'+esc(st.flErr)+'</div>';else if(st.fl)h+='<div class="sm mut">Flickr no tiene fotos con ese nombre aquí.</div>';}
    h+='<div class="row sp"><b>🏛️ Wikimedia</b><span class="xs mut">Gratis · Sin límite</span></div>';
    if(st.wBusy)h+='<div class="sm mut">Buscando fotos…</div>';else if(st.wiki&&st.wiki.length)h+=grid(st.wiki,'wm');else if(st.wiki)h+='<div class="sm mut">No hay fotos con ese nombre. Prueba otro (el pueblo, el lago, el monumento).</div>';
    h+='<div class="row sp"><b>🔍 Openverse</b><span class="xs mut">Fotos libres · Gratis</span></div>';
    if(st.ovBusy)h+='<div class="sm mut">Buscando…</div>';else if(st.ov&&st.ov.length)h+=grid(st.ov,'ov');else if(st.ov)h+='<div class="sm mut">Sin resultados con ese nombre.</div>';
    if(cur)h+='<button class="btn dan blk" data-act="phClear" data-id="'+esc(id)+'">Quitar Portada</button>';
    h+='</div>';
    const sh=document.querySelector('.sheet');if(sh&&U.sheet&&U.sheet.type==='photos'&&U.sheet.id===id){const sc=sh.scrollTop;sh.innerHTML=h;sh.scrollTop=sc;}else sheet(h,{type:'photos',id});};
  st.draw=draw;draw();
  if(!st.wiki&&!st.wBusy)phWiki(id);
  if(!st.sv&&!st.svBusy)phMore(id,'sv');if(!st.fl&&!st.flBusy&&S.settings.flickrKey)phMore(id,'fl');if(!st.ov&&!st.ovBusy)phMore(id,'ov');
  if(mediaFail&&!st.maps)st.mErr='Hoy se llegó al tope de fotos de Google Maps (vuelve a las 9:00). Usa las demás fuentes.';if(!st.maps&&!st.mBusy&&!st.mErr&&o.placeId&&hasKey())phMapsLoad(id);}
const phLive=id=>U.sheet&&U.sheet.type==='photos'&&U.sheet.id===id;
async function phWiki(id){const st=PS[id],o=findAny(id);if(!st||!o)return;st.wBusy=true;if(phLive(id))st.draw();
  try{st.wiki=await wikiPhotos(o,18,st.custom?st.q:'');}catch(e){st.wiki=[];}st.wBusy=false;if(phLive(id))st.draw();}
async function phMore(id,k){const st=PS[id],o=findAny(id);if(!st||!o)return;st[k+'Busy']=true;if(phLive(id))st.draw();
  try{st[k]=k==='sv'?(hasKey()&&hasPt(o)?await streetViews(o,4):[]):k==='fl'?await flickrPhotos(o,S.settings.flickrKey,18,st.custom?st.q:''):await openversePhotos(o,18,st.custom?st.q:'');if(k==='fl')st.flErr='';}
  catch(e){st[k]=[];if(k==='fl')st.flErr=e.message;}st[k+'Busy']=false;if(phLive(id))st.draw();}
async function phMapsLoad(id){const st=PS[id],o=findAny(id);if(!st||!o)return;if(!hasKey()){st.mErr='Falta la clave de Google Maps.';return st.draw();}
  st.mBusy=true;st.mErr='';if(phLive(id))st.draw();
  try{let p=null;if(o.placeId&&!st.custom)p=await placeById(o.placeId);
    else{const r=await searchPlaces(st.q,hasPt(o)?{lat:o.lat,lng:o.lng,radius:20000}:null,3);p=r.find(x=>!hasPt(o)||hav(x,o)<25)||r[0]||null;}
    if(!p){st.maps=[];st.mErr='Google Maps no encontró ese lugar.';}
    else{st.mapsPid=p.id;st.maps=gallery(p,8,1200).map((x,i)=>Object.assign(x,{i}));if(!st.maps.length)st.mErr='Ese lugar no tiene fotos en Google Maps.';}}
  catch(e){st.mErr=/quota|RESOURCE_EXHAUSTED|429/i.test(e.message)?'Se llegó al tope diario de Google Maps (vuelve mañana). Mientras tanto usa Google Imágenes o Wikimedia.':'No se pudo cargar: '+e.message;}
  st.mBusy=false;if(phLive(id))st.draw();}
function setCover(id,o2,msg){const s=findAny(id);if(!s)return;change(()=>{const x=findAny(id);Object.assign(x,{photo:o2.photo,photoSrc:o2.src,photoCredit:o2.credit||'',pick:1,wf:3,pf:1});if(o2.src==='maps'){if(o2.pid)x.placeId=o2.pid;x.photoIdx=o2.i||0;}},msg||'Portada actualizada');const st=PS[id];if(st&&phLive(id))st.draw();}
async function setWeb(id,u){u=cleanImgUrl(u);if(!u){toast('Eso no es un link de imagen');return;}toast('Comprobando la imagen…');
  if(!(await probeImg(u))){toast('Esa web no deja mostrar su imagen. Usa "Copiar Imagen" o "Subir Foto".');return;}
  let host='';try{host=new URL(u).hostname.replace(/^www\./,'');}catch(e){}setCover(id,{photo:u,src:'web',credit:host});}
async function setUpload(id,blob){if(!blob||!/^image\//.test(blob.type||'image/')){toast('Eso no es una imagen');return;}toast('Guardando foto…');
  try{const d=await shrink(blob);setCover(id,{photo:photoPut(d),src:'user',credit:'Tu foto'},'Foto guardada'+(S.user?' en tu cuenta':''));}catch(e){toast('No se pudo leer la imagen');}}
document.addEventListener('paste',e=>{if(!U.sheet||U.sheet.type!=='photos')return;if(e.target&&e.target.id==='phQ')return;const id=U.sheet.id,cd=e.clipboardData;if(!cd)return;
  const f=[...(cd.files||[])].find(x=>/^image\//.test(x.type));if(f){e.preventDefault();setUpload(id,f);return;}
  const t=cd.getData('text/plain');if(t&&(e.target.id!=='phUrl')&&/^https?:/i.test(t.trim())){e.preventDefault();setWeb(id,t);}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&(e.target.id==='phQ'||e.target.id==='phUrl')&&U.sheet&&U.sheet.type==='photos'){e.preventDefault();A[e.target.id==='phQ'?'phSearch':'phUrl']({dataset:{id:U.sheet.id}});}});
/* ---------- Pronóstico en vivo del día (Open-Meteo, gratis, hasta 16 días) ---------- */
const WX={};
const wxIcon=c=>c===0?['☀️','Despejado']:c<=3?['⛅','Nubes']:c<=48?['🌫️','Niebla']:c<=57?['🌦️','Llovizna']:c<=67?['🌧️','Lluvia']:c<=77?['🌨️','Nieve']:c<=82?['🌧️','Chubascos']:c<=86?['🌨️','Chubascos de nieve']:['⛈️','Tormenta'];
function wxPoints(t,i){const c=calc(t,i),pts=[];const add=(p,lbl)=>{if(!hasPt(p))return;if(pts.some(q=>hav(q,p)<4))return;pts.push({n:lbl||p.n,lat:+p.lat,lng:+p.lng});};
  c.sel.filter(s=>s.star||['Naturaleza','Mirador','Caminata'].includes(s.cat)).forEach(s=>add(s));add(c.to,c.to&&c.to.n);c.sel.forEach(s=>add(s));return pts.slice(0,3);}
async function loadWx(){const el=$('wxSlot');if(!el)return;const t=T(),i=U.day,c=calc(t,i),date=isoOf(c.dt),pts=wxPoints(t,i);if(!pts.length){el.innerHTML='';return;}
  const today=new Date();today.setHours(0,0,0,0);const diff=Math.round((new Date(date+'T00:00:00')-today)/864e5);
  if(diff<0){el.innerHTML='';return;}
  if(diff>15){el.innerHTML='<div class="card sm mut" style="padding:10px 14px">🌦️ El pronóstico en vivo aparece 16 días antes.</div>';return;}
  const key=date+'|'+pts.map(p=>p.lat.toFixed(2)+','+p.lng.toFixed(2)).join(';');
  if(!WX[key]||Date.now()-WX[key].at>30*60e3){el.innerHTML='<div class="card sm mut" style="padding:10px 14px">🌦️ Cargando pronóstico…</div>';
    try{const u='https://api.open-meteo.com/v1/forecast?latitude='+pts.map(p=>p.lat).join(',')+'&longitude='+pts.map(p=>p.lng).join(',')+'&daily=weather_code,temperature_2m_max,temperature_2m_min,snowfall_sum,precipitation_sum,wind_gusts_10m_max&hourly=snow_depth&timezone=Europe%2FParis&start_date='+date+'&end_date='+date;
      const r=await fetch(u);let j=await r.json();if(!Array.isArray(j))j=[j];if(j[0]&&j[0].error)throw new Error(j[0].reason);WX[key]={at:Date.now(),j};}
    catch(e){el.innerHTML='<div class="card sm mut" style="padding:10px 14px">🌦️ Sin pronóstico ahora (revisa tu conexión).</div>';return;}}
  if($('wxSlot')!==el)return;const j=WX[key].j;
  let h='<div class="card wxc"><div class="row sp"><b>🌦️ Pronóstico En Vivo · '+dlabel(c.dt)+'</b><span class="xs mut">Open-Meteo · se actualiza solo</span></div>';
  pts.forEach((p,k)=>{const d=j[k]&&j[k].daily;if(!d)return;const code=d.weather_code[0],[ic,tx]=wxIcon(code),mx=d.temperature_2m_max[0],mn=d.temperature_2m_min[0],sn=+d.snowfall_sum[0]||0,g=+d.wind_gusts_10m_max[0]||0;
    const sd=((j[k].hourly&&j[k].hourly.snow_depth)||[]).filter(x=>x!=null);const dep=sd.length?Math.round(Math.max(...sd)*100):0;const alt=Math.round(j[k].elevation||0);
    const fl=[];if(g>=70)fl.push('<span class="chip r">💨 Ráfagas '+Math.round(g)+' km/h</span>');if(sn>=10)fl.push('<span class="chip r">⚠️ Nevada fuerte: cadenas</span>');else if(sn>0)fl.push('<span class="chip y">🌨️ '+sn.toFixed(0)+' cm nuevos</span>');if(dep>=5)fl.push('<span class="chip b">❄️ '+dep+' cm en el suelo</span>');if(mn<=-8)fl.push('<span class="chip b">🥶 '+Math.round(mn)+' °C</span>');
    h+='<div class="wxr"><span class="wxi">'+ic+'</span><div style="flex:1;min-width:0"><div class="clip"><b>'+esc(p.n)+'</b> <span class="xs mut">'+alt+' m</span></div><div class="sm">'+tx+' · '+Math.round(mn)+'° / '+Math.round(mx)+'°</div>'+(fl.length?'<div class="row" style="gap:4px;margin-top:4px">'+fl.join('')+'</div>':'')+'</div></div>';});
  el.innerHTML=h+'</div>';}
/* ---------- Flechas para mover carruseles en la PC ---------- */
const HSEL='.days,.rail,.mcards,.seg,.sugs,.gal,.phgrid.h';
function arrows(){if(!matchMedia('(hover:hover) and (pointer:fine)').matches)return;
  document.querySelectorAll(HSEL).forEach(el=>{if(el.dataset.arr)return;el.dataset.arr='1';
    const w=document.createElement('div');w.className='hsw'+(el.classList.contains('mcards')?' mcw':'')+(el.classList.contains('gal')?' galw':'')+(el.classList.contains('seg')||el.classList.contains('sugs')?' sm':'');
    el.parentNode.insertBefore(w,el);w.appendChild(el);
    const mk=d=>{const b=document.createElement('button');b.type='button';b.className='harr '+(d<0?'l':'r');b.setAttribute('aria-label',d<0?'Anterior':'Siguiente');b.textContent=d<0?'‹':'›';
      b.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation();el.scrollBy({left:d*Math.max(180,el.clientWidth*.8),behavior:'smooth'});});w.appendChild(b);return b;};
    const l=mk(-1),r=mk(1);const upd=()=>{const max=el.scrollWidth-el.clientWidth;l.hidden=el.scrollLeft<6;r.hidden=max<6||el.scrollLeft>=max-6;};
    el.addEventListener('scroll',upd,{passive:true});w.addEventListener('mouseenter',upd);upd();setTimeout(upd,400);setTimeout(upd,1500);});}
let arrQ=0;new MutationObserver(()=>{if(arrQ)return;arrQ=setTimeout(()=>{arrQ=0;arrows();},50);}).observe(document.body,{childList:true,subtree:true});setTimeout(arrows,300);
window.addEventListener('resize',()=>document.querySelectorAll('.hsw').forEach(w=>w.dispatchEvent(new Event('mouseenter'))));
/* ---------- Rutas reales en segundo plano ---------- */
const failed={};let routing=false,rT=null;
function routesSoon(){clearTimeout(rT);rT=setTimeout(()=>{routesJob();setTimeout(()=>photosAll(true),1500);},400);}
async function routesJob(){if(routing||!hasKey()||U.screen!=='trip')return;const t=T();if(!t)return;routing=true;
  try{for(let i=0;i<t.days.length;i++){if(T()!==t)break;const d=t.days[i];if(d.mode==='city')continue;const pts=drivePts(t,i);if(pts.length<2||routeOk(t,i))continue;const key=routeKey(t,i);if(failed[key])continue;
      try{const r=await computeRoute(pts,!!d.avoidTolls);r.key=key;d.route=r;touch();if(U.view!=='ia'||!U.aiBusy)render({keep:true});}catch(e){failed[key]=e.message;console.warn('ruta',i+1,e.message);}}}
  finally{routing=false;}}
async function compareTolls(){const t=T(),i=U.day,d=t.days[i];const pts=drivePts(t,i);if(pts.length<2)return;toast('Comparando con Google…');
  try{const r=await computeRoute(pts,!d.avoidTolls);r.key=(d.avoidTolls?'t':'n')+routeKey(t,i).slice(1);d.tollAlt=r;touch();render({keep:true});const base=calc(t,i);toast((d.avoidTolls?'Con peajes: ':'Sin peajes: ')+dur(r.min)+(r.toll?' · '+money2(t,r.toll):'')+' (ahora '+dur(d.route?d.route.min:0)+')');}catch(e){toast('No se pudo comparar: '+e.message);}}
/* Trae fotos de Google para lugares guardados sin foto */
let photoBusy=false,photoCap=false;
async function photosAll(auto){if(photoBusy||(auto&&U.screen!=='trip'))return;const t=T();if(!t)return;
  const skip=s=>!s||s.nomap||!hasPt(s)||['Traslado','Servicio','Descanso'].includes(s.cat);const all=[];
  t.days.forEach(d=>{const n=nightOf(d);if(n)all.push(n);});t.days.forEach(d=>d.stops.forEach(s=>{if(s.on)all.push(s);}));t.days.forEach(d=>{(d.nights||[]).forEach(n=>all.push(n));d.stops.forEach(s=>all.push(s));});
  const items=[...new Set(all)].filter(s=>!skip(s));
  const WFV=S.settings.flickrKey?4:3;const A1=items.filter(s=>!s.pick&&(s.wf||0)<WFV&&(!safeUrl(s.photo)||s.photoSrc==='wm'||s.photoSrc==='fl')),A2=hasKey()&&!photoCap?items.filter(s=>!s.pick&&!s.placeId&&!s.pf&&(!safeUrl(s.photo)||s.photoSrc==='wm'||s.photoSrc==='fl')):[];
  if(!A1.length&&!A2.length){if(!auto)toast('Todo tiene foto');return;}
  photoBusy=true;let n1=0,n2=0;
  /* 1) Wikimedia: gratis y sin tope, llena todo de inmediato */
  for(let k=0;k<A1.length;k+=4){if(T()!==t)break;
    await Promise.all(A1.slice(k,k+4).map(async s=>{try{const x=await bestFree(s,S.settings.flickrKey);s.wf=S.settings.flickrKey?4:3;const mine=!safeUrl(s.photo)||s.photoSrc==='wm'||s.photoSrc==='fl';if(x&&mine){if(s.photo!==x.url)n1++;s.photo=x.url;s.photoSrc=x.src||'wm';s.photoCredit=x.credit;}else if(mine&&(s.photoSrc==='wm'||s.photoSrc==='fl')){s.photo='';s.photoSrc='';}}catch(e){}}));
    if(n1&&k%16===12){touch();render({keep:true});}}
  if(n1){touch();render({keep:true});}
  /* 2) Google Maps: la foto del lugar exacto, hasta el tope diario */
  for(let k=0;k<A2.length&&!photoCap;k++){const s=A2[k];if(T()!==t)break;
    try{const r=await searchPlaces(s.q||s.n,{lat:s.lat,lng:s.lng,radius:3000},1);const o=r[0];s.pf=1;
      if(o&&hav(o,s)<8){s.placeId=o.id;s.rating=o.rating;s.ratingN=o.count;s.gmaps=o.uri;if(o.photo&&s.photoSrc!=='user'&&s.photoSrc!=='web'){s.photo=o.photo;s.photoSrc='maps';s.photoIdx=0;s.photoCredit=o.credit||'';n2++;}}}
    catch(e){const q=/quota|RESOURCE_EXHAUSTED|429/i.test(e.message);photoCap=true;if(!auto||q)toast(q?'Tope diario de Google Maps: mañana sigue. Las demás quedaron con Wikimedia.':e.message);break;}
    if(k%6===5){touch();render({keep:true});}}
  photoBusy=false;touch();render({keep:true});if(!auto||n1+n2)toast('Fotos nuevas: '+n1+' gratis · '+n2+' Google Maps');}
/* Foto que no carga: se reintenta una vez con Google; si sigue fallando (p. ej. tope diario de fotos), se oculta en vez de quedar en blanco */
async function freePhoto(fb){if(FBC[fb]!==undefined)return FBC[fb];const [ll,name]=fb.split('|');const [lat,lng]=ll.split(',').map(Number);const o={lat,lng,n:name||''};let u='';
  try{if(hasKey()){const sv=await streetViews(o,1);if(sv[0])u=sv[0].url;}}catch(e){}
  if(!u){try{const w=await wikiPhotos(o,6);const x=w.find(p=>p.hit>0||(p.near!=null&&p.near<0.6));if(x)u=x.url;}catch(e){}}
  if(!u&&name){try{const ov=await openversePhotos(o,6);const x=ov.find(p=>p.hit>0);if(x)u=x.url;}catch(e){}}
  return FBC[fb]=u;}
async function fallbackImg(im){const fb=im.dataset.fb;im.dataset.fbTried='1';const u=await freePhoto(fb);if(u){im.dataset.dead='';delete im.dataset.pid;im.style.opacity='';im.src=u;return true;}return false;}
function wantFree(){document.querySelectorAll('img[data-want]').forEach(im=>{im.removeAttribute('data-want');if(im.dataset.fb)fallbackImg(im).then(ok=>{if(!ok)hideImg(im);});else hideImg(im);});}
function hideImg(im){if(im.dataset.fb&&!im.dataset.fbTried){fallbackImg(im).then(ok=>{if(!ok)hideImg(im);});return;}const slide=im.closest('.gal .g');if(slide){const gw=slide.closest('.gwrap');slide.remove();if(gw){const n=gw.querySelectorAll('.gal .g').length,c=gw.querySelector('.cnt');if(c){if(n>1)c.textContent=n+' fotos ›';else c.remove();}}return;}
  const tile=im.closest('.phi');if(tile){tile.remove();return;}
  const ph=im.parentElement;im.remove();if(ph&&!ph.querySelector('.ph0'))ph.insertAdjacentHTML('afterbegin','<span class="ph0" style="font-size:34px;opacity:.55">🏞️</span>');}
document.addEventListener('error',async e=>{const im=e.target;if(!(im instanceof HTMLImageElement)||im.dataset.dead)return;
  const src=im.currentSrc||im.src||'';if(/places\.googleapis\.com|googleusercontent\.com/.test(src))mediaFail=true;
  if(!im.dataset.pid||im.dataset.retry||mediaFail){im.dataset.dead='1';hideImg(im);return;}
  im.dataset.retry='1';
  try{const o=await placeById(im.dataset.pid);let nu='';const t=T();if(t)t.days.forEach(d=>{d.stops.concat(d.nights||[]).forEach(s=>{if(s.placeId===o.id&&(!s.photoSrc||s.photoSrc==='maps')){s.photo=photoUrl(o._p,s.photoIdx||0,900)||o.photo;nu=nu||s.photo;}});});if(nu||o.photo){im.src=nu||o.photo;touch();}else{im.dataset.dead='1';hideImg(im);}}catch(_){im.dataset.dead='1';hideImg(im);}},true);
/* ---------- Eventos ---------- */
const A={
  home:()=>{closeTrip();U.screen='home';render();},open:el=>{openTrip(el.dataset.id);U.screen='trip';U.view='dia';U.day=0;const t=T(),today=isoOf(new Date());t.days.forEach((d,i)=>{if(isoOf(dateOf(t,i))===today)U.day=i;});render();routesSoon();if(hasKey())loadMaps();},
  newTrip:()=>newTripSheet(),settings:()=>openSettings(),closeSheet:()=>closeSheet(),undo:()=>{undo();},
  login:async()=>{try{await login();closeSheet();}catch(e){toast(/popup-blocked/.test(e.code||'')?'Tu navegador bloqueó la ventana: usa el botón de Google':'No se pudo entrar: '+(e.code||e.message));}},logout:async()=>{await logout();closeSheet();render();},
  day:el=>{U.day=+el.dataset.i;render();window.scrollTo({top:0,behavior:'smooth'});},goDay:el=>{U.day=+el.dataset.i;U.view='dia';render();window.scrollTo(0,0);},
  addDay:()=>change(t=>{t.days.push(newDay('Día '+(t.days.length+1)));},'Día añadido'),
  dupDay:()=>change(t=>{const c=clone(t.days[U.day]);c.id=uid('d');c.title+=' (Copia)';c.stops.forEach(s=>s.id=uid('s'));t.days.splice(U.day+1,0,c);},'Día duplicado'),
  delDay:()=>confirmSheet('Eliminar Día '+(U.day+1),'Se borra con todas sus paradas. Puedes deshacerlo.','doDelDay','Eliminar'),
  doDelDay:()=>{closeSheet();change(t=>{t.days.splice(U.day,1);},'Día eliminado');},
  mvDay:el=>{const j=U.day+(+el.dataset.d);change(t=>{if(j<0||j>=t.days.length)return;const [d]=t.days.splice(U.day,1);t.days.splice(j,0,d);});U.day=Math.max(0,Math.min(j,T().days.length-1));render({keep:true});},
  toggle:el=>{const f=findStop(el.dataset.id);if(!f)return;change(()=>{f.s.on=!f.s.on;},f.s.on?f.s.n+' fuera del plan':f.s.n+' en el plan');},
  stay:el=>{const f=findStop(el.dataset.id);if(f)change(()=>{f.s.stay=Math.max(0,(+f.s.stay||0)+(+el.dataset.d));});},
  atDest:el=>{const f=findStop(el.dataset.id);if(f)change(()=>{f.s.atDest=!f.s.atDest;});},
  mvStop:el=>{const f=findStop(el.dataset.id);if(!f)return;const j=f.k+(+el.dataset.d);if(j<0||j>=f.d.stops.length)return;change(()=>{const [s]=f.d.stops.splice(f.k,1);f.d.stops.splice(j,0,s);});},
  delStop:el=>{const f=findStop(el.dataset.id);if(!f)return;closeSheet();change(()=>{f.d.stops.splice(f.k,1);},f.s.n+' eliminado');},
  photos:el=>openPhotos(el.dataset.id),
  mv2:el=>mv2(el.dataset.id,+el.dataset.d),editStart:()=>editStart(),
  startStep:el=>{change(t=>{const d=t.days[U.day];d.start=fmt(Math.max(0,Math.min(1439,toMin(d.start||'09:00')+(+el.dataset.d))));});editStart();},
  setFrom:()=>{const o=U.ntOrigin;if(!o){toast('Busca y elige un lugar primero');return;}change(t=>{t.days[U.day].from={n:o.n,lat:o.lat,lng:o.lng,placeId:o.placeId,photo:o.photo};},'Salida cambiada');U.ntOrigin=null;closeSheet();routesSoon();},
  clearFrom:()=>{change(t=>{delete t.days[U.day].from;},'Sale de donde durmieron');closeSheet();routesSoon();},
  phPick:el=>{const id=el.dataset.id,st=PS[id];if(!st)return;const l=({maps:st.maps,wm:st.wiki,sv:st.sv,fl:st.fl,ov:st.ov})[el.dataset.src];const x=l&&l[+el.dataset.k];if(!x)return;setCover(id,{photo:x.url,src:el.dataset.src,credit:x.credit,i:x.i,pid:st.mapsPid});},
  phSearch:el=>{const id=el.dataset.id,st=PS[id];const q=($('phQ')&&$('phQ').value||'').trim();if(!st||!q)return;st.q=q;st.custom=true;st.wiki=null;st.maps=null;st.mErr='';st.mapsPid=null;st.fl=null;st.ov=null;phWiki(id);phMore(id,'ov');if(S.settings.flickrKey)phMore(id,'fl');},
  phMaps:el=>phMapsLoad(el.dataset.id),
  phPaste:async el=>{const id=el.dataset.id;const c=await readClip();if(!c){toast('No pude leer el portapapeles: pega el link en el campo');const i=$('phUrl');if(i)i.focus();return;}if(c.blob)return setUpload(id,c.blob);setWeb(id,c.text);},
  phUrl:el=>{const v=($('phUrl')&&$('phUrl').value||'').trim();if(v)setWeb(el.dataset.id,v);},
  phClear:el=>setCover(el.dataset.id,{photo:'',src:'',credit:''},'Portada quitada'),
  openStop:el=>openStop(el.dataset.id),openNight:el=>openNight(el.dataset.id),openPlace:el=>openPlace(el.dataset.id),
  pickNight:el=>{const d=T().days[U.day];change(()=>{d.night=el.dataset.id;},'Pernocte elegido');},
  delNight:el=>{const d=T().days[U.day];closeSheet();change(()=>{d.nights=d.nights.filter(n=>n.id!==el.dataset.id);if(d.night===el.dataset.id)d.night=d.nights[0]?d.nights[0].id:null;},'Opción quitada');},
  tolls:()=>{const d=T().days[U.day];change(()=>{d.avoidTolls=!d.avoidTolls;},d.avoidTolls?'Ruta con peajes':'Ruta sin peajes');},cmpTolls:()=>compareTolls(),
  explore:()=>{U.view='explorar';U.exp.near=null;render();if(!U.exp.res.length)A.preset({dataset:{v:U.exp.cat}});},
  exploreNight:()=>{U.view='explorar';U.exp.near=null;A.preset({dataset:{v:'Áreas Camper'}});},
  preset:el=>{U.exp.cat=el.dataset.v;const p=PRESETS.find(x=>x[0]===el.dataset.v);U.exp.q='';runSearch(p?p[2]:el.dataset.v);},
  quickAdd:el=>{const o=placeCache[el.dataset.id];if(!o)return;const d=T().days[U.day];const ex=d.stops.find(s=>s.placeId===o.id);if(ex){change(()=>{d.stops.splice(d.stops.indexOf(ex),1);},o.n+' quitado');return;}const isN=U.exp.cat==='Áreas Camper'||U.exp.cat==='Campings';addPlace(o,U.day,isN?'noche':'ruta');},
  addPlace:el=>{const o=placeCache[el.dataset.id];const day=+($('apDay')||{}).value||U.day;closeSheet();addPlace(o,day,el.dataset.m);},
  mapAll:()=>{U.mapDay=null;drawBig();render();},mapPlaces:()=>{U.allPlaces=!U.allPlaces;render();},mapDay:el=>{const i=+el.dataset.i;U.mapDay=U.mapDay===i?null:i;U.day=i;render();},
  rseg:el=>{U.rseg=el.dataset.v;render();},
  scen:()=>scenSheet(),useScen:el=>{closeSheet();useScenario(el.dataset.id);render({toast:'Usando: '+plan().name});},
  newScen:()=>{promptSheet('Nombre Del Escenario','Copia De '+plan().name,'doNewScen');},doNewScen:()=>{const n=$('pIn').value.trim()||'Escenario';closeSheet();newScenario(n);render({toast:'Escenario creado'});},
  renScen:el=>promptSheet('Renombrar',S.plans[el.dataset.id].name,'doRen',el.dataset.id),doRen:el=>{const n=$('pIn').value.trim();closeSheet();renameScenario(el.dataset.id,n);render();},
  dupScen:el=>{newScenario('Copia De '+S.plans[el.dataset.id].name,el.dataset.id);render({toast:'Escenario duplicado'});},
  delScen:el=>confirmSheet('Eliminar Escenario','Se borra "'+S.plans[el.dataset.id].name+'".','doDelScen','Eliminar',el.dataset.id),doDelScen:el=>{closeSheet();deleteScenario(el.dataset.id);render();},
  goScen:()=>{closeSheet();U.view='resumen';U.rseg='escenarios';render();},
  aiDay:()=>{U.view='ia';U.draft='En el día '+(U.day+1)+', ';render();focusAI();},aiScen:()=>{U.view='ia';U.draft='Crea un escenario llamado "" donde ';render();focusAI();},
  aiStop1:el=>{const f=findStop(el.dataset.id);closeSheet();U.view='ia';U.draft='Sobre "'+(f?f.s.n:'')+'" (día '+(f?f.i+1:'')+'): ';render();focusAI();},
  send:()=>aiSend(($('aiIn')||{}).value),sug:el=>aiSend(el.dataset.v),aiStop:()=>{if(U.abort)U.abort.abort();},mic:()=>mic(),
  clearChat:()=>{U.chat=[];U.aiSnap=null;render();},aiUndo:()=>{restoreAll(U.aiSnap);U.aiSnap=null;routesSoon();render({toast:'Se deshizo lo que hizo la IA'});},
  prov:el=>{saveSettings({aiProvider:el.dataset.v});openSettings();},theme:el=>{saveSettings({theme:el.dataset.v});render();openSettings();},
  photosAll:()=>{closeSheet();photosAll();},
  exportJson:()=>{const t=T();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(t,null,1)],{type:'application/json'}));a.download=(t.name||'viaje').replace(/[^\w\- ]+/g,'').trim()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);},
  copyTsv:async()=>{const t=T(),L=[];t.days.forEach((d,i)=>{const c=calc(t,i);L.push(['Día '+(i+1),dlabel(c.dt),d.title].join('\t'));c.sel.forEach(s=>L.push(['',s.n,s.cat||'',dur(+s.stay)].join('\t')));L.push(['','Llegada '+fmt(c.arrive),c.to?c.to.n:'',c.night&&+c.night.price?money2(t,c.night.price):'Gratis'].join('\t'));});try{await navigator.clipboard.writeText(L.join('\n'));toast('Copiado: pégalo en Excel');}catch(e){toast('No se pudo copiar');}},
  delTrip:()=>confirmSheet('Eliminar Viaje','Se borra "'+T().name+'" y todos sus escenarios.','doDelTrip','Eliminar'),doPatch:()=>{const P=U.patch;if(!P)return;const f=+P.from_day;change(t=>{const nd=P.days.map(d=>{const x=Object.assign(newDay(),JSON.parse(JSON.stringify(d)));x.id=uid('d');x.stops=(x.stops||[]).map(s=>Object.assign({on:true,atDest:false,acts:[],det:0,km:0,stay:30,cost:0},s,{id:uid('s')}));const map={};x.nights=(x.nights||[]).map(n=>{const id=uid('n');map[n.id]=id;return Object.assign({},n,{id});});x.night=map[x.night]||null;return x;});t.days.splice(f-1,t.days.length,...nd);},'Días '+f+'–'+(f+P.days.length-1)+' reemplazados');U.patch=null;closeSheet();U.view='dia';U.day=f-1;render();routesSoon();},
  doDelTrip:()=>{deleteTrip(S.tripId);closeSheet();U.screen='home';render();},
  createTrip:()=>{const n=$('ntN').value.trim()||'Mi Viaje';const o=U.ntOrigin||null;newEmptyTrip(n,$('ntD').value,+$('ntC').value||5,o);closeSheet();U.screen='trip';U.view='dia';U.day=0;render();if(!o)setTimeout(()=>{U.view='ia';U.draft='Arma el itinerario de este viaje: ';render();focusAI();},300);},
  ntPick:el=>{const o=placeCache[el.dataset.id];U.ntOrigin={n:o.n,lat:o.lat,lng:o.lng,placeId:o.id,photo:o.photo};$('ntO').value=o.n;$('ntRes').innerHTML='<span class="chip g">✓ '+esc(o.n)+'</span>';},
  addCost:()=>change(t=>{t.costs=t.costs||[];t.costs.push({n:'Gasto',amount:0});}),delCost:el=>change(t=>{t.costs.splice(+el.dataset.k,1);})
};
function focusAI(){setTimeout(()=>{const t=$('aiIn');if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length);}},60);}
document.addEventListener('click',e=>{if(e.target.closest('a[href]'))return;const nv=e.target.closest('[data-nav]');if(nv){closeSheet();U.view=nv.dataset.nav;render();window.scrollTo(0,0);if(U.view==='explorar'&&!U.exp.res.length&&hasKey())A.preset({dataset:{v:U.exp.cat}});return;}
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='closeSheet'&&el.classList.contains('scrim')&&e.target.closest('.sheet'))return;
  if(el.tagName==='FORM')return;const fn=A[a];if(fn){e.preventDefault();e.stopPropagation();fn(el,e);}});
document.addEventListener('submit',e=>{if(e.target.dataset.act==='expSearch'){e.preventDefault();const q=$('expQ').value.trim();if(q){U.exp.q=q;U.exp.cat='';runSearch(q);}}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[role="button"][data-act]')){e.preventDefault();e.target.click();}if(e.key==='Enter'&&!e.shiftKey&&e.target.id==='aiIn'){e.preventDefault();aiSend(e.target.value);}if(e.key==='Escape')closeSheet();});
let ntT;document.addEventListener('input',e=>{const el=e.target;if(el.id==='aiIn'){U.draft=el.value;el.style.height='auto';el.style.height=Math.min(130,el.scrollHeight)+'px';}
  if(el.dataset.ch==='ntSearch'){clearTimeout(ntT);U.ntOrigin=null;const q=el.value.trim();if(q.length<3||!hasKey())return;ntT=setTimeout(async()=>{try{const r=await searchPlaces(q,null,4);$('ntRes').innerHTML=r.map(o=>'<button class="btn s" data-act="ntPick" data-id="'+esc(o.id)+'">📍 '+esc(o.n)+'</button>').join('');}catch(_){}} ,450);}});
document.addEventListener('change',async e=>{const el=e.target,c=el.dataset.ch;if(!c||c==='ntSearch')return;const f=el.dataset.f;
  if(c==='phFile'){const file=el.files&&el.files[0];if(file)setUpload(el.dataset.id,file);el.value='';return;}
  if(c==='dayStart'){change(t=>{t.days[U.day].start=el.value;});if(U.sheet&&U.sheet.type==='start')editStart();}
  else if(c==='dayF')change(t=>{t.days[U.day][f]=el.value;});
  else if(c==='dayFrom'){const p=parseCoords(el.value);if(!p)return toast('No encontré coordenadas');change(t=>{t.days[0].from={n:'Salida',lat:p.lat,lng:p.lng};},'Salida actualizada');}
  else if(c==='stopF'){const x=findStop(el.dataset.id);if(x)change(()=>{x.s[f]=f==='cost'?(+el.value||0):el.value;});}
  else if(c==='stopActs'){const x=findStop(el.dataset.id);if(x)change(()=>{x.s.acts=el.value.split('\n').map(v=>v.trim()).filter(Boolean);});}
  else if(c==='stopLoc'){const x=findStop(el.dataset.id),p=parseCoords(el.value);if(!p)return toast('No encontré coordenadas');change(()=>{x.s.lat=p.lat;x.s.lng=p.lng;delete x.s.nomap;},'Ubicación actualizada');}
  else if(c==='moveTo'){if(el.value==='')return;const x=findStop(el.dataset.id),j=+el.value;closeSheet();change(t=>{x.d.stops.splice(x.k,1);t.days[j].stops.push(x.s);},x.s.n+' → día '+(j+1));}
  else if(c==='nightPrice'){const d=T().days[U.day],n=d.nights.find(z=>z.id===el.dataset.id);if(n)change(()=>{n.price=+el.value||0;});}
  else if(c==='set')change(t=>{t.settings[f]=+el.value;});
  else if(c==='cap')change(t=>{t.budgetCap=t.budgetCap||[0,0];t.budgetCap[+el.dataset.k]=+el.value||0;});
  else if(c==='tripF')change(t=>{t[f]=f==='utcOffset'?+el.value:el.value;});
  else if(c==='veh')change(t=>{t.vehicle=t.vehicle||{};t.vehicle[f]=f==='deposit'?+el.value||0:el.value;});
  else if(c==='cost')change(t=>{const x=t.costs[+el.dataset.k];x[f]=f==='amount'?(+el.value||0):el.value;if(f==='amount'&&+el.value)delete x.pending;});
  else if(c==='setS'){saveSettings({[f]:el.value.trim()});toast('Guardado');}
  else if(c==='expDay'){U.day=+el.value;U.exp.near=null;const p=PRESETS.find(x=>x[0]===U.exp.cat);runSearch(U.exp.q||(p?p[2]:'lugares'));}
  else if(c==='patchFile'){const file=el.files&&el.files[0];el.value='';if(!file)return;let P;try{P=JSON.parse(await file.text());}catch(err){toast('Archivo no válido');return;}
    if(!P||!P.rutea_patch||!Array.isArray(P.days)||!(+P.from_day>=1)){toast('Este archivo no es de días para reemplazar');return;}
    const t=T(),f=+P.from_day;if(f>t.days.length+1){toast('El viaje solo tiene '+t.days.length+' días');return;}U.patch=P;
    confirmSheet('Reemplazar Días','Se borran los días '+f+' a '+t.days.length+' de "'+t.name+'" y se ponen '+P.days.length+' días nuevos ('+f+' a '+(f+P.days.length-1)+'). Los días 1 a '+(f-1)+' no cambian. Puedes deshacerlo con ↶.','doPatch','Reemplazar');}
  else if(c==='importFile'){const file=el.files&&el.files[0];if(!file)return;try{const t=JSON.parse(await file.text());importTrip(t);closeSheet();U.screen='trip';U.view='dia';U.day=0;render({toast:'Viaje importado'});routesSoon();}catch(err){toast('Archivo no válido');}}
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>render({keep:true}));
setHooks({render:o=>render(o),routes:routesSoon});
/* ---------- Arranque ---------- */
theme();render();initFirebase().then(()=>render({keep:true}));if(S.tripId){U.screen='trip';render();routesSoon();}
if(hasKey())loadMaps().then(ok=>{if(ok){placeMaps();routesSoon();}});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
