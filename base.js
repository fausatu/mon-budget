// Fournit à app.js une base { db, assets } : Supabase si config.js est rempli, sinon des faux chiffres sur l'appareil.
{
const el=i=>document.getElementById(i),{url,cle}=window.CONFIG;
const abonnes=new Set();let docs=new Map(),pret=false; // docs : « collection/id » -> données
const copie=x=>JSON.parse(JSON.stringify(x));
const vueDoc=c=>({id:c.slice(c.indexOf('/')+1),exists:docs.has(c),data:()=>docs.has(c)?copie(docs.get(c)):undefined});
const envoie=a=>a.cb(a.col?{docs:[...docs.keys()].filter(c=>c.startsWith(a.col+'/')).map(vueDoc)}:vueDoc(a.doc));
const previens=c=>{for(const a of abonnes)if(!c||a.doc===c||a.col&&c.startsWith(a.col+'/'))envoie(a)};
const abonne=a=>{abonnes.add(a);if(pret)queueMicrotask(()=>abonnes.has(a)&&envoie(a));return()=>abonnes.delete(a)};
const fabrique=m=>({
 // plusieurs documents d'un coup : tout passe, ou rien
 lot:async l=>{l=copie(l);await m.lot(l);for(const[c,d]of l)docs.set(c,{...docs.get(c),...d});for(const[c]of l)previens(c)},
 doc:c=>({
  onSnapshot:cb=>abonne({doc:c,cb}),
  set:async d=>{d=copie(d);await m.set(c,d);docs.set(c,d);previens(c)},
  update:async d=>{d=copie(d);if(!docs.has(c))throw Error('absent');await m.update(c,d);docs.set(c,{...docs.get(c),...d});previens(c)},
  delete:async()=>{await m.delete(c);docs.delete(c);previens(c)}}),
 collection:n=>({onSnapshot:cb=>abonne({col:n,cb})})});

// au premier affichage, le carrousel commence à la première carte
const debut=()=>{if(document.body.classList.contains('att')){document.body.classList.remove('att');setTimeout(()=>el('defi').scrollLeft=0,60)}};
// au tout premier chargement seulement : un message et un bouton si rien n'arrive
const coince=()=>{const t=el('att-t');t.className='';t.textContent=navigator.onLine?"Tes chiffres n'arrivent pas. Réessaie dans un instant.":'Pas de connexion internet. Tes chiffres arriveront dès son retour.';el('att-b').hidden=false};
window.PHOTO=()=>'';
let ouvre;window.BASE=new Promise(r=>ouvre=r);

if(!url){
 // ---- version d'essai ----
 const CLE='mon-budget-essai';el('essai').hidden=false;
 let d;try{d=JSON.parse(localStorage.getItem(CLE))}catch{}
 docs=new Map(Object.entries(d||window.EXEMPLE()));pret=true;
 const garde=()=>setTimeout(()=>{try{localStorage.setItem(CLE,JSON.stringify(Object.fromEntries(docs)))}catch{}});
 const photos={};window.PHOTO=c=>photos[c]||(String(c).startsWith('data:')?c:'');
 ouvre({db:fabrique({lot:garde,set:garde,update:garde,delete:garde}),assets:{upload:f=>new Promise((ok,ko)=>{const l=new FileReader();l.onload=()=>ok({id:l.result});l.onerror=ko;l.readAsDataURL(f)})}});debut();
}else{
 // ---- vraie base ----
 const sb=window.supabase.createClient(url,cle,{auth:{storageKey:'mon-budget-connexion',detectSessionInUrl:false}});
 const verif=({data,error})=>{if(error)throw error;return data};
 const coupe=c=>{const i=c.indexOf('/');return{collection:c.slice(0,i),id:c.slice(i+1)}};
 const T='documents';
 // une écriture qui ne touche aucune ligne est un échec, pas un succès
 const db=fabrique({
  lot:async l=>{verif(await sb.rpc('modifier_documents',{p_lot:l.map(([c,ajout])=>({...coupe(c),ajout}))}))},
  set:async(c,donnees)=>{verif(await sb.from(T).upsert({...coupe(c),donnees},{onConflict:'proprietaire,collection,id'}))},
  update:async(c,ajout)=>{if(!verif(await sb.rpc('modifier_document',{p_collection:coupe(c).collection,p_id:coupe(c).id,p_ajout:ajout})))throw Error('absent')},
  delete:async c=>{verif(await sb.from(T).delete().match(coupe(c)))}});

 let uid=null,tour=0,canal=null,mt;
 // une lecture remplacée par une plus récente ne compte pas
 const fini=()=>{if(pret)debut()};
 setTimeout(()=>{if(!pret)coince()},12000);el('att-b').onclick=()=>location.reload();
 async function charge(){
  const n=++tour,m=new Map();
  for(let i=0;;i+=1000){
   const l=verif(await sb.from(T).select('collection,id,donnees').order('collection').order('id').range(i,i+999));
   for(const x of l)m.set(x.collection+'/'+x.id,x.donnees);
   if(l.length<1000)break}
  if(n!==tour||!uid)return; // une lecture plus récente est partie
  docs=m;pret=true;
  // demande toutes les photos d'un coup, pour qu'elles soient prêtes en changeant de mois
  for(const[c,d]of m)if(c.startsWith('produits/'))for(const x of[d,...d.alts||[]])window.PHOTO(x.asset||(x.img?'produits/'+x.img+'.jpg':''));
  previens()}
 const recharge=()=>{if(!uid)return;clearTimeout(mt);mt=setTimeout(()=>charge().then(fini).catch(()=>{}),250)};

 // photos : dossier privé, liens valables 1 h, redemandés avant la fin
 const liens=new Map();let att=new Set(),pt;
 const BP='photos';
 async function demande(){
  const l=[...att];att=new Set();if(!l.length||!uid)return;
  const{data}=await sb.storage.from(BP).createSignedUrls(l.map(c=>uid+'/'+c),3600);
  l.forEach((c,i)=>liens.set(c,{u:data?.[i]?.signedUrl||'',t:Date.now()}));window.surPhoto?.()}
 window.PHOTO=c=>{if(!c)return'';const x=liens.get(c);if(!x||Date.now()-x.t>5e4*60){att.add(c);clearTimeout(pt);pt=setTimeout(()=>demande().catch(()=>{}),30)}return x?.u||''};
 const assets={upload:async f=>{const c='ajouts/'+crypto.randomUUID()+'.'+((f.type.split('/')[1]||'jpg').replace(/[^a-z0-9]/g,''));verif(await sb.storage.from(BP).upload(uid+'/'+c,f,{contentType:f.type}));return{id:c}}};
 async function cartes(){for(const k of['plaisir','courses','abos','transport']){const{data}=await sb.storage.from(BP).createSignedUrl(uid+'/cartes/'+k+'.jpg',86400);if(data?.signedUrl)document.documentElement.style.setProperty('--carte-'+k,`url("${data.signedUrl}")`)}}

 const porte=on=>{document.body.classList.toggle('ferme',on);el('porte').hidden=!on};
 async function entre(s){
  if(uid===s.user.id)return;uid=s.user.id;porte(false);
  ouvre({db,assets});charge().then(fini).catch(coince);cartes().catch(()=>{});
  // l'adresse d'envoi peut changer : on la remet à jour à chaque ouverture
  inscrit().then(s=>s&&abonner()).catch(()=>{});
  canal=sb.channel('documents').on('postgres_changes',{event:'*',schema:'public',table:T},recharge).subscribe(e=>{if(e==='SUBSCRIBED')recharge()})}
 // rien ne reste à l'écran après une déconnexion : on repart de zéro
 sb.auth.onAuthStateChange((e,s)=>{if(s)setTimeout(()=>entre(s));else if(uid)location.reload();else porte(true)});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)recharge()});addEventListener('online',recharge);
 el('porte').onsubmit=async e=>{e.preventDefault();el('po-ok').disabled=true;el('po-e').textContent='';
  const{error}=await sb.auth.signInWithPassword({email:el('po-m').value.trim(),password:el('po-p').value});
  el('po-ok').disabled=false;el('po-p').value='';
  if(error)el('po-e').textContent=error.status===400?'E-mail ou mot de passe incorrect.':'Connexion impossible. Vérifie ton internet et réessaie.'};
 const b=document.createElement('button');b.type='button';b.className='sortir';b.textContent='Me déconnecter';b.onclick=async()=>{await arrete().catch(()=>{});sb.auth.signOut({scope:'local'})};
 // images : « carte-xxx.jpg » va dans les cartes, le reste dans les produits
 const im=document.createElement('label');im.className='importe';im.innerHTML='<span>Ajouter mes images</span><input type="file" accept="image/*" multiple>';
 im.lastChild.onchange=async e=>{const l=[...e.target.files],t=im.firstChild;let ok=0;if(!l.length||!uid)return;
  for(const f of l){const n=f.name.toLowerCase(),c=n.startsWith('carte-')?'cartes/'+n.slice(6):'produits/'+n;t.textContent=`Envoi ${ok+1} sur ${l.length}`;
   const{error}=await sb.storage.from(BP).upload(uid+'/'+c,f,{contentType:f.type});if(!error||String(error.statusCode)==='409'||/exists/i.test(error.message))ok++}
  if(ok===l.length)return location.reload();t.textContent=`${l.length-ok} image${l.length-ok>1?'s':''} pas envoyée${l.length-ok>1?'s':''}, réessaie`;e.target.value=''};
 // rappels : l'appareil s'abonne, la base envoie même quand l'app est fermée
 const ra=el('rp-c');
 const peut='serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window,octets=t=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0));
 const inscrit=async()=>peut?(await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription():null;
 async function abonner(){const r=await navigator.serviceWorker.ready,s=await r.pushManager.getSubscription()||await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:octets(window.CONFIG.rappels)}),k=s.toJSON();
  verif(await sb.from('abonnements').upsert({endpoint:k.endpoint,p256dh:k.keys.p256dh,auth:k.keys.auth},{onConflict:'endpoint'}))}
 async function arrete(){const s=await inscrit();if(!s)return;verif(await sb.from('abonnements').delete().eq('endpoint',s.endpoint));await s.unsubscribe()}
 async function dessR(mot){
  const on=peut&&Notification.permission==='granted'&&await inscrit().catch(()=>null);
  const t=mot||(!peut?"Ouvre l'app depuis l'icône de ton écran d'accueil pour activer les rappels.":Notification.permission==='denied'?'Les notifications sont bloquées. Autorise-les dans les réglages de ton téléphone, à « Mon budget ».':on?'':'Reçois une notification quand il y a quelque chose à faire.');
  const act=document.createElement('div'),dit=document.createElement('p');act.className='act';dit.className='info';dit.setAttribute('role','status');dit.textContent=t;
  const bt=(n,f,c)=>{const x=document.createElement('button');x.type='button';x.textContent=n;if(c)x.className=c;x.onclick=async()=>{x.disabled=true;let m;try{m=await f()}catch{m="Ça n'a pas marché. Vérifie ton internet et réessaie."}dessR(m)};act.append(x)};
  if(on){bt('Envoyer un essai',async()=>{await abonner();const{data,error}=await sb.functions.invoke('rappels',{body:{}});if(error)throw error;return data.recus?'Essai envoyé, il arrive dans quelques secondes.':"L'essai n'est pas parti. Arrête les rappels, puis réactive-les."});bt('Tout arrêter',arrete)}
  else if(peut&&Notification.permission!=='denied')bt('Activer les rappels',async()=>{if(await Notification.requestPermission()==='granted')await abonner()},'main');
  // chaque rappel se coupe seul, pour tous les appareils
  const n=docs.get('categories/epargne')?.achat?.montant,L=[['Chaque mois',[['envoi','Tu envoies ton reste ?','Le 1er, vers 16 h'],['verse','Ton épargne est versée ?','Le 2, vers 10 h'],['achat',`Ton achat${n?` de ${String(n).replace('.',',')} €`:''} est passé ?`,'Le 4, vers 18 h']]],['Quand il faut',[['paiement','Paiements','La veille, vers 18 h'],['anniv','Cadeaux d\'anniversaire','Quelques jours avant'],['souhait','Anniversaires à souhaiter','Le jour même, vers 9 h'],['soir','Compte rendu Revolut','Chaque soir, à 21 h']]]];
  const listes=L.flatMap(([titre,l])=>{const h=document.createElement('h2'),u=document.createElement('div');h.textContent=titre;u.className='it';
   for(const[k,nom,quand]of l){const a=document.createElement('label'),s=document.createElement('span'),q=document.createElement('small'),c=document.createElement('input');a.htmlFor=c.id='r-'+k;c.type='checkbox';c.setAttribute('role','switch');c.checked=docs.get('reglages/rappels')?.[k]!==false;q.textContent=quand;s.append(nom,q);a.append(s,c);u.append(a);
    c.onchange=async()=>{c.disabled=true;try{await db.lot([['reglages/rappels',{[k]:c.checked}]]);dit.textContent=c.checked?'Rappel activé.':'Rappel coupé.'}catch{c.checked=!c.checked;dit.textContent="Ça n'a pas marché. Vérifie ton internet et réessaie."}c.disabled=false;c.focus()}}
   return[h,u]});
  // pas encore activé : le bouton d'abord
  ra.replaceChildren(...on?[...listes,dit,act]:[dit,act,...listes])}
 el('rap').hidden=false;el('rap').onclick=()=>{dessR();el('rp').showModal();el('rp').scrollTop=0};
 el('da').append(im,b);
}
if('serviceWorker'in navigator)navigator.serviceWorker.onmessage=e=>{const l=e.data?.lien;if(/^\.\/\?q=[a-z]+$/.test(l))location.href=l};
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
