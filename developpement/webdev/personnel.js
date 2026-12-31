import {ouvrirDrive,portee,limites} from './drive-personnel.js'

export function espacePersonnel(effacerRelais){
  const $=id=>document.getElementById(id)
  const form=$('prive'), champs=Object.keys(limites)
  const attente=new Map()
  let profil,client,controle,drive,base,occupe=false,interdit=false
  const valeurs=()=>Object.fromEntries(champs.map(k=>[k,form.elements.namedItem(k).value]))
  const sale=()=>base&&champs.some(k=>valeurs()[k]!==base[k])
  const etat=(message,erreur=false,enregistrement=false)=>{
    const statut=$('etatDrive')
    // Garder le statut accessible pendant que le formulaire est inerte.
    if(enregistrement && form.nextElementSibling!==statut)form.after(statut)
    if(!enregistrement && form.previousElementSibling!==statut)form.before(statut)
    statut.textContent=message
    statut.classList.toggle('erreur',erreur)
    if(enregistrement)statut.scrollIntoView({block:'nearest'})
  }
  function verrouiller(actif){
    occupe=actif
    form.inert=actif
    $('partage').inert=actif
    $('autoriser').disabled=actif
    $('fermerDrive').hidden=!controle
  }
  function effacerPartage(){
    $('partage').hidden=true
    $('partage').open=false
    $('invitation').reset()
    $('lecteurs').replaceChildren()
    $('lienRecettes').removeAttribute('href')
    $('etatPartage').textContent=''
    $('visibilite').textContent=''
  }
  function montrerAcces(){
    const liste=drive.lecteurs
    $('visibilite').textContent=liste.length?'Mes recettes · Lecture seule pour '+liste.map(p=>p.email).join(', '):'Mes recettes · Accès privé'
    $('partage').hidden=false
    $('lienRecettes').href='https://drive.google.com/drive/folders/'+drive.recettes
    $('lecteurs').replaceChildren()
    for(const p of liste){
      const ligne=document.createElement('div'),texte=document.createElement('span'),bouton=document.createElement('button')
      ligne.className='ligne'
      texte.textContent=p.email+' · Lecteur'
      bouton.textContent='Retirer l’accès'
      bouton.onclick=()=>{
        if(confirm('Retirer à '+p.email+' la lecture du dossier Mes recettes ? Les copies déjà faites resteront disponibles.'))
          partager(async()=>{
            const espace=drive
            await effacerRelais()
            await espace.retirer(p.id)
          },'Accès retiré et vérifié dans Drive. Pour les autres lecteurs, actualise les accès dans la recette.')
      }
      ligne.append(texte,bouton)
      $('lecteurs').append(ligne)
    }
  }
  async function partager(operation,message){
    if(!drive||occupe)return
    const {signal}=controle
    verrouiller(true)
    const statut=$('etatPartage')
    statut.classList.remove('erreur')
    statut.textContent='Vérification des droits dans Drive…'
    try{
      await operation()
      if(signal.aborted)return
      montrerAcces()
      $('invitation').reset()
      statut.textContent=message
    }catch(e){
      if(signal.aborted)return
      statut.classList.add('erreur')
      statut.textContent=(e.name==='Error'?e.message:'Drive indisponible.')+' Vérifie les accès avant de réessayer.'
    }finally{if(!signal.aborted)verrouiller(false)}
  }
  $('majLecteurs').onclick=()=>partager(()=>drive.actualiserAcces(),'Lecteurs vérifiés dans Drive.')
  $('invitation').onsubmit=e=>{
    e.preventDefault()
    const email=$('destinataire').value.trim()
    if(confirm('Autoriser '+email+' à lire tout le dossier Mes recettes, versions passées et futures incluses, sans envoyer d’e-mail ?'))
      partager(()=>drive.inviter(email),'Lecture seule confirmée dans Drive. Aucun e-mail envoyé.')
  }
  function fermer(){
    effacerPartage()
    if(sale())attente.set(profil,{base,saisie:valeurs(),racine:drive.racine,interdit})
    controle?.abort()
    controle=drive=base=profil=null
    interdit=false
    form.reset()
    form.hidden=true
    $('personnel').hidden=true
    $('dossierPrive').removeAttribute('href')
    $('autoriser').textContent='Ouvrir mon Drive personnel'
    etat('')
    verrouiller(false)
  }
  function afficher(c,id){
    if(!['membre','admin','superadmin'].includes(c.role)){fermer();return}
    if(profil!==c.profil)fermer()
    profil=c.profil
    client=id
    $('personnel').hidden=false
    if(!drive&&attente.has(profil))etat('Saisie en attente dans cet onglet. Rouvre ton Drive pour la retrouver.')
  }
  function montrer(data,message,ecrire=false){
    base=data
    for(const k of champs)form.elements.namedItem(k).value=data[k]
    form.hidden=false
    montrerAcces()
    $('dossierPrive').href='https://drive.google.com/drive/folders/'+drive.racine
    $('autoriser').textContent='Renouveler mon accès Drive'
    etat(message+' · '+new Date().toLocaleTimeString('fr-FR'),false,ecrire)
  }
  function erreur(e,ecrire=false){
    etat((e.name==='Error'?e.message:'Drive indisponible. Réessaie avec le même compte.')+
      (sale()?' Saisie non confirmée.':''),true,ecrire)
  }
  $('autoriser').onclick=()=>{
    if(!profil||occupe)return
    if(sale())attente.set(profil,{base,saisie:valeurs(),racine:drive.racine,interdit})
    controle?.abort()
    if(base&&!sale())attente.delete(profil)
    effacerPartage()
    drive=base=null
    interdit=false
    form.reset()
    form.hidden=true
    $('dossierPrive').removeAttribute('href')
    controle=new AbortController()
    const {signal}=controle
    const actif=profil
    verrouiller(true)
    etat('Confirme le compte Google affiché dans le tableau.')
    const annuler=()=>{
      if(signal.aborted)return
      verrouiller(false)
      etat('Accès non accordé. Tu peux reprendre avec le même compte.',true)
    }
    try{
      const acces=google.accounts.oauth2.initTokenClient({
        client_id:client,scope:'openid email '+portee,include_granted_scopes:false,
        error_callback:annuler,callback:async r=>{
          if(signal.aborted)return
          if(!r.access_token||!r.scope?.split(' ').includes(portee)){annuler();return}
          try{
            etat('Vérification du compte et des six dossiers privés…')
            const espace=await ouvrirDrive({jeton:r.access_token,profil:actif,origine:location.origin,signal})
            const data=await espace.lire()
            if(signal.aborted)return
            const copie=attente.get(actif)
            if(copie&&copie.racine!==espace.racine)throw Error('Dossier différent. Reprise interrompue.')
            drive=espace
            montrer(data,'Six dossiers vérifiés · Données lues depuis Drive')
            if(copie){
              const differents=champs.filter(k=>copie.saisie[k]!==copie.base[k]&&copie.base[k]!==data[k]&&copie.saisie[k]!==data[k])
              for(const k of champs)if(copie.saisie[k]!==copie.base[k])form.elements.namedItem(k).value=copie.saisie[k]
              if(copie.interdit||differents.length){
                etat('Drive a changé. Ta saisie est affichée. Copie-la et relis Drive avant de modifier ces rubriques.',true)
                interdit=true
              }else etat('Saisie personnelle retrouvée. Vérifie-la avant de l’enregistrer.')
              attente.delete(actif)
            }
          }catch(e){if(!signal.aborted)erreur(e)}
          finally{if(!signal.aborted)verrouiller(false)}
        }
      })
      acces.requestAccessToken({prompt:'select_account'})
    }catch{annuler()}
  }
  async function agir(ecrire){
    if(occupe||!drive)return
    if(ecrire&&interdit){etat('Copie tes modifications puis relis Drive avant d’enregistrer.',true,true);return}
    if(!ecrire&&sale()&&!confirm('Remplacer ta saisie non enregistrée par la copie Drive ?'))return
    const {signal}=controle
    verrouiller(true)
    etat(ecrire?'Enregistrement puis relecture de Drive…':'Lecture de Drive…',false,ecrire)
    try{
      const data=await (ecrire?drive.enregistrer(valeurs()):drive.lire())
      if(signal.aborted)return
      interdit=false
      attente.delete(profil)
      montrer(data,ecrire?'Enregistrement vérifié par relecture de Drive':'Données relues depuis Drive',ecrire)
    }catch(e){if(!signal.aborted)erreur(e,ecrire)}
    finally{if(!signal.aborted)verrouiller(false)}
  }
  form.onsubmit=e=>{e.preventDefault();agir(true)}
  form.oninput=()=>etat('Modifications à enregistrer dans ton Drive.')
  $('relire').onclick=()=>agir(false)
  $('fermerDrive').onclick=()=>{
    const ancien=profil
    fermer()
    profil=ancien
    $('personnel').hidden=false
    etat(attente.has(profil)?'Espace fermé. Saisie en attente dans cet onglet.':'Espace fermé.')
  }
  const peutQuitter=()=>!occupe||confirm('Quitter malgré une opération personnelle non confirmée ?')
  window.addEventListener('beforeunload',e=>{
    if(sale()||attente.size){e.preventDefault();e.returnValue=true}
  })
  return {afficher,fermer,peutQuitter}
}
