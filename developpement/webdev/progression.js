// Le carnet ne contient parfois qu'un titre. Ces fiches gardent un compteur libre.
export function suiviRecettes(suivi){
 const rendus=new WeakMap()
 function actualiser(){
  for(const zone of document.querySelectorAll('.suiviPlat'))rendus.get(zone)?.()
 }
 addEventListener('etapesCuisine',actualiser)
 return function installer(conteneur,id,titre,etapes){
  if(!id||conteneur.querySelector('.suiviPlat'))return
  suivi.nommer(id,titre)
  const zone=document.createElement('div')
  zone.className='suiviPlat'
  zone.setAttribute('role','group')
  zone.setAttribute('aria-label','Progression de '+titre)
  const message=document.createElement('span')
  message.setAttribute('role','status')
  const limite=etapes?.length||9999
  function avancer(valeur){
   try{
    suivi.ecrire(id,valeur)
    rendre()
   }
   catch{message.textContent='Enregistrement impossible sur cet appareil.'}
  }
  function bouton(nom,action){
   const b=document.createElement('button')
   b.type='button'
   b.textContent=nom
   b.onclick=()=>{
    const valeur=suivi.lire(id)
    if(valeur!==null)avancer(action(valeur))
   }
   zone.append(b)
   return b
  }
  zone.append(message)
  const precedent=bouton('Précédente',n=>n-1)
  const suivant=bouton('Commencer',n=>n<=0?1:n===limite?-1:n+1)
  const finir=etapes?null:bouton('Terminer',()=>-1)
  const instructions=[...conteneur.querySelectorAll('ol li')]
  function rendre(){
   const n=suivi.lire(id)
   message.textContent=n===null?'Chargement de la progression…':n===-1?'Terminée':n===0?'À commencer':
    'Étape '+n+(etapes?' sur '+limite:'')
   suivant.disabled=n===null
   suivant.textContent=n===-1?'Recommencer':!n?'Commencer':n===limite?'Terminer':'Suivante'
   precedent.hidden=!(n>1)
   if(finir)finir.hidden=!(n>0)||n===limite
   for(const [i,li] of instructions.entries()){
    if(i+1===n)li.setAttribute('aria-current','step')
    else li.removeAttribute('aria-current')
   }
  }
  zone.commencer=()=>{
   const n=suivi.lire(id)
   if(n===0||n===-1)avancer(1)
   const cible=instructions.find(li=>li.hasAttribute('aria-current'))||instructions[0]||zone
   cible.scrollIntoView({block:'start'})
  }
  conteneur.querySelector('.signatureFiche')?.before(zone)
  if(!zone.parentNode)conteneur.append(zone)
  rendus.set(zone,rendre)
  rendre()
 }
}
