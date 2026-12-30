{const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const eur=n=>n.toLocaleString('fr-FR',{style:'currency',currency:'EUR'}),num=s=>{const n=parseFloat(String(s).replace(/\s/g,'').replace(',','.'));return n>=0?n:null};
const ST={acheter:'À acheter',achete:'Acheté',introuvable:'Pas trouvé',remplace:'Remplacé',stock:"Reste d'avant",reporte:'Mois prochain'};
const now=new Date(),key=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'),day=d=>key(d)+'-'+String(d.getDate()).padStart(2,'0');
let cur=new Date(now.getFullYear(),now.getMonth(),1),db,assets,P=null,T={},budget=0,edit=null,rep=null,tt;
const TT=$('toast'),toast=(m,b,f)=>{TT.textContent=m;for(const[l,g]of b?Array.isArray(b)?b:[[b,f]]:[]){const x=document.createElement('button');x.type='button';x.textContent=l;x.onclick=()=>{TT.hidden=true;g()};TT.append(x)}(document.querySelector('dialog[open]')||document.body).append(TT);TT.hidden=false;clearTimeout(tt);tt=setTimeout(()=>TT.hidden=true,b?8000:4000)};
const save=async f=>{try{if(!db)throw 0;await f();return true}catch(e){toast("Pas enregistré. Vérifie ta connexion et réessaie.");render();return false}};
const pic=p=>window.PHOTO(p.asset||(p.img&&/^[a-z]+$/.test(p.img)?'produits/'+p.img+'.jpg':''));const VF=['nom','marque','taille','prix','magasin','lien','verif','img','asset'],varOf=p=>Object.fromEntries(VF.filter(k=>p[k]!=null).map(k=>[k,p[k]]));
let flt='prendre';const COL=['#4f7159'];const cost=p=>p.prix*(p.qte||1);
// fin estimée = dernier achat + durée
const ETS=[['acheter','À acheter','<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/>'],['achete','Acheté','<path d="M5 12.5l4.5 4.5L19 7.5"/>'],['stock',"J'en ai encore",'<path d="M10 3h4v4l2 3v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10l2-3zM8 14h8"/>']],ici=s=>({introuvable:'acheter',remplace:'achete',reporte:'stock'})[s]||s;
const icE=d=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const dern=p=>[...Object.values(T).filter(t=>t.pid===p.id&&t.date&&(t.s==='achete'||t.s==='remplace')).map(t=>t.date),p.achat].filter(Boolean).sort().pop();
const fin=p=>{const l=dern(p);if(!l||!p.duree)return null;const[a,b,c]=l.split('-').map(Number);return new Date(a,b-1,c+Math.round(p.duree*30.4))};
const statAt=(p,m)=>{const t=T[key(m)+'_'+p.id];if(t)return t;const f=fin(p);return{s:f&&f>new Date(m.getFullYear(),m.getMonth()+1,0)?'stock':'acheter'}},stat=p=>statAt(p,cur);
const bas=p=>{const f=fin(p);return p.bas||(f&&f-now<14*864e5)};
let hors={},solde={},sbase={},restes={},B={};const hm=()=>hors[key(cur)]||0;
let C=null,Y=null,sal=null,ec=null,ey=null;
const mt=c=>c.id==='soin'?budget:c.mois?.[key(cur)]??c.montant;
const inM=y=>y.mois===key(cur)||(!y.paye&&key(cur)===key(now)&&y.mois<key(cur));
function soinDep(){let d=hm();for(const p of P||[]){const t=stat(p);if(t.deja&&(t.s==='achete'||t.s==='remplace'))continue;if(t.s==='achete')d+=t.prix??cost(p);if(t.s==='remplace')d+=t.prix??0}return d}
const plus=(s,n)=>{const[a,b,c]=s.split('-').map(Number),l=new Date(a,b-1+n+1,0);return key(l)+'-'+String(Math.min(c,l.getDate())).padStart(2,'0')};
// ce qui se paie dans le mois affiché ; un paiement qui revient est prévu aussi dans les mois suivants
const pour=y=>{if(inM(y))return[y];if(y.paye||!y.rep||!(y.date||y.mois))return[];const[a,b]=(y.date||y.mois).split('-').map(Number),k=cur.getFullYear()*12+cur.getMonth()-(a*12+b-1);return k>0&&k%y.rep===0&&key(cur)>key(now)?[{...y,date:y.date?plus(y.date,k):'',mois:key(cur),pj:true}]:[]};
let avant=null;function view(){let v=location.hash.slice(1);if(!['ensemble','produits'].includes(v))v='ensemble';if(v==='produits'){avant??=cur;cur=new Date(now.getFullYear(),now.getMonth(),1)}else if(avant){cur=avant;avant=null}document.querySelectorAll('[data-v]').forEach(e=>e.hidden=e.dataset.v!==v);document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))}
const line=y=>{const late=!y.paye&&y.date&&y.date<day(new Date());return `<div class="pay ${late?'late':''} ${y.paye?'ok':''}"><input type="checkbox" id="y-${esc(y.id)}" data-p="${esc(y.id)}" ${y.paye?'checked':''} ${y.pj?'disabled':''} aria-label="${esc(y.nom)} payé"><button data-y="${esc(y.id)}"><strong>${esc(y.nom)}</strong><small>${y.date?(late?'En retard, prévu le ':'')+jm(y.date):'Sans date'}${y.rep?' ↻':''}</small></button><b>${eur(y.montant)}</b></div>`};
// bourse : cours de clôture en euros, gardés dans la base
let bo=null;
const jrs=()=>Object.keys(bo?.jours||{}).sort();
const avo=c=>{const a=c.avoir,l=jrs().pop();if(!a)return null;const auto=!!(a.n&&l&&(!a.m||l>=a.m));return{e:a.e||0,a:auto?arr(a.n*bo.jours[l]):a.a||0,auto,j:l}};
function courbe(c){const a=c.avoir,v=avo(c),J=jrs().slice(-60);if(!a||J.length<2)return '';const q=J.map(d=>bo.jours[d]),lo=Math.min(...q),hi=Math.max(...q),X=i=>4+i/(J.length-1)*332,Yy=x=>110-(x-lo)/(hi-lo||1)*96,g=a.c?arr(v.a-a.c):null,n=J.length-1;
 return `<section class="ec eb"><div><p>${esc(c.nomActions||'Mes actions')}</p><p class="fm">${eur(v.a)}</p>${g!=null?`<p class="ga ${g<0?'neg':'dn'}">${g<0?'▼':'▲'} ${eur(Math.abs(g))} depuis l'achat</p>`:''}</div><div><p class="jc" id="bc" aria-live="polite">1 action, ${jm(J[n])} <b>${eur(q[n])}</b></p><svg class="cb" id="cb" viewBox="0 0 340 120" role="img" aria-label="Cours d'une action, de ${eur(q[0])} à ${eur(q[n])}"><path class="cl" d="M${q.map((x,i)=>X(i).toFixed(1)+' '+Yy(x).toFixed(1)).join('L')}"/><line id="bx" x1="${X(n)}" x2="${X(n)}" y1="6" y2="116"/><circle id="bd" cx="${X(n)}" cy="${Yy(q[n])}" r="5.5"/></svg><p class="ja"><span>${jm(J[0])}</span><span>${jm(J[n])}</span></p></div></section>`}
// un budget ouvert : son reste, ses paiements du mois et les suivants
let bu=null;const duB=(y,i)=>y.cat===i||i==='loyer'&&y.cat==='reserve';
const jm=d=>d.split('-').reverse().slice(0,2).join('/');
const proch=i=>{const y=Y.filter(y=>duB(y,i)&&!y.paye&&(y.date?new Date(y.date)-now<32*864e5:inM(y))).sort((a,b)=>(a.date||'9').localeCompare(b.date||'9'))[0];return y?`<small class="${y.date&&y.date<day(new Date())?'neg':''}">À payer : ${esc(y.nom)}, ${eur(y.montant)}${y.date?' le '+jm(y.date):''}</small>`:''};
// fin de mois : tout ce qui reste sur Revolut, moins ce qui est réservé, peut partir en épargne
// mois futur : epargne d'aujourd'hui + les versements prevus jusqu'au mois affiche, a cours constant
const prevE=(c,k)=>arr((c.mois?.[k]??c.montant)+(c.plusMois?.[k]??c.plus??0)),aVerser=c=>!!c.verse&&(!c.verse[key(now)]||!!c.verse[key(now)].non); // verse = versements déjà ajoutés, par mois
const verseA=(c,fin=key(cur))=>{let t=0;for(let m=mois(now,aVerser(c)?0:1);key(m)<=fin;m=mois(m,1)){const k=key(m);t+=prevE(c,k)}return arr(t)};
// la plante : une feuille par mois, 9 mois par plante, la premiere commence en decembre 2026. Pleine = mois deja epargne
const PLD=new Date(2026,11,1),ecart=d=>(d.getFullYear()-PLD.getFullYear())*12+d.getMonth()-PLD.getMonth();
const plM=()=>{const n=Math.max(0,Math.floor(Math.max(ecart(cur),ecart(now))/9))*9;return Array.from({length:9},(_,i)=>mois(PLD,n+i))};
// elle pousse avec le mois affiche : la tige s'arrete juste apres la derniere feuille, les mois suivants ne sont pas dessines
function plante(){const E=C.find(c=>c.id==='epargne'),n0=Math.floor(Math.max(0,ecart(cur))/9)*9,j=Math.min(8,ecart(cur)-n0),k=key(cur),kn=key(now),pt=t=>[175+16*Math.sin(t*5.2),318-t*286],fin=j===8?1:.1+j*.112+.09,P0=Array.from({length:41},(_,i)=>pt(fin*i/40).map(v=>v.toFixed(1)).join(' ')).join('L');let h='',ok=0;
 for(let i=0;i<=j;i++){const m=mois(PLD,n0+i),q=key(m),f=q<kn||q===kn&&(B[q]?.epargne>0||E?.envois?.[q]?.m>0||E?.verse?.[q]?.m>0),v=!f&&q>kn&&q<=k,[x,y]=pt(i<8?.1+i*.112:1),d=i%2?-1:1,z=1.12-.045*i,haut=i===8,n=m.toLocaleDateString('fr-FR',{month:'short'});if(f)ok++;
  h+=`<g class="fe${f?' ok':v?' vu':''}" style="--i:${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) ${haut?`rotate(-90) scale(${z})`:`scale(${d*z} ${z}) rotate(-24)`}"><path d="M0 0C14-24 50-28 74-6C54 18 18 20 0 0Z"/><path class="ne" d="M6-1C26-6 46-7 62-5"/></g><text${q===k?' class="on"':''} style="--i:${i}" x="${(haut?x+22:x+d*(74*z*.914+12)).toFixed(0)}" y="${(haut?y-34:y-74*z*.407+2).toFixed(0)}" text-anchor="${haut||d>0?'start':'end'}">${n[0].toUpperCase()+n.slice(1)}</text>`}
 // bourgeon au bout de la tige tant que la plante n'est pas finie
 const [bx,by]=pt(fin);if(j<8)h+=`<g class="bo" transform="translate(${bx.toFixed(1)} ${(by+3).toFixed(1)}) rotate(${j%2?-68:-112}) scale(.3)"><path d="M0 0C14-24 50-28 74-6C54 18 18 20 0 0Z"/></g>`;
 const top=j===8?-46:Math.min(150,Math.round(by-34));
 return `<svg class="pla" style="--n:${j+1}" viewBox="0 ${top} 350 ${330-top}" role="img" aria-label="La plante a ${j+1} feuille${j>0?'s':''} sur 9, dont ${ok} ${ok>1?'remplies':'remplie'}"><path class="ti" d="M95 322C120 312 230 312 255 322"/><path class="ti tg" pathLength="1" d="M${P0}"/>${h}</svg>`}
// a l'ouverture de l'epargne seulement : la tige monte puis les feuilles s'ouvrent (rien si l'appareil demande moins d'animations)
let tp;const pousse=()=>{clearTimeout(tp);const b=$('bud');b.classList.toggle('pousse',bu==='epargne');tp=setTimeout(()=>b.classList.remove('pousse'),4000)};
const mens=c=>{const p=c.plusMois?.[key(cur)]??c.plus??0;return `<section class="ec em"><p>Chaque mois</p><p class="fm">${eur(arr(mt(c)+p))}</p>${duo([['Salaire',mt(c),1],[esc(c.nomPlus||'Complément'),p,0]])}</section>`};
const versQ=c=>{const v=c.verse?.[key(cur)];return v?.auto?`<section class="ec">${v.non?`<p>Épargne ${de(cur)}, pas encore versée</p>`:`<p>Versé en ${nM(cur)}</p><p class="fm">${eur(v.m)}</p>`}<button class="rq" data-b="verse">${v.ok?'Modifier':'Répondre'}</button></section>`:''};
// mois dont l'achat n'est pas encore confirme (achat.dernier = dernier mois regle), sinon null
const moisA=q=>{if(!q?.dernier)return null;const m=mois(now,now.getDate()>=q.jour?0:-1);return key(m)>q.dernier?m:null};
// paye pour les actions et prochain achat (categories/epargne.achat = {montant, jour})
const achats=c=>{const a=c.avoir,q=c.achat;if(!a)return '';let d=null;if(q){d=new Date(now.getFullYear(),now.getMonth(),q.jour);if(d<=now)d=new Date(now.getFullYear(),now.getMonth()+1,q.jour)}const du=moisA(q);return `<div class="ed">${a.c?`<section class="ec"><p>Payé pour mes actions</p><b>${eur(a.c)}</b></section>`:''}${du?`<section class="ec"><p>Achat ${de(du)}, bien passé ?</p><button class="rq" data-b="achat">Répondre</button></section>`:d?`<section class="ec"><p>Prochain achat le ${d.toLocaleDateString('fr-FR',{day:'numeric',month:'long'}).replace(' ',' ')}</p><b>${eur(q.montant)}</b></section>`:''}</div>`};
// visible seulement à partir du 25 du mois en cours
// ce qui part en epargne en fin de mois : le reste, moins ce qu'on garde (charges fixes, compte, paiements pas encore partis)
const totE=()=>{const e=C.find(c=>c.id==='epargne');return totalR()??(sal==null?null:arr(sal-(e?mt(e):0)-sorti()+payeC('epargne')+repT()))};
function aEnv(){const t=totE();if(t==null)return null;const l=C.find(c=>c.id==='loyer'),g=arr((l?Math.max(0,resteC(l)):0)+gardeC()),x=C.find(c=>c.id==='epargne')?.res?.[key(cur)]||0,du=arr(Y.filter(y=>inM(y)&&!y.paye&&!['loyer','reserve'].includes(y.cat)&&!cumuls().some(c=>c.id===y.cat)).reduce((a,y)=>a+y.montant,0));return{t,x,v:Math.max(0,arr(t-g-x-du)),g:arr(g+x+du)}}
// du 25 à la fin du mois, puis jusqu'au 5 dans le mois d'avant : la question arrive le 1er
function finM(c){if(totalR()==null||!(key(cur)===key(now)&&now.getDate()>=25||key(cur)===key(mois(now,-1))&&now.getDate()<=5))return '';const f=c.envois?.[key(cur)]?.m;if(f>0)return `<section class="ec"><p>Envoyé en fin de mois</p><p class="fm">${eur(f)}</p></section>`;const q=aEnv();
 return `<section class="ec"><p>À envoyer en fin de mois</p><p class="fm">${eur(q.v)}</p>${duo([['À envoyer',q.v,1],['À garder',q.g,2]])}<button class="rq" data-b="envoi">Répondre</button></section>`}
const reglE=c=>{const f=(i,l,n)=>`<label for="${i}">${l}<input id="${i}" inputmode="decimal" value="${n?String(n).replace('.',','):''}" placeholder="0"></label>`,a=c.avoir;return `<details><summary>Mettre à jour</summary><div class="two">${f('e-e','Espèces (€)',a?.e)}${f('e-n',"Nombre d'actions",a?.n)}${f('e-c','Actions payées (€)',a?.c)}${f('e-a','Valeur des actions (€)',a?avo(c).a:0)}</div>${f('e-p',esc(c.nomPlus||'Complément')+' par mois (€)',c.plus)}${f('e-res','À garder en plus des charges fixes (€)',c.res?.[key(cur)])}</details>`};
const duo=S=>{const x=S.reduce((a,s)=>a+s[1],0)||1;return `<div class="bar">${S.filter(s=>s[1]>0).map(([,v,k])=>`<i class="k${k}" style="width:${v/x*100}%"></i>`).join('')}</div><div class="key">${S.filter(s=>s[1]>0).map(([l,v,k])=>`<span><i class="k${k}"></i>${l} <b>${eur(v)}</b></span>`).join('')}</div>`};
function jours(l){const d={};for(const y of l)if(y.date?.slice(0,7)===key(cur))d[+y.date.slice(8)]=arr((d[+y.date.slice(8)]||0)+y.montant);if(Object.keys(d).length<3)return '';const n=new Date(cur.getFullYear(),cur.getMonth()+1,0).getDate(),x=Math.max(...Object.values(d)),t=+Object.keys(d).find(k=>d[k]===x);
 return `<h2>Jour par jour</h2><p class="jc" id="jc" aria-live="polite">${t} ${nM(cur)} <b>${eur(x)}</b></p><div class="js" id="js">${Array.from({length:n},(_,i)=>i+1).map(i=>`<button data-j="${i}" data-v="${d[i]||0}" class="${i===t?'on':''}" ${d[i]?'':'disabled'} aria-label="${i} ${nM(cur)}, ${eur(d[i]||0)}"><i style="height:${d[i]?Math.max(4,d[i]/x*100):0}%"></i></button>`).join('')}</div><p class="ja"><span>1</span><span>${Math.round(n/2)}</span><span>${n}</span></p>`}
function lieux(l){const d={};for(const y of l){const k=court(y.nom);d[k]=arr((d[k]||0)+y.montant)}let q=Object.entries(d).sort((a,b)=>b[1]-a[1]);if(q.length<2)return '';if(q.length>6)q=[...q.slice(0,5),['Le reste',arr(q.slice(5).reduce((a,k)=>a+k[1],0))]];const x=Math.max(...q.map(k=>k[1]));
 return `<h2>Où c'est parti</h2><div class="lx">${q.map(([k,v])=>`<p><span>${esc(k)}</span><b>${eur(v)}</b><i style="width:${v/x*100}%"></i></p>`).join('')}</div>`}
// fermer une carte : le mot sur ordi, une flèche ronde sur téléphone (le nom « Fermer » reste lu par les lecteurs d'écran)
const FERME=a=>`<button class="clo" ${a}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span>Fermer</span></button>`;
// soin et nettoyage : meme vue que les autres poches, avec les produits du mois (memes donnees que Mes produits)
const lineP=p=>{const t=stat(p),ok=t.s==='achete'||t.s==='remplace',n=t.s==='remplace'?t.nom:[p.marque,p.nom].filter(Boolean).join(' ');return `<button class="pp" data-s="${esc(p.id)}" aria-haspopup="dialog"><span>${pic(p)?`<img src="${pic(p)}" alt="">`:''}</span><span><strong>${esc(n)}</strong><small>${[t.s==='introuvable'?'Pas trouvé':t.s==='reporte'?enM():t.s==='stock'?"Il en reste":'',(t.s==='remplace'?t.magasin:p.magasin)||''].filter(Boolean).map(esc).join(', ')}</small></span><b>${ok&&t.s==='remplace'&&t.prix==null?'':eur(ok?t.prix??cost(p):cost(p))}</b></button>`};
function dessSoin(c){if(!P)return;const R=resteC(c),tri=(a,b)=>a.ordre-b.ordre,np=P.filter(p=>['acheter','introuvable'].includes(stat(p).s)).sort(tri),ac=P.filter(p=>['achete','remplace'].includes(stat(p).s)).sort(tri),du=arr(np.reduce((a,p)=>a+cost(p),0)),y=$('bud').scrollTop,o=[...$('bud').querySelectorAll('details')].filter(d=>d.open).map(d=>d.dataset.k),nd=key(cur)>key(now)?P.filter(p=>libre(p,cur)&&!T[key(cur)+'_'+p.id]).sort(tri):[],tv=$('bud').contains(TT),col=COL[0];
 $('bud').innerHTML=`<div class="bh" style="--c:${col}"><div class="w"><div class="tt"><b>${esc(c.nom)}</b><span class="dr"><button class="ro" data-b="aj" aria-label="Ajuster les montants"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h9M19 8h1M4 16h1M11 16h9"/><circle cx="16" cy="8" r="2.6"/><circle cx="8" cy="16" r="2.6"/></svg></button>${FERME('data-b="fermer"')}</span></div><p class="lab" style="color:var(--ink);margin:0">${maj(cur.toLocaleDateString('fr-FR',{month:'long',year:'numeric'}))}</p><h1>${eur(R)}</h1><div class="bar"><i style="background:${col};width:${Math.max(0,Math.min(R/(budget||1),1))*100}%"></i></div><div class="key"><span><i style="background:${col}"></i>Reste</span><span>sur <b>${eur(budget)}</b></span>${du?`<span>À acheter <b>${eur(du)}</b></span>${R>=du?`<span>Restera <b>${eur(arr(R-du))}</b></span>`:''}`:''}</div></div></div><div class="w" id="bl">${nd.length?`<button class="tri" data-b="tri"><span class="tl3">${nd.filter(pic).slice(0,3).map(p=>`<img src="${pic(p)}" alt="">`).join('')}</span><span>${nd.length} produit${nd.length>1?'s':''} à décider</span></button>`:''}${np.length?`<h2>À acheter</h2>${np.map(lineP).join('')}`:'<h2>Rien à acheter pour le moment</h2>'}${ac.length?`<details data-k="a" ${o.includes('a')?'open':''}><summary>Déjà achetés<b>${ac.length}</b></summary>${ac.map(lineP).join('')}</details>`:''}</div>`;if(tv)$('bud').append(TT);$('bud').scrollTop=y}
function dessBud(){if(!bu||/^e-/.test(document.activeElement?.id||''))return;if(bu==='soin'){const c=C.find(c=>c.id===bu);return c?dessSoin(c):$('bud').close()}const c=C.find(c=>c.id===bu);if(!c)return $('bud').close();const m=arr(mt(c)+repC(c)),ep=c.id==='epargne',fu=key(cur)>key(now),R=ep?m:resteC(c),r0=c.reserve?.[key(cur)]||0,rs=r0?arr(r0-payeC('reserve')):0,l=Y.filter(y=>duB(y,c.id)),L=l.flatMap(pour).sort((a,b)=>a.paye-b.paye||(a.date||'9').localeCompare(b.date||'9')),du=arr(L.filter(y=>!y.paye).reduce((a,y)=>a+y.montant,0)),s=$('bud').scrollTop;
 const pp=L.filter(y=>y.paye),np=L.filter(y=>!y.paye),col=COL[C.indexOf(c)%COL.length],op=[...$('bud').querySelectorAll('details')].map(d=>d.open);
 $('bud').innerHTML=`<div class="bh${ep?" bep":""}" style="--c:${col}"><div class="w"><div class="tt"><b>${esc(c.nom)}</b>${FERME('data-b="fermer"')}</div>${ep&&c.avoir?'':`<h1>${eur(ep?R:arr(R+rs))}</h1>`}${ep?'':`<div class="bar"><i style="background:${col};width:${Math.max(0,Math.min((R+rs)/(m+r0||1),1))*100}%"></i></div><div class="key"><span><i style="background:${col}"></i>Reste</span>${r0?`<span>Versé <b>${eur(m)}</b></span><span>Réserve loyer <b>${eur(rs)}</b></span>`:`<span>sur <b>${eur(m)}</b></span>`}${du?`<span>À payer <b>${eur(du)}</b></span>`:''}</div>${finC(c)?`<p>${finC(c)}</p>`:''}`}</div></div><div class="w" id="bl">${ep?`<div class="eg">${c.avoir?`<section class="ec ep1"><div class="ch1"><div class="pt"><div><p class="lab">${fu?'Prévu fin '+cur.toLocaleDateString('fr-FR',{month:'long',year:'numeric'}):"J'ai de côté"}</p><h1>${eur(arr(avo(c).e+avo(c).a+(fu?verseA(c):0)))}</h1></div>${key(cur)<key(plM()[8])?`<p>Prévu en ${plM()[8].toLocaleDateString('fr-FR',{month:'long'})}<b>${eur(arr(avo(c).e+avo(c).a+verseA(c,key(plM()[8]))))}</b></p>`:''}</div><div class="es"><p><i class="k1"></i>Espèces<b>${eur(avo(c).e)}</b></p><p><i class="k2"></i>Actions<b>${eur(avo(c).a)}</b></p>${fu?`<p><i class="k3"></i>À verser<b>${eur(verseA(c))}</b></p>`:''}</div></div>${plante()}</section>`:''}<div class="er">${mens(c)+versQ(c)+finM(c)+achats(c)}</div>${courbe(c)}</div>${reglE(c)}`:''}${np.length?`<h2>À payer</h2>${np.map(line).join('')}`:''}${jours(pp)}${lieux(pp,col)}<div class="act"><button class="main" data-b="plus">Ajouter</button><button data-b="mod">Modifier</button></div>${c.id==='cadeaux'?'<button class="add" data-b="anniv">Anniversaires et idées</button>':''}${pp.length?`<details><summary>Toutes les dépenses<b>${pp.length}</b></summary>${pp.sort((a,b)=>(b.date||'').localeCompare(a.date||'')).map(line).join('')}</details>`:''}${c.detail?`<details><summary>Notes</summary><p class="nt">${esc(c.detail)}</p></details>`:''}</div>`;$('bud').querySelectorAll('details').forEach((d,i)=>d.open=op.length?!!op[i]:'o' in d.dataset);$('bud').scrollTop=s}
// reste d'une catégorie = dernier reste noté, moins ce qui est payé depuis
const arr=n=>Math.round(n*100)/100;
const payeC=i=>arr((Y||[]).filter(y=>y.cat===i&&y.paye&&y.mois===key(cur)).reduce((a,y)=>a+y.montant,0));
const resteC=c=>{if(c.id==='soin'){const f=C.find(c=>c.id==='epargne')?.envois?.[key(cur)];return f?.s!=null?arr(f.s-(soinDep()-f.b)):arr(budget-soinDep())}const x=restes[key(cur)]?.[c.id],u=payeC(c.id);return arr(x?x.n-(u-x.base):mt(c)+repC(c)-u)};
// poche qui garde son reste d'un mois à l'autre (« cumul » = premier mois) : ce qui vient des mois d'avant. Pour un mois futur, moins ce qui est prévu d'ici là
function repC(c){const k=key(cur);if(!c.cumul||k<=c.cumul)return 0;const l=Y.filter(y=>y.cat===c.id),som=f=>l.filter(f).reduce((a,y)=>a+y.montant,0);let a=0;
 for(let m=new Date(c.cumul+'-01T12:00');key(m)<k;m=mois(m,1)){const q=key(m),u=som(y=>y.paye&&y.mois===q),x=restes[q]?.[c.id];a=Math.max(0,x?x.n-(u-x.base):a+(c.mois?.[q]??c.montant)-u)}
 return arr(Math.max(0,k>key(now)?a-som(y=>!y.paye&&y.mois<k):a))}
// « 40 € par mois jusqu'en juillet », tiré des montants prévus ; s'arrête tout seul après le dernier mois
function finC(c){const l=Object.entries(c.mois||{}).filter(([k,v])=>v>0&&k>=c.cumul).sort(),k=key(cur);if(!c.cumul||c.montant||!l.length)return '';const[f]=l.at(-1),m=new Date(f+'-15T12:00'),n=nM(m)+(f.slice(0,4)===k.slice(0,4)?'':' '+f.slice(0,4));
 if(k>f)return `Les versements se sont arrêtés en ${n}. Ce qui reste est gardé pour les prochains cadeaux.`;const v=c.mois[k]??l[0][1];return k===f?`Dernier versement ce mois-ci : ${eur(v)}.`:`${eur(v)} par mois jusqu'en ${n}.`}
const cumuls=()=>C.filter(c=>c.cumul),repT=()=>cumuls().reduce((a,c)=>a+repC(c),0),gardeC=()=>cumuls().reduce((a,c)=>a+Math.max(0,resteC(c)),0);
const sorti=()=>arr((Y||[]).filter(y=>y.paye&&y.mois===key(cur)).reduce((a,y)=>a+y.montant,0)+(P?soinDep():0));
const totalR=()=>{const n=solde[key(cur)],b=sbase[key(cur)];return n==null?null:arr(b==null||!P||!Y?n:n-(sorti()-b))};
const noteR=(i,n)=>{const m=key(cur),d={...(restes[m]||{})};if(n==null)delete d[i];else d[i]={n,base:payeC(i)};restes={...restes,[m]:d};return db.doc('reglages/restes').set({mois:restes})};
const IC={loyer:'M4 11l8-7 8 7v9H4zM10 20v-6h4v6',courses:'M3 9h18l-2 11H5zM8 9l3-5M16 9l-3-5',soin:'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z',imprevus:'M3 12a9 9 0 0 1 18 0zM12 12v6a2 2 0 0 0 4 0M12 3V2',plaisir:'M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z',transport:'M6 4h12v12H6zM6 11h12M9 20l-2 2M15 20l2 2M9 16v0M15 16v0M8 20h8',abos:'M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5',ci:'M21 3L10 14M21 3l-7 18-4-7-7-4z',epargne:'M4 20V13M10 20V9M16 20V12M21 5l-6 4-5-4-6 4'};
const NFC='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9a5 5 0 0 1 0 6M10 6.5a9 9 0 0 1 0 11M14 4a13 13 0 0 1 0 16"/></svg>';
const ico=i=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[i]||'M12 4l8 8-8 8-8-8z'}"/></svg>`;
const court=n=>n.split(/ \(| : |, /)[0].replace(/ du \d+$/,'').replace(/^Paiement oublié/,'Oublié');
const TEINTE={imprevus:'#8f1d24',plaisir:'#a9aba6',courses:'#a970f5',soin:'#1f2bff',loyer:'#7f93ad',transport:'#3a3a3a',abos:'#c98f88',ci:'#eda93b',cadeaux:'#d8c48f'};
function r2(){
 if(document.activeElement!==$('salaire'))$('salaire').value=sal==null?'':sal.toFixed(2).replace('.',',');
 if(!C||!Y)return;
 const tot=C.reduce((a,c)=>a+mt(c),0),Z=C.filter(c=>!c.cumul||mt(c)||resteC(c)).sort((a,b)=>mt(b)-mt(a)),co=c=>COL[C.indexOf(c)%COL.length];
 const ok=sal!=null,epg=C.find(c=>c.id==='epargne'),rv=ok?arr(sal-(epg?mt(epg):0)-sorti()+payeC('epargne')+repT()):null;$('elab').textContent=ok?'Il me reste':'Réparti ce mois-ci';
 $('etot').textContent=eur(ok?rv:tot);$('esub').textContent=ok?`${eur(tot)} répartis sur ${eur(sal)} de salaire`:'Ajoute ton salaire pour voir ce qui reste.';
 const so=totalR();if(so!=null){$('elab').textContent='Il me reste';$('etot').textContent=eur(so);$('esub').textContent=ok?`Salaire du mois : ${eur(sal)}`:''}const vieux=key(cur)<key(now)&&so==null,bb=bil(key(cur));if(vieux){$('elab').textContent=bb?'Dépensé en '+nM(cur):maj(nM(cur))+' est passé';$('etot').textContent=bb?eur(somme(bb)):'–';$('esub').textContent=bb?'':'Je n\'ai pas de chiffres pour ce mois.'}if(document.activeElement!==$('solde'))$('solde').value=so==null?'':so.toFixed(2).replace('.',',');
 const fut=key(cur)>key(now),lo=C.find(c=>c.id==='loyer'),ea=C.find(c=>c.id==='epargne');
 if(ok&&!vieux)$('esub').textContent='';
 {const sr=so??rv,g=sr!=null&&!vieux?arr(Math.max(0,(lo?Math.max(0,resteC(lo)):0)+gardeC()+(ea?.res?.[key(cur)]||0))):0,rp=payeC('reserve'),cc=sr==null?0:arr((so!=null?so-Math.max(0,(lo?.reserve?.[key(cur)]||0)-rp):rv+rp)-C.filter(c=>c.id!=='epargne').reduce((a,c)=>a+resteC(c),0));$('ekey').textContent=g?`${eur(g)} réservés`:'';
 // une couleur par carte, longueur = ce qu'il reste dedans
 const S=vieux?[]:Z.filter(c=>c.id!=='epargne').map(c=>[resteC(c),TEINTE[c.id]||'#a3c09e']).concat([[cc,'#5e8a6a']]).filter(x=>x[0]>0),t=S.reduce((a,x)=>a+x[0],0),L=2*Math.PI*98,e=S.length>1?3:0;let o=0;
 $('ebar').innerHTML='<circle cx="114" cy="114" r="98" stroke="#e1e9dc"/>'+S.map(([v,k])=>{const n=v/t*L,q=o;o+=n;return n>e+.5?`<circle cx="114" cy="114" r="98" stroke="${k}" stroke-dasharray="${n-e} ${L-n+e}" stroke-dashoffset="${-q}"/>`:''}).join('')}
 const V=vieux?[]:Y.flatMap(pour).filter(y=>!y.paye&&(y.date||y.mois)).sort((a,b)=>(a.date||'9').localeCompare(b.date||'9'));
 // sans jour connu : on affiche seulement le mois, apres les autres
 const moisY=y=>new Date(y.mois+'-15T12:00').toLocaleDateString('fr-FR',{month:'long'});
 $('av').innerHTML=V.length?`<h2>À venir<em>${eur(V.reduce((a,y)=>a+y.montant,0))}</em></h2><div class="avs">${V.map(y=>`<button data-c="${esc(y.cat==='reserve'?'loyer':y.cat)}" class="${(y.date?y.date<day(new Date()):y.mois<key(now))?'late':''} ${y.date?'':'sd'}" aria-label="${esc(y.nom)}, ${eur(y.montant)}, ${y.date?'le '+jm(y.date):y.mois===key(now)?'ce mois-ci':'en '+moisY(y)}"><i class="mc c-${y.cat==='reserve'?'loyer':/^[a-z]+$/.test(y.cat)?y.cat:'x'}"></i><span>${y.date?`<b>${+y.date.slice(8)}</b>${new Date(y.date+'T12:00').toLocaleDateString('fr-FR',{month:'short'})}`:y.mois===key(now)?'Ce <b>mois-ci</b>':`En <b>${moisY(y)}</b>`}</span><strong>${eur(y.montant)}</strong><small>${esc(court(y.nom))}</small></button>`).join('')}</div>`:'';
 $('cats').innerHTML=Z.filter(c=>c.id!=='epargne').concat(ea||[]).map(c=>{const m=arr(mt(c)+repC(c)),R=resteC(c),ep=c.id==='epargne',voir=!ep&&(vieux?!!restes[key(cur)]:!fut||R!==m),A=ep&&key(cur)===key(now)&&avo(c),n=A?arr(A.e+A.a):voir?R:m,p=ep||!voir?100:Math.max(0,Math.min(R/(m||1),1))*100;
 return `<button class="tl c-${/^[a-z]+$/.test(c.id)?c.id:'x'}" data-c="${esc(c.id)}" aria-label="${esc(c.nom)}, ${eur(n)}${voir?' restants sur '+eur(m):''}"><span class="nm">${esc(c.nom)}</span>${NFC}<i class="pu"></i><span class="mt ${n<0?'neg':''}">${eur(n)}</span>${ep?'':`<span class="lv"><i style="width:${p}%"></i></span>`}</button>`}).join('');
 // compte courant : ce qui n'est dans aucune poche (hors epargne)
 {const rl=lo?.reserve?.[key(cur)]||0,rp=payeC('reserve'),rs=Math.max(0,rl-rp),pk=C.filter(c=>c.id!=='epargne').reduce((a,c)=>a+resteC(c),0),v=arr(so!=null?so-rs-pk:(rv??0)+rp-pk);
 $('co').hidden=vieux||!P||so==null&&!ok;$('co').classList.toggle('mq',v<0);$('co').innerHTML=`<p>${v<0?'Il manque':'Compte courant'}</p><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9a5 5 0 0 1 0 6M10 6.5a9 9 0 0 1 0 11M14 4a13 13 0 0 1 0 16"/></svg><i></i><b>${eur(Math.abs(v))}</b><small>${v<0?'Avec ton salaire actuel':ea?.res?.[key(cur)]?'À garder sur le compte':'Épargné en fin de mois'}</small>`}
 $('da-r').innerHTML=$('da').contains(document.activeElement)&&document.activeElement.dataset.rr?$('da-r').innerHTML:Z.filter(c=>!['soin','epargne'].includes(c.id)).map(c=>`<label>${esc(c.nom)}<input inputmode="decimal" data-rr="${esc(c.id)}" value="${resteC(c).toFixed(2).replace('.',',')}"></label>`).join('');
 dessBud();
}
// cartes cadeau : a part du budget, une carte touchee = une carte utilisee
let K=[],kd=null;const kn=k=>k.total-k.util,kE=n=>n.toLocaleString('fr-FR',{style:'currency',currency:'EUR',minimumFractionDigits:Number.isInteger(n)?0:2});
const NOE='<svg viewBox="0 0 40 26" aria-hidden="true"><path d="M20 13C13 1 3 0 2 6s2 13 18 7C36 19 39 12 38 6S27 1 20 13z"/><circle cx="20" cy="13" r="4"/></svg>';
const kSave=l=>save(()=>db.doc('reglages/cartes').set({l}));
function dessK(){const v=K.reduce((a,k)=>a+kn(k)*k.valeur,0),n=K.reduce((a,k)=>a+kn(k),0),t=K.reduce((a,k)=>a+k.total,0);
 $('gkw').innerHTML=`<button class="gk" id="gkb" aria-label="Mes cartes cadeau, ${kE(v)}, ${n} sur ${t}"><small>Cartes cadeau</small>${NOE}<b>${t?kE(v):'Ajouter'}</b></button>`;
 if(!$('car').open||$('car').contains(document.activeElement)&&document.activeElement.tagName==='INPUT')return;
 const tv=$('car').contains(TT),y=$('car').scrollTop,o=$('car').querySelector('details')?.open;
 $('car').innerHTML=`<div class="bh"><div class="w"><div class="tt"><b>Mes cartes cadeau</b>${FERME('data-kf')}</div><h1>${kE(v)}</h1><div class="bar"><i style="width:${t?n/t*100:0}%"></i></div><p>${n} carte${n>1?'s':''} à utiliser, ${t-n} déjà utilisée${t-n>1?'s':''}</p></div></div><div class="w">${K.map((k,i)=>`<h2 class="ch"><span>${esc(k.nom)}</span><b>${kE(kn(k)*k.valeur)}</b></h2><p class="info">Touche une carte quand tu l'as utilisée.</p><div class="cg">${Array.from({length:k.total},(_,j)=>j<kn(k)?`<button class="cc" data-k="${i}" aria-label="Carte de ${kE(k.valeur)}, à utiliser">${NOE}<span class="v">${kE(k.valeur)}</span></button>`:`<button class="cc us" data-k="${i}" data-r aria-label="Carte utilisée, remettre"><span class="v">Utilisée</span></button>`).join('')}</div>${kn(k)?'':`<button class="del" data-kd="${i}">${kd===i?'Oui, retirer':'Retirer ces cartes'}</button>`}`).join('')}<details style="margin-top:22px" ${o||!K.length?'open':''}><summary>Ajouter des cartes</summary><form id="fk"><label for="k-nom">Magasin<input id="k-nom" required></label><div class="two"><label for="k-val">Valeur d'une carte (€)<input id="k-val" inputmode="decimal" required></label><label for="k-nb">Nombre de cartes<input id="k-nb" inputmode="numeric" required></label></div><button class="main" style="width:100%;margin-bottom:16px">Ajouter</button></form></details></div>`;if(tv)$('car').append(TT);$('car').scrollTop=y}
const kMv=async(i,d)=>{const k=K[i],u=k.util+d;if(u<0||u>k.total)return;const l=K.map((x,j)=>j===i?{...x,util:u}:x);if(await kSave(l)&&d>0)toast(`${kE(k.valeur)} utilisés, il te reste ${kE((k.total-u)*k.valeur)}`,'Annuler',()=>kMv(i,-1))};
$('gkw').onclick=()=>{$('car').showModal();dessK();$('car').scrollTop=0};$('car').onclose=()=>{kd=null;$('car').innerHTML=''};
$('car').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('kf'in b.dataset)return $('car').close();if(b.dataset.k)return kMv(+b.dataset.k,'r'in b.dataset?-1:1);if(b.dataset.kd){const i=+b.dataset.kd;if(kd!==i){kd=i;return dessK()}kd=null;kSave(K.filter((_,j)=>j!==i))}};
$('car').onsubmit=async e=>{e.preventDefault();const v=num($('k-val').value),n=Math.round(num($('k-nb').value)||0);if(!v)return toast('Écris une valeur, par exemple 10');if(n<1||n>60)return toast('Écris un nombre de cartes, entre 1 et 60');document.activeElement?.blur();if(await kSave([...K,{nom:$('k-nom').value.trim(),valeur:v,total:n,util:0}])){const d=$('car').querySelector('details');if(d)d.open=false;$('fk')?.reset();dessK()}};
// bilan : chiffres Revolut du mois, sinon ce que la page connaît
const de=m=>(/^[aeiouo]/.test(nM(m))?"d'":'de ')+nM(m);
const POS=[['courses','Courses'],['restos','Restos et Uber Eats'],['vetements','Vêtements'],['soin','Soin et ménage'],['autres','Loyer, abonnements, reste']];
// le mois est toujours nomme : « En février » plutot que « Mois prochain »
const enM=()=>'En '+nM(mois(cur,1));
const somme=b=>POS.reduce((a,[k])=>a+(b[k]||0),0),maj=s=>s[0].toUpperCase()+s.slice(1),nM=m=>m.toLocaleDateString('fr-FR',{month:'long'});
// Bilan d'un mois = totaux recopiés de Revolut (B, à la date « au ») + ce qui a été noté depuis. Sans totaux : seulement ce qui est noté
function bil(k){const b=B[k],ap=b?.au,r={courses:0,restos:0,vetements:0,soin:0,autres:0},apres=(d,i)=>!b||!!ap&&!!d&&(d>ap||d===ap&&!!b.vus&&!b.vus.includes(i));let nb=0;
 const met=(c,x)=>{r[c]+=x;nb++};
 for(const y of Y||[])if(y.paye&&y.mois===k&&y.cat!=='epargne'&&apres(y.le||y.date,y.id))met({courses:'courses',plaisir:'restos'}[y.cat]||'autres',y.montant);
 if(!b&&hors[k])met('soin',hors[k]);
 for(const[i,t]of Object.entries(T))if(t.mois===k&&(t.s==='achete'||t.s==='remplace')&&(b||!t.deja)&&apres(t.date,i)){const p=(P||[]).find(p=>p.id===t.pid);met('soin',t.prix??(t.s==='achete'&&p?cost(p):0))}
 const e=C?.find(c=>c.id==='epargne'),v=e?.verse?.[k]?.m,w=e?.envois?.[k]?.m;
 if(!b&&!nb&&k!==key(now))return null;const plus=arr(somme(r));for(const[q]of POS)r[q]=arr(r[q]+(b?.[q]||0));
 return{...r,epargne:b?b.epargne:v==null&&w==null?null:arr((v||0)+(w||0)),au:ap,plus}}
const bilan=()=>bil(key(cur))||{};
function carteB(){$('gob').hidden=key(cur)>key(now);const n=somme(bilan()),av=bil(key(mois(cur,-1))),o=av?somme(av):0,x=Math.max(n,o,1);$('gbt').textContent='Dépensé par mois';const M=[-2,-1,0].map(k=>mois(cur,k)).map(m=>[m,key(m)===key(cur)?n:somme(bil(key(m))||{})]).filter(q=>q[1]>0),mx=Math.max(...M.map(q=>q[1]),1);$('gb').innerHTML=M.map(([m,v])=>`<span class="${key(m)===key(cur)?'on':''}"><b>${Math.round(v).toLocaleString('fr-FR')} €</b><i style="height:${v/mx*110}px"></i>${m.toLocaleDateString('fr-FR',{month:'short'})}</span>`).join('')}
function ouvreB(){const b=bilan(),pm=mois(cur,-1),a=bil(key(pm)),n=somme(b),o=a?somme(a):0,x=Math.max(...POS.flatMap(([k])=>[b[k]||0,a?.[k]||0]),1),rp=(P||[]).filter(p=>T[key(cur)+'_'+p.id]?.s==='reporte'),rt=rp.reduce((s,p)=>s+cost(p),0);
 const titre=!n?`Rien de noté en ${nM(cur)}`:!a?`${eur(n)} dépensés en ${nM(cur)}`:n<=o?`${eur(o-n)} de moins qu'en ${nM(pm)}`:`${eur(n-o)} de plus qu'en ${nM(pm)}`;
 $('bil').innerHTML=`<div class="bh"><div class="w"><div class="tt"><b>Bilan ${de(cur)}</b><button data-b="fermer">Fermer</button></div><h2>${titre}</h2>${key(cur)===key(now)?`<p>Au ${jm(day(now))}</p>`:''}</div></div><div class="w"><div class="b3"><div><b>${eur(n)}</b><span>dépensés</span></div><div><b>${b.epargne!=null?eur(b.epargne):'?'}</b><span>mis de côté</span></div>${rp.length?`<div><b>${eur(rt)}</b><span>reportés, ${rp.length} produit${rp.length>1?'s':''}</span></div>`:''}</div>`+
 POS.map(([k,l],i)=>{const v=b[k]||0,w=a?.[k]||0,d=v-w;return `<div class="bl"><p><span>${l}</span>${a?`<em class="${d<=0?'dn':'up'}">${Math.abs(d)<.005?'pareil':(d<0?'− ':'+ ')+eur(Math.abs(d))}</em>`:''}</p><div><span>${maj(nM(cur))}</span><i class="n" style="width:${v/x*52}%;animation-delay:${i*90}ms"></i><b>${eur(v)}</b></div>${a?`<div><span>${maj(nM(pm))}</span><i class="o" style="width:${w/x*52}%;animation-delay:${i*90+60}ms"></i><b>${eur(w)}</b></div>`:''}</div>`}).join('')+
 (rp.length?`<h2 style="margin-top:30px">Reportés au mois suivant</h2><div class="bp">${rp.filter(pic).map(p=>`<img src="${pic(p)}" alt="${esc(p.nom)}">`).join('')}</div>`:'')+`<div class="act" style="margin-top:26px"><button data-b="edit">${B[key(cur)]?'Modifier les chiffres':'Compléter les chiffres'}</button></div></div>`;if(!$('bil').open)$('bil').showModal();$('bil').scrollTop=0}
function render(){
 r2();carteB();carteN();if(P)dessMag();
 $('mois').textContent=cur.toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
 if(document.activeElement!==$('budget'))$('budget').value=budget.toFixed(2).replace('.',',');
 if(!P)return;
 let dep=hm(),aa=0,nt=0,sans=0;
 for(const p of P){const t=stat(p);if(t.deja&&(t.s==='achete'||t.s==='remplace'))continue;if(t.s==='achete')dep+=t.prix??cost(p);if(t.s==='remplace'){if(t.prix==null)sans++;else dep+=t.prix}if(t.s==='acheter')aa+=cost(p);if(t.s==='introuvable')nt+=cost(p)}
 const li=budget-dep-aa-nt,b=Math.max(budget,dep+aa+nt)||1;
 if(document.activeElement!==$('reel'))$('reel').value=(budget-dep).toFixed(2).replace('.',',');
 if(hm())sans=0;
 const li2=aa+nt;
 $('sub').textContent=li2?(li<0?`${eur(-li)} de trop`:''):'';if(sans)$('sub').textContent+=' Un remplacement est sans prix.';
 const G={prendre:['À prendre',s=>s==='acheter'||s==='introuvable'],achete:['Achetés',s=>s==='achete'||s==='remplace'],stock:["J'en ai encore",s=>s==='stock'||s==='reporte'],tous:['Tous',()=>true]};
 $('chips').innerHTML=Object.entries(G).map(([k,[l,f]])=>`<button data-f="${k}" aria-pressed="${k===flt}">${l} ${P.filter(p=>f(stat(p).s)).length}</button>`).join('');
 const L=P.filter(p=>G[flt][1](stat(p).s)).sort((a,b)=>bas(b)-bas(a)||a.ordre-b.ordre);
 const card=p=>{const t=stat(p),src=pic(p);
 return `<article class="c"><div class="pw"><button class="ph" data-e="${esc(p.id)}" aria-label="Modifier ${esc(p.nom)}">${src?`<img src="${src}" alt="">`:'Ajouter une photo'}${bas(p)&&['acheter','introuvable','reporte'].includes(t.s)?'<em>Bientôt fini</em>':''}</button>${p.alts?.length?`<button class="sw" data-w="${esc(p.id)}" aria-label="Prendre plutôt ${esc(p.alts[0].marque)} ${esc(p.alts[0].nom)}">${pic(p.alts[0])?`<img src="${pic(p.alts[0])}" alt="">`:''}<svg viewBox="0 0 24 24" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h15l-4-4M20 16H5l4 4"/></svg></button>`:''}</div>
<h3>${esc(p.marque)} ${esc(p.nom)}</h3><p class="d"><b>${eur(cost(p))}</b>${p.magasin?' '+esc(p.magasin):''}${t.s==='remplace'?`<br>Remplacé par ${esc(t.nom)}`:t.s==='introuvable'?'<br>Pas trouvé':''}</p>
<div class="sg" role="group" aria-label="${esc(p.nom)}">${ETS.map(([k,l,d])=>`<button class="g-${k}" data-s="${esc(p.id)}" data-k="${k}" title="${l}" aria-label="${l}" aria-pressed="${ici(t.s)===k}">${icE(d)}</button>`).join('')}</div></article>`};
 const act=p=>/^action$/i.test((p.magasin||'').trim());
 $('grid').innerHTML=[['Soin et hygiène',L.filter(p=>!act(p))],['Action',L.filter(act)]].filter(([,l])=>l.length).map(([n,l])=>`<section class="sec"><h2>${n}<b>${l.length?eur(l.reduce((a,p)=>a+cost(p),0)):''}</b></h2><div class="gr">${l.map(card).join('')}</div></section>`).join('')||`<p class="e">${flt==='prendre'?'Rien à acheter pour le moment.':'Aucun produit ici.'}</p>`;
}
const track=(p,d)=>save(()=>db.doc('suivi/'+key(cur)+'_'+p.id).set({pid:p.id,mois:key(cur),...d}));
const get=i=>P.find(p=>p.id===i);
const dateFor=()=>key(cur)===key(now)?day(new Date()):key(cur)+'-01';
function openRep(p){rep=p;const t=stat(p);$('r-nom').value=t.nom||'';$('r-magasin').value=t.magasin||'';$('r-prix').value=t.prix!=null&&t.s==='remplace'?String(t.prix).replace('.',','):'';$('dr').showModal()}
function openP(p){edit=p;$('fp').reset();$('dpt').textContent=p?'Modifier le produit':'Nouveau produit';$('p-del').hidden=!p;$('p-del').textContent='Supprimer';
 if(p)for(const k of['nom','marque','taille','prix','qte','magasin','duree','lien'])$('p-'+k).value=typeof p[k]==='number'?String(p[k]).replace('.',','):p[k]??'';$('p-bas').checked=!!p?.bas;$('p-alt').innerHTML='<option value="">Aucun autre produit</option>'+P.filter(q=>q.id!==p?.id).map(q=>`<option value="${esc(q.id)}">${esc(q.marque)} ${esc(q.nom)}</option>`).join('');$('p-alts').innerHTML=(p?.alts||[]).map((a,i)=>`<div class="alt"><span>${esc(a.marque)} ${esc(a.nom)}</span><button type="button" data-sep="${i}">Séparer</button></div>`).join('');$('p-info').innerHTML=p?[p.duree?eur(cost(p)/p.duree)+' par mois':'',p.verif?'Prix vu le '+esc(p.verif.split('-').reverse().join('/')):'',/^https:\/\//.test(p.lien||'')?`<a href="${esc(p.lien)}" target="_blank" rel="noopener">Voir en ligne</a>`:''].filter(Boolean).join('<br>'):'';$('dp').showModal()}
// tri du mois : une carte par produit, droite = à acheter, gauche = j'en ai encore
let tri=null;
const nomM=m=>m.toLocaleDateString('fr-FR',{month:'long'}),mois=(d,n)=>new Date(d.getFullYear(),d.getMonth()+n,1);
const cibleM=()=>key(cur)>key(now)?cur:key(cur)<key(now)?null:now.getDate()>=20?mois(now,1):mois(now,0);
const libre=(p,m)=>!['achete','remplace'].includes(T[key(m)+'_'+p.id]?.s);
function ouvreTri(){const m=cibleM(),av=mois(m,-1),l=P.filter(p=>libre(p,m)),n=l.filter(p=>!T[key(m)+'_'+p.id]);
 const reste=p=>['stock','achete','remplace'].includes(statAt(p,av).s)||statAt(p,m).s==='stock';
 tri={m,i:0,c:{},q:(n.length?n:l).sort((a,b)=>reste(a)-reste(b)||a.ordre-b.ordre).map(p=>({p,b:reste(p)}))};if(tri.q.length){dessine();$('tri').showModal()}}
const totTri=()=>tri.q.reduce((a,{p})=>a+(tri.c[p.id]==='acheter'?cost(p):0),0);
const kart=({p},n)=>`<article class="k" style="transform:translateY(${n*13}px) scale(${1-n*.05});z-index:${9-n};opacity:${n>2?0:1}"><div>${pic(p)?`<img src="${pic(p)}" alt="" draggable="false">`:'Pas de photo'}</div><h2>${esc(p.marque)} ${esc(p.nom)}</h2><p><b>${eur(cost(p))}</b>${p.magasin?' '+esc(p.magasin):''}</p><em class="r">À acheter</em><em class="l">J'en ai</em></article>`;
function dessine(){const{q,i,m}=tri;if(i>=q.length)return finTri();const t=totTri();
 if(!$('tri').querySelector('.dk'))$('tri').innerHTML='<div class="tt"><button data-t="retour">Retour</button><b id="tn"></b><button data-t="fermer">Fermer</button></div><div class="tp"><p><span>Panier du mois</span><b id="tm"></b></p><div class="bar"><i id="tbar"></i></div></div><h2 id="tq" style="text-align:center;margin:20px 0 0" aria-live="polite"></h2><div class="dk" id="dk"></div><div class="tb"><button class="a" data-t="stock">J\'en ai encore</button><button class="b" data-t="acheter">À acheter</button></div>';
 $('tn').textContent=`${i+1} sur ${q.length}`;$('tm').textContent=`${eur(t)} sur ${eur(budget)}`;$('tbar').style.width=Math.min(t/(budget||1)*100,100)+'%';
 $('tq').textContent=q[i].b?"Il t'en reste vraiment ?":`Tu le prends en ${nomM(m)} ?`;$('tri').querySelector('[data-t=retour]').style.visibility=i?'visible':'hidden';
 $('dk').innerHTML=q.slice(i,i+3).map(kart).join('')}
function finTri(){const l=tri.q.filter(({p})=>tri.c[p.id]==='acheter').map(x=>x.p),t=totTri(),d=budget-t;
 $('tri').innerHTML=`<div class="tt"><button data-t="retour">Retour</button><span></span></div><div class="fin"><h2>${nomM(tri.m)[0].toUpperCase()+nomM(tri.m).slice(1)} est prêt</h2><p>${l.length?`${l.length} produit${l.length>1?'s':''} à acheter pour ${eur(t)}. ${d>=0?`Il te restera ${eur(d)}.`:`C'est ${eur(-d)} de trop : repasse un produit en « J'en ai encore ».`}`:'Rien à acheter dans ce tri.'}</p><ul>${l.map((p,n)=>`<li style="animation-delay:${n*70}ms">${pic(p)?`<img src="${pic(p)}" alt="${esc(p.nom)}">`:esc(p.nom)}</li>`).join('')}</ul><button class="main" data-t="liste">Voir ma liste</button></div>`}
let occ=false;
function choix(s){if(occ||!tri||tri.i>=tri.q.length)return;const{p,b}=tri.q[tri.i],k=$('dk').firstElementChild,m=tri.m;occ=true;k.classList.remove('dg');
 k.style.transform=s==='reporte'?'translateY(-120%) rotate(-3deg)':`translateX(${s==='acheter'?130:-130}%) rotate(${s==='acheter'?16:-16}deg)`;k.style.opacity=0;
 [...$('dk').children].slice(1).forEach((c,n)=>c.style.transform=`translateY(${n*13}px) scale(${1-n*.05})`);
 tri.c[p.id]=s;save(async()=>{await db.doc('suivi/'+key(m)+'_'+p.id).set({pid:p.id,mois:key(m),s});
  // produit fini et durée inconnue : on la déduit du dernier achat
  if(b&&s==='acheter'&&!p.duree){const l=dern(p),j=l?(Date.now()-new Date(l+'T12:00'))/864e5:0;if(j>=20)await db.doc('produits/'+p.id).update({duree:Math.max(.5,Math.round(j/15.2)/2)})}});
 setTimeout(()=>{occ=false;if(tri){tri.i++;dessine()}},280)}
$('gob').onclick=ouvreB;
$('bil').onclick=e=>{const b=e.target.dataset.b;if(b==='fermer')$('bil').close();if(b==='edit'){const v=bilan();$('fbt').textContent='Chiffres '+de(cur);for(const k of[...POS.map(x=>x[0]),'epargne'])$('b-'+k).value=v[k]?String(Math.round(v[k]*100)/100).replace('.',','):'';$('db').showModal()}};
$('fb').onsubmit=async e=>{e.preventDefault();const d={};for(const k of[...POS.map(x=>x[0]),'epargne'])d[k]=num($('b-'+k).value)??(k==='epargne'?null:0);if(key(cur)===key(now)){d.au=day(new Date());d.vus=[...Y.filter(y=>y.paye&&(y.le||y.date)===d.au).map(y=>y.id),...Object.keys(T).filter(i=>T[i].date===d.au)]}if(await save(()=>db.doc('bilans/'+key(cur)).set(d))){$('db').close();B={...B,[key(cur)]:d};ouvreB()}};
$('tri').onclick=e=>{const t=e.target.closest('[data-t]')?.dataset.t;if(!t||occ)return;if(t==='fermer')return $('tri').close();if(t==='liste')return $('tri').close();
 if(t==='retour'){if(!tri.i)return;tri.i--;delete tri.c[tri.q[tri.i].p.id];return dessine()}choix(t)};
$('tri').onclose=()=>{tri=null;$('tri').innerHTML='';render()};
$('tri').onkeydown=e=>{const s={ArrowRight:'acheter',ArrowLeft:'stock'}[e.key];if(s){e.preventDefault();choix(s)}};
{let x0=null,k=null,dx=0;const T0=$('tri');
T0.addEventListener('pointerdown',e=>{const c=e.target.closest('.k');if(!c||occ||c!==$('dk').firstElementChild)return;k=c;x0=e.clientX;dx=0;k.setPointerCapture(e.pointerId);k.classList.add('dg')});
T0.addEventListener('pointermove',e=>{if(!k)return;dx=e.clientX-x0;k.style.transform=`translateX(${dx}px) rotate(${dx/22}deg)`;k.querySelector('.r').style.opacity=Math.max(0,Math.min(1,dx/90));k.querySelector('.l').style.opacity=Math.max(0,Math.min(1,-dx/90))});
const up=()=>{if(!k)return;const c=k;k=null;c.classList.remove('dg');if(Math.abs(dx)>90)return choix(dx>0?'acheter':'stock');c.style.transform='';c.querySelectorAll('em').forEach(m=>m.style.opacity=0)};
T0.addEventListener('pointerup',up);T0.addEventListener('pointercancel',()=>{dx=0;up()})}
let cible=null;
// échange : l'autre produit devient l'actif, l'actuel passe en réserve ; statut et durée ne bougent pas
const full=(p,v)=>{const{id,...d}=p;for(const k of VF)delete d[k];return{...d,...v}};
const swap=p=>save(()=>db.doc('produits/'+p.id).set({...full(p,p.alts[0]),alts:[...p.alts.slice(1),varOf(p)]}));
$('p-alts').onclick=e=>{const i=e.target.dataset.sep;if(i==null)return;const p=get(edit.id),a=p.alts[i];save(async()=>{await db.doc('produits/p'+Date.now()).set({qte:1,duree:null,bas:false,ordre:p.ordre+.01,...a});await db.doc('produits/'+p.id).update({alts:p.alts.filter((_,j)=>j!=i)});$('dp').close()})};

// un seul geste : le mois suffit, la page note le jour elle-même
const docT=p=>T[key(cur)+'_'+p.id];
const compte=p=>save(()=>db.doc('suivi/'+key(cur)+'_'+p.id).update({deja:true}));
async function acheter(p,prix=cost(p)){const t=docT(p),d={s:'achete',prix,date:t?.date||dateFor(),...(t?.deja?{deja:true}:{})};if(!await track(p,d))return false;if(p.bas)save(()=>db.doc('produits/'+p.id).update({bas:false}));return d}
// trois etats a l'ecran : a acheter (dont pas trouve), achete (dont remplace), j'en ai encore (dont les anciens reportes)
function openS(p){cible=p;const t=stat(p),a=ici(t.s);$('ds-n').textContent=[p.marque,p.nom].filter(Boolean).join(' ');
 $('ds-l').innerHTML='<div class="s3">'+ETS.filter(([k])=>k!=='achete'||a===k||key(cur)<=key(now)).map(([k,l,d])=>`<button class="g-${k}" data-k="${k}" aria-pressed="${a===k}">${icE(d)}${l}</button>`).join('')+'</div>'+(a==='achete'?`<button class="dc" data-k="autre">J'ai pris autre chose</button>${!t.deja&&docT(p)?`<button class="dc" data-k="compte">${t.prix??0?eur(t.prix)+' déduits. ':''}Déjà compté ? Annuler la déduction</button>`:''}`:'');$('ds').showModal()}
$('ds-l').onclick=e=>{const b=e.target.closest('[data-k]'),p=cible;if(!b)return;const k=b.dataset.k;$('ds').close();if(k==='compte')return compte(p);if(k==='autre')return openRep(p);if(ici(stat(p).s)!==k)etat(p,k)};
function ditAchat(p,t){toast(t.deja?'Déjà compté':t.prix==null?'Prix à noter':eur(t.prix)+' déduits',[['Autre produit',()=>openRep(p)],...(t.deja?[]:[['Déjà compté',()=>compte(p)]])])}
async function etat(p,k){const t=docT(p),s=stat(p).s,a=ici(s),ref='suivi/'+key(cur)+'_'+p.id,av=t?{...t}:null;
 if(k==='achete'){if(a===k)return ditAchat(p,stat(p));const d=await acheter(p);if(d)ditAchat(p,d);return}
 if(a===k&&s!=='introuvable')return;
 if(await track(p,{s:k,...(t?.deja&&k==='stock'?{deja:true}:{})}))toast(k==='stock'?'Rien à acheter ce mois-ci':'Remis à acheter','Annuler',()=>save(()=>av?db.doc(ref).set(av):db.doc(ref).delete()))}
// mode magasin : toucher un produit le note acheté aujourd'hui, retoucher annule
let mg=null;const sho=p=>(p.magasin||'').trim()||'Sans magasin',aPr=p=>['acheter','introuvable'].includes(stat(p).s);
function ouvreMag(){cur=new Date(now.getFullYear(),now.getMonth(),1);render();mg={m:null,tout:false,pris:{}};const n={};for(const p of P)n[sho(p)]=(n[sho(p)]||0)+(aPr(p)?1:0);mg.n=Object.keys(n).sort((a,b)=>n[b]-n[a]||a.localeCompare(b));mg.m=mg.n[0];dessMag();$('mag').showModal();$('mag').scrollTop=0}
function dessMag(){if(!mg||$('mag').contains(document.activeElement)&&document.activeElement.tagName==='INPUT')return;
 const l=P.filter(p=>sho(p)===mg.m&&(mg.tout||aPr(p)||mg.pris[p.id])),pan=Object.keys(mg.pris).reduce((a,i)=>a+(T[key(cur)+'_'+i]?.s==='achete'?T[key(cur)+'_'+i].prix||0:0),0),y=$('mag').scrollTop;
 $('mag').innerHTML=`<div class="mh"><div class="tt"><b>Mode magasin</b><button data-m="fin">Terminé</button></div><div class="mt"><p>Dans le panier<b>${eur(pan)}</b></p><p>Il me reste<b>${eur(budget-soinDep())}</b></p></div><div class="chips">${mg.n.map(n=>`<button data-g="${esc(n)}" aria-pressed="${n===mg.m}">${esc(n)} ${P.filter(p=>sho(p)===n&&aPr(p)).length}</button>`).join('')}</div></div>`+
 `<div class="ml">${l.map(p=>{const t=stat(p),ok=t.s==='achete',f=t.s==='introuvable';return `<div class="mi ${ok?'ok':''}"><button class="mb" data-a="${esc(p.id)}" aria-pressed="${ok}"><span class="im">${pic(p)?`<img src="${pic(p)}" alt="">`:''}</span><span><strong>${esc(p.marque)} ${esc(p.nom)}</strong><small>${ok?'Acheté':f?'Pas trouvé':(p.qte||1)>1?'Il en faut '+p.qte:'À prendre'}</small></span><i></i></button><div><label>Prix<input inputmode="decimal" data-pr="${esc(p.id)}" value="${fr(p.prix)}" aria-label="Prix de ${esc(p.nom)}"></label>${ok?'':`<button data-r="${esc(p.id)}">${f?'Remettre à prendre':'Pas trouvé'}</button>`}</div></div>`}).join('')||'<p class="e">Rien à prendre dans ce magasin.</p>'}<button class="add" data-m="tout">${mg.tout?'Voir seulement ma liste':'Voir tous mes produits de ce magasin'}</button></div>`;$('mag').scrollTop=y}
$('mago').onclick=ouvreMag;$('mag').onclose=()=>{mg=null;$('mag').innerHTML='';render()};
$('mag').onclick=async e=>{const b=e.target.closest('button');if(!b||!mg)return;const{m,g,a,r}=b.dataset;
 if(m==='fin')return $('mag').close();if(m==='tout')mg.tout=!mg.tout;if(g)mg.m=g;if(m||g)return dessMag();
 if(r){const p=get(r);return track(p,{s:stat(p).s==='introuvable'?'acheter':'introuvable'})}
 if(a){const p=get(a),t=docT(p);b.disabled=true;
  if(stat(p).s==='achete'){if(!mg.pris[a]){b.disabled=false;return toast('Déjà acheté ce mois-ci')}const{av,bas:w}=mg.pris[a];delete mg.pris[a];await save(async()=>{const d=db.doc('suivi/'+key(cur)+'_'+a);if(av)await d.set(av);else await d.delete();if(w)await db.doc('produits/'+a).update({bas:true})})}
  else{mg.pris[a]={av:t?{...t}:null,bas:p.bas};const d={s:'achete',prix:cost(p),date:day(new Date())};if(await track(p,d)){if(p.bas)save(()=>db.doc('produits/'+a).update({bas:false}))}else delete mg?.pris[a]}
  dessMag()}};
$('mag').onchange=e=>{const i=e.target.dataset.pr;if(!i)return;const p=get(i),n=num(e.target.value);if(n==null){e.target.value=fr(p.prix);return toast('Écris un prix, par exemple 2,49')}const pris=mg.pris[i]&&docT(p)?.s==='achete';e.target.blur();
 save(async()=>{await db.doc('produits/'+i).update({prix:n,verif:day(new Date())});if(pris)await db.doc('suivi/'+key(cur)+'_'+i).update({prix:Math.round(n*(p.qte||1)*100)/100})}).then(dessMag)};
// toucher à côté d'une fenêtre de choix la ferme
$('ds').onclick=e=>{if(e.target===$('ds'))$('ds').close()};
$('grid').onclick=e=>{const b=e.target.closest('button');if(!b)return;const{e:i,s,w,k}=b.dataset;if(w)swap(get(w));if(i)openP(get(i));if(s)etat(get(s),k)};
$('fr').onsubmit=async e=>{e.preventDefault();const p=rep;if(await track(p,{...(stat(p).deja?{deja:true}:{}),s:'remplace',nom:$('r-nom').value.trim(),magasin:$('r-magasin').value.trim(),prix:num($('r-prix').value),date:stat(p).date||dateFor()})){$('dr').close();if(p.bas)save(()=>db.doc('produits/'+p.id).update({bas:false}))}};
$('fp').onsubmit=async e=>{e.preventDefault();const prix=num($('p-prix').value),f=$('p-photo').files[0];if(prix==null)return toast('Écris un prix, par exemple 12,50');
 if(!f&&!edit?.asset&&!edit?.img&&!edit)return toast("Ajoute une photo, c'est elle qui t'aide à le reconnaître.");
 $('p-ok').disabled=true;await save(async()=>{const d={nom:$('p-nom').value.trim(),marque:$('p-marque').value.trim(),taille:$('p-taille').value.trim(),magasin:$('p-magasin').value.trim(),lien:$('p-lien').value.trim(),prix,qte:Math.max(1,Math.round(num($('p-qte').value)||1)),duree:num($('p-duree').value)||null,bas:$('p-bas').checked};
 if(!edit||edit.prix!==prix)d.verif=day(new Date());
 if(f){if(!assets)throw 0;d.asset=(await assets.upload(f)).id}
 const o=get($('p-alt').value);if(o)d.alts=[...(edit?.alts||[]),varOf(o),...(o.alts||[])];
 if(edit)await db.doc('produits/'+edit.id).update(d);else await db.doc('produits/p'+Date.now()).set({...d,ordre:Date.now()});if(o)await db.doc('produits/'+o.id).delete();$('dp').close()});$('p-ok').disabled=false};
$('p-del').onclick=async()=>{if($('p-del').textContent==='Supprimer')return $('p-del').textContent='Oui, supprimer';if(await save(()=>db.doc('produits/'+edit.id).delete()))$('dp').close()};
const fr=n=>n==null?'':String(n).replace('.',',');
function openC(c){ec=c;$('c-nom').value=c?.nom||'';$('c-montant').value=fr(c?.montant);$('c-ce').value=fr(c?.mois?.[key(cur)]);$('c-detail').value=c?.detail||'';$('c-rl').hidden=!c||c.id==='epargne';$('c-r').value=c?resteC(c).toFixed(2).replace('.',','):'';$('c-r').dataset.o=$('c-r').value;$('c-del').hidden=!c;$('c-del').textContent='Supprimer';$('dc').showModal()}
$('av').onclick=$('cats').onclick=e=>{const i=e.target.closest('[data-c]')?.dataset.c;if(!i)return;bu=i;dessBud();pousse();$('bud').showModal();$('bud').scrollTop=0};$('bud').onclose=()=>{bu=null;$('bud').innerHTML=''};
$('cadd').onclick=()=>openC(null);
$('fc').onsubmit=async e=>{e.preventDefault();const m=num($('c-montant').value),x=num($('c-ce').value);if(m==null)return toast('Écris un montant, par exemple 150');const mois={...(ec?.mois||{})};if(x==null)delete mois[key(cur)];else mois[key(cur)]=x;
 const{id:_,...reste}=ec||{},d={...reste,nom:$('c-nom').value.trim(),montant:m,mois,detail:$('c-detail').value.trim(),ordre:ec?.ordre??Date.now()};if(await save(()=>db.doc('categories/'+(ec?.id||'c'+Date.now())).set(d))){const v=$('c-r').value;if(ec&&!$('c-rl').hidden&&v!==$('c-r').dataset.o){const n=num(v);if(n!=null||!v.trim())await save(()=>noteR(ec.id,n))}$('dc').close()}};
$('da-r').onchange=e=>{const i=e.target.dataset.rr,t=e.target.value.trim(),n=num(t);if(!i)return;if(t&&n==null)return toast('Écris un montant, par exemple 25');save(()=>noteR(i,t?n:null))};
$('c-del').onclick=async()=>{if($('c-del').textContent==='Supprimer')return $('c-del').textContent='Oui, supprimer';if(await save(()=>db.doc('categories/'+ec.id).delete()))$('dc').close()};
function openY(y,cat){ey=y;$('fy').reset();$('yt').textContent=y?'Modifier':'Nouveau paiement';$('y-cat').innerHTML=(C||[]).filter(c=>c.id!=='soin').map(c=>`<option value="${esc(c.id)}">${esc(c.nom)}</option>`).join('')+'<option value="reserve">Réserve loyer</option>';$('y-cat').value=y?.cat||cat||'plaisir';if(!y&&!cat)$('y-paye').checked=true;$('y-nom').value=y?.nom||'';$('y-montant').value=fr(y?.montant);$('y-date').value=y?.date||'';$('y-rep').value=y?.rep||0;if(y||cat)$('y-paye').checked=!!y?.paye;$('y-del').hidden=!y;$('y-del').textContent='Supprimer';$('dy').showModal()}

// payer un paiement qui revient crée le suivant ; décocher l'enlève
async function pay(y,on){const{id,...d}=y;d.paye=on;delete d.le;if(on){if(Y.some(x=>x.id===id&&!x.paye)&&d.date&&d.date<day(new Date()))d.le=day(new Date());if(d.mois<key(now))d.mois=key(now);if(d.rep&&!d.suivant){const n=plus(d.date||y.mois+'-01',d.rep);d.suivant='p'+Date.now();await db.doc('paiements/'+d.suivant).set({nom:d.nom,montant:d.montant,cat:d.cat,rep:d.rep,date:d.date?n:'',mois:n.slice(0,7),paye:false})}}
 else if(d.suivant){const s=Y.find(q=>q.id===d.suivant);if(s&&!s.paye)await db.doc('paiements/'+s.id).delete();delete d.suivant}
 await db.doc('paiements/'+id).set(d)}
$('bud').onchange=e=>{if(e.target.id==='e-p'){const t=e.target.value.trim(),n=num(t);if(t&&n==null)return toast('Écris un montant, par exemple 100');e.target.blur();return save(()=>db.doc('categories/'+bu).update({plus:n||0}))}if(/^e-[eanc]$/.test(e.target.id)){const t=e.target.value.trim(),n=num(t),c=C.find(c=>c.id===bu),a={e:0,a:0,...(c.avoir||{})};if(t&&n==null)return toast('Écris un montant, par exemple 25');{const k=e.target.id.slice(2);a[k]=n||0;if(k==='a')a.m=day(new Date());if(k==='n'){delete a.m;delete a.est}}e.target.blur();return save(()=>db.doc('categories/'+c.id).update({avoir:a}))}if(e.target.id==='e-res'){const t=e.target.value.trim(),n=num(t),c=C.find(c=>c.id===bu),x={...(c.res||{})};if(t&&n==null)return toast('Écris un montant, par exemple 25');if(n)x[key(cur)]=n;else delete x[key(cur)];e.target.blur();return save(()=>db.doc('categories/'+c.id).update({res:x}))}const i=e.target.dataset.p;if(i)save(()=>pay(Y.find(y=>y.id===i),e.target.checked))};
$('bud').onclick=e=>{const qs=e.target.closest('[data-s]'),qb=e.target.dataset.b;if(qs)return openS(get(qs.dataset.s));if(qb==='envoi')return demandeE();if(qb==='anniv')return ouvreN();if(qb==='achat')return demandeA();if(qb==='verse')return demandeV();if(qb==='aj')return $('da').showModal();if(qb==='tri')return ouvreTri();const j=e.target.closest('[data-j]');if(j){$('js').querySelector('.on')?.classList.remove('on');j.classList.add('on');$('jc').innerHTML=`${j.dataset.j} ${nM(cur)} <b>${eur(+j.dataset.v)}</b>`;return}const b=e.target.dataset.b;if(b==='fermer')return $('bud').close();if(b==='plus')return openY(null,bu);if(b==='mod')return openC(C.find(c=>c.id===bu));const i=e.target.closest('[data-y]')?.dataset.y;if(i)openY(Y.find(y=>y.id===i))};
$('bud').onpointermove=$('bud').onpointerdown=e=>{const s=e.target.closest('#cb');if(!s)return;const b=s.getBoundingClientRect(),J=jrs().slice(-60),q=J.map(d=>bo.jours[d]),lo=Math.min(...q),hi=Math.max(...q),i=Math.max(0,Math.min(J.length-1,Math.round(((e.clientX-b.left)/b.width*340-4)/332*(J.length-1)))),x=4+i/(J.length-1)*332;$('bx').setAttribute('x1',x);$('bx').setAttribute('x2',x);$('bd').setAttribute('cx',x);$('bd').setAttribute('cy',110-(q[i]-lo)/(hi-lo||1)*96);$('bc').innerHTML=`1 action, ${jm(J[i])} <b>${eur(q[i])}</b>`};
$('bud').onpointerover=e=>{const j=e.pointerType==='mouse'&&e.target.closest('[data-j]:not([disabled])');if(j)j.click()};
$('fy').onsubmit=async e=>{e.preventDefault();const m=num($('y-montant').value),date=$('y-date').value,rep=+$('y-rep').value,on=$('y-paye').checked;if(m==null)return toast('Écris un montant, par exemple 25');if(rep&&!date&&(!ey?.rep||ey.date))return toast('Ajoute une date pour un paiement qui revient.');
 const y={...(ey||{}),id:ey?.id||'p'+Date.now(),nom:$('y-nom').value.trim(),montant:m,cat:$('y-cat').value,rep,date,mois:date?date.slice(0,7):ey?.mois||key(cur),paye:!!ey?.paye};
 if(await save(async()=>{if(on!==y.paye)await pay(y,on);else{const{id,...d}=y;await db.doc('paiements/'+id).set(d)}}))$('dy').close()};
$('y-del').onclick=async()=>{if($('y-del').textContent==='Supprimer')return $('y-del').textContent='Oui, supprimer';if(await save(()=>db.doc('paiements/'+ey.id).delete()))$('dy').close()};
// les deux questions des rappels. Chaque réponse change tout d'un coup ou rien, et peut être annulée
const DQ=$('dq'),pose=(t,champ,info,oui,non,[bo,bn]=['Oui','Non'])=>{DQ.innerHTML=`<form><h2>${t}</h2>${champ?`<label for="q-n">${champ}<input id="q-n" inputmode="decimal" autocomplete="off"></label>`:''}${info?`<p class="info">${info}</p>`:''}<div class="act"><button class="main">${bo}</button><button type="button">${bn}</button></div></form>`;const f=DQ.firstChild;f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('.main');b.disabled=true;await oui($('q-n')?.value.trim());b.disabled=false};f.querySelector('[type=button]').onclick=non;if(!DQ.open)DQ.showModal();DQ.focus()};
const applique=async(lot,msg)=>{const src={categories:i=>C.find(c=>c.id===i),bilans:i=>B[i],reglages:i=>i==='solde'?{mois:solde,base:sbase}:{mois:restes}};
 const avant=lot.map(([c,d])=>{const[k,i]=c.split('/'),o=src[k](i);return[c,JSON.parse(JSON.stringify(Object.fromEntries(Object.keys(d).map(x=>[x,o[x]??(x==='envois'||x==='verse'?{}:null)]))))]});
 if(await save(()=>db.lot(lot))){DQ.close();toast(msg,'Annuler',()=>save(()=>db.lot(avant)))}};
function demandeE(){const e=C.find(c=>c.id==='epargne'),k=key(cur),q=aEnv();if(!e)return;if(e.envois?.[k]?.m>0)return toast(`C'est déjà noté : ${eur(e.envois[k].m)}`);
 pose('Tu envoies ton reste en épargne ?','Combien (€)',q?`Il te reste ${eur(q.t)}, dont ${eur(q.g)} à garder.`:'',async t=>{const n=num(t);if(n==null)return toast('Écris un montant, par exemple 25');if(!n)return nonE(e,k);if(totalR()!=null&&n>q.t)return toast(`Il te reste seulement ${eur(q.t)}`);
  const env={m:n},lot=[['categories/epargne',{envois:{...e.envois,[k]:env},...(e.avoir?{avoir:{...e.avoir,e:arr((e.avoir.e||0)+n)}}:{})}]];if(B[k])lot.push(['bilans/'+k,{epargne:arr((B[k].epargne||0)+n)}]);
  if(q){lot.push(['reglages/solde',{mois:{...solde,[k]:arr(q.t-n)},base:{...sbase,[k]:sorti()}}]);
   // l'argent sort d'abord du compte courant, puis des poches (jamais des charges fixes)
   const cc=q.t-C.filter(c=>c.id!=='epargne').reduce((a,c)=>a+resteC(c),0)-q.x,L=C.filter(c=>!['epargne','loyer'].includes(c.id)&&!c.cumul&&resteC(c)>0),S=L.reduce((a,c)=>a+resteC(c),0),p=S?Math.max(0,1-Math.max(0,n-Math.max(0,cc))/S):1;
   if(p<1){const so=L.find(c=>c.id==='soin');if(so)Object.assign(env,{s:arr(resteC(so)*p),b:soinDep()});lot.push(['reglages/restes',{mois:{...restes,[k]:{...restes[k],...Object.fromEntries(L.filter(c=>c.id!=='soin').map(c=>[c.id,{n:arr(resteC(c)*p),base:payeC(c.id)}]))}}}])}}
  await applique(lot,`${eur(n)} ajoutés à ton épargne`)},()=>nonE(e,k));if(q)$('q-n').value=q.v.toFixed(2).replace('.',',')}
const nonE=(e,k)=>applique([['categories/epargne',{envois:{...e.envois,[k]:{m:0}}}]],"C'est noté, rien ce mois-ci");
// versement du mois, ajouté tout seul le 2 par la base. La réponse remplace le montant, sans s'y additionner. « Non » le retire (non = jour de la réponse, pour la relance)
function demandeV(){const e=C.find(c=>c.id==='epargne'),k=key(cur),v=e?.verse?.[k],a=e?.avoir;if(!a||!v?.auto)return toast("Ton épargne s'ajoute toute seule le 2");
 const pose2=(d,msg)=>{const x=arr(d.m-v.m),lot=[['categories/epargne',{verse:{...e.verse,[k]:{auto:true,...d}},avoir:{...a,e:arr((a.e||0)+x)}}]];if(B[k])lot.push(['bilans/'+k,{epargne:arr((B[k].epargne||0)+x)}]);return applique(lot,msg)};
 pose(v.ok?`Épargne versée en ${nM(cur)}`:`Ton épargne ${de(cur)} est bien versée ?`,'Combien (€)',v.non?"Si oui, ce montant s'ajoute à tes espèces.":'Ce montant est déjà compté dans tes espèces. Change-le si besoin.',async t=>{const n=num(t);if(n==null||!n&&!v.ok)return toast('Écris un montant, par exemple 25');await pose2({m:n,ok:true},v.ok?'Montant corrigé':"C'est noté")},
  ()=>v.ok?DQ.close():pose2({m:0,non:day(new Date())},k===key(now)?'Montant retiré. Je te redemande dans 2 jours.':'Montant retiré'),v.ok?['Enregistrer','Annuler']:undefined);$('q-n').value=(v.non?prevE(e,k):v.m).toFixed(2).replace('.',',')}
// « oui » : le montant passe des espèces aux actions. Le nombre d'actions est estimé au dernier cours connu (est), à recaler avec le vrai
function demandeA(){const e=C.find(c=>c.id==='epargne'),q=e?.achat,m=moisA(q),a=e?.avoir;if(!m||!a)return toast("C'est déjà noté");const x=q.montant;
 pose(`Ton achat de ${eur(x)} est bien passé ?`,'',`Si oui, ${eur(x)} passent de tes espèces à tes actions.`,async()=>{const v=avo(e),c=v.j&&bo.jours[v.j],d={...a,e:arr((a.e||0)-x),c:arr((a.c||0)+x),a:arr(v.a+x)};if(a.n&&c)Object.assign(d,{n:Math.round((a.n+x/c)*1e6)/1e6,est:true});
  await applique([['categories/epargne',{achat:{...q,dernier:key(m),non:null},avoir:d}]],`${eur(x)} ajoutés à tes actions`)},()=>applique([['categories/epargne',{achat:{...q,non:day(new Date())}}]],"C'est noté. Je te redemande dans 2 jours."))}
// essai à résilier avant qu'il devienne payant : « oui » enlève le paiement prévu, donc ses rappels aussi
function demandeS(){const y=Y.filter(y=>y.resilier&&!y.paye).sort((a,b)=>(a.date||'9').localeCompare(b.date||'9'))[0];if(!y)return toast("C'est déjà noté");const{id,...d}=y;
 pose(`Tu as résilié ${esc(y.resilier)} ?`,'',`Si oui, j'enlève les ${eur(y.montant)} prévus${y.date?' le '+jm(y.date):''}.`,async()=>{if(await save(()=>db.doc('paiements/'+id).delete())){DQ.close();toast('Paiement prévu enlevé','Annuler',()=>save(()=>db.doc('paiements/'+id).set(d)))}},()=>{DQ.close();toast("D'accord, pense à le faire à temps")})}
// anniversaires : le prochain sur l'accueil, puis la liste avec un carnet d'idées par personne. S'il y a une poche « cadeaux », le montant prévu y devient un paiement à venir
let N=null,en=null;
const procA=a=>{const[m,j]=a.jour.split('-').map(Number),h=new Date(now.getFullYear(),now.getMonth(),now.getDate()),f=y=>new Date(y,m-1,Math.min(j,new Date(y,m,0).getDate())),d=f(h.getFullYear())<h?f(h.getFullYear()+1):f(h.getFullYear());return{d,n:Math.round((d-h)/864e5)}};
const quandA=(a,{d,n}=procA(a))=>{return d.toLocaleDateString('fr-FR',{day:'numeric',month:'long'}).replace(/^1 /,'1er ')+', '+(n===0?"c'est aujourd'hui":n===1?'demain':`dans ${n} jours`)};
const triN=()=>[...N].sort((a,b)=>procA(a).n-procA(b).n);
// sur l'accueil : seulement les mois où il y en a un, et les 5 derniers jours du mois d'avant. La liste entière reste dans la poche cadeaux
function carteN(){const h=new Date(now.getFullYear(),now.getMonth(),now.getDate()),ici=key(cur)===key(now),fin=ici&&now.getDate()>new Date(now.getFullYear(),now.getMonth()+1,0).getDate()-5;
 const l=!N||key(cur)<key(now)?[]:[cur,...fin?[mois(cur,1)]:[]].flatMap(m=>N.filter(a=>!a.souhait&&+a.jour.slice(0,2)===m.getMonth()+1).map(a=>{const d=new Date(m.getFullYear(),m.getMonth(),Math.min(+a.jour.slice(3),new Date(m.getFullYear(),m.getMonth()+1,0).getDate()));return{a,d,n:Math.round((d-h)/864e5)}})).filter(x=>x.n>=0).sort((x,y)=>x.n-y.n);
 // un petit paquet près de l'anneau. « 13 » dans le mois affiché, « 13/01 » avant ; plus rien une fois acheté ou envoyé
 const g=l.filter(x=>!payN(x.a)?.paye),p=g[0];$('cad').hidden=!p;if(p){$('cad-j').textContent=p.d.getMonth()===cur.getMonth()?p.d.getDate():jm(day(p.d));$('cad').setAttribute('aria-label','Cadeaux : '+g.map(x=>`${x.a.nom}, ${x.n?'le '+x.d.toLocaleDateString('fr-FR',{day:'numeric',month:'long'}).replace(/^1 /,'1er '):"aujourd'hui"}`).join(' ; '));$('cad').onclick=()=>ouvreN(g.length===1?p.a.id:null)}
 if($('ann').open)dessN()}
// une carte cadeau par personne, toujours de la même couleur
const NOEUD='<svg viewBox="-40 -24 80 62" aria-hidden="true"><path d="M0 0C-10-20-34-22-36-8C-37 8-14 8 0 0ZM0 0C10-20 34-22 36-8C37 8 14 8 0 0ZM-3 2L-20 30L-9 27L-3 34L3 6ZM3 2L20 30L9 27L3 34L-3 6Z"/><rect x="-7" y="-7" width="14" height="14" rx="5"/></svg>';
const cadN=(a,x,fixe)=>{const[d,q]=quandA(a,x).split(', '),v=N.filter(a=>!a.souhait).sort((a,b)=>a.jour.localeCompare(b.jour)||a.id.localeCompare(b.id)).indexOf(a)%4,t=fixe?'div':'button';return`<${t} class="ca v${v}"${fixe?'':` data-p="${esc(a.id)}"`}>${NOEUD}<span class="cn"><b>${esc(a.nom)}</b><i aria-hidden="true">${d}</i></span><span class="cq"><b>${d}</b> ${q}</span></${t}>`};
const ROND=(a,d)=>`<button class="ro" ${a}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg></button>`;
// na : la personne ouverte, sinon la liste. nl : on vient de la liste, donc on y retourne
let na=null,nl=false;
const payN=a=>Y?.find(y=>y.anniv===a.id&&y.date===day(procA(a).d));
function dessN(){const x=document.activeElement?.id,v=Object.fromEntries([...$('ann').querySelectorAll('input')].map(i=>[i.id,i.value])),h=$('ann').scrollTop,tt=TT.parentNode===$('ann'),a=N.find(a=>a.id===na&&!a.souhait);if(!a)na=null;
 const haut=(t,b)=>`<div class="bh"><div class="w"><div class="tt"><b>${t}</b><div class="dr">${b}${FERME('data-b="fermer"').replace('Fermer',a&&nl?'Retour':'Fermer')}</div></div></div></div>`;
 if(a){const y=payN(a);$('ann').innerHTML=haut(esc(a.nom),ROND(`data-mod="${esc(a.id)}" aria-label="Modifier ${esc(a.nom)}"`,'M4 20l1-4L16.5 4.5a2 2 0 0 1 3 3L8 19z'))+`<div class="w anf"><div>${cadN(a,undefined,true)}</div><div><p class="ab">${a.virement?'Petit virement':'Cadeau'}${a.budget?a.virement?` de <b>${eur(a.budget)}</b>`:`, <b>${eur(a.budget)}</b> maximum`:''}</p>${a.virement?'':`<section class="ec"><h2>Mes idées</h2>${a.idees?.length?`<ul>${a.idees.map((t,i)=>`<li><span>${esc(t)}</span><button data-ote="${i}" data-id="${esc(a.id)}" aria-label="Enlever l'idée ${esc(t)}">×</button></li>`).join('')}</ul>`:''}<form data-id="${esc(a.id)}"><input id="i-${esc(a.id)}" aria-label="Idée de cadeau pour ${esc(a.nom)}" placeholder="Une idée de cadeau" autocomplete="off" maxlength="120"><button aria-label="Ajouter l'idée">+</button></form></section>`}${y?y.paye?`<p class="ab">${a.virement?'Envoyé':'Acheté'} pour cette fois : <b>${eur(y.montant)}</b></p>`:`<button class="main" data-b="fait">C'est ${a.virement?'envoyé':'acheté'}</button>`:''}</div></div>`}
 else{const l=triN().filter(a=>!a.souhait),q=triN().filter(a=>a.souhait);$('ann').innerHTML=haut('Anniversaires',ROND('data-b="plus" aria-label="Ajouter un anniversaire"','M12 5v14M5 12h14'))+`<div class="w"><div class="pil">${l.map(a=>cadN(a)).join('')||(q.length?'':'<p class="info">Ajoute une personne avec le +.</p>')}</div>${q.length?`<h2 class="sh">Juste leur souhaiter</h2><div class="so">${q.map(a=>{const[d,n]=quandA(a).split(', ');return`<button data-mod="${esc(a.id)}" aria-label="Modifier ${esc(a.nom)}, ${d}, ${n}"><b>${esc(a.nom)}</b><span>${d}<small>${n}</small></span></button>`}).join('')}</div>`:''}</div>`}
 if(tt)$('ann').append(TT);for(const i of $('ann').querySelectorAll('input'))i.value=v[i.id]||'';if(x)$(x)?.focus({preventScroll:true});$('ann').scrollTop=h}
function ouvreN(id){if(!N)return;na=typeof id==='string'?id:null;nl=false;dessN();if(!$('ann').open)$('ann').showModal();$('ann').scrollTop=0}
// acheté ou envoyé : le paiement prévu est coché, au mois en cours s'il part en avance
async function faitN(a,y,n){const{id,...d}=y,j=day(new Date()),m=key(new Date()),c=C.find(c=>c.id==='cadeaux')?.cumul||'',k=m>c?m:c;if(await save(()=>db.doc('paiements/'+id).set({...d,montant:n,paye:true,le:j,mois:k<d.mois?k:d.mois>m?d.mois:m}))){DQ.close();toast(`${a.nom} : ${eur(n)} ${a.virement?'envoyés':'notés'}`,'Annuler',()=>save(()=>db.doc('paiements/'+id).set(d)))}}
function openN(a){en=a;$('fn').reset();$('nt').textContent=a?'Modifier':'Nouvel anniversaire';if(a){$('n-nom').value=a.nom;$('n-m').value=a.jour.slice(0,2);$('n-j').value=+a.jour.slice(3);$('n-b').value=fr(a.budget);$('n-t').value=a.souhait?'2':a.virement?'1':''}$('n-t').onchange();$('n-del').hidden=!a;$('n-del').textContent='Supprimer';$('dn').showModal()}
$('n-t').onchange=()=>{const t=$('n-t').value;$('n-lb').hidden=t==='2';$('n-bl').textContent=t?'Montant (€)':'Budget maximum (€)'};
async function lieN(id,d){const l=Y.filter(y=>y.anniv===id),q=l.find(y=>!y.paye),j=d&&day(procA(d).d);if(!d?.budget)return q&&db.doc('paiements/'+q.id).delete();
 const x={nom:d.nom+(d.virement?', petit virement':', cadeau'),montant:d.budget,date:j,mois:j.slice(0,7)};if(q)return db.doc('paiements/'+q.id).update(x);if(C.some(c=>c.id==='cadeaux')&&!l.some(y=>y.date===j))return db.doc('paiements/p'+Date.now()).set({...x,cat:'cadeaux',rep:0,paye:false,anniv:id})}
// montants floutés à l'ouverture : chaque montant est mis dans <x-m>, que la classe « flou » du corps de page rend illisible
{const RE=/[−+-]?\s?\d[\d\s.,]*€/g,SANS='x-m,#rp,script,style,svg,select,textarea';
 const emballe=t=>{const s=t.data,p=t.parentElement;if(!p||!/\d[\d\s.,]*€/.test(s)||p.closest(SANS))return;const o=document.createElement('x-t');let i=0;
  for(const r of s.matchAll(RE)){const m=document.createElement('x-m');m.textContent=r[0];o.append(s.slice(i,r.index),m);i=r.index+r[0].length}
  o.append(s.slice(i));t.replaceWith(o)};
 const parcours=n=>{if(n.nodeType===3)return emballe(n);if(n.nodeType!==1)return;const w=document.createTreeWalker(n,4),l=[];while(w.nextNode())l.push(w.currentNode);l.forEach(emballe)};
 new MutationObserver(l=>{for(const m of l)m.type==='childList'?m.addedNodes.forEach(parcours):parcours(m.target)}).observe(document.body,{childList:true,subtree:true,characterData:true});parcours(document.body);
 const flou=on=>{document.body.classList.toggle('flou',on);$('oeil').setAttribute('aria-label',on?'Voir les montants':'Cacher les montants')};
 $('oeil').onclick=()=>flou(!document.body.classList.contains('flou'));
 // dans une page ouverte par-dessus l'accueil, l'œil n'est pas là : toucher un montant flouté les montre tous
 document.addEventListener('click',e=>{if(document.body.classList.contains('flou')&&e.target.closest('x-m')&&!e.target.closest('button,a,summary,label'))flou(false)});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flou(true)})}

// le paquet remue une fois quand on ouvre l'app, ou qu'on y revient
const remue=()=>$('cad').classList.add('remue');remue();$('cad').addEventListener('animationend',e=>{if(e.target.classList.contains('pg'))$('cad').classList.remove('remue')});document.addEventListener('visibilitychange',()=>{if(!document.hidden)remue()});
$('ann').oncancel=e=>{if(e.target===$('ann')&&na&&nl){e.preventDefault();retourN()}};
let hl=0;const retourN=()=>{const i=na;na=null;dessN();$('ann').scrollTop=hl;$('ann').querySelector(`[data-p="${CSS.escape(i)}"]`)?.focus({preventScroll:true})};
$('ann').onclick=e=>{const b=e.target.closest('button');if(!b)return;const a=N.find(a=>a.id===(b.dataset.mod||b.dataset.id));if(b.dataset.b==='fermer')na&&nl?retourN():$('ann').close();else if(b.dataset.p){hl=$('ann').scrollTop;na=b.dataset.p;nl=true;dessN();$('ann').scrollTop=0;$('ann').querySelector('.clo').focus({preventScroll:true})}else if(b.dataset.b==='fait'){const a=N.find(a=>a.id===na),y=payN(a);if(a.virement)return faitN(a,y,y.montant);pose(`Cadeau pour ${esc(a.nom)}`,'Prix payé (€)','',t=>{const n=num(t);return n?faitN(a,y,n):toast('Écris un montant, par exemple 25')},()=>DQ.close(),['Enregistrer','Annuler']);$('q-n').value=y.montant.toFixed(2).replace('.',',')}else if(b.dataset.b==='plus')openN(null);else if(b.dataset.mod)openN(a);
 else if(b.dataset.ote){const l=a.idees,f=x=>save(()=>db.doc('anniversaires/'+a.id).update({idees:x}));f(l.filter((_,i)=>i!==+b.dataset.ote)).then(k=>k&&toast('Idée enlevée','Annuler',()=>f(l)))}};
$('ann').onsubmit=async e=>{e.preventDefault();const a=N.find(a=>a.id===e.target.dataset.id),i=e.target.querySelector('input'),t=i.value.trim();if(!t)return;i.value='';if(!await save(()=>db.doc('anniversaires/'+a.id).update({idees:[...a.idees||[],t]})))$('i-'+a.id).value=t};
$('fn').onsubmit=async e=>{e.preventDefault();const j=+$('n-j').value,m=$('n-m').value,o=$('n-t').value,t=o==='2'?'':$('n-b').value.trim(),n=num(t);if(!Number.isInteger(j)||j<1||j>new Date(2024,+m,0).getDate())return toast("Ce jour n'existe pas dans ce mois");if(t&&n==null)return toast('Écris un montant, par exemple 25');
 const{id,...d}=en||{id:'a'+Date.now(),idees:[]};const x={...d,nom:$('n-nom').value.trim(),jour:m+'-'+String(j).padStart(2,'0'),budget:n||null,virement:o==='1',souhait:o==='2'};if(await save(async()=>{await db.doc('anniversaires/'+id).set(x);await lieN(id,x)}))$('dn').close()};
$('n-del').onclick=async()=>{if($('n-del').textContent==='Supprimer')return $('n-del').textContent='Oui, supprimer';if(await save(async()=>{await lieN(en.id);await db.doc('anniversaires/'+en.id).delete()}))$('dn').close()};
// ouverture depuis un rappel : ./?q=envoi, achat, verse, resilier ou anniv. Jusqu'au 5, la fin de mois concerne encore le mois d'avant
{const q=new URLSearchParams(location.search).get('q');if(['envoi','achat','verse','resilier','anniv'].includes(q)){const i=setInterval(()=>{if(!C||!Y||!P)return;clearInterval(i);setTimeout(()=>{history.replaceState(null,'',location.pathname);if(q==='envoi'){cur=mois(now,now.getDate()<=5?-1:0);render();demandeE()}else if(q==='verse'){cur=mois(now,0);render();demandeV()}else if(q==='resilier')demandeS();else if(q==='anniv')ouvreN();else demandeA()},200)},150)}}
$('salaire').onchange=()=>{const t=$('salaire').value.trim(),n=num(t);if(t&&n==null)return render();save(()=>db.doc('reglages/salaire').set({montant:t?n:null}))};
addEventListener('hashchange',()=>{view();render();scrollTo(0,0)});view();
$('add').onclick=()=>openP(null);document.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('prev').onclick=()=>{cur=new Date(cur.getFullYear(),cur.getMonth()-1,1);render()};$('next').onclick=()=>{cur=new Date(cur.getFullYear(),cur.getMonth()+1,1);render()};
// le reste Revolut fait foi : tout ce qui est déjà coché devient « déjà payé », seuls les achats suivants se déduisent
$('reel').onchange=()=>{const n=num($('reel').value);if(n==null)return render();const m=key(cur);save(async()=>{for(const[i,t]of Object.entries(T))if(t.mois===m&&!t.deja&&(t.s==='achete'||t.s==='remplace'))await db.doc('suivi/'+i).update({deja:true});await db.doc('reglages/hors').set({mois:{...hors,[m]:Math.round((budget-n)*100)/100}})})};
$('solde').onchange=()=>{const t=$('solde').value.trim(),n=num(t),m={...solde},b={...sbase};if(t&&n==null)return render();if(t){m[key(cur)]=n;b[key(cur)]=sorti()}else{delete m[key(cur)];delete b[key(cur)]}save(()=>db.doc('reglages/solde').set({mois:m,base:b}))};
$('budget').onchange=()=>{const n=num($('budget').value);if(n==null)return render();save(()=>db.doc('reglages/soin').set({budget:n}))};
$('chips').onclick=e=>{const f=e.target.dataset.f;if(f){flt=f;render()}};$('adj').onclick=()=>$('da').showModal();$('dep').onclick=()=>openY(null);
// app restée ouverte depuis la veille : on repart sur le bon jour
{const f=()=>{if(!document.hidden&&day(new Date())!==day(now)&&!document.querySelector('dialog[open]'))location.reload()};document.addEventListener('visibilitychange',f);setInterval(f,6e5)}
render();
(async()=>{const err=()=>{if(!P||!C||!Y)$('esub').textContent=$('sub').textContent="Tes chiffres ne se chargent pas. Vérifie ta connexion internet."};
 try{({db,assets}=await window.BASE);setTimeout(err,10000);window.surPhoto=()=>render();
 db.doc('reglages/bourse').onSnapshot(s=>{bo=s.exists?s.data():null;render()},()=>{});
 db.collection('produits').onSnapshot(s=>{P=s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>a.ordre-b.ordre);render()},err);
 for(const[n,f]of[['categories',l=>{C=l.sort((a,b)=>a.ordre-b.ordre)}],['paiements',l=>Y=l]])db.collection(n).onSnapshot(s=>{f(s.docs.map(d=>({...d.data(),id:d.id})));render()},err);
 db.collection('anniversaires').onSnapshot(s=>{N=s.docs.map(d=>({...d.data(),id:d.id}));carteN()},()=>{});
 db.collection('bilans').onSnapshot(s=>{B=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));render()},err);
 db.doc('reglages/cartes').onSnapshot(s=>{K=s.exists?s.data().l||[]:[];dessK()},()=>{});
 db.doc('reglages/hors').onSnapshot(s=>{hors=s.exists?s.data().mois:{};render()},err);
 db.doc('reglages/restes').onSnapshot(s=>{restes=s.exists?s.data().mois:{};render()},err);
 db.doc('reglages/solde').onSnapshot(s=>{solde=s.exists?s.data().mois:{};sbase=s.exists?s.data().base||{}:{};render()},err);
 db.doc('reglages/salaire').onSnapshot(s=>{sal=s.exists?s.data().montant:null;render()},err);
 db.collection('suivi').onSnapshot(s=>{T=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));render()},err);
 db.doc('reglages/soin').onSnapshot(s=>{if(s.exists)budget=s.data().budget;render()},err)}catch(e){err()}})();
}