const $=id=>document.getElementById(id)
export const parDefaut=()=>({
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
export function choisirVue(json,vue){
 const modele=json?JSON.parse(json):parDefaut()
 return JSON.stringify({...modele,vue})
}
export function retraitCategorie(modele,id,defauts=new Map()){
 if(!id||!modele.types.some(c=>c.id===id))return null
 const enfants=modele.types.filter(c=>c.parent===id)
 const retires=new Set([id,...enfants.map(c=>c.id)])
 const choix=new Map(modele.choix)
 let nombre=0
 // Mémoriser le choix explicite pour empêcher un nouveau classement à la réception.
 for(const [cle,type] of new Map([...defauts,...choix])){
  if(retires.has(type)){
   choix.set(cle,'libre')
   nombre++
  }
 }
 return {nombre,enfants:enfants.map(c=>c.nom),prochain:{...modele,
  types:modele.types.filter(c=>!retires.has(c.id)),choix:[...choix]}}
}
export function categories({session,enregistrer,rafraichir}){
 const filtre=$('typePlat'),dialog=$('typesDialog'),form=$('typesForm'),select=$('typeChoisi')
 const nom=$('nomType'),parent=$('parentType'),etat=$('etatTypes')
 const defauts=new Map(),impact=$('impactType'),supprimer=$('supprimerType')
 let cible,suppression=false
 let modele,source,occupe=false,pret=false,tour=0
 const trouver=id=>modele.types.find(c=>c.id===id)
 function options(liste,premier,avecEnfants=true,sauf='',utilises=null){
  const avant=liste.value
  liste.replaceChildren(new Option(premier,''))
  for(const c of modele.types.filter(c=>!c.parent&&c.id!==sauf&&(!utilises||utilises.has(c.id)))){
   liste.add(new Option(c.nom,c.id))
   if(avecEnfants)for(const e of modele.types.filter(e=>e.parent===c.id&&(!utilises||utilises.has(e.id))))
    liste.add(new Option('↳ '+e.nom,e.id))
  }
  if([...liste.options].some(o=>o.value===avant))liste.value=avant
 }
 function remplir(){
  const courant=trouver(select.value)
  etat.textContent=''
  if(suppression){
   const bilan=retraitCategorie(modele,select.value,defauts)
   supprimer.disabled=!bilan
   impact.hidden=!bilan
   if(!bilan)return
   const {enfants,nombre}=bilan
   const chemin=[trouver(courant.parent)?.nom,courant.nom].filter(Boolean).join(' → ')
   impact.textContent='Supprimer « '+chemin+' » de ton carnet ?'+
    (enfants.length?'\nLa suppression inclut aussi '+enfants.map(n=>'« '+n+' »').join(', ')+'.':'')+
    '\n\n'+(nombre===0?'Cette catégorie est vide.':nombre===1?'Une recette passera dans « Sans catégorie ».':
     nombre+' recettes passeront dans « Sans catégorie ».')+' Aucune recette ne sera supprimée.'
   return
  }
  options(parent,'Catégorie principale',false,select.value)
  parent.disabled=!!courant&&modele.types.some(c=>c.parent===courant.id)
  parent.value=courant?.parent||''
  nom.value=courant?.nom||''
  $('sauverType').textContent=courant?'Modifier et classer':'Créer et classer'
 }
 function filtrer(utilises){
  const avant=filtre.value
  const libre=filtre.value==='libre'
  options(filtre,'Toutes les catégories',true,'',utilises)
  if(utilises.has('libre')){
   filtre.add(new Option('Sans catégorie','libre'))
   if(libre)filtre.value='libre'
  }
  return avant!==filtre.value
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
 }
 async function sauver(prochain){
  if(occupe||!pret)return
  const t=tour
  occupe=true
  rafraichir()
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
    if(source===JSON.stringify(prochain))dialog.close()
    else parent.disabled=!!select.value&&modele.types.some(c=>c.parent===select.value)
    rafraichir()
   }
  }
 }
 function ouvrir(cle,titre,retirer){
  cible=cle
  suppression=retirer
  $('titreTypes').textContent=retirer?'Supprimer une catégorie':'Classer « '+titre+' »'
  $('editionType').hidden=$('sauverType').hidden=retirer
  nom.required=!retirer
  supprimer.hidden=!retirer
  impact.hidden=true
  $('finTypes').textContent=retirer?'Annuler':'Fermer'
  options(select,retirer?'Choisir une catégorie':'＋ Nouvelle catégorie')
  $('porteeTypes').textContent=session()?'Classement privé de ton compte.':'Classement enregistré sur cet appareil, sans compte.'
  select.value=''
  remplir()
  dialog.showModal()
 }
 select.onchange=remplir
 supprimer.onclick=()=>{
  if(!suppression||!dialog.open||occupe)return
  const bilan=retraitCategorie(modele,select.value,defauts)
  if(bilan)sauver(bilan.prochain)
 }
 $('finTypes').onclick=()=>dialog.close()
 form.onsubmit=e=>{
  e.preventDefault()
  if(suppression)return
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
  prochain.choix=prochain.choix.filter(([k])=>k!==cible)
  prochain.choix.push([cible,id])
  sauver(prochain)
 }
 function categorie(cle,defaut='libre'){
  const c=trouver(modele.choix.find(([k])=>k===cle)?.[1]||defaut)
  return {id:c?.id||'libre',parent:c?.parent,nom:c?[trouver(c.parent)?.nom,c.nom].filter(Boolean).join(' · '):'Sans catégorie'}
 }
 function classer(conteneur,cle,titre,defaut='libre'){
  if(cle&&defaut!=='libre')defauts.set(cle,defaut)
  const categorieActuelle=categorie(cle,defaut)
  const c=trouver(categorieActuelle.id)
  let liste=conteneur.querySelector('.classer')
  if(!liste){
   liste=document.createElement('select')
   liste.className='classer'
   liste.setAttribute('aria-label','Classer '+titre)
   conteneur.append(liste)
  }
  liste.onchange=()=>{
    if(liste.value==='nouveau'||liste.value==='supprimer'){
     const retirer=liste.value==='supprimer'
     liste.value=c?.id||''
     ouvrir(cle,titre,retirer)
     return
    }
    const prochain=structuredClone(modele)
    prochain.choix=prochain.choix.filter(([k])=>k!==cle)
    prochain.choix.push([cle,liste.value||'libre'])
    sauver(prochain)
   }
  options(liste,'Sans catégorie')
  liste.add(new Option('＋ Nouvelle catégorie…','nouveau'))
  if(modele.types.length)liste.add(new Option('Supprimer une catégorie…','supprimer'))
  liste.value=c?.id||''
  liste.disabled=occupe||!pret||!cle
  return categorieActuelle
 }
 return {charger,categorie,classer,filtrer,get occupe(){return occupe},fermer(){
  dialog.close()
  form.reset()
  parent.replaceChildren()
  select.replaceChildren()
  impact.textContent=''
  etat.textContent=''
  for(const e of form.elements)e.disabled=false
 }}
}
