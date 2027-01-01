const $=id=>document.getElementById(id)
const parDefaut=()=>({
 types:[['entree','Entrées'],['plat','Plats'],['dessert','Desserts'],['viande','Viande','plat'],
  ['poisson','Poisson','plat'],['pizza','Pizza','plat'],['glace','Glace','dessert'],['entremets','Entremets','dessert']]
  .map(([id,nom,parent=''])=>({id,nom,parent})),
 choix:[]
})
// Un choix explicite, même « Sans catégorie » ou une catégorie supprimée, prime toujours.
export function recevoirClassement(json,entrees){
 const modele=json?JSON.parse(json):parDefaut()
 const connus=new Set(modele.choix.map(([cle])=>cle))
 let change=false
 for(const {cle,chemin} of entrees){
  if(!cle||connus.has(cle)||!chemin?.length)continue
  let parent=''
  for(const nom of chemin){
   let c=modele.types.find(x=>x.parent===parent&&x.nom.localeCompare(nom,'fr',{sensitivity:'base'})===0)
   if(!c){
    c={id:crypto.randomUUID(),nom,parent}
    modele.types.push(c)
   }
   parent=c.id
  }
  modele.choix.push([cle,parent])
  connus.add(cle)
  change=true
 }
 return change?JSON.stringify(modele):json
}
export function categories({session,enregistrer,rafraichir}){
 const filtre=$('typePlat'),dialog=$('typesDialog'),form=$('typesForm'),select=$('typeChoisi')
 const nom=$('nomType'),parent=$('parentType'),etat=$('etatTypes'),gestion=$('gererTypes')
 let modele,source,occupe=false,pret=false,tour=0
 const trouver=id=>modele.types.find(c=>c.id===id)
 function options(liste,premier,avecEnfants=true,sauf=''){
  const avant=liste.value
  liste.replaceChildren(new Option(premier,''))
  for(const c of modele.types.filter(c=>!c.parent&&c.id!==sauf)){
   liste.add(new Option(c.nom,c.id))
   if(avecEnfants)for(const e of modele.types.filter(e=>e.parent===c.id))
    liste.add(new Option('↳ '+e.nom,e.id))
  }
  if([...liste.options].some(o=>o.value===avant))liste.value=avant
 }
 function remplir(){
  const courant=trouver(select.value)
  options(parent,'Catégorie principale',false,select.value)
  parent.disabled=!!courant&&modele.types.some(c=>c.parent===courant.id)
  parent.value=courant?.parent||''
  nom.value=courant?.nom||''
  $('supprimerType').hidden=!courant
  $('sauverType').textContent=courant?'Modifier':'Créer'
  etat.textContent=''
 }
 function afficher(){
  const libre=filtre.value==='libre'
  options(filtre,'Toutes les catégories')
  filtre.add(new Option('Sans catégorie','libre'))
  if(libre)filtre.value='libre'
  options(select,'＋ Nouvelle catégorie')
  gestion.disabled=!pret||occupe
  if(dialog.open)remplir()
 }
 function charger(valeur='',dispo=true){
  tour++
  source=valeur||''
  const candidat=source?JSON.parse(source):parDefaut()
  if(!Array.isArray(candidat.types)||!Array.isArray(candidat.choix)||
     !candidat.types.every(c=>[c.id,c.nom,c.parent].every(x=>typeof x==='string'))||
     !candidat.choix.every(p=>Array.isArray(p)&&p.length===2&&p.every(x=>typeof x==='string')))throw Error()
  modele=candidat
  pret=dispo
  occupe=false
  afficher()
 }
 async function sauver(prochain){
  if(occupe||!pret)return
  const t=tour
  occupe=true
  etat.textContent='Enregistrement…'
  for(const e of form.elements)e.disabled=true
  try{
   const json=JSON.stringify(prochain)
   await enregistrer(json,source)
   if(t!==tour)return
   source=json
   modele=prochain
   select.value=''
  }catch{
   if(t!==tour)return
   const texte='Modification non confirmée. Actualise le carnet avant de réessayer.'
   if(dialog.open)etat.textContent=texte
   else alert(texte)
  }finally{
   if(t===tour){
    occupe=false
    for(const e of form.elements)e.disabled=false
    if(source===JSON.stringify(prochain)){afficher();etat.textContent='Classement enregistré.'}
    else parent.disabled=!!select.value&&modele.types.some(c=>c.parent===select.value)
    rafraichir()
   }
  }
 }
 gestion.onclick=()=>{
  $('porteeTypes').textContent=session()?'Classement privé de ton compte.':'Classement enregistré sur cet appareil, sans compte.'
  select.value=''
  remplir()
  dialog.showModal()
 }
 select.onchange=remplir
 $('finTypes').onclick=()=>dialog.close()
 form.onsubmit=e=>{
  e.preventDefault()
  const id=select.value||crypto.randomUUID(),libelle=nom.value.trim().replace(/\s+/g,' ')
  if(!libelle||modele.types.some(c=>c.id!==id&&c.parent===parent.value&&c.nom.localeCompare(libelle,'fr',{sensitivity:'base'})===0)){
   etat.textContent='Choisis un nom non vide et unique à ce niveau.'
   return
  }
  const prochain=structuredClone(modele)
  const c=prochain.types.find(c=>c.id===id)
  const ajout={id,nom:libelle,parent:parent.value}
  if(c)Object.assign(c,ajout)
  else prochain.types.push(ajout)
  sauver(prochain)
 }
 $('supprimerType').onclick=()=>{
  const id=select.value
  if(!id||!confirm('Supprimer « '+trouver(id).nom+' » et ses éventuelles sous-catégories ? Les recettes resteront disponibles sans catégorie.'))return
  const prochain=structuredClone(modele)
  prochain.types=prochain.types.filter(c=>c.id!==id&&c.parent!==id)
  sauver(prochain)
 }
 function classer(conteneur,cle,titre,defaut='libre'){
  const id=modele.choix.find(([k])=>k===cle)?.[1]||defaut
  const c=trouver(id)
  let liste=conteneur.querySelector('.classer')
  if(!liste){
   liste=document.createElement('select')
   liste.className='classer'
   liste.setAttribute('aria-label','Classer '+titre)
   conteneur.append(liste)
   liste.onchange=()=>{
    const prochain=structuredClone(modele)
    prochain.choix=prochain.choix.filter(([k])=>k!==cle)
    prochain.choix.push([cle,liste.value||'libre'])
    sauver(prochain)
   }
  }
  options(liste,'Sans catégorie')
  liste.value=c?.id||''
  liste.disabled=occupe||!pret||!cle
  return {id:c?.id||'libre',parent:c?.parent,nom:c?[trouver(c.parent)?.nom,c.nom].filter(Boolean).join(' · '):'Sans catégorie'}
 }
 return {charger,classer,fermer(){
  dialog.close()
  form.reset()
  parent.replaceChildren()
  etat.textContent=''
  for(const e of form.elements)e.disabled=false
 }}
}
