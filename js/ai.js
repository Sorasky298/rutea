/* Asistente: Gemini o Claude API con herramientas que leen y editan el viaje y buscan lugares reales en Google */
import {S,trip,plan,touch,newScenario,saveSettings} from './store.js?v=18';
import {CATS,calc,statusOf,budget,dlabel,fmt,dur,fromOf,toOf,hasPt,uid,newDay,money} from './core.js?v=18';
import {searchPlaces,placeCache} from './gmaps.js?v=18';
let log=[],onStep=()=>{};
const D=n=>{const t=trip(),i=(+n||0)-1;if(!t.days[i])throw new Error('No existe el día '+n+' (el viaje tiene '+t.days.length+').');return i;};
const findStop=(i,id)=>{const d=trip().days[i],k=d.stops.findIndex(s=>s.id===id);if(k<0)throw new Error('No encontré la parada '+id+' en el día '+(i+1)+'. Usa ver_dia.');return {d,k,s:d.stops[k]};};
export function summary(){const t=trip(),b=budget(t),p=plan();
  const L=['VIAJE: '+t.name+' · escenario "'+p.name+'" · inicio '+t.startDate+' · '+t.days.length+' días','VEHÍCULO: '+((t.vehicle&&t.vehicle.n)||'—'),'PRESUPUESTO: total '+money(t,b.total)+' (combustible '+money(t,b.fuel)+', pernoctes '+money(t,b.nights)+', peajes '+money(t,b.tolls)+', paradas '+money(t,b.acts)+', fijos '+money(t,b.fixed)+')'+(t.budgetCap&&t.budgetCap[1]?' · tope '+money(t,t.budgetCap[0])+'–'+money(t,t.budgetCap[1]):''),'DÍAS:'];
  t.days.forEach((d,i)=>{const c=calc(t,i),st=statusOf(t,c);L.push('Día '+(i+1)+' ('+dlabel(c.dt)+'): '+d.title+' | '+(c.from?c.from.n:'?')+' → '+(c.to?c.to.n:'?')+' | sale '+d.start+', llega '+fmt(c.arrive)+(c.ss!=null?', atardecer '+fmt(c.ss):'')+' | '+Math.round(c.km)+' km, volante '+dur(c.drive)+(c.real?' (ruta real Google)':' (estimado)')+(d.avoidTolls?' sin peajes':' con peajes')+' | '+st.msg+' | pernocte: '+(c.night?c.night.n+' ('+(+c.night.price?c.night.price:'gratis')+')':'—')+' | paradas: '+c.sel.map(s=>s.n).join(', '));});
  return L.join('\n');}
function dayDetail(i){const t=trip(),d=t.days[i],c=calc(t,i);
  return {dia:i+1,fecha:dlabel(c.dt),titulo:d.title,tipo:d.mode==='city'?'ciudad':'manejo',salida:d.start,llegada:fmt(c.arrive),atardecer:c.ss!=null?fmt(c.ss):null,estado:statusOf(t,c).msg,sin_peajes:!!d.avoidTolls,km:Math.round(c.km),desde:c.from&&c.from.n,hasta:c.to&&c.to.n,nota:d.note,
    paradas:d.stops.map((s,k)=>({id:s.id,orden:k+1,nombre:s.n,incluida:!!s.on,categoria:s.cat,en_destino:!!s.atDest,estancia_min:+s.stay||0,costo:+s.cost||0,valoracion:s.rating||null})),
    pernoctes:(d.nights||[]).map(n=>({id:n.id,nombre:n.n,precio:+n.price||0,elegido:n.id===d.night}))};}
const near=i=>{const t=trip();const p=i!=null?(toOf(t,i)||fromOf(t,i)):null;return p&&hasPt(p)?{lat:p.lat,lng:p.lng,radius:30000}:null;};
const fromPlace=(o,extra)=>Object.assign({id:uid('s'),n:o.n,cat:'Mirador',d:o.summary||'',lat:o.lat,lng:o.lng,placeId:o.id,photo:o.photo||'',rating:o.rating,ratingN:o.count,gmaps:o.uri,det:0,km:0,stay:30,cost:0,on:true,atDest:false,acts:[],when:'',warn:''},extra||{});
function T(name,description,props,req,fn){return {name,description,parameters:{type:'object',properties:props,required:req||[]},run:async a=>{const r=await fn(a||{});if(r&&r.log){log.push(r.log);touch();onStep(r.log);}return r&&r.out!==undefined?r.out:(r&&r.log?'Hecho: '+r.log:'Hecho');}};}
const N={type:'number'},Str={type:'string'},B={type:'boolean'},I={type:'integer'};
const TOOLS=[
 T('ver_resumen','Resumen actualizado del viaje: días, horarios, estado de luz, pernoctes y presupuesto.',{},[],()=>({out:summary()})),
 T('ver_dia','Detalle de un día con ids de paradas y pernoctes.',{dia:I},['dia'],a=>({out:dayDetail(D(a.dia))})),
 T('buscar_lugar','Busca lugares REALES en Google (con foto, valoración y coordenadas). Úsalo siempre antes de añadir un lugar o pernocte. dia_cercano sesga la búsqueda cerca del destino de ese día.',{consulta:Str,dia_cercano:I,max:I},['consulta'],async a=>{onStep('Buscando "'+a.consulta+'"');const r=await searchPlaces(a.consulta,a.dia_cercano?near(D(a.dia_cercano)):null,Math.min(8,a.max||5));return {out:r.map(o=>({place_id:o.id,nombre:o.n,tipo:o.type,direccion:o.addr,valoracion:o.rating,opiniones:o.count,lat:+o.lat.toFixed(5),lng:+o.lng.toFixed(5),resumen:o.summary}))};}),
 T('agregar_parada','Añade a un día un lugar obtenido con buscar_lugar (usa su place_id).',{dia:I,place_id:Str,categoria:{type:'string',enum:CATS},estancia_min:N,en_destino:B,incluida:B,posicion:I,descripcion:Str,que_hacer:{type:'array',items:Str},mejor_momento:Str,costo:N,aviso:Str},['dia','place_id','categoria'],a=>{const i=D(a.dia),o=placeCache[a.place_id];if(!o)throw new Error('Primero busca el lugar con buscar_lugar.');const d=trip().days[i];
   const s=fromPlace(o,{cat:a.categoria,stay:a.estancia_min!=null?+a.estancia_min:30,atDest:!!a.en_destino,on:a.incluida!==false,d:a.descripcion||o.summary||'',acts:a.que_hacer||[],when:a.mejor_momento||'',cost:+a.costo||0,warn:a.aviso||''});
   const p=a.posicion?Math.max(0,Math.min(d.stops.length,a.posicion-1)):d.stops.length;d.stops.splice(p,0,s);return {log:'Día '+(i+1)+' · añadido '+s.n+(s.on?'':' (como opción)'),out:'Añadido con id '+s.id};}),
 T('cambiar_parada','Cambia una parada existente: incluirla o no, estancia, si es en destino, textos.',{dia:I,id:Str,incluida:B,estancia_min:N,en_destino:B,descripcion:Str,mejor_momento:Str,aviso:Str,costo:N,categoria:{type:'string',enum:CATS}},['dia','id'],a=>{const i=D(a.dia),{s}=findStop(i,a.id),m={incluida:'on',estancia_min:'stay',en_destino:'atDest',descripcion:'d',mejor_momento:'when',aviso:'warn',costo:'cost',categoria:'cat'},ch=[];Object.keys(m).forEach(k=>{if(a[k]!==undefined){s[m[k]]=a[k];ch.push(k.replace(/_/g,' '));}});return {log:'Día '+(i+1)+' · '+s.n+': '+(a.incluida===true?'incluida':a.incluida===false?'fuera del plan':ch.join(', '))};}),
 T('quitar_parada','Elimina una parada.',{dia:I,id:Str},['dia','id'],a=>{const i=D(a.dia),{d,k,s}=findStop(i,a.id);d.stops.splice(k,1);return {log:'Día '+(i+1)+' · eliminado '+s.n};}),
 T('mover_parada','Mueve una parada a otro día o a otra posición.',{dia:I,id:Str,a_dia:I,posicion:I},['dia','id'],a=>{const i=D(a.dia),{d,k,s}=findStop(i,a.id),j=a.a_dia?D(a.a_dia):i,t=trip().days[j];d.stops.splice(k,1);const p=a.posicion?Math.max(0,Math.min(t.stops.length,a.posicion-1)):t.stops.length;t.stops.splice(p,0,s);return {log:s.n+(j!==i?': día '+(i+1)+' → día '+(j+1):': posición '+(p+1))};}),
 T('cambiar_dia','Cambia un día: hora de salida (HH:MM), título, nota, llegada requerida (luz, libre, hora), hora límite, sin_peajes, tipo.',{dia:I,salida:Str,titulo:Str,nota:Str,llegada:{type:'string',enum:['luz','libre','hora']},hora_limite:Str,sin_peajes:B,tipo:{type:'string',enum:['manejo','ciudad']}},['dia'],a=>{const i=D(a.dia),d=trip().days[i],ch=[];
   if(a.salida){d.start=a.salida;ch.push('salida '+a.salida);}if(a.titulo){d.title=a.titulo;ch.push('título');}if(a.nota!==undefined){d.note=a.nota;ch.push('nota');}if(a.llegada){d.arrival=a.llegada;ch.push('llegada '+a.llegada);}if(a.hora_limite){d.deadline=a.hora_limite;ch.push('límite '+a.hora_limite);}if(a.sin_peajes!==undefined){d.avoidTolls=!!a.sin_peajes;ch.push(a.sin_peajes?'sin peajes':'con peajes');}if(a.tipo){d.mode=a.tipo==='ciudad'?'city':'drive';ch.push(a.tipo);}
   return {log:'Día '+(i+1)+': '+ch.join(', ')};}),
 T('agregar_pernocte','Añade como pernocte de un día un lugar de buscar_lugar (área de autocaravanas, camping, hotel). elegir=true lo deja elegido.',{dia:I,place_id:Str,precio:N,detalle:Str,elegir:B},['dia','place_id'],a=>{const i=D(a.dia),o=placeCache[a.place_id];if(!o)throw new Error('Primero busca con buscar_lugar.');const d=trip().days[i];
   const n={id:uid('n'),n:o.n,price:+a.precio||0,lat:o.lat,lng:o.lng,placeId:o.id,photo:o.photo||'',rating:o.rating,gmaps:o.uri,d:(a.detalle||o.addr||'')+(a.precio!=null?' · precio estimado, verificar':'')};d.nights=d.nights||[];d.nights.push(n);if(a.elegir!==false)d.night=n.id;return {log:'Día '+(i+1)+' · pernocte '+n.n+(a.elegir!==false?' (elegido)':'')};}),
 T('elegir_pernocte','Elige una de las opciones de pernocte existentes de un día.',{dia:I,id:Str},['dia','id'],a=>{const i=D(a.dia),d=trip().days[i],n=(d.nights||[]).find(x=>x.id===a.id);if(!n)throw new Error('Pernocte no encontrado');d.night=n.id;return {log:'Día '+(i+1)+' · duermen en '+n.n};}),
 T('agregar_dia','Inserta un día nuevo después de despues_de (0 = al inicio).',{despues_de:I,titulo:Str,salida:Str,tipo:{type:'string',enum:['manejo','ciudad']}},['despues_de','titulo'],a=>{const t=trip(),at=Math.max(0,Math.min(t.days.length,+a.despues_de||0));t.days.splice(at,0,newDay(a.titulo,a.salida,a.tipo==='ciudad'?'city':'drive'));return {log:'Nuevo día '+(at+1)+': '+a.titulo};}),
 T('quitar_dia','Elimina un día con sus paradas.',{dia:I},['dia'],a=>{const i=D(a.dia),d=trip().days.splice(i,1)[0];return {log:'Eliminado el día '+(i+1)+' ('+d.title+')'};}),
 T('definir_inicio','Fija el punto de salida del viaje (día 1) con un lugar de buscar_lugar.',{place_id:Str},['place_id'],a=>{const o=placeCache[a.place_id];if(!o)throw new Error('Primero busca con buscar_lugar.');trip().days[0].from={n:o.n,lat:o.lat,lng:o.lng,placeId:o.id,photo:o.photo};return {log:'Salida del viaje: '+o.n};}),
 T('nuevo_escenario','Crea un escenario copiando el actual y trabaja en él. Úsalo antes de cambios grandes que el usuario quiera comparar.',{nombre:Str},['nombre'],a=>{newScenario(a.nombre);log.push('Nuevo escenario: '+a.nombre);onStep('Escenario '+a.nombre);return {out:'Escenario creado y activo.'};}),
 T('ajustes_viaje','Cambia datos generales: nombre, fecha de inicio (AAAA-MM-DD), precio del combustible, consumo L/100km, tope de presupuesto.',{nombre:Str,fecha_inicio:Str,precio_combustible:N,consumo:N,tope_min:N,tope_max:N},[],a=>{const t=trip(),ch=[];if(a.nombre){t.name=a.nombre;ch.push('nombre');}if(a.fecha_inicio){t.startDate=a.fecha_inicio;ch.push('inicio '+a.fecha_inicio);}if(a.precio_combustible!=null){t.settings.fuel=+a.precio_combustible;ch.push('combustible');}if(a.consumo!=null){t.settings.cons=+a.consumo;ch.push('consumo');}if(a.tope_min!=null||a.tope_max!=null){t.budgetCap=[+a.tope_min||0,+a.tope_max||0];ch.push('tope');}return {log:'Ajustes: '+ch.join(', ')};}),
 T('clima_nieve','Pronóstico REAL (Open-Meteo, hasta 16 días) de nieve y temperatura para lugares: nieve en el suelo, nevada, mínima/máxima y altitud. Úsalo para confirmar nieve o clima antes de recomendar. Pasa place_ids de buscar_lugar, o un día (usa su destino). fecha AAAA-MM-DD; si no, la del día indicado.',{place_ids:{type:'array',items:Str},dia:I,fecha:Str},[],async a=>{const t=trip();
   const pts=[];(a.place_ids||[]).slice(0,8).forEach(id=>{const o=placeCache[id];if(o&&o.lat!=null)pts.push({nombre:o.n,place_id:id,lat:o.lat,lng:o.lng});});
   let fecha=a.fecha;if(a.dia){const i=D(a.dia);const c=calc(t,i);if(!fecha)fecha=c.dt.toISOString().slice(0,10);if(!pts.length&&c.to&&hasPt(c.to))pts.push({nombre:c.to.n,lat:c.to.lat,lng:c.to.lng});}
   if(!pts.length)return {out:'Pasa place_ids (de buscar_lugar) o un día con destino.'};if(!fecha)fecha=new Date().toISOString().slice(0,10);
   onStep('Revisando nieve y clima ('+pts.length+' lugares)');
   const out=await Promise.all(pts.map(async p=>{try{const u='https://api.open-meteo.com/v1/forecast?latitude='+(+p.lat)+'&longitude='+(+p.lng)+'&daily=snowfall_sum,temperature_2m_max,temperature_2m_min,precipitation_sum&hourly=snow_depth&timezone=auto&start_date='+fecha+'&end_date='+fecha;
     const r=await fetch(u);const j=await r.json();if(j.error)return Object.assign(p,{error:j.reason||'sin datos para esa fecha (máx. 16 días)'});
     const sd=(j.hourly&&j.hourly.snow_depth||[]).filter(x=>x!=null);const dd=j.daily||{};
     return {nombre:p.nombre,place_id:p.place_id,fecha,altitud_m:j.elevation,nieve_en_suelo_cm:sd.length?Math.round(Math.max(...sd)*100):0,nevada_del_dia_cm:dd.snowfall_sum?dd.snowfall_sum[0]:null,min_c:dd.temperature_2m_min?dd.temperature_2m_min[0]:null,max_c:dd.temperature_2m_max?dd.temperature_2m_max[0]:null,lluvia_mm:dd.precipitation_sum?dd.precipitation_sum[0]:null};}catch(e){return Object.assign(p,{error:'sin conexión con el pronóstico'});}}));
   return {out};}),
 T('gasto_fijo','Crea o actualiza un gasto fijo por nombre.',{nombre:Str,monto:N},['nombre','monto'],a=>{const t=trip();t.costs=t.costs||[];const c=t.costs.find(x=>x.n.toLowerCase()===String(a.nombre).toLowerCase());if(c){c.amount=+a.monto;delete c.pending;}else t.costs.push({n:a.nombre,amount:+a.monto});return {log:'Gasto '+a.nombre+': '+a.monto};})
];
const RULES='Eres el planificador de viajes por carretera dentro de una app. Responde en español, directo y breve, sin relleno.\n'+
'Si te piden un cambio, HAZLO con las herramientas. Para añadir lugares o pernoctes, primero buscar_lugar (Google) y luego agrega por place_id: nunca inventes lugares ni coordenadas. Antes de editar un día usa ver_dia para los ids. Si el cambio es grande o para comparar, crea primero un escenario.\n'+
'NIEVE O CLIMA: busca lugares de montaña reales cerca de los días pedidos (estaciones de esquí, cols, lagos o pueblos de altura) con buscar_lugar, confírmalo con clima_nieve para la fecha de ese día y añade como OPCIONES (incluida=false) solo los que tengan nieve en el suelo o nevada; di cuánta nieve y que es pronóstico. Si es para varios días ("de aquí en adelante"), revisa cada día hasta el final del viaje, siguiendo la ruta de vuelta. Avisa si un acceso de montaña puede exigir cadenas o neumáticos de invierno.\n'+
'Respeta las preferencias del viajero que aparezcan en las notas del viaje. Ritmo relajado, llegar con luz salvo días marcados como libres. No inventes precios: si estimas, dilo. Al final resume en 1 a 4 líneas qué cambiaste y qué revisar.';
/* ---------- Proveedores ---------- */
async function gemini(msgs,key,model,signal){
  const decl=TOOLS.map(t=>Object.keys(t.parameters.properties).length?{name:t.name,description:t.description,parameters:t.parameters}:{name:t.name,description:t.description});
  const contents=msgs.map(m=>({role:m.role==='user'?'user':'model',parts:[{text:m.text}]}));
  for(let it=0;it<14;it++){
    const body=JSON.stringify({systemInstruction:{parts:[{text:RULES}]},contents,tools:[{functionDeclarations:decl}],generationConfig:{temperature:.4}});
    let r,j;for(const m of [model,'gemini-flash-lite-latest','gemini-flash-latest'].filter((x,i,a)=>a.indexOf(x)===i)){
      r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(m)+':generateContent',{method:'POST',signal,headers:{'Content-Type':'application/json','x-goog-api-key':key},body});
      j=await r.json();if(r.ok||![429,500,503].includes(r.status))break;}
    if(!r.ok){const em=(j.error&&j.error.message)||'';if(r.status===402||/credits are depleted|prepay|billing/i.test(em))throw new Error('Esta clave de Gemini es de un proyecto con facturación y pide créditos prepagados. Usa la clave GRATIS: en aistudio.google.com/apikey copia la clave del proyecto "Default Gemini Project" y pégala en ⚙️ Ajustes → Clave De Gemini.');throw new Error(r.status===429?'Llegaste al límite gratuito de Gemini por hoy (se renueva cada día).':em||('Gemini HTTP '+r.status));}
    const cand=j.candidates&&j.candidates[0];if(!cand||!cand.content)throw new Error('Gemini no respondió ('+(cand&&cand.finishReason||'sin contenido')+')');
    const parts=cand.content.parts||[];contents.push({role:'model',parts});
    const calls=parts.filter(p=>p.functionCall);
    if(!calls.length)return parts.filter(p=>p.text&&!p.thought).map(p=>p.text).join('').trim();
    const resp=[];for(const p of calls){const tool=TOOLS.find(x=>x.name===p.functionCall.name);let out;try{out=tool?await tool.run(p.functionCall.args):'Herramienta desconocida';}catch(e){out='ERROR: '+e.message;}resp.push({functionResponse:{name:p.functionCall.name,response:{result:out}}});}
    contents.push({role:'user',parts:resp});
  }return 'Hice varios pasos; revisa los cambios.';}
async function claude(msgs,key,model,signal){
  const tools=TOOLS.map(t=>({name:t.name,description:t.description,input_schema:t.parameters}));
  const messages=msgs.map(m=>({role:m.role==='user'?'user':'assistant',content:m.text}));
  for(let it=0;it<14;it++){
    const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal,headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model,max_tokens:3000,system:RULES,tools,messages})});
    const j=await r.json();if(!r.ok)throw new Error((j.error&&j.error.message)||('Claude HTTP '+r.status));
    messages.push({role:'assistant',content:j.content});
    const uses=(j.content||[]).filter(b=>b.type==='tool_use');
    if(!uses.length||j.stop_reason!=='tool_use')return (j.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('').trim();
    const res=[];for(const u of uses){const tool=TOOLS.find(x=>x.name===u.name);let out,err=false;try{out=tool?await tool.run(u.input):'Herramienta desconocida';}catch(e){out='ERROR: '+e.message;err=true;}res.push({type:'tool_result',tool_use_id:u.id,content:typeof out==='string'?out:JSON.stringify(out),is_error:err});}
    messages.push({role:'user',content:res});
  }return 'Hice varios pasos; revisa los cambios.';}
export const aiReady=()=>S.settings.aiProvider==='claude'?!!S.settings.claudeKey:!!S.settings.geminiKey;
export async function ask(history,dayIdx,step,signal){
  log=[];onStep=step||(()=>{});
  const ctx='CONTEXTO (hoy '+new Date().toISOString().slice(0,10)+'; día abierto en pantalla: '+(dayIdx+1)+'):\n'+summary();
  const msgs=history.slice(-12).map(m=>({role:m.role,text:m.text||'(vacío)'}));while(msgs.length&&msgs[0].role!=='user')msgs.shift();
  msgs[msgs.length-1]={role:'user',text:ctx+'\n\n---\n'+msgs[msgs.length-1].text};
  const st=S.settings;const text=st.aiProvider==='claude'?await claude(msgs,st.claudeKey,st.claudeModel||'claude-sonnet-5-5',signal):await gemini(msgs,st.geminiKey,st.geminiModel||'gemini-flash-lite-latest',signal);
  return {text:text||'Listo.',changes:log.slice()};
}
export {saveSettings};
