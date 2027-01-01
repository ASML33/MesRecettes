const $=id=>document.getElementById(id)
const champ=(tag,texte)=>Object.assign(document.createElement(tag),{textContent:texte})
let choix,sortie,menu
const rubriques=[
 ['titre','Titre',true],
 ['description','Description générale'],
 ['image','Image de présentation'],
 ['ingredients','Ingrédients'],
 ['ustensiles','Ustensiles'],
 ['mesures','Mesures'],
 ['preparation','Préparation',true],
 ['photos','Images des étapes']
]
export const symbole='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="5" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8 11l7-5M8 13l7 5"/></svg>'
export function boutonPartage(titre,action){
 const b=document.createElement('button')
 b.type='button'
 b.className='partagerFiche'
 b.title='Partager '+titre
 b.setAttribute('aria-label',b.title)
 b.innerHTML=symbole
 b.onclick=action
 return b
}
export function partageSimple(r,url){
 $('titrePartageSimple').textContent=r.titre
 $('imprimerSimple').onclick=()=>imprimer(r)
 $('envoyerSimple').hidden=!url||!navigator.share
 $('copierSimple').hidden=!url
 $('etatSimple').textContent=''
 $('envoyerSimple').onclick=async()=>{
  try{await navigator.share({title:r.titre,url})}
  catch(e){if(e.name!=='AbortError')$('etatSimple').textContent='Copie le lien pour le partager.'}
 }
 $('copierSimple').onclick=async()=>{
  try{await navigator.clipboard.writeText(url);$('etatSimple').textContent='Lien copié.'}
  catch{prompt('Copie le lien',url)}
 }
 menu.showModal()
}
const principale=()=>({entiere:true,titre:document.querySelector('.cover h1').textContent.trim()})
export function initialiserImpression(){
 choix=$('choixImpression')
 sortie=$('papierFiche')
 menu=$('partageSimple')
 window.addEventListener('afterprint',nettoyer)
 const bouton=$('partageRecette')
 if(!bouton)return
 bouton.insertAdjacentHTML('afterbegin',symbole)
 bouton.onclick=()=>partageSimple(principale(),new URL('#recette',location.href).href)
}

function sections(r){
 if(r.entiere)return {
  titre:r.titre,description:document.querySelector('.cover .intro > small')?.textContent.trim(),image:$('cover')?.getAttribute('src'),
  ingredients:$('courses')?.querySelector('.item'),
  ustensiles:document.querySelector('.equipment p')?.textContent.trim(),
  mesures:document.querySelector('.weightGroup'),
  preparation:$('steps')?.querySelector('article'),
  photos:$('steps')?.querySelector('article img[src]')
 }
 return {titre:r.titre,description:r.description?.trim(),ingredients:r.ingredients?.trim(),preparation:r.etapes?.some(t=>t.trim())}
}
function nettoyer(){
 delete document.body.dataset.impression
 sortie.replaceChildren()
}
function preparer(r,selection){
 nettoyer()
 if(!r.entiere){
  sortie.append(champ('h1',r.titre))
  if(selection.includes('description'))sortie.append(champ('p',r.description))
  if(selection.includes('ingredients'))sortie.append(champ('h2','Ingrédients'),champ('p',r.ingredients))
  if(selection.includes('preparation')){
   const liste=document.createElement('ol')
   for(const t of r.etapes)if(t.trim())liste.append(champ('li',t))
   sortie.append(champ('h2','Préparation'),liste)
  }
  selection.push('simple')
 }
 document.body.dataset.impression=selection.join(' ')
}
export function imprimer(r){
 const presents=sections(r)
 const liste=$('elementsImpression')
 liste.replaceChildren()
 for(const [id,nom,obligatoire] of rubriques){
  if(!presents[id])continue
  const label=document.createElement('label')
  const caseChoix=document.createElement('input')
  caseChoix.type='checkbox'
  caseChoix.value=id
  caseChoix.checked=id!=='photos'
  caseChoix.disabled=!!obligatoire
  label.append(caseChoix,champ('span',nom))
  liste.append(label)
 }
 $('nomImpression').textContent=r.titre
 $('lancerImpression').onclick=()=>{
  preparer(r,[...liste.querySelectorAll('input:checked')].map(e=>e.value))
  window.print()
 }
 choix.onclose=nettoyer
 choix.showModal()
}
