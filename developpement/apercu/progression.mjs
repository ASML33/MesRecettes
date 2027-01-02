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
 remplacer("const folder=prior?homes.find(f=>f.id===prior.home):homes[0]",`
  let folder=prior?homes.find(f=>f.id===prior.home):homes[0]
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
 if(key==='filtre')return ['#toutes','#personnelles','#favoris','#publiques','#partagees'].includes(v)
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
