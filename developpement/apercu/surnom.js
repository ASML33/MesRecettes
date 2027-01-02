// Inclus dans le contrôleur du compte DEV. Le registre est la source des signatures.
const validerNom=$('#validerNom'),etatNom=$('#etatNom')
let editionNom
function appliquerCompte(s,c){
 if(session!==s||!c.surnom||c.version<s.versionNom)return
 s.visibleNom=c.visible
 s.versionNom=c.version
 s.surnom=c.surnom
 if(!profileDialog.open||!editionNom?.modifie)nickInput.value=c.surnom
 if(s.pref)setBadge()
 dispatchEvent(new CustomEvent('signatureCuisine',{detail:s}))
}
async function profilApi(s,route,body={}){
 const reponse=await fetch('/api/'+route,{method:'POST',headers:{Authorization:'Bearer '+s.identite,'Content-Type':'application/json'},
  signal:AbortSignal.any([s.abort.signal,AbortSignal.timeout(20000)]),cache:'no-store',redirect:'error',body:JSON.stringify(body)})
 const data=await reponse.json()
 same(s)
 if(!reponse.ok)throw Error(data.erreur||'Compte inaccessible. Reconnecte-toi.')
 return data
}
async function ouvrirProfil(){
 const s=session
 if(!s?.owner||owner!==s.owner)return
 const e=editionNom={s,modifie:false}
 nickInput.value=s.surnom||''
 validerNom.disabled=nickInput.disabled=true
 etatNom.textContent='Lecture du surnom…'
 showWindow(profileDialog)
 try{
  const c=await profilApi(s,'compte')
  if(e!==editionNom)return
  if(!c.surnom||c.email?.toLowerCase()!==s.email.toLowerCase())throw Error('Vérifie ton compte.')
  appliquerCompte(s,c)
  e.compte=c
  nickInput.disabled=false
  etatNom.textContent=''
 }catch{if(e===editionNom)etatNom.textContent='Surnom indisponible. Rouvre ton profil après reconnexion.'}
}
nickInput.oninput=()=>{
 if(!editionNom?.compte)return
 editionNom.modifie=nickInput.value.trim()!==editionNom.compte.surnom
 validerNom.disabled=!editionNom.modifie
 etatNom.textContent=''
}
nickInput.onkeydown=ev=>{
 if(ev.key==='Enter'){ev.preventDefault();validerNom.click()}
}
validerNom.onclick=async()=>{
 const e=editionNom,s=e.s,c=e.compte,surnom=nickInput.value.trim()
 if(!surnom){etatNom.textContent='Choisis un surnom.';return}
 nickInput.disabled=validerNom.disabled=true
 etatNom.textContent='Enregistrement…'
 try{
  const {version}=await profilApi(s,'inscription',{action:'preferences',surnom,visible:!!c.visible,version:c.version})
  e.compte={...c,surnom,version}
  e.modifie=false
  appliquerCompte(s,e.compte)
  if(editionNom===e)etatNom.textContent='Surnom enregistré. Tes fiches et tes notes portent cette signature.'
 }catch(err){
  if(e===editionNom)etatNom.textContent=err.name==='Error'?err.message:'Enregistrement à vérifier. Rouvre ton profil.'
 }finally{
  if(e===editionNom){nickInput.disabled=false;validerNom.disabled=!e.modifie}
 }
}
profileDialog.addEventListener('close',()=>{
 editionNom=null
 if(session?.pending)plan(50)
})
