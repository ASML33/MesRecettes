import {ouvrirDrive,limites,cleRecette} from './drive-personnel.js'

export async function groupesRecus(drive,relais,signal,discussion,indexer=false){
  const index=[]
  let incomplet=false
  const [catalogue,directs,nouveaux]=await Promise.all([relais('liste'),drive.recus().catch(()=>{incomplet=true;return []}),relais('recues')])
  const versions=catalogue.versions.map(({id,email,revision})=>({email,revision,
    lire:()=>relais('lire',{id,revision})}))
  signal.throwIfAborted()
  // Ne pas réintroduire les recettes supprimées dans une ancienne révision.
  const auteurs=new Map()
  for(const v of [...versions,...directs]){
    const cle=v.email.trim().toLowerCase()
    if(!auteurs.has(cle)||v.revision>auteurs.get(cle).revision)auteurs.set(cle,v)
  }
  for(const g of nouveaux?.groupes||[]){
    auteurs.set('membre:'+g.id,{email:g.nom,cle:g.id,lire:async()=>({valeur:g.recettes.map(r=>r.titre).join('\n'),recettes:g.recettes})})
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
          const cle=await cleRecette('#partagees',v.cle||v.email,ligne)
          index.push({titre:ligne,auteur:v.email,liste,cle,id:cle,discussion:r?.titre===ligne?r:null})
          if(r?.titre===ligne&&r.chemin)entrees.push({cle,chemin:r.chemin})
          continue
        }
        const recette=document.createElement('li')
        recette.textContent=ligne
        if(r?.titre===ligne){
          if(r.etapes){
            const lire=document.createElement('button')
            lire.textContent='Voir la fiche'
            lire.onclick=async()=>{const {voir}=await import('./fiches.js');voir(r,v.email)}
            recette.append(lire)
          }
          recette.append(discussion.bouton(r,true))
          if(r.chemin)entrees.push({cle:await cleRecette('#partagees',v.cle||v.email,ligne),chemin:r.chemin})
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
  const dialog=$('carnet'), form=$('editerCarnet')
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
    const r=await fetch('/api/'+route,{method:'POST',headers:{Authorization:'Bearer '+session.identite,'Content-Type':'application/json'},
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

  }
  for(const b of pages)b.onclick=()=>page(b.dataset.page)
  const relais=(action,data={})=>api(action==='recues'?'diffusion':'partages',{action,...data})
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
    $('accesCarnet').textContent=drive.lecteurs.length?'Anciens lecteurs Drive · '+drive.lecteurs.map(p=>p.email).join(', '):'Gère les accès dans le menu Partage.'
  }
  function remplir(data){
    dialog.dispatchEvent(new CustomEvent('lectureCarnet',{detail:{recettes:data.recettes,favoris:data.favoris}}))
    base=data
    form.elements.recettes.readOnly=!!data.stockage
    if(data.stockage)$('formatCarnet').textContent='Utilise « Créer une recette » dans le menu et modifie les fiches depuis l’accueil.'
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
    $('optionsCarnet').hidden=false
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
    $('identiteCarnet').textContent=s.email+' · DEV'
    agir('etatCarnet','Ouverture de ton espace…',charger)
  }
  addEventListener('signatureCuisine',({detail:s})=>{
    if(!compte||session!==s||dialog.open||s.versionNom<compte.version)return
    compte.version=s.versionNom
    compte.surnom=s.surnom
    $('preferencesCarnet').elements.surnom.value=s.surnom
    $('preferencesCarnet').elements.visible.checked=!!s.visibleNom
  })
  $('preferencesCarnet').onsubmit=e=>{
    e.preventDefault()
    const f=e.currentTarget.elements
    agir('etatPreferences','Enregistrement…',async()=>{
      const {version}=await api('inscription',{action:'preferences',surnom:f.surnom.value,visible:f.visible.checked,version:compte.version})
      compte.version=version
      compte.surnom=f.surnom.value.trim()
      compte.visible=f.visible.checked
      session.appliquerCompte?.(compte)
      dialog.dispatchEvent(new Event('lectureCarnet'))
      return 'Préférences enregistrées.'
    })
  }
  $('creerSecrete').onclick=()=>{
    if(contientSaisie()){etat('etatEdition','Enregistre tes modifications avant de créer une autre fiche.',true);return}
    const titre=prompt('Titre de la nouvelle fiche secrète')?.trim()
    if(!titre)return
    agir('etatEdition','Création privée…',async()=>{
      const c=await verifier()
      const d=await ouvrirDrive({jeton:session.token,profil:c.profil,origine:location.origin,signal:controle.signal,avecFiches:true})
      const donnees=await d.lire()
      if(d.lecteurs.length)throw Error('Retire les anciens accès Drive dans Partage avant de créer une fiche secrète.')
      const fiches=JSON.parse(donnees.fiches||'[]')
      if(donnees.recettes.split(/\r?\n/).some(t=>t.trim()===titre)||fiches.some(r=>r.titre===titre))throw Error('Choisis un autre titre.')
      const recettes=[donnees.recettes,titre].filter(Boolean).join('\n')
      if(recettes.length>8000||/[\r\n]/.test(titre))throw Error('Titre invalide ou trop long.')
      const prive=await d.enregistrer({...donnees,...(donnees.stockage?{recettes}:{}),fiches:JSON.stringify([...fiches,{titre,etapes:[],ingredients:'',secrete:true}])})
      if(!donnees.stockage)await d.enregistrer({...prive,recettes})
      remplir(await drive.lire())
      return 'Fiche secrète créée. Complète-la depuis l’accueil.'
    })
  }
  form.oninput=()=>etat('etatEdition')
  form.onsubmit=e=>{
    e.preventDefault()
    if(conflit){etat('etatEdition','Copie tes changements puis actualise avant d’enregistrer.',true);return}
    agir('etatEdition','Enregistrement…',async()=>{
      await verifier()
      const titres=form.elements.recettes.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
      if(new Set(titres).size!==titres.length)throw Error('Choisis un titre distinct pour chaque recette.')
      const modifie=form.elements.recettes.value!==base.recettes
      remplir(await drive.enregistrer(valeurs()))
      if(modifie&&$('menuPartage')){
        try{await (await import('./fiches.js')).actualiser(session)}
        catch{throw Error('Drive enregistré. Vérifie les accès dans Partage puis actualise les partages.')}
      }
      if(modifie&&drive.lecteurs.length){
        try{await diffuser()}catch{throw Error('Enregistrement vérifié. Dans Partager, actualise les accès pour transmettre la nouvelle version.')}
      }
      return 'Enregistrement vérifié par relecture de Drive.'
    })
  }
  $('organiserDrive').onclick=()=>{
    if(contientSaisie()){etat('etatDossiers','Enregistre tes saisies avant de continuer.',true);return}
    agir('etatDossiers','Vérification des dossiers privés et relecture depuis Drive…',async()=>{
      const c=await verifier()
      const d=await ouvrirDrive({jeton:session.token,profil:c.profil,origine:location.origin,signal:controle.signal,avecFiches:true})
      const bilan=await d.organiser()
      remplir(await drive.lire())
      dialog.dispatchEvent(new Event('lectureCarnet'))
      return 'Catalogue '+bilan.revision+' vérifié dans Drive · '+bilan.fiches+' fiche(s) · '+bilan.photos+' photo(s) · '+bilan.miniatures+' miniature(s).'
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
    for(const id of ['identiteCarnet','accesCarnet','lectures'])$(id).replaceChildren()
    for(const n of dialog.querySelectorAll('[role=status]'))n.textContent=''
    $('contenuCarnet').hidden=true
  }
  window.addEventListener('beforeunload',e=>{
    if(contientSaisie()||brouillons.size||occupe){e.preventDefault();e.returnValue=true}
  })
  return {dialog,ouvrir,fermer,saisie:()=>contientSaisie()||occupe}
}
