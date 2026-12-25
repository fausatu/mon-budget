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
 doc:c=>({
  onSnapshot:cb=>abonne({doc:c,cb}),
  set:async d=>{d=copie(d);await m.set(c,d);docs.set(c,d);previens(c)},
  update:async d=>{d=copie(d);if(!docs.has(c))throw Error('absent');await m.update(c,d);docs.set(c,{...docs.get(c),...d});previens(c)},
  delete:async()=>{await m.delete(c);docs.delete(c);previens(c)}}),
 collection:n=>({onSnapshot:cb=>abonne({col:n,cb})})});

// au premier affichage, le carrousel commence à la première carte
const debut=()=>setTimeout(()=>el('defi').scrollLeft=0,60);
window.PHOTO=()=>'';
let ouvre;window.BASE=new Promise(r=>ouvre=r);

if(!url){
 // ---- version d'essai ----
 const CLE='mon-budget-essai';el('essai').hidden=false;
 let d;try{d=JSON.parse(localStorage.getItem(CLE))}catch{}
 docs=new Map(Object.entries(d||window.EXEMPLE()));pret=true;
 const garde=()=>setTimeout(()=>{try{localStorage.setItem(CLE,JSON.stringify(Object.fromEntries(docs)))}catch{}});
 const photos={};window.PHOTO=c=>photos[c]||(String(c).startsWith('data:')?c:'');
 ouvre({db:fabrique({set:garde,update:garde,delete:garde}),assets:{upload:f=>new Promise((ok,ko)=>{const l=new FileReader();l.onload=()=>ok({id:l.result});l.onerror=ko;l.readAsDataURL(f)})}});debut();
}else{
 // ---- vraie base ----
 const sb=window.supabase.createClient(url,cle,{auth:{storageKey:'mon-budget-connexion',detectSessionInUrl:false}});
 const verif=({data,error})=>{if(error)throw error;return data};
 const coupe=c=>{const i=c.indexOf('/');return{collection:c.slice(0,i),id:c.slice(i+1)}};
 const T='documents';
 // une écriture qui ne touche aucune ligne est un échec, pas un succès
 const db=fabrique({
  set:async(c,donnees)=>{verif(await sb.from(T).upsert({...coupe(c),donnees},{onConflict:'proprietaire,collection,id'}))},
  update:async(c,ajout)=>{if(!verif(await sb.rpc('modifier_document',{p_collection:coupe(c).collection,p_id:coupe(c).id,p_ajout:ajout})))throw Error('absent')},
  delete:async c=>{verif(await sb.from(T).delete().match(coupe(c)))}});

 let uid=null,tour=0,canal=null,mt;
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
 const recharge=()=>{if(!uid)return;clearTimeout(mt);mt=setTimeout(()=>charge().catch(()=>{}),250)};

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
  ouvre({db,assets});charge().then(debut).catch(()=>{});cartes().catch(()=>{});
  canal=sb.channel('documents').on('postgres_changes',{event:'*',schema:'public',table:T},recharge).subscribe(e=>{if(e==='SUBSCRIBED')recharge()})}
 // rien ne reste à l'écran après une déconnexion : on repart de zéro
 sb.auth.onAuthStateChange((e,s)=>{if(s)setTimeout(()=>entre(s));else if(uid)location.reload();else porte(true)});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)recharge()});addEventListener('online',recharge);
 el('porte').onsubmit=async e=>{e.preventDefault();el('po-ok').disabled=true;el('po-e').textContent='';
  const{error}=await sb.auth.signInWithPassword({email:el('po-m').value.trim(),password:el('po-p').value});
  el('po-ok').disabled=false;el('po-p').value='';
  if(error)el('po-e').textContent=error.status===400?'E-mail ou mot de passe incorrect.':'Connexion impossible. Vérifie ton internet et réessaie.'};
 const b=document.createElement('button');b.type='button';b.className='sortir';b.textContent='Me déconnecter';b.onclick=()=>sb.auth.signOut({scope:'local'});
 // images : « carte-xxx.jpg » va dans les cartes, le reste dans les produits
 const im=document.createElement('label');im.className='importe';im.innerHTML='<span>Ajouter mes images</span><input type="file" accept="image/*" multiple>';
 im.lastChild.onchange=async e=>{const l=[...e.target.files],t=im.firstChild;let ok=0;if(!l.length||!uid)return;
  for(const f of l){const n=f.name.toLowerCase(),c=n.startsWith('carte-')?'cartes/'+n.slice(6):'produits/'+n;t.textContent=`Envoi ${ok+1} sur ${l.length}`;
   const{error}=await sb.storage.from(BP).upload(uid+'/'+c,f,{contentType:f.type});if(!error||String(error.statusCode)==='409'||/exists/i.test(error.message))ok++}
  if(ok===l.length)return location.reload();t.textContent=`${l.length-ok} image${l.length-ok>1?'s':''} pas envoyée${l.length-ok>1?'s':''}, réessaie`;e.target.value=''};
 el('da').append(im,b);
}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
