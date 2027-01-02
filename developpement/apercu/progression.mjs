// Adaptation du moteur de synchronisation pour le catalogue DEV uniquement.
export function progression(script){
 function remplacer(ancre,texte){
  if(script.split(ancre).length!==2)throw Error('Ancre de synchronisation absente ou ambiguë '+ancre)
  script=script.replace(ancre,()=>texte)
 }
 remplacer("$('#carnetConnexion').onclick=()=>{panel.close();ouvrir()}","")
 remplacer("if(cuisineDev)$('#carnetConnexion').hidden=!signed","")
 remplacer("$('#folderSetup').hidden=!session?.ready||!!session.folder","$('#folderSetup').hidden=true")
 remplacer("$('#folderName').value='MesRecettes'","$('#folderName').value='MesRecettes · Cuisine DEV'")
 // Une réinscription peut laisser sur un autre appareil la référence du dossier mis à la corbeille.
 remplacer("if(prior&&!homes.some(f=>f.id===prior.home))throw tip('Ton dossier d’origine est introuvable. Vérifie la corbeille de Drive avant de te reconnecter.')",`
  let rattacher=false
  if(prior&&!homes.some(f=>f.id===prior.home)){
   let ancien
   try{ancien=await metadata(s,prior.home)}catch(e){if(e.code!==404)throw e}
   same(s)
   if(ancien&&ancien.id!==prior.home)throw badData()
   if(ancien&&!ancien.trashed){
    // L’index Drive peut être en retard. Le dossier d’origine reste prioritaire.
    homes.push(ancien)
   }else{
    if(homes.length!==1)throw tip(homes.length?'Plusieurs dossiers DEV actifs. Aucune donnée transférée.':'Aucun dossier DEV actif retrouvé. La copie locale est conservée.')
    rattacher=true
   }
  }`)
 remplacer("  if(folder){\n   presentFolder(s,folder)",`  if(folder){
   presentFolder(s,folder)
   if(rattacher)await retrouverDossier(s,prior.home)`)
 remplacer('function presentFolder(s,folder){',`async function retrouverDossier(s,ancien){
  display('Vérification du dossier actif de ce compte…','wait')
  const cible=s.folder
  const verifier=async()=>{
   same(s)
   const dossier=await metadata(s,cible)
   if(dossier.id!==cible)throw badData()
   presentFolder(s,dossier)
   const fichiers=await list(s,"'"+cible+"' in parents and (appProperties has { key='mesrecettes' and value='"+project+"' } or appProperties has { key='mesrecettes' and value='"+profileTag+"' })")
   const profil=await loadProfile(s,profileFile(fichiers,s))
   const docs=[]
   for(const f of fichiers.filter(f=>f.appProperties?.mesrecettes===project)){
    mustPrivate(f)
    if(f.mimeType!=='application/json'||!f.parents?.includes(cible))throw badData()
    const d=parse(await request(s,root+'files/'+f.id+'?alt=media'))
    if(d.device!==f.appProperties.device||docs.some(x=>x.device===d.device))throw badData()
    docs.push(d)
   }
   if(!profil||!docs.some(d=>d.fields.guide))throw tip('Dossier DEV incomplet. La copie locale est conservée.')
   const actifs=await list(s,"mimeType = '"+folderType+"' and appProperties has { key='mesrecettes' and value='"+homeTag+"' }")
   same(s)
   if(actifs.length!==1||actifs[0].id!==cible)throw tip('La liste des dossiers a changé. Réessaie.')
   presentFolder(s,actifs[0])
   if(book.open||unsavedNotes.size||cartUnsaved)throw tip('Termine tes saisies sur cet appareil avant de relancer Drive.')
   const local=getAccount(s.owner,true)
   if(local?.home===cible)return
   if(local?.home!==ancien)throw tip('Le compte local a changé. Réessaie.')
   // Nouvelle réplique. Les valeurs locales ne sont jamais publiées par défaut.
   const copie=seed(s)
   copie.review=local.review
   const valeurs=Object.fromEntries(Object.entries(local.fields).filter(([k])=>k!=='filtre')
    .map(([k,v])=>[k,fieldValue(k,v)]))
   copie.migration=[...(local.migration||[]),valeurs]
   const relu=reconcileFields(copie,docs)
   localSave(relu)
   if(owner===s.owner)restore(relu)
   applyDriveProfile(s,profil)
  }
  if(navigator.locks)await navigator.locks.request(keyOf(s.owner),{signal:s.abort.signal},verifier)
  else await verifier()
}
function presentFolder(s,folder){`)
 remplacer("const folder=prior?homes.find(f=>f.id===prior.home):homes[0]",`
  let folder=prior&&!rattacher?homes.find(f=>f.id===prior.home):homes[0]
  if(!folder){
   const initialiserDossier=async()=>{
    same(s)
    const trouver=()=>list(s,"mimeType = '"+folderType+"' and appProperties has { key='mesrecettes' and value='"+homeTag+"' }")
    let choix=await trouver()
    if(!choix.length){
     display('Préparation de ton espace privé…','wait')
     const cree=await request(s,root+'files?fields='+encodeURIComponent(meta),{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name:'MesRecettes · Cuisine DEV',mimeType:folderType,parents:['root'],appProperties:{mesrecettes:homeTag}})
     })
     mustPrivate(cree)
     choix=await trouver()
     if(!choix.some(f=>f.id===cree.id))throw tip('Dossier non confirmé. Reconnecte-toi pour vérifier Drive.')
    }
    if(choix.length!==1)throw tip('Plusieurs dossiers DEV détectés. Synchronisation suspendue.')
    return choix[0]
   }
   folder=navigator.locks?await navigator.locks.request('cuisine-dev:dossier:'+s.owner,{signal:s.abort.signal},initialiserDossier):await initialiserDossier()
   same(s)
  }`)
 remplacer("if(folder){start();return}","start();return")
 remplacer("display(cuisineDev?'Ton carnet est disponible. La synchronisation de la préparation est facultative.':'Crée un dossier privé. Tu peux le déplacer dans Drive avant de lancer la première synchronisation.')","")
 remplacer("const duration=until-Date.now()",`const duration=until-Date.now()
 if(!saved&&panel.open)panel.classList.add('connexionAuto')`)
 remplacer("function display(msg,mode='idle'){",`panel.addEventListener('close',()=>panel.classList.remove('connexionAuto'))
 function display(msg,mode='idle'){
  if(panel.classList.contains('connexionAuto')){
   if(mode==='error'||mode==='expired'||!session||msg.includes('Compare les modifications')){
    panel.classList.remove('connexionAuto')
   }else if(mode==='ok'){
    const connexion=session
    setTimeout(()=>{
     if(session===connexion&&panel.open&&panel.classList.contains('connexionAuto')&&!connexion.failed)panel.close()
    },500)
   }
  }`)
 // Garder le diagnostic de reprise au lieu de réinitialiser immédiatement le panneau.
 remplacer("if(panel.open&&!window.google?.accounts?.oauth2&&!resumePending&&!session)prepare()",
  "if(panel.open&&!config&&!resumePending&&!session)prepare()")
 remplacer("display(message,expired?'expired':'idle')","display(message,keepLocal?'error':expired?'expired':'idle')")
 remplacer("if(e.code===401){pauseDrive();return}","if(e.code===401){pauseDrive('Autorisation Drive refusée ou expirée. Confirme à nouveau le même compte Google.');return}")
 remplacer("if(s.resuming&&!s.ready){pauseDrive(e.userText||'Drive indisponible. Réessaie avec le même compte.');return}",
  "if(s.resuming&&!s.ready){pauseDrive(e.userText||(e.code===403?'Google Drive refuse cet accès. Vérifie la case Drive et les autorisations du compte.':'Drive indisponible. Réessaie avec le même compte.'));return}")
 remplacer("config.connecter(config.clientId,scope,hint)","config.connecter(config.clientId,scope,paused?'':hint)")
 // Les étapes supplémentaires participent à la même fusion par champ que le guide original.
 remplacer('function valid(key,v){',`function valid(key,v){
 if(key==='filtre')return ['#toutes','#personnelles','#secretes','#favoris','#publiques','#partagees'].includes(v)
 if(key.startsWith('recette:'))return /^recette:(?:veloute|risotto|crumble|[a-zA-Z0-9+/]{43}=)$/.test(key)&&Number.isInteger(v)&&v>=-1&&v<=9999`)
 remplacer('function fieldValue(key,versions=[]){',`function fieldValue(key,versions=[]){
 if(key==='filtre')return versions[0]?.value??null
 if(key.startsWith('recette:'))return versions[0]?.value??0`)
 remplacer("if(kind==='progress'){delayed=false;",`if(kind==='recette')editLocal(doc,'recette:'+id,text)
  if(kind==='filtre')editLocal(doc,'filtre',text)
  if(kind==='progress'){delayed=false;`)
 remplacer("display(navigator.onLine?'Modifications en attente…'",`display(kind==='filtre'&&Object.keys(doc.pending).length===1?'Filtre choisi.':navigator.onLine?'Modifications en attente…'`)
 remplacer("if(kind==='note')throw e","if(kind==='note'||kind==='recette'||kind==='filtre')throw e")
 // La préférence la plus récente ne doit jamais provoquer une comparaison de recettes.
 remplacer("if(equal(base,remote)){",`if(key==='filtre'&&!equal(base,remote)){
   if((doc.fields.filtre?.[0]?.time||0)>(remote[0]?.time||0))editLocal(merged,key,value)
   continue
  }
  if(equal(base,remote)){`)
 remplacer("if(!merged.fields[key]&&!Object.hasOwn(doc.pending,key))","if(key!=='filtre'&&!merged.fields[key]&&!Object.hasOwn(doc.pending,key))")
 remplacer("function describe(key,value){",`function describe(key,value){
 if(key.startsWith('recette:'))return value===-1?'Terminée':value?'Étape '+value:'À commencer'`)
 remplacer("key==='guide'?'Progression et réglages':",`key.startsWith('recette:')?'Progression · '+(nomsRecettes.get(key.slice(8))||'Recette du carnet'):key==='guide'?'Progression et réglages':`)
 remplacer('let carnet\nif(cuisineDev){',`const nomsRecettes=new Map()
 const actualiserEtapes=()=>dispatchEvent(new Event('etapesCuisine'))
 const suivi={
  filtre(){
   if(!session?.ready||owner!==session.owner||!canEdit())return undefined
   return fieldValue('filtre',displayFields.filtre)
  },
  choisir(v){
   if(!valid('filtre',v)||this.filtre()===undefined)return false
   if(this.filtre()!==v)driveEdit('filtre',null,v)
   return true
  },
  lire(id){
   if(!space)return null
   if(space===guest){
    try{return Number(localStorage.getItem(guest+'recette:'+id)||0)}catch{return null}
   }
   if(!canEdit())return null
   return fieldValue('recette:'+id,displayFields['recette:'+id])
  },
  ecrire(id,valeur){
   if(!valid('recette:'+id,valeur)||!space)throw badData()
   if(space===guest){
    localStorage.setItem(guest+'recette:'+id,String(valeur))
    actualiserEtapes()
   }else driveEdit('recette',id,valeur)
  },
  nommer:(id,titre)=>nomsRecettes.set(id,titre)
 }
 let carnet
 if(cuisineDev){`)
 remplacer('if(owner===doc.owner)displayFields=doc.fields',`if(owner===doc.owner){displayFields=doc.fields;actualiserEtapes()}`)
 remplacer('switchSpace(next,id,guide)\n refreshNotice()',`switchSpace(next,id,guide)
 actualiserEtapes()
 refreshNotice()`)
 remplacer('old?.abort.abort()',`old?.abort.abort()
 nomsRecettes.clear()`)
 return script
}
