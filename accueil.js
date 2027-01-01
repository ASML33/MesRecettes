import {ouvrirDrive,cleRecette,clePersonnelle,cheminsPartages} from './drive-personnel.js'
import {groupesRecus} from './carnet.js'
import {categories,recevoirClassement} from './categories.js'
import {suiviRecettes} from './progression.js'

const $=id=>document.getElementById(id)
const normaliser=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/œ/g,'oe').replace(/[^a-z0-9]+/g,' ').trim()
const lignes=s=>s.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
const local='mr-accueil:favoris-invite'
export function initialiser({session,reprise,connecter,discussion,expire,saisie,invalider,suivi}){
 const installerSuivi=suiviRecettes(suivi)
 const main=$('accueil'),bloc=$('bibliotheque'),info=$('infoAccueil'),autres=$('autresPlats')
 const recherche=$('recherchePlat'),type=$('typePlat'),gerer=$('gererCarnet'),relire=$('relireAccueil')
 const liens=[...bloc.querySelectorAll('.rayons a')],titre=document.title
 const fichesPrivees=$('vedette')?[{titre:$('vedette').dataset.titre,type:'entremets'}]:[]
 if(fichesPrivees.length){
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
 }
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
  gerer.hidden=!!session()||!['#personnelles','#partagees'].includes(rayon)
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
 for(const r of fichesPrivees){
  r.carte=$('vedette');r.coeur=$('aimerPlat');r.coeur.onclick=()=>basculer(r)
 }
 const plus=$('plusAccueil'),popup=$('chargementAccueil')
 let fiches=[],limite=10,lectureActive=false,pagePrete=document.readyState==='complete'
 function chargement(){
  popup.hidden=!rayon||pagePrete&&!lectureActive&&!reprise()
 }
 addEventListener('load',()=>{pagePrete=true;chargement()},{once:true})
 addEventListener('finRepriseCuisine',chargement)
 plus.onclick=()=>{limite+=10;afficher()}
 function afficher(){
  const utilises=new Set()
  function compter(c){utilises.add(c.id);if(c.parent)utilises.add(c.parent)}
  const mots=normaliser(recherche.value).split(' ')
  const visible=(texte,c)=> (!type.value||type.value===c.id||type.value===c.parent)&&mots.every(m=>normaliser(texte+' '+c.nom).includes(m))
  let nombre=0
  for(const r of fichesPrivees){
   const aime=favoris.includes(r.titre)
   r.coeur.setAttribute('aria-pressed',String(aime))
   r.coeur.setAttribute('aria-label',(aime?'Retirer des favoris · ':'Ajouter aux favoris · ')+r.titre)
   r.coeur.disabled=enCours
   const c=classement.classer(r.carte.querySelector('.textePlat')||r.carte,'fiche:1',r.titre,r.type)
   r.carte.querySelector('.famille').textContent=c.nom+(r.etapes?' · Essai':'')
   const incluse=!!session()&&(rayon==='#personnelles'||rayon==='#toutes'||rayon==='#favoris'&&aime)
   if(incluse)compter(c)
   r.carte.hidden=!incluse||!visible(r.titre+' '+(r.ingredients||$('resumePlat').textContent),c)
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
    f.li.textContent=f.titre
    if(f.discussion)f.li.append(discussion().bouton(f.discussion,true))
    if(f.id)installerSuivi(f.li,f.id,f.titre)
   }
   if(!f.li.parentNode)f.liste.insertBefore(f.li,precedent?.parentNode===f.liste?precedent.nextSibling:f.liste.firstChild)
   precedent=f.li
   classement.classer(f.li,f.cle,f.titre)
  }
  for(const g of autres.children)g.hidden=!!(g.matches('ul')||g.querySelector('ul'))&&!g.querySelector('li')
  plus.hidden=nombre<=limite
  if(classement.filtrer(utilises))return afficher()
  const filtre=!!(recherche.value||type.value)
  $('effacerFiltres').hidden=!filtre
  info.textContent=lecture||(nombre?(filtre?nombre+' résultat'+(nombre>1?'s':''):''):
   filtre?'Aucune recette ne correspond.':rayon==='#favoris'?'Utilise le cœur pour retrouver tes recettes ici.':session()?'Aucune recette pour le moment.':'Connecte-toi pour retrouver tes recettes.')
 }
 async function espace(s,signal,creer=true,lectureImmediate=false){
  async function api(route,body={}){
   const rep=await fetch('https://mesrecettes-prod.laurent-068.workers.dev/api/'+route,{method:'POST',headers:{Authorization:'Bearer '+s.identite,'Content-Type':'application/json'},
    signal:AbortSignal.any([signal,AbortSignal.timeout(35000)]),cache:'no-store',redirect:'error',body:JSON.stringify(body)})
   if(!rep.ok)throw Object.assign(Error(),{status:rep.status})
   return rep.json()
  }
  const c=await api('compte')
  signal.throwIfAborted()
  if(!c.profil||c.email?.toLowerCase()!==s.email.toLowerCase()||!['membre','admin','superadmin'].includes(c.role))
   throw Error('inscription')
  const drive=await ouvrirDrive({jeton:s.token,profil:c.profil,origine:location.origin,signal,creer,avecClassement:true,lectureImmediate})
  return {drive,proprietaire:c.role==='superadmin',relais:(action,data={})=>api('partages',{action,...data})}
 }

 function erreur(e,s){
  if(e.status===401||e.code===401){expire(s);return}
  lecture=e.message==='inscription'?'Compte inactif. Déconnecte-toi puis reconnecte-toi avec Google.':'Lecture ou enregistrement impossible. Actualise puis réessaie.'
  gerer.hidden=!!session()
  relire.hidden=false
 }
 // Cache limité aux fiches privées de la session. Les partages sont toujours relus.
 function retenir(s,{classement,recettes,favoris}){
  cache={s,classement,recettes,favoris}
 }
 function remplir(data){
  classement.charger(data.classement)
  favoris=lignes(data.favoris)
 }
 async function preparerLignes(data,signal){
  if(!['#favoris','#personnelles','#toutes'].includes(rayon))return
  const favorisSeuls=rayon==='#favoris'
  const titres=favorisSeuls?favoris.filter(t=>!fichesPrivees.some(r=>r.titre===t)):lignes(data.recettes)
  const liste=document.createElement('ul')
  if(!favorisSeuls)liste.className='personnelles'
  const index=new Map(data.classement?JSON.parse(data.classement).choix:[])
  const lignesPrivees=await Promise.all(titres.map(async titre=>({
   titre,liste,cle:favorisSeuls?await cleRecette('#favoris','Ingrédients',titre):await clePersonnelle(titre,index),
   id:favorisSeuls?null:await cleRecette('#personnelles',null,titre)
  })))
  signal.throwIfAborted()
  fiches=lignesPrivees
  autres.append(liste)
 }
 async function charger(choix=null,restaurer=false,reutiliser=false){
  requete?.abort()
  requete=new AbortController()
  const {signal}=requete,s=session()
  lectureActive=!choix&&(!reutiliser||!cache)
  chargement()
  try{await lireCatalogue(choix,restaurer,reutiliser,signal,s)}
  finally{if(!signal.aborted){lectureActive=false;chargement()}}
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
   if(rayon==='#personnelles'||rayon==='#partagees')lecture='Connecte-toi pour accéder à ces recettes. Les recettes publiques sont accessibles avec le bouton à côté du filtre.'
   else{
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
    const espaceLu=await espace(s,signal,!!fichesPrivees.length||!restaurer&&rayon!=='#publiques',true)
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
    if(fichesPrivees.length&&espaceLu.proprietaire){
     const classementPrive=recevoirClassement(data.classement,[{cle:'fiche:1',chemin:['Test','Desserts']}])
     if(classementPrive!==data.classement){
      data=await drive.enregistrer({...data,classement:classementPrive})
      signal.throwIfAborted()
      retenir(s,data)
     }
    }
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
    if(rayon==='#partagees'||vue.childElementCount||message.startsWith('Lecture'))lecture=message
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
  const hash=(!fichesPrivees.length&&!connue(location.hash))?defaut:location.hash||defaut,avant=rayon
  bascule(false)
  rayon=liens.find(a=>a.hash===hash)?.hash
  if(rayon&& !$('reader').hidden)$('exit').click()
  main.classList.toggle('enAccueil',!!rayon)
  bloc.hidden=!rayon
  document.title=rayon?'MesRecettes · Le carnet de recettes':titre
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
 addEventListener('compteCuisine',()=>{
  cache=null;attente=null;restauration=false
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
