/* Núcleo puro: utilidades, fechas, sol, cálculo del día y presupuesto */
export const CATS=['Mirador','Pueblo','Monumento','Castillo','Naturaleza','Caminata','Comida','Evento','Compras','Encuentro','Servicio','Traslado','Descanso'];
export const CAT={Mirador:['🏔️','#3b7dd8'],Pueblo:['🏘️','#c4793a'],Monumento:['🏛️','#7a5cc4'],Castillo:['🏰','#5a6b7d'],Naturaleza:['🌲','#2f8f5b'],Caminata:['🥾','#3d9b6a'],Comida:['🍽️','#d1443a'],Antojo:['🍽️','#d1443a'],Evento:['✨','#c9962a'],Compras:['🛍️','#b0477a'],Encuentro:['🤝','#8e6bd1'],Servicio:['⛽','#2a8c9c'],Traslado:['🚇','#556270'],Descanso:['☕','#8a6a4f']};
export const DAYC=['#e4572e','#2d6cdf','#1f8a5b','#9b4dca','#d18a1f','#0f9fb0','#c2366b','#5b7d1a','#3949ab','#a0522d','#00897b','#6d4c41','#e91e63','#455a64'];
export const catOf=s=>CAT[s&&s.cat]||['📍','#556270'];
export const clone=o=>JSON.parse(JSON.stringify(o));
export const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
/* Fotos subidas por el usuario: id → imagen (se rellenan desde el dispositivo y tu cuenta) */
export const PH={};
export const safeUrl=u=>{u=String(u||'');if(u.startsWith('up:'))return PH[u.slice(3)]||'';return /^https:\/\//i.test(u)?u:'';};
export const uid=p=>(p||'x')+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
export const toMin=t=>{if(!t)return 0;const [h,m]=String(t).split(':').map(Number);return (h||0)*60+(m||0);};
export const fmt=m=>{m=Math.round(m||0);const d=Math.floor(m/1440);const mm=((m%1440)+1440)%1440;return String(Math.floor(mm/60)).padStart(2,'0')+':'+String(mm%60).padStart(2,'0')+(d>0?' +'+d+'d':'');};
export const dur=m=>{m=Math.round(m||0);return m>=60?Math.floor(m/60)+'h'+(m%60?String(m%60).padStart(2,'0'):''):m+' min';};
export const DOW=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'],MON=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
export function dateOf(t,i){const [y,m,d]=(t.startDate||'2026-01-01').split('-').map(Number);return new Date(Date.UTC(y,m-1,d+i));}
export const dlabel=dt=>DOW[dt.getUTCDay()]+' '+dt.getUTCDate()+' '+MON[dt.getUTCMonth()];
export const isoOf=dt=>dt.toISOString().slice(0,10);
export const hasPt=p=>!!p&&p.lat!=null&&p.lng!=null&&p.lat!==''&&isFinite(p.lat)&&isFinite(p.lng);
export function hav(a,b){const R=Math.PI/180,dl=(b.lat-a.lat)*R,dn=(b.lng-a.lng)*R,x=Math.sin(dl/2)**2+Math.cos(a.lat*R)*Math.cos(b.lat*R)*Math.sin(dn/2)**2;return 6371*2*Math.asin(Math.sqrt(x));}
export const gmapsQ=(a,b)=>'https://www.google.com/maps/search/?api=1&query='+a+','+b;
export function parseCoords(s){s=String(s||'');const m=s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)||s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)||s.match(/(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/);return m?{lat:+m[1],lng:+m[2]}:null;}
/* Hora local de la puesta de sol (algoritmo del Almanaque). tz = desfase en horas */
export function sunset(lat,lng,dt,tz){
  const R=Math.PI/180,start=Date.UTC(dt.getUTCFullYear(),0,0),N=Math.floor((dt-start)/864e5);
  const lh=lng/15,t=N+(18-lh)/24,M=0.9856*t-3.289;
  let L=M+1.916*Math.sin(M*R)+0.020*Math.sin(2*M*R)+282.634;L=(L%360+360)%360;
  let RA=Math.atan(0.91764*Math.tan(L*R))/R;RA=(RA%360+360)%360;RA=(RA+Math.floor(L/90)*90-Math.floor(RA/90)*90)/15;
  const sd=0.39782*Math.sin(L*R),cd=Math.cos(Math.asin(sd));
  const ch=(Math.cos(90.833*R)-sd*Math.sin(lat*R))/(cd*Math.cos(lat*R));if(ch<-1||ch>1)return null;
  const H=Math.acos(ch)/R/15,T=H+RA-0.06571*t-6.622;const UT=((T-lh)%24+24)%24;
  return Math.round((UT+(+tz||0))*60);
}
/* ---------- Modelo del día ---------- */
export const nightOf=d=>d&&d.nights&&d.nights.find(n=>n.id===d.night)||null;
export function toOf(t,i){const d=t.days[i];return nightOf(d)||d.end||null;}
export function fromOf(t,i){const d=t.days[i];if(d.from)return d.from;for(let j=i-1;j>=0;j--){const x=toOf(t,j);if(x)return x;}return null;}
export const noPark=s=>s.nomap||!hasPt(s)||['Traslado','Servicio','Descanso','Encuentro'].includes(s.cat);
const bufStopOf=(t,d)=>d.buf&&d.buf.stop!=null&&d.buf.stop!==''?+d.buf.stop:+t.settings.bufStop;
export const bufPctOf=(t,d)=>d.buf&&d.buf.pct!=null&&d.buf.pct!==''?+d.buf.pct:+t.settings.bufPct;
export function visitOf(t,d,s){const b=s.buf!=null&&s.buf!==''?+s.buf:(noPark(s)||d.mode==='city'?0:bufStopOf(t,d));return (+s.stay||0)+b;}
/* Puntos que recorre el vehículo: salida → paradas en ruta → vía → destino */
export function drivePts(t,i){const d=t.days[i],a=fromOf(t,i),b=toOf(t,i),pts=[];if(hasPt(a))pts.push(a);if(d.mode==='city'){if(hasPt(b))pts.push(b);return pts;}
  d.stops.filter(s=>s.on&&!s.atDest&&hasPt(s)).forEach(s=>pts.push(s));(d.via||[]).filter(hasPt).forEach(p=>pts.push(p));if(hasPt(b))pts.push(b);
  return pts.filter((p,k)=>k===0||Math.abs(p.lat-pts[k-1].lat)+Math.abs(p.lng-pts[k-1].lng)>1e-5);}
export function routeKey(t,i){const d=t.days[i];return (d.avoidTolls?'n':'t')+':'+drivePts(t,i).map(p=>(+p.lat).toFixed(4)+','+(+p.lng).toFixed(4)).join('|');}
export const routeOk=(t,i)=>{const r=t.days[i].route;return !!(r&&r.key===routeKey(t,i));};
function manualDrive(t,i){const d=t.days[i],a=fromOf(t,i),b=toOf(t,i),dr=d.drive||{};
  if(d.mode==='city'||!hasPt(a)||!hasPt(b))return {min:+dr.min||0,km:+dr.km||0,est:false};
  const rf=+t.settings.roadFactor||1.3,pts=drivePts(t,i);let ek=0;for(let k=1;k<pts.length;k++)ek+=hav(pts[k-1],pts[k])*rf;
  return {min:ek/(+t.settings.speed||65)*60,km:ek,est:true};}
export function calc(t,i){
  const d=t.days[i],sel=d.stops.filter(s=>s.on),en=sel.filter(s=>!s.atDest),ad=sel.filter(s=>s.atDest);
  const pct=bufPctOf(t,d),r=routeOk(t,i)?d.route:null;
  let base,legs=null,real=false;
  if(d.mode==='city'){base={min:sel.reduce((a,s)=>a+(+s.det||0),0),km:0};}
  else if(r){base={min:r.min,km:r.km};legs=r.legs;real=true;}
  else base=manualDrive(t,i);
  const mtolls=(d.tolls||[]).filter(x=>x.on);
  const tollCost=r?(d.avoidTolls?0:(+r.toll||0)):mtolls.reduce((a,x)=>a+(+x.cost||0),0);
  const extraDet=sel.filter(s=>!hasPt(s)).reduce((a,s)=>a+(+s.det||0),0);
  const drive=d.mode==='city'?base.min:(base.min+extraDet)*(1+pct/100);
  const enT=en.reduce((a,s)=>a+visitOf(t,d,s),0),adT=ad.reduce((a,s)=>a+visitOf(t,d,s),0);
  const start=toMin(d.start),arrive=start+drive+enT,end=arrive+adT;
  const km=base.km+(+d.extraKm||0);
  const cost=sel.reduce((a,s)=>a+(+s.cost||0),0);
  const to=toOf(t,i),dt=dateOf(t,i),ss=hasPt(to)?sunset(to.lat,to.lng,dt,t.utcOffset!=null?+t.utcOffset:1):null;
  return {i,d,sel,en,ad,drive,enT,adT,start,arrive,end,km,cost,tollCost,to,from:fromOf(t,i),dt,ss,night:nightOf(d),legs,real,pct};
}
/* Hora estimada de llegada a cada parada en ruta, usando tramos reales si existen */
export function stopTimes(t,c){const d=c.d,out={};let tm=c.start;const pts=[];
  c.en.forEach(s=>{if(hasPt(s))pts.push(s);});
  const nLegs=(c.legs&&c.legs.length)||Math.max(1,pts.length+(d.via||[]).length+1);
  let li=0;const legMin=k=>c.legs&&c.legs[k]?c.legs[k].min*(1+c.pct/100):(c.drive/nLegs);
  c.en.forEach(s=>{if(hasPt(s)){tm+=legMin(li++);}else tm+=(+s.det||0);out[s.id]=tm;tm+=visitOf(t,d,s);});
  let t2=c.arrive;c.ad.forEach(s=>{out[s.id]=t2;t2+=visitOf(t,d,s);});return out;}
export function statusOf(t,c){
  const d=c.d,tol=+t.settings.tolerance||30,out=[];let lvl='',msg;
  if(d.mode==='city'&&d.arrival==='libre'){lvl='i';msg='Día de ciudad: terminan hacia las '+fmt(c.end)+'.';}
  else if(d.arrival==='hora'&&d.deadline){const late=Math.round(c.arrive-toMin(d.deadline));lvl=late>0?'c':'';msg=late>0?'Llegan '+late+' min tarde para las '+d.deadline+'.':'A tiempo para las '+d.deadline+' (sobran '+(-late)+' min).';}
  else if(d.arrival==='libre'){lvl='i';msg='Llegada '+fmt(c.arrive)+'. Hoy no importa la hora.';}
  else if(c.ss!=null){const diff=Math.round(c.arrive-c.ss);
    if(diff<=0)msg='Llegan con luz: sobran '+dur(-diff)+' antes del atardecer.';
    else if(diff<=tol){lvl='w';msg='Llegan con la última luz.';}
    else{lvl='c';msg='Llegan de noche: '+dur(diff)+' después del atardecer.';out.push('Salgan antes, quiten una parada o activen peajes.');}}
  else msg='Llegada '+fmt(c.arrive)+'.';
  const n=c.night;if(n&&d.mode!=='city'){
    if(n.latest&&c.arrive>toMin(n.latest)){if(!lvl||lvl==='i')lvl='w';out.push('Conviene llegar al pernocte antes de las '+n.latest+'.');}
    if(n.checkin&&c.arrive<toMin(n.checkin))out.push('Entrada al pernocte desde las '+n.checkin+'.');}
  return {lvl,msg,extra:out.join(' ')};
}
export const lvlColor=l=>l==='c'?'var(--red)':l==='w'?'var(--gold)':l==='i'?'var(--blue)':'var(--green)';
export const lvlIcon=l=>l==='c'?'🌙':l==='w'?'🌇':l==='i'?'🕒':'☀️';
export function budget(t){
  const S=t.settings;let km=0,tolls=0,nights=0,acts=0,dark=0,paidN=0,drive=0;
  t.days.forEach((d,i)=>{const c=calc(t,i);km+=c.km;tolls+=c.tollCost;acts+=c.cost;drive+=d.mode==='city'?0:c.drive;
    const n=c.night;if(n&&+n.price){nights+=+n.price;paidN++;}if(statusOf(t,c).lvl==='c')dark++;});
  const fuel=km*(+S.cons||0)/100*(+S.fuel||0);const fixed=(t.costs||[]).reduce((a,x)=>a+(+x.amount||0),0);
  return {km,fuel,tolls,nights,acts,fixed,total:fuel+tolls+nights+acts+fixed,dark,paidN,drive,pending:(t.costs||[]).some(x=>x.pending&&!+x.amount)};
}
export const money=(t,v)=>(t.currency||'€')+(Math.round(v)||0).toLocaleString('es-PE');
export const money2=(t,v)=>(t.currency||'€')+(+v||0).toFixed(2);
export const dirUrl=pts=>'https://www.google.com/maps/dir/'+pts.slice(0,10).map(p=>(+p.lat).toFixed(5)+','+(+p.lng).toFixed(5)).join('/');
export function newTrip(name,startDate,nDays,origin){
  const t={v:5,name:name||'Mi Viaje',startDate:startDate||isoOf(new Date()),utcOffset:1,currency:'€',
    settings:{bufStop:10,bufPct:10,fuel:1.9,cons:9,speed:70,roadFactor:1.3,tolerance:30},vehicle:{n:'',notes:'',deposit:0},budgetCap:[0,0],costs:[],days:[]};
  for(let i=0;i<Math.max(1,nDays||1);i++)t.days.push(newDay('Día '+(i+1)));
  if(origin&&t.days[0])t.days[0].from=origin;return t;}
export function newDay(title,start,mode){return {id:uid('d'),title:title||'Día Nuevo',road:'',start:start||'09:00',note:'',mode:mode||'drive',drive:{min:0,km:0},extraKm:0,arrival:'luz',buf:{stop:null,pct:null},tolls:[],links:[],stops:[],nights:[],night:null,avoidTolls:true};}

/* Antes, los puntos "de paso" (como recoger a alguien) no tenían tiempo. Ahora todo es una actividad con su tiempo */
export function migrateTrip(t){let ch=false;(t.days||[]).forEach((d,di)=>{if(!(d.via&&d.via.length))return;
  d.via.filter(hasPt).forEach(p=>{const a={id:uid('s'),n:p.n,cat:/recog|amig|famil|buscar a|pick/i.test(p.n)?'Encuentro':'Servicio',d:p.d||'',lat:p.lat,lng:p.lng,placeId:p.placeId,photo:p.photo||'',det:0,km:0,stay:/recog|pick/i.test(p.n)?30:10,cost:0,on:true,atDest:false,acts:[],when:'',warn:''};
    /* lo pone donde menos desvío causa entre la salida, las paradas en ruta y el destino */
    const en=d.stops.filter(s=>s.on&&!s.atDest&&hasPt(s)),A=fromOf(t,di),B=toOf(t,di),seq=[A].concat(en).concat([B]);let best=en.length,bc=Infinity;
    for(let k=0;k<=en.length;k++){const x=seq[k],y=seq[k+1];if(!hasPt(x)||!hasPt(y)){if(bc===Infinity&&k===en.length)best=k;continue;}const cst=hav(x,a)+hav(a,y)-hav(x,y);if(cst<bc){bc=cst;best=k;}}
    const pos=best<en.length?d.stops.indexOf(en[best]):(()=>{let q=-1;d.stops.forEach((s,j)=>{if(s.on&&!s.atDest)q=j;});return q+1;})();d.stops.splice(pos,0,a);});
  delete d.via;ch=true;});return ch;}
