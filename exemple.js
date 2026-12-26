// Faux chiffres de la version d'essai. Aucun n'est réel.
window.EXEMPLE=()=>{
 const n=new Date(),p=x=>String(x).padStart(2,'0'),M=k=>{const d=new Date(n.getFullYear(),n.getMonth()+k,1);return d.getFullYear()+'-'+p(d.getMonth()+1)},m=M(0),s=M(1),j=p(Math.max(1,n.getDate()-1));
 const c=(nom,montant,ordre,x)=>({nom,montant,ordre,mois:{},detail:'',...x}),y=(nom,montant,cat,date,paye,rep=0)=>({nom,montant,cat,date,mois:date.slice(0,7),paye,rep});
 const q=(nom,marque,prix,magasin,ordre,x)=>({nom,marque,prix,magasin,ordre,qte:1,duree:2,bas:false,taille:'',...x});
 return{
 'reglages/salaire':{montant:1500},'reglages/soin':{budget:80},'reglages/cartes':{l:[{nom:'Magasin exemple',valeur:10,total:5,util:2}]},
 'categories/epargne':c('Épargne',200,1,{plus:50,nomPlus:'Aide exemple',avoir:{e:1000,a:200,c:180}}),
 'categories/courses':c('Courses',220,2),'categories/plaisir':c('Plaisir',120,3),'categories/imprevus':c('Imprévus',100,4),'categories/soin':c('Soin et nettoyage',80,5),
 'categories/loyer':c('Charges fixes',400,6),'categories/transport':c('Transport',50,7),'categories/abos':c('Abonnements',30,8),'categories/ci':c('Famille',40,9),
 ['paiements/e1']:y('Marché',32.5,'courses',m+'-'+j,true),['paiements/e2']:y('Cinéma',11,'plaisir',m+'-'+j,true),
 ['paiements/e3']:y('Loyer exemple',350,'loyer',s+'-05',false,1),['paiements/e4']:y('Internet exemple',20,'loyer',m+'-28',false,1),['paiements/e5']:y('Musique exemple',10,'abos',m+'-28',false,1),
 'anniversaires/a':{nom:'Prénom exemple',jour:'03-15',budget:30,idees:['Un livre']},
 'produits/a':q('Gel douche','Exemple',4,'Supermarché',1),'produits/b':q('Crème visage','Exemple',12,'Pharmacie',2),'produits/c':q('Liquide vaisselle','Exemple',2.5,'Action',3),
 ['suivi/'+m+'_a']:{pid:'a',mois:m,s:'achete',prix:4,date:m+'-'+j}}};
