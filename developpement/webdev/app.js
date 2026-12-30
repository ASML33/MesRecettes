'use strict'
const $=id=>document.getElementById(id)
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
  if(res.status===401){vider();throw Error('Session expirée. Reconnecte-toi.')}
  const data=await res.json()
  if(!res.ok)throw Error(data.erreur||'Vérification impossible.')
  return data
}
function vider(){
  session=''
  $('app').hidden=true
  $('connexion').hidden=false
  $('quitter').hidden=true
  $('membres').replaceChildren()
  $('fiches').replaceChildren()
  $('ouvrir').removeAttribute('href')
  $('inscription').reset()
  $('creation').reset()
}
$('quitter').onclick=()=>{vider();window.google?.accounts.id.disableAutoSelect();location.reload()}
async function executer(fn){
  if(busy)return
  busy=true
  $('app').inert=true
  bilan('Échange avec Drive DEV en cours…')
  try{
    await fn()
    await actualiser()
    bilan('Connexion vérifiée · Lecture de Drive réussie à '+new Date().toLocaleTimeString('fr-FR'))
  }catch(e){
    $('app').hidden=true
    $('membres').replaceChildren()
    $('fiches').replaceChildren()
    $('connexion').hidden=false
    bilan(e.name==='Error'?e.message:'Réseau indisponible. Reconnecte-toi pour vérifier la dernière opération.',true)
    $('etat').scrollIntoView()
  }finally{busy=false;$('app').inert=false}
}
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
    action(zone,'Modifier',async()=>{
      const titre=prompt('Titre',f.titre)
      if(!titre)return
      const resume=prompt('Présentation',f.resume)
      if(resume)await envoyer('modifier',{titre,resume})
    })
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
  const owner=c.role==='superadmin', admin=owner||c.role==='admin'
  $('role').textContent=noms[c.role]
  $('inscription').hidden=c.inscrit
  $('supprimer').hidden=owner||!c.inscrit
  $('creation').hidden=!admin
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
  $('connexion').hidden=true
  if(config.turnstile && $('protection').hidden){
    $('protection').hidden=false
    charger('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit').then(()=>{
      window.turnstile.render('#defi',{sitekey:config.turnstile,action:'verification_dev',size:'flexible',
        callback:async preuve=>{
          try{await api('verification',{preuve});$('bilan').textContent='Turnstile validé côté serveur.'}
          catch{$('bilan').textContent='Échec de la vérification Turnstile.'}
        }})
    }).catch(()=>{$('bilan').textContent='Widget indisponible.'})
  }
}
$('actualiser').onclick=()=>executer(()=>{})
$('creation').onsubmit=e=>{
  e.preventDefault()
  executer(async()=>{await api('edition',{action:'ajouter',titre:$('titre').value,resume:$('resume').value});$('creation').reset()})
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
    if(!r.credential||busy)return
    vider()
    session=r.credential
    $('quitter').hidden=false
    executer(()=>{})
  }})
  window.google.accounts.id.renderButton($('google'),{theme:'outline',size:'large',locale:'fr'})
  bilan('Worker DEV accessible. Connecte-toi pour vérifier Drive.')
}
initialiser().catch(()=>bilan('Connexion Google indisponible. Vérifie la configuration DEV et le réseau.',true))

