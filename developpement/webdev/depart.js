import {ouvrirDrive} from './drive-personnel.js'

const google='https://www.googleapis.com/drive/v3/files'
const type='application/vnd.google-apps.folder'
function exiger(ok,message='Vérification impossible. Aucun autre changement ne sera effectué.'){
  if(!ok)throw Error(message)
}

export async function preparer(s,client,meme,envoyer=fetch,origine=location.origin){
  exiger(/^https:\/\/mesrecettes-dev\.[a-z0-9-]+\.workers\.dev$/.test(origine)&&
    client.startsWith('461961548322-')&&s.ready&&s.token&&s.identite&&/^[\w-]{5,180}$/.test(s.folder))
  async function appeler(url,jeton,method='GET',donnees){
    meme()
    const r=await envoyer(url,{method,signal:AbortSignal.any([s.abort.signal,AbortSignal.timeout(25000)]),
      redirect:'error',cache:'no-store',credentials:'omit',
      headers:{Authorization:'Bearer '+jeton,...(donnees?{'Content-Type':'application/json'}:{})},
      body:donnees?JSON.stringify(donnees):undefined})
    meme()
    exiger(r.ok,'Échec de la vérification du compte ou de Drive ('+r.status+').')
    return r.json()
  }
  const api=(route,data={})=>appeler('/api/'+route,s.identite,'POST',data)
  const c=await api('compte')
  exiger(c.role!=='superadmin','Le compte du propriétaire est protégé.')
  exiger(c.inscrit&&['membre','admin'].includes(c.role)&&c.email.toLowerCase()===s.email.toLowerCase())
  const perso=await ouvrirDrive({jeton:s.token,profil:c.profil,origine,signal:s.abort.signal,
    creer:false,avecClassement:true,envoyer})
  const champs='id,name,ownedByMe,shared,trashed,mimeType,appProperties'
  const q="trashed=false and mimeType='"+type+"' and appProperties has { key='mesrecettes' and value='cuisine-test-v1' }"
  const liste=await appeler(google+'?'+new URLSearchParams({q,fields:'nextPageToken,incompleteSearch,files(id)'}),s.token)
  exiger(!liste.incompleteSearch&&!liste.nextPageToken&&liste.files.length===1&&liste.files[0].id===s.folder,
    'Impossible de reconnaître un dossier de progression unique.')
  const dossiers=[]
  for(const id of [perso?.racine,s.folder].filter(Boolean)){
    const url=google+'/'+id+'?fields='+champs
    const f=await appeler(url,s.token)
    exiger(f.id===id&&f.ownedByMe===true&&f.trashed===false&&f.shared===false&&f.mimeType===type&&
      (id===s.folder?f.appProperties?.mesrecettes==='cuisine-test-v1':
        f.appProperties?.mrPersoDev1===c.profil&&f.appProperties.rubrique==='racine'))
    dossiers.push({id,url,nom:f.name})
  }
  const lecteurs=perso?await perso.actualiserAcces():[]
  const signature=JSON.stringify([c.profil,c.version,dossiers,lecteurs])
  return {signature,dossiers,lecteurs,async executer(fin){
    const frais=await preparer(s,client,meme,envoyer,origine)
    exiger(signature===frais.signature,'Le compte ou ses partages ont changé. Recommence la vérification.')
    for(const p of lecteurs)await perso.retirer(p.id)
    const faits=[]
    try{
      for(const d of dossiers){
        const f=await appeler(d.url,s.token,'PATCH',{trashed:true})
        faits.push(d)
        exiger(f.id===d.id&&f.trashed===true)
        const relu=await appeler(d.url,s.token)
        exiger(relu.id===d.id&&relu.trashed===true)
      }
      exiger((await api('desinscription',{confirmer:true})).inscrit===false)
    }catch{
      for(const d of faits.reverse())await appeler(d.url,s.token,'PATCH',{trashed:false}).catch(()=>{})
      throw Error('Opération interrompue. Vérifie la corbeille et les partages avant de réessayer. Les accès déjà retirés restent retirés.')
    }
    const controle=await api('compte').catch(()=>null)
    let revoque=false,invalide=false
    try{
      const r=await envoyer('https://oauth2.googleapis.com/revoke',{method:'POST',
        body:new URLSearchParams({token:s.token}),credentials:'omit',redirect:'error',
        signal:AbortSignal.timeout(18000),referrerPolicy:'no-referrer'})
      revoque=r.status===200
      if(revoque){
        const essai=await envoyer('https://www.googleapis.com/oauth2/v3/userinfo',{
          headers:{Authorization:'Bearer '+s.token},cache:'no-store',credentials:'omit',
          redirect:'error',signal:AbortSignal.timeout(8000)})
        invalide=essai.status===401
      }
    }catch{}
    fin()
    return 'Mise à la corbeille vérifiée pour '+dossiers.length+' dossier(s).\n'+
      (controle?.inscrit===false&&controle.role==='visiteur'?'Inscription supprimée et vérifiée.':'Suppression acceptée, relecture du registre indisponible.')+'\n'+
      (invalide?'Google a confirmé la révocation DEV. Ancien accès refusé.':
        revoque?'Révocation acceptée par Google, invalidation non vérifiée.':
        'Révocation non confirmée. Vérifie les accès de MesRecettes DEV dans ton compte Google.')+'\nDéconnexion effectuée.'
  }}
}

export async function ouvrirDepart(s,client,meme,fin){
  const element=id=>document.getElementById(id)
  const dialog=element('depart'),texte=element('etatDepart'),ok=element('confirmerDepart'),non=element('annulerDepart')
  ok.hidden=true
  non.disabled=false
  non.textContent='Annuler'
  non.onclick=()=>dialog.close()
  dialog.oncancel=e=>{if(non.disabled)e.preventDefault()}
  texte.textContent='Vérification de tes dossiers privés…'
  dialog.showModal()
  const tour=Symbol()
  dialog.tour=tour
  try{
    const plan=await preparer(s,client,meme)
    if(!dialog.open||dialog.tour!==tour)return
    texte.textContent=s.email+'\n\nCes dossiers et tout leur contenu seront placés dans la corbeille de Drive, y compris les fichiers que tu y as ajoutés.\n'+
      plan.dossiers.map(d=>'• '+d.nom).join('\n')+'\n\nTon inscription, tes partages MesRecettes et tes autorisations Google DEV seront supprimés. Tu seras déconnecté. Tes notes déjà publiées resteront dans les discussions. Une nouvelle connexion recréera ton compte.'
    ok.hidden=false
    ok.onclick=async()=>{
      ok.hidden=non.disabled=true
      texte.textContent='Désinscription en cours… Garde cette page ouverte.'
      try{texte.textContent=await plan.executer(fin)}
      catch(e){texte.textContent='Désinscription incomplète. '+e.message}
      finally{non.disabled=false;non.textContent='Fermer';non.focus()}
    }
  }catch(e){if(dialog.tour===tour){texte.textContent=e.message;non.textContent='Fermer'}}
}
