import {ouvrirDrive,cleRecette,clePersonnelle,cheminsPartages} from './drive-personnel.js'
import {groupesRecus} from './carnet.js'
import {categories,recevoirClassement} from './categories.js'

const $=id=>document.getElementById(id)
const normaliser=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/œ/g,'oe').replace(/[^a-z0-9]+/g,' ').trim()
const lignes=s=>s.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
const publicDev=[
 {titre:'Champagne, poire & vanille',type:'entremets'},
 {titre:'Velouté de carottes au cumin',type:'entree',categorie:'Entrée',temps:'30 min',
  ingredients:'500 g de carottes, 1 oignon, 60 cl de bouillon, 1 c. à café de cumin et 1 c. à soupe d’huile d’olive.',
  etapes:['Émince l’oignon et coupe les carottes en rondelles.','Fais revenir l’oignon dans l’huile avec le cumin. Ajoute les carottes et le bouillon.','Laisse mijoter 20 min puis mixe finement.']},
 {titre:'Risotto au citron et aux petits pois',type:'plat',categorie:'Plat',temps:'35 min',
  ingredients:'300 g de riz arborio, 1 l de bouillon chaud, 200 g de petits pois, 1 citron, 40 g de parmesan et 20 g de beurre.',
  etapes:['Fais nacrer le riz dans le beurre.','Incorpore le bouillon louche après louche pendant 18 min. Ajoute les petits pois à mi-cuisson.','Hors du feu, ajoute le parmesan et le zeste du citron.']},
 {titre:'Crumble aux pommes et à la cannelle',type:'dessert',categorie:'Dessert',temps:'40 min',
  ingredients:'4 pommes, 100 g de farine, 60 g de beurre froid, 50 g de sucre roux et 1 c. à café de cannelle.',
  etapes:['Préchauffe le four à 180 °C. Coupe les pommes en dés et répartis-les dans un plat.','Sable la farine avec le beurre, le sucre et la cannelle. Répartis sur les pommes.','Enfourne 30 min, jusqu’à ce que le dessus soit doré.']}
]
const local='mr-accueil-dev:favoris-invite'
export function initialiser({session,ouvrir,connecter,discussion,expire,saisie,invalider}){
 const main=$('accueil'),bloc=$('bibliotheque'),info=$('infoAccueil'),autres=$('autresPlats')
 const recherche=$('recherchePlat'),type=$('typePlat'),gerer=$('gererCarnet'),relire=$('relireAccueil')
 const liens=[...bloc.querySelectorAll('.rayons a')],titre=document.title
 const parts=document.querySelector('.stats [data-k="2"]')
 const maj=()=>{
  $('photoAccueil').src=$('cover').src
  $('partsAccueil').textContent='≈ '+parts.textContent+' parts'
 }
 const observateur=new MutationObserver(maj)
 observateur.observe($('cover'),{attributes:true,attributeFilter:['src']})
 observateur.observe(parts,{childList:true,subtree:true,characterData:true})
 maj()
 $('resumePlat').textContent=document.querySelector('.intro small').textContent
 let rayon,requete,favoris=[],lecture=false,enCours=false,dernier='#publiques'
 const cleTypes=local+':categories'
 const classement=categories({session,rafraichir:afficher,async enregistrer(json,avant){
  const s=session()
  if(!s){
   if((localStorage.getItem(cleTypes)||'')!==avant)throw Error()
   localStorage.setItem(cleTypes,json)
   return
  }
  const {drive,relais}=await espace(s,s.abort.signal)
  const data=await drive.lire()
  if((data.classement||'')!==avant)throw Error()
  await drive.enregistrer({...data,classement:json})
  if(drive.lecteurs.length&&JSON.stringify(await cheminsPartages(avant,data.recettes))!==
     JSON.stringify(await cheminsPartages(json,data.recettes))){
   try{
    const {id:precedent}=await relais('etat')
    if(precedent){
     const contenu=await drive.partage(true)
     if(contenu.lecteurs.length)await relais('publier',{precedent,...contenu})
    }
   }catch{
    if(session()===s)alert('Classement enregistré. Actualise les accès dans Partager pour transmettre le classement aux nouveaux lecteurs.')
   }
  }
 }})
 for(const [i,r] of publicDev.entries()){
  if(!i){r.carte=$('vedette');r.coeur=$('aimerPlat')}
  else{
   const carte=document.createElement('article')
   // Seuls les textes statiques des trois fiches de démonstration alimentent ce gabarit.
   carte.innerHTML=`<div class="famille">${r.categorie} · Essai</div><h2>${r.titre}</h2>
   <p>${r.temps} · Facile · 4 parts</p><details><summary>Voir la recette</summary>
   <h3>Ingrédients</h3><p>${r.ingredients}</p><h3>Préparation</h3>
   <ol>${r.etapes.map(e=>'<li>'+e+'</li>').join('')}</ol></details>`
   const coeur=$('aimerPlat').cloneNode(true)
   coeur.removeAttribute('id')
   carte.append(coeur)
   $('essais').append(carte)
   r.carte=carte;r.coeur=coeur
  }
  r.coeur.onclick=()=>basculer(r)
 }
 function afficher(){
  const mots=normaliser(recherche.value).split(' ')
  const visible=(texte,c)=> (!type.value||type.value===c.id||type.value===c.parent)&&mots.every(m=>normaliser(texte+' '+c.nom).includes(m))
  let nombre=0
  for(const r of publicDev){
   const aime=favoris.includes(r.titre)
   r.coeur.setAttribute('aria-pressed',String(aime))
   r.coeur.setAttribute('aria-label',(aime?'Retirer des favoris · ':'Ajouter aux favoris · ')+r.titre)
   r.coeur.disabled=enCours
   const c=classement.classer(r.carte.querySelector('.textePlat')||r.carte,'public:'+r.type+':'+r.titre,r.titre,r.type)
   r.carte.querySelector('.famille').textContent=c.nom+(r.etapes?' · Essai':'')
   r.carte.hidden=!(rayon==='#publiques'||rayon==='#favoris'&&aime)||!visible(r.titre+' '+(r.ingredients||$('resumePlat').textContent),c)
   if(!r.carte.hidden)nombre++
  }
  for(const g of autres.children){
   const items=[...g.querySelectorAll('li')]
   for(const li of items){
    const titre=li.firstChild.textContent
    const c=classement.classer(li,li.dataset.cle,titre)
    li.hidden=!visible(titre+' '+(g.querySelector('h3')?.textContent||''),c)
    if(!li.hidden)nombre++
   }
   g.hidden=!!items.length&&items.every(li=>li.hidden)
  }
  const filtre=!!(recherche.value||type.value)
  $('effacerFiltres').hidden=!filtre
  info.textContent=lecture||(nombre?(filtre?nombre+' résultat'+(nombre>1?'s':''):''):
   filtre?'Aucune recette ne correspond.':rayon==='#favoris'?'Utilise le cœur pour retrouver tes recettes ici.':'Aucune recette pour le moment.')
 }
 function liste(textes){
  const ul=document.createElement('ul')
  for(const t of textes){
   const li=document.createElement('li')
   li.textContent=t
   ul.append(li)
  }
  autres.append(ul)
 }
 async function espace(s,signal,creer=true){
  async function api(route,body={}){
   const rep=await fetch('/api/'+route,{method:'POST',headers:{Authorization:'Bearer '+s.identite,'Content-Type':'application/json'},
    signal:AbortSignal.any([signal,AbortSignal.timeout(35000)]),cache:'no-store',redirect:'error',body:JSON.stringify(body)})
   if(!rep.ok)throw Object.assign(Error(),{status:rep.status})
   return rep.json()
  }
  const c=await api('compte')
  signal.throwIfAborted()
  if(!c.profil||c.email?.toLowerCase()!==s.email.toLowerCase()||!['membre','admin','superadmin'].includes(c.role))
   throw Error('inscription')
  const drive=await ouvrirDrive({jeton:s.token,profil:c.profil,origine:location.origin,signal,creer,avecClassement:true})
  return {drive,relais:(action,data={})=>api('partages',{action,...data})}
 }

 function erreur(e,s){
  if(e.status===401||e.code===401){expire(s);return}
  lecture=e.message==='inscription'?'Ouvre ton espace pour vérifier ton inscription.':'Lecture ou enregistrement impossible. Actualise puis réessaie.'
  gerer.hidden=false
  relire.hidden=false
 }
 async function charger(){
  requete?.abort()
  requete=new AbortController()
  const {signal}=requete,s=session()
  autres.replaceChildren()
  autres.className=rayon==='#partagees'?'recues':rayon==='#personnelles'?'personnelles':''
  favoris=[]
  lecture=''
  gerer.hidden=rayon==='#publiques'||(!s&&rayon==='#favoris')
  gerer.textContent=s?'Mes recettes et partages':'Se connecter'
  relire.hidden=!s||rayon==='#publiques'
  classement.charger('',false)
  if(!rayon){afficher();return}
  if(!s){
   try{classement.charger(localStorage.getItem(cleTypes)||'')}catch{classement.charger()}
   if(rayon==='#personnelles'||rayon==='#partagees')lecture='Connecte-toi pour accéder à ces recettes.'
   else{
    try{favoris=lignes(localStorage.getItem(local)||'')}catch{}
    if(rayon==='#favoris'&&favoris.length)lecture='Favoris de cet appareil, sans compte.'
   }
   afficher()
   return
  }
  lecture=rayon==='#publiques'?'':'Lecture du carnet…'
  afficher()
  try{
   const {drive,relais}=await espace(s,signal,rayon!=='#publiques')
   signal.throwIfAborted()
   if(!drive){classement.charger();afficher();return}
   const data=await drive.lire()
   signal.throwIfAborted()
   classement.charger(data.classement)
   if(rayon==='#partagees'){
    const {vue,message,entrees}=await groupesRecus(drive,relais,signal,discussion())
    signal.throwIfAborted()
    const nouveau=recevoirClassement(data.classement,entrees)
    if(nouveau!==data.classement){
     const relu=await drive.enregistrer({...data,classement:nouveau})
     signal.throwIfAborted()
     classement.charger(relu.classement)
    }
    autres.append(vue)
    lecture=message
   }else{
    favoris=lignes(data.favoris)
    if(rayon==='#personnelles')liste(lignes(data.recettes))
    if(rayon==='#favoris')liste(favoris.filter(t=>!publicDev.some(r=>r.titre===t)))
    lecture=''
   }
   // Les libellés privés et adresses des auteurs ne sont pas copiés dans le classement.
   const index=new Map(data.classement?JSON.parse(data.classement).choix:[])
   await Promise.all([...autres.querySelectorAll('li')].map(async li=>{
    const titre=li.firstChild.textContent
    li.dataset.cle=rayon==='#personnelles'?await clePersonnelle(titre,index):
     await cleRecette(rayon,rayon==='#partagees'?li.closest('section').querySelector('h3').textContent:'Ingrédients',titre)
   }))
  }catch(e){if(!signal.aborted)erreur(e,s)}
  if(!signal.aborted)afficher()
 }
 async function basculer(r){
  if(enCours)return
  const s=session(),ajout=!favoris.includes(r.titre)
  const modifier=texte=>{
   if(!ajout)return texte.split('\n').filter(t=>t.trim()!==r.titre).join('\n')
   return lignes(texte).includes(r.titre)?texte:texte+(texte&&!texte.endsWith('\n')?'\n':'')+r.titre
  }
  if(!s){
   try{
    const texte=modifier(localStorage.getItem(local)||'')
    localStorage.setItem(local,texte)
    favoris=lignes(texte)
    lecture=ajout?'Favori ajouté sur cet appareil.':'Favori retiré de cet appareil.'
   }catch{lecture='Stockage local indisponible.'}
   afficher()
   return
  }
  if(saisie()){info.textContent='Termine la saisie dans ton carnet avant de modifier les favoris.';return}
  enCours=true
  lecture='Enregistrement du favori…'
  afficher()
  try{
   const {signal}=s.abort
   const {drive}=await espace(s,signal)
   const data=await drive.lire()
   signal.throwIfAborted()
   if(saisie())throw Error()
   const relu=await drive.enregistrer({...data,favoris:modifier(data.favoris)})
   signal.throwIfAborted()
   if(!saisie())invalider()
   await charger()
   if(session()===s&&['#favoris','#publiques'].includes(rayon)&&!lecture)
    lecture=lignes(relu.favoris).includes(r.titre)?'Favori ajouté au carnet.':'Favori retiré du carnet.'
  }catch(e){if(session()===s)erreur(e,s)}
  finally{enCours=false;if(rayon)afficher()}
 }
 function reset(){recherche.value=type.value=''}
 function navigation(){
  const hash=location.hash||'#publiques',avant=rayon
  rayon=liens.find(a=>a.hash===hash)?.hash
  if(rayon&& !$('reader').hidden)$('exit').click()
  main.classList.toggle('enAccueil',!!rayon)
  bloc.hidden=!rayon
  document.title=rayon?'DEV · MesRecettes · Le carnet de recettes':titre
  if(rayon){
   dernier=rayon
   for(const a of liens){
    if(a.hash===rayon)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
   }
   if(avant!==rayon)reset()
   scrollTo({top:0,behavior:'instant'})
  }else if(avant){
   $('retourCarnet').hash=dernier
   if(hash==='#recette')scrollTo({top:0,behavior:'instant'})
   else document.getElementById(hash.slice(1))?.scrollIntoView()
  }
  charger()
 }
 gerer.onclick=()=>session()?ouvrir():connecter()
 relire.onclick=charger
 recherche.oninput=type.onchange=afficher
 $('effacerFiltres').onclick=()=>{reset();afficher();recherche.focus()}
 addEventListener('hashchange',navigation)
 addEventListener('compteCuisine',()=>{classement.fermer();reset();charger()})
 $('carnet').addEventListener('close',()=>{if(rayon)charger()})
 $('nouvelleNote').addEventListener('click',()=>{
  if(rayon){location.hash='recette';navigation()}
 },true)
 navigation()
}
