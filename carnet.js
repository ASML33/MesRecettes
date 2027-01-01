import {ouvrirDrive,limites,cleRecette} from './drive-personnel.js'

export async function groupesRecus(drive,relais,signal,discussion,indexer=false){
  const index=[]
  let incomplet=false
  const [catalogue,directs]=await Promise.all([relais('liste'),drive.recus().catch(()=>{incomplet=true;return []})])
  const versions=catalogue.versions.map(({id,email,revision})=>({email,revision,
    lire:()=>relais('lire',{id,revision})}))
  signal.throwIfAborted()
  // Ne pas réintroduire les recettes supprimées dans une ancienne révision.
  const auteurs=new Map()
  for(const v of [...versions,...directs]){
    const cle=v.email.trim().toLowerCase()
    if(!auteurs.has(cle)||v.revision>auteurs.get(cle).revision)auteurs.set(cle,v)
  }
  const vue=document.createDocumentFragment(),entrees=[]
  for(const v of [...auteurs.values()].sort((a,b)=>a.email.localeCompare(b.email,'fr'))){
    signal.throwIfAborted()
    const groupe=document.createElement('section'),titre=document.createElement('h3')
    titre.textContent=v.email
    groupe.append(titre)
    try{
      const doc=await v.lire()
      const lignes=(doc.valeur??doc).split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
      const liste=document.createElement('ul')
      for(const [i,ligne] of lignes.entries()){
        const r=doc.recettes?.[i]
        if(indexer){
          const cle=await cleRecette('#partagees',v.email,ligne)
          index.push({titre:ligne,auteur:v.email,liste,cle,id:cle,discussion:r?.titre===ligne?r:null})
          if(r?.titre===ligne&&r.chemin)entrees.push({cle,chemin:r.chemin})
          continue
        }
        const recette=document.createElement('li')
        recette.textContent=ligne
        if(r?.titre===ligne){
          recette.append(discussion.bouton(r,true))
          if(r.chemin)entrees.push({cle:await cleRecette('#partagees',v.email,ligne),chemin:r.chemin})
        }
        liste.append(recette)
      }
      groupe.append(lignes.length?liste:'Aucune recette pour le moment.')
    }catch{
      signal.throwIfAborted()
      incomplet=true
      groupe.append('Lecture indisponible. Actualise les recettes reçues.')
    }
    vue.append(groupe)
  }
  signal.throwIfAborted()
  return {vue,entrees,index,message:incomplet?'Lecture incomplète. Réessaie dans un instant.':
    auteurs.size?'':'Aucune recette partagée visible.'}
}

export function creerCarnet(discussion){
  const $=id=>document.getElementById(id)
  const dialog=$('carnet'), form=$('editerCarnet'), invitation=$('inviterCarnet')
  const pages=[...dialog.querySelectorAll('[data-page]')]
  const champs=Object.keys(limites), brouillons=new Map()
  const valeurs=()=>Object.fromEntries(champs.map(k=>[k,form.elements[k].value]))
  const contientSaisie=()=>base&&champs.some(k=>base[k]!==form.elements[k].value)
  let session,expirer,compte,drive,base,controle,occupe=false,conflit=false
  function etat(id,msg='',erreur=false){
    const cible=$(id)
    cible.textContent=msg
    cible.classList.toggle('erreur',erreur)
    if(msg&&dialog.open)cible.scrollIntoView({block:'nearest'})
  }
  function verrou(actif){
    occupe=actif
    for(const n of dialog.querySelectorAll('button:not([data-close]),input,textarea'))n.disabled=actif
  }
  async function agir(id,message,operation){
    if(occupe||!session)return
    const signal=controle.signal
    verrou(true)
    etat(id,message)
    try{
      const texte=await operation()
      if(!signal.aborted)etat(id,texte)
    }catch(e){
      if(signal.aborted)return
      if(e.status===401){expirer();return}
      etat(id,e.name==='Error'?e.message:'Connexion interrompue. Actualise avant de réessayer.',true)
    }finally{if(!signal.aborted)verrou(false)}
  }
  async function api(route,body={}){
    const {signal}=controle
    const r=await fetch('https://mesrecettes-prod.laurent-068.workers.dev/api/'+route,{method:'POST',headers:{Authorization:'Bearer '+session.identite,'Content-Type':'application/json'},
      signal:AbortSignal.any([signal,AbortSignal.timeout(35000)]),cache:'no-store',redirect:'error',body:JSON.stringify(body)})
    const data=await r.json()
    signal.throwIfAborted()
    if(!r.ok)throw Object.assign(Error(data.erreur||'Service indisponible.'),{status:r.status})
    return data
  }
  function page(nom){
    for(const b of pages){
      const actif=b.dataset.page===nom
      b.setAttribute('aria-pressed',String(actif))
      $(b.dataset.page).hidden=!actif
    }
    $('lectures').replaceChildren()
    dialog.scrollTop=0
    if(nom==='recu')recevoir()
    if(nom==='partager')actualiser()
  }
  for(const b of pages)b.onclick=()=>page(b.dataset.page)
  const relais=(action,data={})=>api('partages',{action,...data})
  function liens(recettes=[]){
    $('mesFils').replaceChildren()
    for(const r of recettes)$('mesFils').append(discussion.bouton(r))
  }
  async function diffuser(){
    const {signal}=controle
    const {id:precedent}=await relais('etat')
    const contenu=await drive.partage(!!$('bibliotheque'))
    signal.throwIfAborted()
    if(contenu.lecteurs.length){
      await relais('publier',{precedent,...contenu})
      liens((await relais('etat')).recettes)
    }else{
      if(precedent)await relais('effacer')
      liens()
    }
  }
  function lecteurs(){
    if(!drive.lecteurs.length)liens()
    const liste=$('listeCarnet')
    liste.replaceChildren()
    $('accesCarnet').textContent=drive.lecteurs.length?'En lecture seule pour '+drive.lecteurs.map(p=>p.email).join(', '):'Toi uniquement'
    if(!drive.lecteurs.length)liste.textContent='Aucun lecteur.'
    for(const p of drive.lecteurs){
      const ligne=document.createElement('div'),bouton=document.createElement('button')
      ligne.className='lecteur'
      bouton.textContent='Retirer'
      bouton.setAttribute('aria-label','Retirer l’accès de '+p.email)
      bouton.onclick=()=>{
        if(confirm('Retirer à '+p.email+' la lecture de toutes tes recettes ?'))
          agir('etatPartageCarnet','Retrait en cours…',async()=>{
            await verifier()
            await relais('effacer')
            await drive.retirer(p.id)
            lecteurs()
            if(drive.lecteurs.length)await diffuser()
            return 'Accès retiré.'
          })
      }
      ligne.append(p.email,bouton)
      liste.append(ligne)
    }
  }
  function remplir(data){
    dialog.dispatchEvent(new CustomEvent('lectureCarnet',{detail:{recettes:data.recettes,favoris:data.favoris}}))
    base=data
    conflit=false
    for(const k of champs)form.elements[k].value=data[k]
    lecteurs()
  }
  async function verifier(){
    const c=await api('compte')
    if(c.email?.toLowerCase()!==session.email.toLowerCase()||!c.profil)throw Error('Choisis le même compte Google que pour la recette.')
    if(!['membre','admin','superadmin'].includes(c.role))throw Error('Un compte actif est nécessaire.')
    return c
  }
  async function charger(){
    const c=await api('compte')
    if(c.email?.toLowerCase()!==session.email.toLowerCase()||!c.profil)throw Error('Choisis le même compte Google que pour la recette.')
    if(c.role==='visiteur')throw Error('Déconnecte-toi puis reconnecte-toi avec Google pour créer ton compte.')
    if(!['membre','admin','superadmin'].includes(c.role))throw Error('Compte inactif.')
    compte=c
    const prefs=$('preferencesCarnet').elements
    prefs.surnom.value=c.surnom||''
    prefs.visible.checked=!!c.visible
    if(drive&&base)return 'Connexion renouvelée.'
    const {signal}=controle
    const espace=await ouvrirDrive({jeton:session.token,profil:c.profil,origine:location.origin,signal})
    const data=await espace.lire()
    signal.throwIfAborted()
    drive=espace
    remplir(data)
    if(drive.lecteurs.length)liens((await relais('etat')).recettes)
    $('contenuCarnet').hidden=false
    $('optionsCarnet').hidden=c.role==='superadmin'
    page('perso')
    const copie=brouillons.get(c.profil)
    if(copie){
      for(const k of champs)if(copie.valeurs[k]!==copie.base[k]){
        form.elements[k].value=copie.valeurs[k]
        if(data[k]!==copie.base[k]&&data[k]!==copie.valeurs[k])conflit=true
      }
      brouillons.delete(c.profil)
      return conflit?'Une version plus récente existe. Copie tes changements avant d’actualiser.':'Saisie retrouvée. Vérifie-la avant d’enregistrer.'
    }
    return ''
  }
  function ouvrir(s,fin){
    if(session===s&&drive){if(!occupe&&!$('recu').hidden)recevoir();return}
    if(occupe)return
    session=s
    expirer=fin
    controle=new AbortController()
    $('identiteCarnet').textContent=s.email+''
    agir('etatCarnet','Ouverture de ton espace…',charger)
  }
  $('preferencesCarnet').onsubmit=e=>{
    e.preventDefault()
    const f=e.currentTarget.elements
    agir('etatPreferences','Enregistrement…',async()=>{
      const {version}=await api('inscription',{action:'preferences',surnom:f.surnom.value,visible:f.visible.checked,version:compte.version})
      compte.version=version
      return 'Préférences enregistrées.'
    })
  }
  $('quitterCarnet').onclick=()=>{
    if(contientSaisie()){page('perso');etat('etatEdition','Enregistre tes changements avant de quitter.',true);return}
    if(confirm('Supprimer ton inscription ? Tes fichiers et tes partages seront conservés. Une prochaine connexion Google recréera ton compte sans tes anciens droits.'))
      agir('etatCarnet','Désinscription…',async()=>{
        await relais('effacer')
        await api('desinscription',{confirmer:true})
        dialog.dispatchEvent(new Event('lectureCarnet'))
        discussion.suspendre()
        fermer()
      })
  }
  form.oninput=()=>etat('etatEdition')
  form.onsubmit=e=>{
    e.preventDefault()
    if(conflit){etat('etatEdition','Copie tes changements puis actualise avant d’enregistrer.',true);return}
    agir('etatEdition','Enregistrement…',async()=>{
      await verifier()
      const modifie=form.elements.recettes.value!==base.recettes
      remplir(await drive.enregistrer(valeurs()))
      if(modifie&&drive.lecteurs.length){
        try{await diffuser()}catch{throw Error('Enregistrement vérifié. Dans Partager, actualise les accès pour transmettre la nouvelle version.')}
      }
      return 'Enregistrement vérifié par relecture de Drive.'
    })
  }
  $('relireCarnet').onclick=()=>{
    if(contientSaisie()&&!confirm('Remplacer tes changements non enregistrés par la version en ligne ?'))return
    agir('etatEdition','Lecture…',async()=>{
      await verifier()
      remplir(await drive.lire())
      etat('etatCarnet')
      return 'Espace actualisé.'
    })
  }
  const actualiser=(publier=false)=>agir('etatPartageCarnet','Vérification des accès…',async()=>{
    await drive.actualiserAcces()
    lecteurs()
    if(publier){
      await diffuser()
      return drive.lecteurs.length?'Partage actualisé.':'Aucun accès actif. Copie du relais supprimée.'
    }
    return ''
  })
  $('majCarnet').onclick=()=>actualiser(true)
  invitation.onsubmit=e=>{
    e.preventDefault()
    const valeur=invitation.elements.dest.value.trim()
    if(contientSaisie()){etat('etatPartageCarnet','Enregistre tes changements dans Mes recettes avant de partager.',true);return}
    agir('etatPartageCarnet','Vérification du destinataire…',async()=>{
      await verifier()
      const email=valeur.includes('@')?valeur:(await api('lecteur',{surnom:valeur})).email
      if(!email||!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email))throw Error('Vérifie cette adresse Google.')
      if(!confirm('Autoriser '+email+' à lire et copier tout le dossier « Mes recettes », anciennes et futures versions comprises, sans e-mail ?'))return 'Partage annulé.'
      etat('etatPartageCarnet','Partage en cours…')
      await drive.inviter(email)
      lecteurs()
      invitation.reset()
      try{await diffuser()}catch{throw Error('Droit Drive accordé. Diffusion dans Reçues non confirmée. Actualise les accès ou retire le lecteur.')}
      return 'Lecture seule confirmée pour '+email+'.'
    })
  }
  function recevoir(){
    $('lectures').replaceChildren()
    agir('etatRecu','Recherche des recettes…',async()=>{
      const {signal}=controle
      await verifier()
      const {vue,message,entrees}=await groupesRecus(drive,relais,signal,discussion)
      if(entrees.length&&$('bibliotheque')){
        // Une session Drive distincte préserve la base de comparaison des saisies du carnet.
        const {recevoirClassement}=await import('./categories.js')
        signal.throwIfAborted()
        const espace=await ouvrirDrive({jeton:session.token,profil:compte.profil,origine:location.origin,signal,avecClassement:true})
        const data=await espace.lire()
        const classement=recevoirClassement(data.classement,entrees)
        if(data.classement!==classement){
          await espace.enregistrer({...data,classement})
          dialog.dispatchEvent(new Event('lectureCarnet'))
        }
      }
      signal.throwIfAborted()
      if(dialog.open)$('lectures').replaceChildren(vue)
      return message
    })
  }
  $('lirePartages').onclick=recevoir
  dialog.onclose=()=>{$('lectures').replaceChildren()}
  function fermer(conserver=false){
    liens()
    if(conserver&&compte&&contientSaisie())brouillons.set(compte.profil,{base,valeurs:valeurs()})
    if(!conserver)brouillons.clear()
    controle?.abort()
    dialog.close()
    session=expirer=compte=drive=base=controle=null
    verrou(false)
    for(const f of dialog.querySelectorAll('form'))f.reset()
    for(const d of dialog.querySelectorAll('details'))d.open=false
    for(const id of ['identiteCarnet','accesCarnet','lectures','listeCarnet'])$(id).replaceChildren()
    for(const n of dialog.querySelectorAll('[role=status]'))n.textContent=''
    $('contenuCarnet').hidden=true
  }
  window.addEventListener('beforeunload',e=>{
    if(contientSaisie()||brouillons.size||occupe){e.preventDefault();e.returnValue=true}
  })
  return {dialog,ouvrir,fermer,saisie:()=>contientSaisie()||occupe}
}
