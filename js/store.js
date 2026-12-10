/* Estado: viajes, escenarios, ajustes; guardado local + Firebase (login con Google) */
import {FIREBASE} from './config.js?v=10';
import {clone,uid,newTrip,PH} from './core.js?v=10';
const LKEY='rutea_v1';
export const S={user:null,plans:{},active:{},tripId:null,settings:{aiProvider:'gemini',geminiKey:'',claudeKey:'',geminiModel:'gemini-flash-lite-latest',claudeModel:'claude-sonnet-5-5',theme:'auto'},sync:{mode:'local',msg:'En Este Dispositivo'},ready:false};
let hooks={render:()=>{},routes:()=>{}};export const setHooks=h=>Object.assign(hooks,h);
export const hist=[];
/* ---------- Acceso ---------- */
export const plansOf=tid=>Object.entries(S.plans).filter(([k,p])=>p.tripId===tid).sort((a,b)=>(a[1].created||0)-(b[1].created||0));
export function trips(){const m={};Object.entries(S.plans).forEach(([k,p])=>{if(!m[p.tripId]||(p.updated||0)>(m[p.tripId].updated||0))m[p.tripId]={tripId:p.tripId,name:p.trip.name,updated:p.updated||0};});return Object.values(m).sort((a,b)=>b.updated-a.updated);}
export function planId(){const tid=S.tripId;if(!tid)return null;let id=S.active[tid];if(!id||!S.plans[id]||S.plans[id].tripId!==tid){const l=plansOf(tid);id=l.length?l[0][0]:null;S.active[tid]=id;}return id;}
export const plan=()=>S.plans[planId()]||null;
export const trip=()=>{const p=plan();return p?p.trip:null;};
/* ---------- Local ---------- */
function saveLocal(){try{localStorage.setItem(LKEY,JSON.stringify({plans:S.plans,active:S.active,tripId:S.tripId,settings:S.settings,uidLocal:S.user?S.user.uid:null}));}catch(e){}}
function loadLocal(){try{const x=JSON.parse(localStorage.getItem(LKEY));if(x){S.plans=x.plans||{};S.active=x.active||{};S.tripId=x.tripId||null;Object.assign(S.settings,x.settings||{});}}catch(e){}}
export function saveSettings(patch){Object.assign(S.settings,patch||{});saveLocal();if(fb.db&&S.user)fb.setDoc(fb.doc(fb.db,'users',S.user.uid),{settings:S.settings,updated:Date.now()},{merge:true}).catch(()=>{});}
/* ---------- Fotos subidas (en el dispositivo y en tu cuenta) ---------- */
const PKEY='rutea_ph';try{Object.assign(PH,JSON.parse(localStorage.getItem(PKEY))||{});}catch(e){}
function savePH(){try{localStorage.setItem(PKEY,JSON.stringify(PH));}catch(e){}}
function pushPH(id){if(fb.db&&S.user)fb.setDoc(fb.doc(fb.db,'users',S.user.uid,'photos',id),{d:PH[id],t:Date.now()}).catch(()=>{});}
export function photoPut(data){const id=uid('up');PH[id]=data;savePH();pushPH(id);return 'up:'+id;}
/* ---------- Cambios con deshacer ---------- */
export function touch(id){id=id||planId();const p=S.plans[id];if(!p)return;p.updated=Date.now();p.touched=true;saveLocal();queuePush(id);}
export function change(fn,msg){const t=trip();if(!t)return;hist.push(JSON.stringify(t));if(hist.length>60)hist.shift();fn(t);touch();hooks.routes();hooks.render({keep:true,toast:msg});}
export function undo(){if(!hist.length)return false;const p=plan();p.trip=JSON.parse(hist.pop());touch();hooks.routes();hooks.render({keep:true,toast:'Cambio deshecho'});return true;}
export function snapshotAll(){return {plans:clone(S.plans),active:clone(S.active)};}
export function restoreAll(s){S.plans=s.plans;S.active=s.active;Object.keys(S.plans).forEach(k=>{S.plans[k].updated=Date.now();queuePush(k);});saveLocal();hooks.render({});}
/* ---------- Viajes y escenarios ---------- */
export function createTrip(t){const tid=uid('trip'),id=uid('pl');S.plans[id]={tripId:tid,name:'Plan Principal',trip:t,created:Date.now(),updated:Date.now(),touched:true};S.active[tid]=id;S.tripId=tid;hist.length=0;saveLocal();queuePush(id);return tid;}
export function openTrip(tid){S.tripId=tid;hist.length=0;saveLocal();}
export function closeTrip(){S.tripId=null;saveLocal();}
export function newScenario(name,fromId){const src=S.plans[fromId||planId()];const id=uid('pl');S.plans[id]={tripId:src.tripId,name:name||('Copia De '+src.name),trip:clone(src.trip),created:Date.now(),updated:Date.now(),touched:true};S.active[src.tripId]=id;hist.length=0;saveLocal();queuePush(id);return id;}
export function useScenario(id){if(!S.plans[id])return;S.active[S.plans[id].tripId]=id;hist.length=0;saveLocal();hooks.routes();}
export function renameScenario(id,n){if(S.plans[id]&&n){S.plans[id].name=n;touch(id);}}
export function deleteScenario(id){const p=S.plans[id];if(!p||plansOf(p.tripId).length<2)return false;delete S.plans[id];if(S.active[p.tripId]===id)delete S.active[p.tripId];saveLocal();delDoc(id);return true;}
export function deleteTrip(tid){plansOf(tid).forEach(([id])=>{delete S.plans[id];delDoc(id);});delete S.active[tid];if(S.tripId===tid)S.tripId=null;saveLocal();}
export function importTrip(t,name){if(!t||!Array.isArray(t.days))throw new Error('No es un viaje válido');if(name)t.name=name;return createTrip(t);}
export function newEmptyTrip(name,date,n,origin){return createTrip(newTrip(name,date,n,origin));}
/* ---------- Firebase ---------- */
const fb={};let pushT={},unsub=null,punsub=null;
export const fbReady=()=>!!FIREBASE.apiKey;
function setSync(mode,msg){S.sync={mode,msg};const el=document.getElementById('sync');if(el){el.className='sync '+mode;el.title=msg;}}
function queuePush(id){if(!fb.db||!S.user)return;clearTimeout(pushT[id]);pushT[id]=setTimeout(()=>push(id),900);}
async function push(id){const p=S.plans[id];if(!p||!fb.db||!S.user)return;
  try{await fb.setDoc(fb.doc(fb.db,'users',S.user.uid,'plans',id),{tripId:p.tripId,name:p.name,json:JSON.stringify(p.trip),created:p.created||Date.now(),updated:p.updated||Date.now()});setSync('ok','Sincronizado');}
  catch(e){setSync('warn','Sin conexión: guardado en este dispositivo');}}
function delDoc(id){if(fb.db&&S.user)fb.deleteDoc(fb.doc(fb.db,'users',S.user.uid,'plans',id)).catch(()=>{});}
export async function initFirebase(){
  if(!fbReady()){S.ready=true;return;}
  const V='10.12.2',B='https://www.gstatic.com/firebasejs/'+V+'/';
  const [A,Au,F]=await Promise.all([import(B+'firebase-app.js'),import(B+'firebase-auth.js'),import(B+'firebase-firestore.js')]);
  const app=A.initializeApp(FIREBASE);
  fb.auth=Au.getAuth(app);fb.Au=Au;
  try{fb.db=F.initializeFirestore(app,{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});}catch(e){fb.db=F.getFirestore(app);}
  Object.assign(fb,{doc:F.doc,setDoc:F.setDoc,deleteDoc:F.deleteDoc,getDoc:F.getDoc,collection:F.collection,onSnapshot:F.onSnapshot});
  Au.getRedirectResult(fb.auth).catch(()=>{});
  Au.onAuthStateChanged(fb.auth,async u=>{
    if(unsub){unsub();unsub=null;}if(punsub){punsub();punsub=null;}
    S.user=u?{uid:u.uid,name:u.displayName,email:u.email,photo:u.photoURL}:null;
    if(!u){setSync('local','En Este Dispositivo');S.ready=true;hooks.render({});return;}
    setSync('busy','Sincronizando…');
    try{const sd=await fb.getDoc(fb.doc(fb.db,'users',u.uid));if(sd.exists()&&sd.data().settings)Object.assign(S.settings,sd.data().settings);}catch(e){}
    let first=true;
    unsub=fb.onSnapshot(fb.collection(fb.db,'users',u.uid,'plans'),snap=>{
      const remote={};snap.forEach(d=>{remote[d.id]=d.data();});let changed=false;
      Object.entries(remote).forEach(([k,r])=>{const l=S.plans[k];if(!l||(+r.updated||0)>(+l.updated||0)){try{S.plans[k]={tripId:r.tripId,name:r.name,trip:JSON.parse(r.json),created:r.created,updated:r.updated,touched:true};changed=true;}catch(e){}}});
      if(first&&!snap.metadata.fromCache){first=false;Object.entries(S.plans).forEach(([k,l])=>{if(l.touched&&(!remote[k]||(+l.updated||0)>(+remote[k].updated||0)))queuePush(k);});}
      if(changed){saveLocal();hooks.routes();}
      setSync(snap.metadata.fromCache?'busy':'ok',snap.metadata.fromCache?'Sincronizando…':'Sincronizado');
      S.ready=true;if(changed||first)hooks.render({keep:true});
    },()=>setSync('warn','Sin conexión: guardado en este dispositivo'));
    let pfirst=true;
    punsub=fb.onSnapshot(fb.collection(fb.db,'users',u.uid,'photos'),snap=>{let ch=false;const rem=new Set();
      snap.forEach(d=>{rem.add(d.id);if(!PH[d.id]&&d.data().d){PH[d.id]=d.data().d;ch=true;}});
      if(pfirst&&!snap.metadata.fromCache){pfirst=false;Object.keys(PH).forEach(k=>{if(!rem.has(k))pushPH(k);});}
      if(ch){savePH();hooks.render({keep:true});}},()=>{});
    hooks.render({});
  });
}
export async function login(){if(!fb.auth)throw new Error('El login aún no está configurado');const p=new fb.Au.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});
  await fb.Au.signInWithPopup(fb.auth,p);}
export async function loginWithIdToken(idToken){if(!fb.auth)throw new Error('El login aún no está configurado');await fb.Au.signInWithCredential(fb.auth,fb.Au.GoogleAuthProvider.credential(idToken));}
export async function logout(){if(fb.auth)await fb.Au.signOut(fb.auth);}
loadLocal();
