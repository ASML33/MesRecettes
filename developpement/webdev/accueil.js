import {ouvrirDrive,cleRecette,clePersonnelle,cheminsPartages} from './drive-personnel.js'
import {fermerFiche,afficherPhoto,creerFiche,initialiserFiches,commandes,details,signature,voir,lienPublic,actualiser} from './fiches.js'
import {groupesRecus} from './carnet.js'
import {categories,recevoirClassement} from './categories.js'
import {suiviRecettes} from './progression.js'
import {boutonPartage,partageSimple} from './impression.js'

const $=id=>document.getElementById(id)
const normaliser=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/œ/g,'oe').replace(/[^a-z0-9]+/g,' ').trim()
const lignes=s=>s.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
const publicDev=[
 {titre:'Champagne, poire & vanille',type:'entremets'},
 {id:'veloute',titre:'Velouté de carottes au cumin',type:'entree',categorie:'Entrée',temps:'30 min',
  ingredients:'500 g de carottes, 1 oignon, 60 cl de bouillon, 1 c. à café de cumin et 1 c. à soupe d’huile d’olive.',
  etapes:['Émince l’oignon et coupe les carottes en rondelles.','Fais revenir l’oignon dans l’huile avec le cumin. Ajoute les carottes et le bouillon.','Laisse mijoter 20 min puis mixe finement.']},
 {id:'risotto',titre:'Risotto au citron et aux petits pois',type:'plat',categorie:'Plat',temps:'35 min',
  ingredients:'300 g de riz arborio\n1 l de bouillon chaud\n200 g de petits pois\n1 citron\n40 g de parmesan\n20 g de beurre',
  detailsEtapes:[
   {phase:'Préparation',titre:'Fais nacrer le riz',ingredients:['300 g de riz arborio','20 g de beurre']},
   {phase:'Cuisson',titre:'Ajoute le bouillon progressivement',ingredients:['1 l de bouillon chaud','200 g de petits pois']},
   {phase:'Finition',titre:'Parfume le risotto',ingredients:['40 g de parmesan','Le zeste de 1 citron']}
  ],
  etapes:['Fais nacrer le riz dans le beurre.','Incorpore le bouillon louche après louche pendant 18 min. Ajoute les petits pois à mi-cuisson.','Hors du feu, ajoute le parmesan et le zeste du citron.']},
 {id:'crumble',titre:'Crumble aux pommes et à la cannelle',type:'dessert',categorie:'Dessert',temps:'40 min',
  ingredients:'4 pommes, 100 g de farine, 60 g de beurre froid, 50 g de sucre roux et 1 c. à café de cannelle.',
  etapes:['Préchauffe le four à 180 °C. Coupe les pommes en dés et répartis-les dans un plat.','Sable la farine avec le beurre, le sucre et la cannelle. Répartis sur les pommes.','Enfourne 30 min, jusqu’à ce que le dessus soit doré.']}
]
const local='mr-accueil-dev:favoris-invite'
export function initialiser({session,reprise,connecter,discussion,expire,saisie,invalider,suivi}){
 initialiserFiches(discussion)
 const installerSuivi=suiviRecettes(suivi)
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
 const resume=document.querySelector('.intro small').textContent
 const bouton=$('vueCarnet'),menu=$('rubriques'),defaut='#toutes'
 let cache=null,attente=null,restauration=false
 function memoriser(){
  if(!attente||!session())return
  const v=attente
  attente=null
  try{if(!suivi.choisir(v))attente=v}
  catch{info.textContent='Filtre non enregistré sur cet appareil.'}
 }
 addEventListener('etapesCuisine',()=>{
  if(!session()||suivi.filtre()===undefined)return
  if(attente){queueMicrotask(memoriser);return}
  if(restauration&&rayon&&connue(suivi.filtre())){
   restauration=false
   if(rayon!==suivi.filtre()){
    montrer(suivi.filtre())
    if(lectureActive&&!cache)return
    charger(null,false,true)
   }
  }
 })
 let rayon,requete,favoris=[],lecture=false,enCours=false,dernier=defaut
 const connue=v=>liens.some(a=>a.hash===v)
 function bascule(ouvert){
  menu.hidden=!ouvert
  bouton.setAttribute('aria-expanded',String(ouvert))
 }
 function montrer(v){
  rayon=dernier=connue(v)?v:defaut
  for(const a of liens){
   if(a.hash===rayon){
    a.setAttribute('aria-current','page')
    bouton.replaceChildren(a.querySelector('svg').cloneNode(true))
    bouton.dataset.vue=rayon.slice(1)
    bouton.title=bouton.ariaLabel=a.textContent
   }else a.removeAttribute('aria-current')
  }
  for(const a of main.querySelectorAll('.brandIcon,.logo,#retourCarnet'))a.hash=rayon
  gerer.hidden=!!session()||!['#personnelles','#secretes','#partagees'].includes(rayon)
  relire.hidden=!session()
 }
 bouton.onclick=()=>bascule(menu.hidden)
 document.addEventListener('click',e=>{if(!menu.contains(e.target)&&!bouton.contains(e.target))bascule(false)})
 document.addEventListener('focusin',e=>{if(!menu.contains(e.target)&&e.target!==bouton)bascule(false)})
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){bascule(false);bouton.focus()}})
 for(const a of liens)a.onclick=e=>{
  e.preventDefault()
  bascule(false)
  bouton.focus()
  reset()
  history.replaceState(null,'',location.pathname+location.search)
  restauration=false
  montrer(a.hash)
  if(session()){attente=a.hash;memoriser()}
  charger(a.hash)
 }
 const creer=$('creerAccueil'),vide=$('accueilVide')
 function nouvelle(){
  if(!$('ficheLecture').hidden&&!$('editionFiche').hidden){
   $('etatFiche').textContent='Termine ta modification ou reviens au carnet avant de créer une autre fiche.'
   $('etatFiche').scrollIntoView({block:'nearest'})
   return
  }
  const s=session()
  if(!s){
   $('accountPanel').addEventListener('close',()=>{if(session())nouvelle()},{once:true})
   connecter()
   return
  }
  if(saisie()){alert('Enregistre ou ferme ta saisie dans le tableau de bord.');return}
  creerFiche(s,()=>{
   if(session()!==s)return
   invalider()
   cache=null
   reset()
   const perso=liens.find(a=>a.hash==='#personnelles')
   if(rayon)perso.click()
   else location.hash=perso.hash
  })
 }
 creer.onclick=nouvelle
 document.addEventListener('nouvelleRecette',nouvelle)
 function expliquer(filtre){
  const pages={
   '#toutes':['Ton carnet est vide','Tu retrouveras ici tes recettes, les recettes publiques et celles que les autres membres partagent avec toi.'],
   '#personnelles':['Ta première recette',session()?'Crée une fiche pour retrouver tes ingrédients et tes étapes sur tous tes appareils.':'Connecte-toi avec Google pour créer une recette ou retrouver tes fiches personnelles.'],
   '#secretes':['Aucune recette secrète',session()?'Coche « Recette secrète » dans une fiche personnelle pour la garder privée.':'Connecte-toi pour retrouver tes recettes secrètes.'],
   '#favoris':['Aucun favori','Ouvre le menu ⋯ d’une recette et touche le cœur pour la retrouver ici.'],
   '#publiques':['Aucune recette publique','Les recettes publiées ici seront accessibles à tous, même sans compte.'],
   '#partagees':['Aucune recette reçue',session()?'Donne ton surnom MesRecettes ou ton adresse e-mail à un autre membre pour qu’il puisse partager ses recettes avec toi.':'Connecte-toi pour retrouver les recettes que d’autres membres ont partagées avec toi.']
  }
  const [titre,aide]=filtre?['Aucun résultat',type.value?'Aucune recette ne correspond dans « '+type.selectedOptions[0].textContent+' ». Essaie une autre catégorie ou efface les filtres.':'Vérifie le titre ou efface les filtres pour retrouver tes recettes.']:pages[rayon]
  $('titreVide').textContent=titre
  $('aideVide').textContent=aide
  $('symboleVide').replaceChildren((filtre?recherche.parentElement:bouton).querySelector('svg').cloneNode(true))
 }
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
  const relu=await drive.enregistrer({...data,classement:json})
  if(session()===s)retenir(s,relu)
  try{await actualiser(s,relu)}
  catch{if(session()===s)alert('Classement enregistré. Dans Partage, actualise les accès pour transmettre le classement.')}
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
 function lire(r,nom,id,photo,proprietaire,categorie){
  voir(r,nom,photo,proprietaire,categorie)
  if(id)installerSuivi($('contenuLecture'),id,r.titre,r.etapes)
 }
 // Mesurer le contenu naturel, indépendamment de la hauteur imposée au bouton.
 const hauteurs=new ResizeObserver(()=>{
  let hauteur=0
  for(const corps of bloc.querySelectorAll('.corpsLigne'))
   hauteur=Math.max(hauteur,corps.getBoundingClientRect().height)
  bloc.style.setProperty('--hauteurLigne',hauteur+'px')
 })
 function ligne(carte,titre,ouvrir,infos,photo){
  const lien=document.createElement(ouvrir?'button':'a')
  if(ouvrir)lien.onclick=ouvrir
  else lien.href='#recette'
  lien.className='ouvrirLigne'
  lien.title=titre
  const outils=document.createElement('button'),actions=document.createElement('div')
  outils.className='optionsLigne'
  outils.textContent='⋯'
  outils.title='Options de '+titre
  outils.setAttribute('aria-label',outils.title)
  outils.setAttribute('aria-expanded','false')
  actions.className='actionsLigne'
  actions.hidden=true
  outils.onclick=()=>{
   actions.hidden=!actions.hidden
   outils.setAttribute('aria-expanded',String(!actions.hidden))
  }
  function texte(parent,classe,valeur){
   const el=document.createElement('span')
   el.className=classe
   if(valeur!=null)el.append(valeur)
   parent.append(el)
   return el
  }
  const corps=texte(lien,'corpsLigne')
  if(infos?.secrete){
   const badge=texte(corps,'cadenas')
   badge.title='Recette secrète'
   badge.setAttribute('role','img')
   badge.setAttribute('aria-label',badge.title)
   badge.append(menu.querySelector('[href="#secretes"] svg').cloneNode(true))
  }
  const vignette=texte(corps,'vignette',photo)
  if(!photo)vignette.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 19h20M3 16a9 9 0 0 1 18 0ZM12 7V4m-2 0h4"/></svg>'
  const libelle=texte(corps,'libelleLigne')
  texte(libelle,'famille')
  texte(libelle,'titreLigne',titre)
  const meta=texte(libelle,'metaLigne')
  function detail(nom,d,valeur){
   const champ=texte(meta,'')
   champ.title=nom
   champ.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
   champ.setAttribute('aria-label',nom+' '+(valeur?.textContent||valeur||'non renseigné'))
   champ.append(valeur||'—')
  }
  detail('Durée','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',infos?.temps)
  detail('Difficulté','M5 20v-4m6 4V10m6 10V4',infos?.difficulte)
  detail('Nombre de personnes','M2 19h20M3 16a9 9 0 0 1 18 0ZM12 7V4m-2 0h4',infos?.personnes)
  carte.replaceChildren(lien,outils,actions)
  return actions
 }
 for(const [i,r] of publicDev.entries()){
  const url=new URL(r.etapes?'#demo='+r.id:'#recette',location.href).href
  r.carte=i?document.createElement('article'):$('vedette')
  r.coeur=i?$('aimerPlat').cloneNode(true):$('aimerPlat')
  if(i){
   r.coeur.removeAttribute('id')
   $('essais').append(r.carte)
  }
  const cible=ligne(r.carte,r.titre,i?()=>lire({...r,url},'MesRecettes',r.id):null,
   i?{personnes:'4 pers.',temps:r.temps,difficulte:'Facile'}:
    {personnes:$('partsAccueil'),temps:'Sur 2 jours',difficulte:'Technique'},i?null:$('photoAccueil'))
  cible.append(r.coeur)

  r.coeur.onclick=()=>basculer(r)
  cible.append(boutonPartage(r.titre,()=>partageSimple(r.etapes?r:{titre:r.titre,entiere:true},url)))
  signature(r.carte.querySelector('.actionsLigne'),'MesRecettes')
 }
 const plus=$('plusAccueil'),popup=$('chargementAccueil')
 let fiches=[],limite=10,lectureActive=false,pagePrete=document.readyState==='complete'
 function chargement(){
  popup.hidden=!rayon||pagePrete&&!lectureActive&&!reprise()
 }
 addEventListener('load',()=>{pagePrete=true;chargement()},{once:true})
 addEventListener('finRepriseCuisine',()=>{chargement();if(location.hash.startsWith('#fiche=')&&$('ficheLecture').hidden)navigation()})
 plus.onclick=()=>{limite+=10;afficher()}
 let ouverte=null
 const dialogue=$('ficheLecture')
 dialogue.addEventListener('close',()=>{if(dialogue.hidden)ouverte=null})
 async function presenter(f,detail,compte,item,photo){
  const position=!dialogue.hidden?scrollY:0
  lire(detail,f.auteur||compte?.surnom,f.id,photo,f.perso?compte:null,classement.categorie(f.cle).nom)
  if(position)scrollTo({top:position,behavior:'instant'})
  dialogue.proprietaire=compte?.email
  ouverte=f.perso||f.stockage?{titre:f.titre,tour:dialogue.tour,compte}:null
  if(f.perso&&item&&location.hostname==='mesrecettes-dev.laurent-068.workers.dev'&&new URLSearchParams(location.search).get('controlePhotos')==='1'){
   const bilan=document.createElement('p')
   bilan.setAttribute('role','status')
   bilan.style.whiteSpace='pre-line'
   bilan.textContent='Contrôle des photos dans Drive…'
   $('contenuLecture').prepend(bilan)
   try{
    const resultat=await f.stockage.controlerPhotos(item)
    if(compte===session()&&bilan.isConnected)bilan.textContent=resultat
   }catch(e){
    if(compte===session()&&bilan.isConnected)bilan.textContent=['AbortError','TimeoutError'].includes(e.name)
     ?'Contrôle interrompu. Ferme la fiche, actualise le carnet puis rouvre la fiche.':e.message
   }
  }
 }
 function afficher(){
  const utilises=new Set()
  function compter(c){utilises.add(c.id);if(c.parent)utilises.add(c.parent)}
  const mots=normaliser(recherche.value).split(' ')
  const visible=(texte,c)=> (!type.value||type.value===c.id||type.value===c.parent)&&mots.every(m=>normaliser(texte+' '+c.nom).includes(m))
  let nombre=0
  for(const r of publicDev){
   const aime=favoris.includes(r.titre)
   r.coeur.setAttribute('aria-pressed',String(aime))
   r.coeur.setAttribute('aria-label',(aime?'Retirer des favoris · ':'Ajouter aux favoris · ')+r.titre)
   r.coeur.disabled=enCours
   const c=classement.classer(r.carte.querySelector('.actionsLigne'),'public:'+r.type+':'+r.titre,r.titre,r.type)
   r.carte.querySelector('.famille').textContent=c.nom.replace(' · ',' / ')
   const incluse=rayon==='#publiques'||rayon==='#toutes'||rayon==='#favoris'&&aime
   if(incluse)compter(c)
   r.carte.hidden=!incluse||!visible(r.titre+' '+(r.ingredients||resume),c)
   if(!r.carte.hidden)r.carte.hidden=++nombre>limite
  }
  let precedent
  for(const f of fiches){
   const c=classement.categorie(f.cle)
   compter(c)
   const incluse=visible(f.titre+' '+(f.auteur||''),c)&&++nombre<=limite
   if(!incluse){f.li?.remove();f.li=null;continue}
   if(!f.li){
    f.li=document.createElement('li')
    const recette=f.discussion||f.contenu||{titre:f.titre}
    const compte=session(),item=f.stockage?.parTitre.get(f.titre)
    const photo=item?p=>f.stockage.photo(item,p):null
    f.photo=photo
    f.charger=()=>item&&f.leger?f.stockage.fiche(item):recette
    const actions=ligne(f.li,f.titre,async()=>{
     try{
      const detail=await f.charger()
      if(f.li?.isConnected&&compte===session()){
       presenter(f,detail,compte,item,photo)
      }
     }catch(e){if(compte===session())alert(e.message)}
    },{
     secrete:f.secrete,
     personnes:recette.infos?.personnes?recette.infos.personnes+' pers.':null,
     temps:recette.infos?.minutes?recette.infos.minutes+' min':null,
     difficulte:recette.infos?.difficulte
    })
    if(item?.miniature){
     const cible=f.li.querySelector('.vignette')
     photo(item.miniature).then(blob=>{
      if(!cible.isConnected||session()!==compte)return
      const img=new Image()
      img.alt=''
      cible.replaceChildren(img)
      afficherPhoto(img,blob)
      f.li.classList.add('illustree')
     }).catch(()=>{}) // Conserver le pictogramme de secours.
    }
    if(f.perso)commandes(actions,session(),f)
    if(f.discussion?.etapes)actions.append(boutonPartage(f.titre,()=>partageSimple(f.discussion)))
    if(f.discussion)actions.append(discussion().bouton(f.discussion,true))

   }
   if(!f.li.parentNode)f.liste.insertBefore(f.li,precedent?.parentNode===f.liste?precedent.nextSibling:f.liste.firstChild)
   precedent=f.li
   const actions=f.li.querySelector('.actionsLigne')
   if(!f.perso)classement.classer(actions,f.cle,f.titre)
   f.li.querySelector('.famille').textContent=c.nom.replace(' · ',' / ')
   if((f.perso||f.auteur)&&!f.li.querySelector('.signatureFiche'))signature(actions,f.auteur||session()?.surnom||'Moi')
  }
  for(const g of autres.children)g.hidden=!!(g.matches('ul')||g.querySelector('ul'))&&!g.querySelector('li')
  plus.hidden=nombre<=limite
  if(classement.filtrer(utilises))return afficher()
  hauteurs.disconnect()
  for(const corps of bloc.querySelectorAll('.corpsLigne'))hauteurs.observe(corps)
  const filtre=!!(recherche.value||type.value)
  $('effacerFiltres').hidden=!filtre
  creer.hidden=rayon!=='#personnelles'
  const acces=!session()&&['#personnelles','#secretes','#partagees'].includes(rayon)
  vide.hidden=!rayon||!!nombre||!!lecture
  if(!vide.hidden)expliquer(filtre&&!acces)
  info.textContent=lecture||(nombre&&filtre?nombre+' résultat'+(nombre>1?'s':''):'')
 }
 async function espace(s,signal,creer=true,lectureImmediate=false){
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
  if(s.appliquerCompte)s.appliquerCompte(c)
  else s.surnom=c.surnom
  const drive=await ouvrirDrive({avecFiches:true,jeton:s.token,profil:c.profil,origine:location.origin,signal,sessionSignal:s.abort.signal,creer,avecClassement:true,lectureImmediate})
  return {drive,relais:(action,data={})=>action==='recues'?api('diffusion',{action}):api('partages',{action,...data})}
 }

 function erreur(e,s){
  if(e.status===401||e.code===401){expire(s);return}
  lecture=e.message==='inscription'?'Compte inactif. Déconnecte-toi puis reconnecte-toi avec Google.':'Lecture ou enregistrement impossible. Actualise puis réessaie.'
  gerer.hidden=!!session()
  relire.hidden=false
 }
 // Cache limité aux fiches privées de la session. Les partages sont toujours relus.
 function retenir(s,{classement,recettes,favoris,fiches,stockage,leger,nouveautes}){
  cache={s,classement,recettes,favoris,fiches,stockage,leger,nouveautes}
 }
 function remplir(data){
  classement.charger(data.classement)
  favoris=lignes(data.favoris)
 }
 async function lignesPourVue(data,signal){
  if(!['#favoris','#personnelles','#secretes','#toutes'].includes(rayon))return
  const favorisSeuls=rayon==='#favoris'
  const privees=details(data)
  const secrets=new Set(privees.filter(r=>r.secrete).map(r=>r.titre))
  const titres=rayon==='#secretes'?lignes(data.recettes).filter(t=>secrets.has(t)):favorisSeuls?lignes(data.favoris).filter(t=>!publicDev.some(r=>r.titre===t)):lignes(data.recettes)
  const liste=document.createElement('ul')
  liste.dataset.privees=''
  if(!favorisSeuls)liste.className='personnelles'
  const index=new Map(data.classement?JSON.parse(data.classement).choix:[])
  const lignesPrivees=await Promise.all(titres.map(async titre=>({
   titre,liste,stockage:data.stockage,leger:data.leger,perso:!favorisSeuls,contenu:privees.find(r=>r.titre===titre),secrete:secrets.has(titre),cle:favorisSeuls?await cleRecette('#favoris','Ingrédients',titre):await clePersonnelle(titre,index),
   id:favorisSeuls?null:await cleRecette('#personnelles',null,titre)
  })))
  signal.throwIfAborted()
  return {liste,lignesPrivees}
 }
 async function preparerLignes(data,signal){
  const lot=await lignesPourVue(data,signal)
  signal.throwIfAborted()
  if(!lot)return
  fiches=lot.lignesPrivees
  autres.append(lot.liste)
 }
 let surveillance=false,chargementCarnet=false
 function disponible(){
  if(document.hidden||!navigator.onLine||!rayon||chargementCarnet||enCours||saisie()||classement.occupe)return false
  if(!$('reader').hidden||document.querySelector('dialog[open]:not(#ficheLecture)')||autres.querySelector('select:focus'))return false
  return dialogue.hidden||ouverte?.tour===dialogue.tour&&ouverte.compte===session()&&$('editionFiche').hidden
 }
 async function surveiller(){
  const avant=cache,s=session(),tour=requete
  if(surveillance||!s||avant?.s!==s||!avant.nouveautes||!disponible())return
  const valide=()=>session()===s&&cache===avant&&tour===requete&&disponible()
  surveillance=true
  try{
   const data=await avant.nouveautes()
   if(!valide())return
   if(!data){
    if(info.textContent==='Actualisation différée. Nouvel essai automatique.')afficher()
    return
   }
   const vue=!dialogue.hidden?ouverte:null
   const lot=await lignesPourVue(data,tour.signal)
   const f=vue&&lot?.lignesPrivees.find(x=>x.titre===vue.titre)
   const item=f?.stockage?.parTitre.get(f.titre)
   const detail=f&&(item?await f.stockage.fiche(item):f.contenu||{titre:f.titre})
   if(!valide()||(!dialogue.hidden?ouverte:null)!==vue)return
   const options=new Set(fiches.filter(x=>x.li?.querySelector('.actionsLigne:not([hidden])')).map(x=>x.cle))
   remplir(data)
   if(lot){
    autres.querySelector('ul[data-privees]')?.remove()
    autres.prepend(lot.liste)
    fiches=[...lot.lignesPrivees,...fiches.filter(x=>!x.liste.hasAttribute('data-privees'))]
   }
   retenir(s,data)
   afficher()
   for(const x of lot?.lignesPrivees||[]){
    if(options.has(x.cle))x.li?.querySelector('.optionsLigne')?.click()
   }
   if(vue){
    if(f)await presenter(f,detail,s,item,item?p=>f.stockage.photo(item,p):null)
    else fermerFiche()
   }
  }catch(e){
   if(valide()&&e.name!=='AbortError')info.textContent='Actualisation différée. Nouvel essai automatique.'
  }finally{surveillance=false}
 }
 setInterval(surveiller,30000)
 document.addEventListener('visibilitychange',surveiller)
 addEventListener('online',surveiller)
 addEventListener('focus',surveiller)
 async function charger(choix=null,restaurer=false,reutiliser=false){
  chargementCarnet=true
  requete?.abort()
  requete=new AbortController()
  const {signal}=requete,s=session()
  lectureActive=!choix&&(!reutiliser||!cache)
  chargement()
  try{await lireCatalogue(choix,restaurer,reutiliser,signal,s)}
  finally{if(!signal.aborted){chargementCarnet=false;lectureActive=false;chargement()}}
 }
 async function lireCatalogue(choix,restaurer,reutiliser,signal,s){
  autres.replaceChildren()
  favoris=[]
  lecture=''
  fiches=[];limite=10;plus.hidden=true
  classement.charger('',false)
  if(!rayon){afficher();return}
  if(!s){
   try{
    if(choix)localStorage.setItem(local+':vue',choix)
    if(restaurer)montrer(localStorage.getItem(local+':vue'))
    classement.charger(localStorage.getItem(cleTypes)||'')
   }catch{classement.charger()}
   if(!['#personnelles','#secretes','#partagees'].includes(rayon)){
    try{favoris=lignes(localStorage.getItem(local)||'')}catch{}
    if(rayon==='#favoris'&&favoris.length)lecture='Favoris de cet appareil, sans compte.'
   }
   afficher()
   return
  }
  if(restaurer){
   restauration=suivi.filtre()===undefined
   if(connue(suivi.filtre()))montrer(suivi.filtre())
  }
  const rapide=(choix||reutiliser)&&cache?.s===s
  if(!rapide){
   lecture='Lecture du carnet…'
   afficher()
  }
  try{
   let drive,relais,data,partages
   if(rapide)data=cache
   else{
    const espaceLu=await espace(s,signal,['#personnelles','#toutes','#partagees'].includes(rayon)||!restaurer&&rayon!=='#publiques',true)
    drive=espaceLu.drive
    relais=espaceLu.relais
    if(!drive){lecture='';classement.charger();afficher();return}
    if(rayon==='#partagees'||rayon==='#toutes'){
     partages=groupesRecus(drive,relais,signal,discussion(),true)
     partages.catch(()=>{}) // L’ouverture peut être annulée pendant la lecture privée.
    }
    data=await (drive.premiereLecture||drive.lire())
    signal.throwIfAborted()
    retenir(s,data)
    if(restaurer&&!suivi.filtre())montrer(data.classement&&JSON.parse(data.classement).vue)
   }
   remplir(data)
   await preparerLignes(data,signal)
   lecture=''
   if(rayon==='#partagees'||rayon==='#toutes'){
    if(rayon==='#partagees')lecture='Lecture des partages…'
    afficher()
    if(!drive){
     const espaceLu=await espace(s,signal,false)
     signal.throwIfAborted()
     drive=espaceLu.drive
     relais=espaceLu.relais
     if(!drive)throw Error()
    }
    const {vue,message,entrees,index}=await (partages||groupesRecus(drive,relais,signal,discussion(),true))
    signal.throwIfAborted()
    if(rapide&&recevoirClassement(data.classement,entrees)!==data.classement){
     data=await drive.lire()
     signal.throwIfAborted()
     classement.charger(data.classement)
    }
    const nouveau=recevoirClassement(data.classement,entrees)
    if(nouveau!==data.classement){
     const relu=await drive.enregistrer({...data,classement:nouveau})
     signal.throwIfAborted()
     classement.charger(relu.classement)
     retenir(s,relu)
    }
    for(const g of vue.children)g.className='recues'
    lecture=message.startsWith('Lecture')?message:''
    autres.append(vue)
    fiches.push(...index)
   }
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
   retenir(s,relu)
   if(!saisie())invalider()
   await charger(null,false,true)
   if(session()===s&&['#favoris','#publiques'].includes(rayon)&&!lecture)
    lecture=lignes(relu.favoris).includes(r.titre)?'Favori ajouté au carnet.':'Favori retiré du carnet.'
  }catch(e){if(session()===s)erreur(e,s)}
  finally{enCours=false;if(rayon)afficher()}
 }
 function reset(){limite=10;recherche.value=type.value=''}
 function navigation(){
  const hash=location.hash||defaut,avant=rayon
  bascule(false)
  const demo=publicDev.find(r=>r.etapes&&hash==='#demo='+r.id)
  rayon=demo||hash.startsWith('#fiche=')?defaut:liens.find(a=>a.hash===hash)?.hash
  if(demo)lire({...demo,url:location.href},'MesRecettes',demo.id)
  if(hash.startsWith('#fiche=')&&!reprise())lienPublic(hash.slice(7),session(),connecter)
  if(rayon&& !$('reader').hidden)$('exit').click()
  main.classList.toggle('enAccueil',!!rayon)
  bloc.hidden=!rayon
  document.title=rayon?'DEV · MesRecettes · Le carnet de recettes':titre
  if(rayon){
   montrer(rayon)
   if(avant!==rayon)reset()
   scrollTo({top:0,behavior:'instant'})
  }else if(avant){
   $('retourCarnet').hash=dernier
   if(hash==='#recette')scrollTo({top:0,behavior:'instant'})
   else document.getElementById(hash.slice(1))?.scrollIntoView()
  }
  charger(null,!location.hash)
 }
 gerer.onclick=()=>connecter()
 relire.onclick=()=>charger()
 recherche.oninput=type.onchange=()=>{limite=10;afficher()}
 $('effacerFiltres').onclick=()=>{reset();afficher();recherche.focus()}
 addEventListener('hashchange',navigation)
 addEventListener('signatureCuisine',({detail:s})=>{
  if(session()!==s)return
  for(const f of fiches){
   const el=f.perso&&f.li?.querySelector('.signatureFiche')
   if(el)el.textContent='Fiche créée par '+s.surnom
  }
 })
 addEventListener('compteCuisine',()=>{
  if(!dialogue.hidden&&dialogue.proprietaire&&session()&&session().email!==dialogue.proprietaire)fermerFiche()
  cache=null;attente=null;restauration=false
  if(location.hash.startsWith('#fiche='))lienPublic(location.hash.slice(7),session(),connecter)
  classement.fermer();reset()
  if(rayon)montrer(connue(location.hash)?location.hash:defaut)
  charger(null,!location.hash)
 })
 $('carnet').addEventListener('lectureCarnet',({detail})=>{
  if(!detail||cache?.recettes!==detail.recettes||cache?.favoris!==detail.favoris)cache=null
 })
 $('carnet').addEventListener('close',()=>{if(rayon&&!cache&&session())charger()})
 $('nouvelleNote').addEventListener('click',()=>{
  if(rayon){location.hash='recette';navigation()}
 },true)
 navigation()
}
