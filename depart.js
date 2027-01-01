import {ouvrirDrive} from './drive-personnel.js?v=carnet3'

function exiger(ok,message='Vérification impossible. Aucun autre changement ne sera effectué.'){
  if(!ok)throw Error(message)
}

export async function preparer(s,client,meme,envoyer=fetch,origine=location.origin){
  exiger(origine==='https://mesrecettes.rondolat.com'&&client==='510847639731-phud9htkmsq0jfd0dbscn9r41m2degl9.apps.googleusercontent.com'&&s.ready&&s.token&&s.identite&&/^[\w-]{5,180}$/.test(s.folder))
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
  const api=(route,data={})=>appeler('https://mesrecettes-prod.laurent-068.workers.dev/api/'+route,s.identite,'POST',data)
  const c=await api('compte')
  exiger(c.role!=='superadmin','Le compte du propriétaire est protégé.')
  exiger(c.inscrit&&['membre','admin'].includes(c.role)&&c.email.toLowerCase()===s.email.toLowerCase())
  const perso=await ouvrirDrive({jeton:s.token,profil:c.profil,origine,signal:s.abort.signal,
    creer:false,avecClassement:true,envoyer})
  const lecteurs=perso?await perso.actualiserAcces():[]
  const signature=JSON.stringify([c.profil,c.version,perso?.racine,lecteurs])
  return {signature,lecteurs,async executer(fin){
    const frais=await preparer(s,client,meme,envoyer,origine)
    exiger(signature===frais.signature,'Le compte ou ses partages ont changé. Recommence la vérification.')
    for(const p of lecteurs)await perso.retirer(p.id)
    exiger((await api('desinscription',{confirmer:true})).inscrit===false)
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
    return 'Dossiers Drive et progression conservés.\n'+
      (controle?.inscrit===false&&controle.role==='visiteur'?'Inscription supprimée et vérifiée.':'Suppression acceptée, relecture du registre indisponible.')+'\n'+
      (invalide?'Google a confirmé la révocation. Ancien accès refusé.':
        revoque?'Révocation acceptée par Google, invalidation non vérifiée.':
        'Révocation non confirmée. Vérifie les accès de MesRecettes dans ton compte Google.')+'\nDéconnexion effectuée.'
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
    texte.textContent=s.email+'\n\nTes deux dossiers Drive, tes fiches personnelles et ta progression seront conservés.\n\nTon surnom, ton inscription, tes partages et liens, ainsi que les autorisations Google seront supprimés. Les notes publiées resteront dans les discussions sous un nom anonyme. Tu seras déconnecté.'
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
