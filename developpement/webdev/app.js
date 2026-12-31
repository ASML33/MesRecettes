import {espacePersonnel} from './personnel.js'
const $=id=>document.getElementById(id)
const personnel=espacePersonnel(()=>api('partages',{action:'effacer'}))
let session='',config,busy=false
const noms={superadmin:'Propriétaire',admin:'Administrateur',membre:'Membre',visiteur:'Compte de test',suspendu:'Compte suspendu'}
function element(type,texte,classe=''){
  const n=document.createElement(type)
  n.textContent=texte
  n.className=classe
  return n
}
function bilan(texte,erreur=false){
  $('etat').textContent=texte
  $('etat').classList.toggle('erreur',erreur)
}
async function api(route,body={}){
  const res=await fetch('/api/'+route,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session},
    body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(35000)})
  const data=await res.json().catch(()=>null)
  if(!res.ok)throw Object.assign(Error(data?.erreur||'Vérification impossible.'),
    {status:res.status,compteRefuse:route==='compte'&&res.status===403})
  if(!data)throw Error('Réponse incomplète.')
  if(['gestion','inscription','desinscription'].includes(route))canal?.postMessage('actualiser')
  return data
}
// Le contenu reste dans cet onglet. Aucune identité ni session Google dans le stockage.
const memoire=new Map()
const canal=typeof BroadcastChannel==='function'?new BroadcastChannel('mesrecettes-droits-dev'):null
let compte=null, edition=null, controle=false, enAttente=false
const admin=c=>c?.role==='admin'||c?.role==='superadmin'
const cle=()=> 'mesrecettes:dev:saisie:'+compte.profil
function sauvegarder(){
  if(!admin(compte))return
  const saisie={titre:$('titre').value,resume:$('resume').value,edition}
  const k=cle(), valeur=saisie.titre||saisie.resume||edition?JSON.stringify(saisie):null
  memoire.set(k,valeur)
  try{
    if(valeur)sessionStorage.setItem(k,valeur)
    else sessionStorage.removeItem(k)
  }catch{ /* La mémoire de la page suffit pour une reconnexion sans rechargement. */ }
}
function formulaire(saisie={}){
  edition=saisie.edition||null
  $('titre').value=saisie.titre||''
  $('resume').value=saisie.resume||''
  $('annuler').hidden=!edition
  $('enregistrer').textContent=edition?'Enregistrer les modifications':'Créer un brouillon'
  $('reprise').hidden=true
}
function reprendre(){
  const k=cle()
  try{
    const texte=memoire.has(k)?memoire.get(k):sessionStorage.getItem(k)
    if(!texte)return
    formulaire(JSON.parse(texte))
    $('reprise').textContent='Saisie récupérée pour ce compte. Vérifie le catalogue avant de l’enregistrer.'
    $('reprise').hidden=false
  }catch{ /* Un stockage indisponible ne doit pas bloquer le tableau. */ }
}
$('creation').oninput=sauvegarder
$('annuler').onclick=()=>{formulaire();sauvegarder()}
function masquer(){
  personnel.fermer()
  compte=null
  $('app').hidden=true
  $('membres').replaceChildren()
  $('fiches').replaceChildren()
  $('ouvrir').removeAttribute('href')
  $('identite').textContent=''
  $('role').textContent=''
  $('inscription').reset()
  formulaire()
}
function expirer(message){
  sauvegarder()
  masquer()
  session=''
  $('connexion').hidden=false
  $('quitter').hidden=true
  $('reessayer').hidden=true
  window.google?.accounts.id.disableAutoSelect()
  bilan(message+' Choisis le même compte pour retrouver ta saisie.')
}
$('renouveler').onclick=()=>expirer('Session à renouveler.')
$('quitter').onclick=()=>{
  if(!personnel.peutQuitter())return
  if(admin(compte)&&($('titre').value||$('resume').value||edition)&&
    !confirm('Quitter et effacer la saisie non envoyée de ce compte ?'))return
  if(compte){
    memoire.delete(cle())
    try{sessionStorage.removeItem(cle())}catch{}
  }
  masquer()
  session=''
  window.google?.accounts.id.disableAutoSelect()
  location.reload()
}
function echec(e){
  if(e.status===401||e.compteRefuse){
    expirer(e.status===401?'Session expirée.':'Compte non autorisé.')
    return
  }
  sauvegarder()
  masquer()
  $('reessayer').hidden=false
  bilan('Vérification impossible. Vérifie tes droits et le catalogue avant de répéter une action.',true)
}
async function executer(fn){
  if(busy||!session)return
  busy=true
  $('app').inert=true
  $('quitter').disabled=true
  $('reessayer').hidden=true
  bilan('Échange avec Drive DEV en cours…')
  try{
    let avertissement=''
    try{await fn()}catch(e){
      if(![403,409].includes(e.status)||e.compteRefuse)throw e
      avertissement=e.message
      sauvegarder()
      masquer()
    }
    await actualiser()
    bilan(avertissement?avertissement+' Droits et catalogue actualisés.':
      'Connexion vérifiée · Lecture de Drive réussie à '+new Date().toLocaleTimeString('fr-FR'),!!avertissement)
  }catch(e){echec(e)}
  finally{
    busy=false
    $('app').inert=false
    $('quitter').disabled=false
    if(enAttente){enAttente=false;verifierDroits()}
  }
}
// Le canal ne transporte aucun droit. Seul le Worker peut confirmer un changement.
async function verifierDroits(){
  if(!session||!compte)return
  if(busy||controle){enAttente=true;return}
  const ancien=compte
  controle=true
  try{
    const c=await api('compte')
    if(compte!==ancien||busy)return
    if(c.role!==ancien.role||c.inscrit!==ancien.inscrit||c.profil!==ancien.profil){
      sauvegarder()
      masquer()
      await executer(()=>{})
    }
  }catch(e){
    if(compte===ancien&&!busy)echec(e)
  }finally{
    controle=false
    if(enAttente&&!busy){enAttente=false;verifierDroits()}
  }
}
if(canal)canal.onmessage=verifierDroits
document.addEventListener('visibilitychange',()=>{if(!document.hidden)verifierDroits()})
setInterval(()=>{if(!document.hidden)verifierDroits()},30000)
$('reessayer').onclick=()=>executer(()=>{})
function action(zone,texte,fn){
  const b=element('button',texte)
  b.onclick=()=>executer(fn)
  zone.append(b)
}
function afficherFiche(f,admin){
  const n=element('article','')
  n.append(element('strong',f.titre),element('p',f.resume))
  if(!admin)return n
  n.append(element('p',({publiee:'Publiée',brouillon:'Brouillon',archivee:'Corbeille'})[f.etat]+' · Version '+f.version))
  const zone=element('div','','ligne')
  const envoyer=(action,attributs={})=>api('edition',{action,id:f.id,version:f.version,...attributs})
  if(f.etat!=='archivee'){
    const modifier=element('button','Modifier')
    modifier.onclick=()=>{
      if(($('titre').value||$('resume').value||edition)&&!confirm('Remplacer la saisie en cours ?'))return
      formulaire({titre:f.titre,resume:f.resume,edition:{id:f.id,version:f.version}})
      sauvegarder()
      $('titre').focus()
    }
    zone.append(modifier)
    action(zone,'Mettre à la corbeille',()=>confirm('Retirer cette fiche du catalogue de test ?')&&envoyer('archiver'))
  }
  const choix=({brouillon:['Publier en DEV','publier'],publiee:['Retirer','retirer'],archivee:['Restaurer','restaurer']})[f.etat]
  action(zone,choix[0],()=>confirm(choix[0]+' cette fiche de test ?')&&envoyer(choix[1]))
  n.append(zone)
  return n
}
function afficherMembre(m){
  const n=element('article','')
  n.append(element('strong',m.surnom||m.email),element('p',m.email+' · '+(m.suspendu?'Suspendu':noms[m.role])+' · '+new Date(m.inscrit).toLocaleDateString('fr-FR')))
  if(m.role==='superadmin')return n
  const zone=element('div','','ligne')
  const choix=m.suspendu?['reactiver']:[m.role==='admin'?'retirer':'nommer','suspendre']
  for(const a of [...choix,'supprimer']){
    const libelle={nommer:'Nommer administrateur',retirer:'Retirer les droits',suspendre:'Suspendre',reactiver:'Réactiver comme membre',supprimer:'Supprimer l’inscription'}[a]
    action(zone,libelle,()=>confirm(libelle+' · '+m.email+' ?')&&api('gestion',{action:a,id:m.id,version:m.version}))
  }
  n.append(zone)
  return n
}
async function actualiser(){
  const c=await api('compte')
  if(!c.profil||!c.email)throw Error('Profil non vérifié.')
  const changement=compte?.profil!==c.profil||compte?.role!==c.role
  if(changement){sauvegarder();masquer()}
  compte=c
  $('identite').textContent='Compte connecté · '+c.email
  const owner=c.role==='superadmin', admin=owner||c.role==='admin'
  $('role').textContent=noms[c.role]
  $('inscription').hidden=c.inscrit
  $('supprimer').hidden=owner||!c.inscrit
  $('creation').hidden=!admin
  if(changement&&admin)reprendre()
  $('comptes').hidden=!owner
  $('ouvrir').hidden=!owner
  if(owner)$('ouvrir').href='https://drive.google.com/drive/folders/'+encodeURIComponent(c.dossier)
  const fiches=await api('catalogue')
  $('fiches').replaceChildren(...fiches.fiches.map(f=>afficherFiche(f,admin)))
  if(!fiches.fiches.length)$('fiches').append(element('p','Aucune recette visible pour ce compte.'))
  $('membres').replaceChildren()
  if(owner){
    const gestion=await api('membres')
    $('membres').replaceChildren(...gestion.membres.map(afficherMembre))
  }
  $('app').hidden=false
  personnel.afficher(c,config.client)
  $('connexion').hidden=true
  if(config.turnstile && $('protection').hidden){
    $('protection').hidden=false
    charger('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit').then(()=>{
      window.turnstile.render('#defi',{sitekey:config.turnstile,action:'verification_dev',size:'flexible',
        callback:async preuve=>{
          try{await api('verification',{preuve});$('bilan').textContent='Turnstile validé côté serveur.'}
          catch(e){if(e.status===401&&!busy)echec(e);else $('bilan').textContent='Échec de la vérification Turnstile.'}
        }})
    }).catch(()=>{$('bilan').textContent='Widget indisponible.'})
  }
}
$('actualiser').onclick=()=>executer(()=>{})
$('creation').onsubmit=e=>{
  e.preventDefault()
  executer(async()=>{
    const demande=edition?{action:'modifier',id:edition.id,version:edition.version}:{action:'ajouter'}
    await api('edition',{...demande,titre:$('titre').value,resume:$('resume').value})
    formulaire()
    sauvegarder()
  })
}
$('inscription').onsubmit=e=>{
  e.preventDefault()
  executer(()=>api('inscription',{surnom:$('surnom').value,confirmer:true}))
}
$('supprimer').onclick=()=>{
  if(confirm('Supprimer ton inscription de test et tes droits ?'))executer(()=>api('desinscription',{confirmer:true}))
}
function charger(src){
  return new Promise((ok,non)=>{
    const s=document.createElement('script')
    s.onload=ok;s.onerror=non;s.src=src;document.head.append(s)
  })
}
async function initialiser(){
  const res=await fetch('/configuration',{cache:'no-store'})
  if(!res.ok)throw Error()
  config=await res.json()
  await charger('https://accounts.google.com/gsi/client')
  window.google.accounts.id.initialize({client_id:config.client,auto_select:false,callback:r=>{
    if(!r.credential||busy||session)return
    masquer()
    $('connexion').hidden=true
    session=r.credential
    $('quitter').hidden=false
    executer(()=>{})
  }})
  window.google.accounts.id.renderButton($('google'),{theme:'outline',size:'large',locale:'fr'})
  bilan('Worker DEV accessible. Connecte-toi pour vérifier Drive.')
}
initialiser().catch(()=>bilan('Connexion Google indisponible. Vérifie la configuration DEV et le réseau.',true))
