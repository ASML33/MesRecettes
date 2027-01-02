const $=id=>document.getElementById(id)
const fenetre=$('discussion'),alerte=$('nouvelleNote'),liste=$('messagesFil'),form=$('ecrireFil')
const texte=$('texteFil'),etape=$('etapeFil'),etat=$('etatFil')
const principal='poire-vanille-1', titre='Champagne, poire & vanille'
const brouillons=new Map()
let session,expiration,libelle,etapes,fil=principal,controle,minuterie,lecture,envoi,notes=[],seq=0,vue=0,lu=0,edition,requete,echecs=0
let ficheActive=null
const libelleNote=i=>fil===principal?libelle(String(i)):Number(i)?'Étape '+i:'Toute la recette'
const cle=()=>session.owner+'|'+fil
const elem=(tag,t)=>{const n=document.createElement(tag);n.textContent=t;return n}
function sauver(){
  if(!session)return
  if(texte.value||edition)brouillons.set(cle(),{texte:texte.value,etape:etape.value,edition,requete})
  else brouillons.delete(cle())
}
export const saisie=()=>!!(texte.value||envoi||brouillons.size)
function mode(note){
  edition=note
  $('labelFil').textContent=note?'Modifier ma note':'Écrire une note'
  $('envoyerFil').textContent=note?'Enregistrer la modification':'Envoyer'
  $('annulerFil').hidden=!note
  etape.disabled=!!note||!!envoi
}
function vider(){
  texte.value=''
  requete=null
  mode(null)
  etape.value='0'
}
function effacer(){
  clearTimeout(minuterie)
  controle?.abort()
  controle=new AbortController()
  lecture=envoi=null
  texte.disabled=$('envoyerFil').disabled=$('annulerFil').disabled=false
  notes=[]
  retirerDansRecette()
  seq=vue=lu=echecs=0
  liste.replaceChildren()
  alerte.hidden=true
  alerte.textContent=etat.textContent=''
  vider()
}
function afficherAcces(ok){
  for(const id of ['filEtape','copierAuFil','discussionCompte'])$(id).hidden=!ok
  form.hidden=!ok
}
export function fermer(garder=false){
  if(garder)sauver()
  else brouillons.clear()
  session=null
  effacer()
  afficherAcces(false)
  fenetre.close()
  $('recetteFil').textContent=''
  fil=principal
}
export function suspendre(){
  effacer()
  afficherAcces(false)
  etat.textContent='Discussion indisponible. Vérifie ton inscription et tes accès.'
  if(fenetre.open)fenetre.close()
}
export function connecter(s,fin,titreEtape,options){
  fermer(true)
  session=s
  expiration=fin
  libelle=titreEtape
  etapes=options
  actualiser()
}
async function api(action,params={}){
  const {signal}=controle
  const r=await fetch('/api/discussion',{method:'POST',redirect:'error',cache:'no-store',
    signal:AbortSignal.any([signal,AbortSignal.timeout(20000)]),
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.identite},
    body:JSON.stringify({action,fil,...params,...(fil!==principal&&ficheActive?.code?{code:ficheActive.code}:{})})})
  const data=await r.json()
  signal.throwIfAborted()
  if(r.status===401){expiration();signal.throwIfAborted()}
  if(!r.ok)throw Object.assign(Error(data.erreur||'Lecture impossible.'),{status:r.status})
  return data
}
function erreur(e){
  if(e.status===403){suspendre();return}
  etat.textContent=e.status?e.message:'Connexion interrompue. Le brouillon reste dans cet onglet.'
}
function oeil(n,zone){
  const b=elem('button','')
  b.type='button'
  const action=n.reduite?'Afficher la note':'Réduire la note'
  b.title=action
  b.setAttribute('aria-label',action+' de '+n.nom)
  b.setAttribute('aria-expanded',String(!n.reduite))
  b.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">'+
    (n.reduite?'<path d="M3 9Q12 20 21 9M6 12l-2 3m8-1v4m6-6 2 3"/>':'<path d="M2 12Q12 -2 22 12Q12 26 2 12Z"/><circle cx="12" cy="12" r="3"/>')+'</svg>'
  b.onclick=async()=>{
    const signal=controle.signal
    b.disabled=true
    try{
      await api('reduire',{id:n.id,reduite:!n.reduite})
      signal.throwIfAborted()
      n.reduite=!n.reduite
      dessiner()
      const cible=zone?zone.querySelector('[data-message="'+n.id+'"]'):$(n.id)
      cible?.querySelector('button')?.focus({preventScroll:true})
      actualiser()
    }catch(e){if(!signal.aborted){b.disabled=false;erreur(e)}}
  }
  return b
}
function suppression(ligne,n){
  if(!n.peutSupprimer)return
  const b=elem('button','Supprimer')
  b.type='button'
  b.className='supprimerNote'
  b.onclick=async()=>{
    if(envoi||!session)return
    const cible=n.moi?'ta note':'la note de '+n.nom
    if(!confirm('Supprimer '+cible+' pour tous les lecteurs ?\n\n'+n.texte))return
    const {signal}=controle
    b.disabled=true
    try{
      await api('supprimer',{id:n.id,version:n.version})
      signal.throwIfAborted()
      notes=notes.filter(x=>x.id!==n.id)
      if(edition?.id===n.id){vider();sauver()}
      if(brouillons.get(cle())?.edition?.id===n.id)brouillons.delete(cle())
      dessiner()
      if(lecture)await lecture
      if(!signal.aborted)await actualiser()
    }catch(e){
      if(signal.aborted)return
      b.disabled=false
      const message=e.status?e.message:'Suppression non confirmée. Actualise la recette.'
      if(fenetre.open)etat.textContent=message
      else alert(message)
      if(e.status===409||e.status===403)actualiser()
    }
  }
  ligne.append(b)
}
function retirerDansRecette(){
  document.querySelectorAll('.notesEtape').forEach(el=>el.remove())
}
function modifierNote(n){
  if(envoi)return
  if(!fenetre.open)ouvrir(principal,titre,n.etape)
  if(!fenetre.open||texte.value&&!confirm('Remplacer ton brouillon par la note à modifier ?'))return
  options(n.etape)
  mode(n)
  texte.value=n.texte
  requete=null
  sauver()
  texte.focus()
}
function dansRecette(){
  retirerDansRecette()
  if(!session||fil!==principal)return
  for(const repere of document.querySelectorAll('#steps [data-note-line],#instructions [data-note-line]')){
    const id=Number(repere.dataset.noteLine)
    const groupe=notes.filter(n=>n.etape===id)
    if(!groupe.length)continue
    const zone=repere.closest('#instructions,#steps')
    const boite=elem('aside','')
    boite.className='notesEtape'
    boite.setAttribute('aria-label','Notes partagées')
    for(const n of groupe){
      const bloc=elem('div',''),ligne=elem('div','')
      bloc.dataset.message=n.id
      const bouton=n.moi?elem('button','Modifier'):oeil(n,zone)
      if(n.moi){bouton.type='button';bouton.onclick=()=>modifierNote(n)}
      const auteur=n.moi?'Moi · Note partagée':n.proprietaire?'Note du propriétaire':n.nom+' · Note partagée'
      ligne.append(elem('strong',auteur),bouton)
      suppression(ligne,n)
      bloc.append(ligne,elem('small',dateNote(n)))
      if(!n.reduite)bloc.append(elem('p',n.texte))
      boite.append(bloc)
    }
    const repondre=elem('button','Répondre')
    repondre.type='button'
    repondre.onclick=()=>ouvrir(principal,titre,id)
    boite.append(repondre)
    repere.after(boite)
  }
}
const rendu=new MutationObserver(mutations=>{
  if(mutations.some(m=>[...m.addedNodes].some(el=>el.matches?.('[data-note-line],article'))))dansRecette()
})
for(const id of ['steps','instructions'])rendu.observe($(id),{childList:true})
const dateNote=n=>new Date(n.modification).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'})+(n.version>1?' · modifiée':'')
function dessiner(){
  dansRecette()
  liste.replaceChildren()
  if(!notes.length)liste.append(elem('p','Aucune note partagée pour le moment.'))
  for(const n of notes){
    const bloc=document.createElement('article'),ligne=document.createElement('div')
    bloc.id=n.id
    const auteur=elem('strong',n.moi?'Moi':n.nom)
    ligne.append(auteur)
    if(n.moi){
      const modifier=elem('button','Modifier')
      modifier.onclick=()=>modifierNote(n)
      ligne.append(modifier)
    }else ligne.append(oeil(n))
    suppression(ligne,n)
    bloc.append(ligne,elem('small',dateNote(n)+(n.etape?' · '+libelleNote(n.etape):'')))
    if(!n.reduite)bloc.append(elem('p',n.texte))
    liste.append(bloc)
  }
}
function programmer(){
  clearTimeout(minuterie)
  if(session&&!document.hidden&&navigator.onLine)
    minuterie=setTimeout(actualiser,Math.min(120000,30000*2**echecs))
}
export async function actualiser(){
  if(!session||!navigator.onLine)return
  if(lecture)return lecture
  const {signal}=controle
  lecture=(async()=>{
    try{
      const data=await api('lire',{depuis:notes.length?0:seq,vue})
      signal.throwIfAborted()
      echecs=0
      afficherAcces(true)
      seq=data.seq;vue=data.vue;lu=Math.max(lu,data.lu)
      if(data.notes&&data.notes.length===notes.length&&data.notes.every((n,i)=>n.id===notes[i].id&&n.version===notes[i].version&&n.nom===notes[i].nom&&n.reduite===notes[i].reduite&&n.peutSupprimer===notes[i].peutSupprimer))delete data.notes
      if(data.notes)notes=data.notes
      if(data.notes&&!fenetre.open)dansRecette()
      const autres=notes.filter(n=>!n.moi&&n.seq>lu)
      if(fenetre.open){
        if(data.notes||!liste.childElementCount)dessiner()
        alerte.hidden=true
        if(autres.length&&document.visibilityState==='visible'){
          etat.textContent='Nouvelle note de '+autres.at(-1).nom
          const vu=await api('vu',{seq})
          signal.throwIfAborted()
          lu=vu.lu
        }
      }else if(autres.length){
        const n=autres.at(-1)
        const message=(autres.length===1?'Nouvelle note de '+n.nom:autres.length+' nouvelles notes')+
          (n.etape?' · '+libelleNote(n.etape).split(' · ')[0]:'')+' · Voir'
        if(alerte.textContent!==message)alerte.textContent=message
        alerte.hidden=false
      }else alerte.hidden=true
    }catch(e){
      if(!signal.aborted){echecs++;erreur(e)}
    }finally{
      if(!signal.aborted){lecture=null;programmer()}
    }
  })()
  return lecture
}
function options(id){
  const ids=fil===principal?[...new Set([0,...etapes().map(Number),Number(id)])]:[0,...(ficheActive?.etapes||[]).map((_,i)=>i+1)]
  etape.replaceChildren(...ids.map(i=>new Option(libelleNote(i),String(i))))
  etape.value=String(id)
  etape.hidden=etape.labels[0].hidden=ids.length===1
}
function ouvrir(id=principal,nom=titre,cible=0,copie=''){
  if(!session||fenetre.open)return
  effacer()
  fil=id
  const b=brouillons.get(cle())
  $('recetteFil').textContent=nom
  $('publicFil').textContent=fil===principal?'Visible par tous les membres DEV autorisés, y compris les futurs membres.':'Visible par le créateur et tous les membres ayant accès à cette recette, y compris via son lien. Les visiteurs sans compte ne voient pas les notes.'
  options(b?.etape??cible)
  mode(b?.edition)
  requete=b?.requete
  texte.value=b?.texte||''
  if(copie&&(!texte.value||confirm('Remplacer ton brouillon par une copie de ta note privée ?'))){
    vider()
    options(cible)
    texte.value=copie
    etat.textContent='Copie privée à vérifier avant envoi.'
  }
  form.hidden=true
  if(!navigator.onLine){form.hidden=false;etat.textContent='Hors connexion. Tu peux préparer ta note.'}
  liste.replaceChildren()
  fenetre.showModal()
  fenetre.scrollTop=0
  actualiser()
}
export function bouton(r,court=false){
  const b=elem('button',court?'Discussion':'Discussion · '+r.titre)
  b.type='button'
  b.onclick=()=>{ficheActive=r;ouvrir(r.fil,r.titre)}
  return b
}
fenetre.onclose=()=>{
  if(!session||fenetre.open)return
  sauver()
  effacer()
  fil=principal
  $('recetteFil').textContent=''
  actualiser()
}
$('discussionCompte').onclick=()=>ouvrir()
alerte.onclick=async()=>{
  const nouvelles=notes.filter(n=>!n.moi&&n.seq>lu)
  const zone=$('reader').hidden?$('steps'):$('instructions')
  const bloc=nouvelles.length===1&&zone.querySelector('[data-message="'+nouvelles[0].id+'"]')
  if(!bloc)return ouvrir()
  bloc.scrollIntoView({block:'center'})
  bloc.querySelector('button').focus({preventScroll:true})
  const {signal}=controle
  alerte.hidden=true
  try{
    const vu=await api('vu',{seq})
    if(!signal.aborted)lu=Math.max(lu,vu.lu)
  }catch(e){if(!signal.aborted){alerte.hidden=false;erreur(e)}}
}
$('filEtape').onclick=()=>ouvrir(principal,titre,$('noteTarget').value)
$('copierAuFil').onclick=()=>ouvrir(principal,titre,$('noteTarget').value,$('noteText').value)
$('relireFil').onclick=()=>actualiser()
$('annulerFil').onclick=()=>{vider();sauver()}
texte.oninput=etape.onchange=()=>{requete=null;sauver()}
form.onsubmit=async e=>{
  e.preventDefault()
  if(envoi||!session)return
  const contenu=texte.value.trim()
  if(!contenu||contenu.length>1500){etat.textContent='Écris entre 1 et 1 500 caractères.';return}
  if(!navigator.onLine){sauver();etat.textContent='Hors connexion. Ton brouillon est conservé ici.';return}
  const {signal}=controle
  requete??={id:edition?.id||crypto.randomUUID(),requete:crypto.randomUUID()}
  sauver()
  envoi=true
  texte.disabled=etape.disabled=$('envoyerFil').disabled=$('annulerFil').disabled=true
  etat.textContent='Envoi…'
  try{
    await api('ecrire',{...requete,version:edition?.version||0,texte:contenu,etape:Number(etape.value)})
    signal.throwIfAborted()
    const modifie=!!edition
    vider()
    brouillons.delete(cle())
    if(lecture)await lecture
    signal.throwIfAborted()
    await actualiser()
    if(!signal.aborted)etat.textContent=modifie?'Note modifiée.':'Note envoyée.'
  }catch(e){
    if(!signal.aborted){erreur(e);if(e.status===409)actualiser()}
  }finally{
    if(!signal.aborted){
      envoi=false
      texte.disabled=$('envoyerFil').disabled=$('annulerFil').disabled=false
      mode(edition)
    }
  }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(minuterie);else actualiser()})
window.addEventListener('online',actualiser)
window.addEventListener('offline',()=>{clearTimeout(minuterie);etat.textContent='Hors connexion. Ton brouillon est conservé ici.'})
window.addEventListener('beforeunload',e=>{if(saisie()){e.preventDefault();e.returnValue=true}})
