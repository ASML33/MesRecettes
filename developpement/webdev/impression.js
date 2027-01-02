import {album,chargerImage} from './galeries.js'
const $=id=>document.getElementById(id)
const champ=(tag,texte)=>Object.assign(document.createElement(tag),{textContent:texte})
let choix,sortie,menu
const rubriques=[
 ['titre','Titre',true],
 ['description','Description de la recette'],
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
export function partageSimple(r,url,photos){
 $('titrePartageSimple').textContent=r.titre
 $('imprimerSimple').onclick=()=>imprimer(r,photos)
 $('envoyerSimple').hidden=!url||!navigator.share
 $('copierSimple').hidden=!url
 $('canauxSimples').hidden=!url
 $('aidePartage').hidden=!!url
 $('aidePartage').textContent=r.secrete?'Fiche secrète. Pour autoriser le partage, décoche « Recette secrète » dans la fiche et enregistre. Les lecteurs de ton carnet pourront alors la consulter.':'Seul le propriétaire peut donner accès à cette fiche. Demande-lui un lien de lecture.'
 for(const a of $('canauxSimples').querySelectorAll('a'))a.removeAttribute('href')
 if(url){
  $('emailSimple').href='mailto:?subject='+encodeURIComponent(r.titre)+'&body='+encodeURIComponent(url)
  $('whatsappSimple').href='https://wa.me/?text='+encodeURIComponent(r.titre+' '+url)
  $('facebookSimple').href='https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(url)
 }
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
 const imprimante='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM16 11h2"/></svg>'
 for(const id of ['imprimerSimple','imprimerPerso','lancerImpression'])$(id).insertAdjacentHTML('afterbegin',imprimante)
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
 return {titre:r.titre,ustensiles:r.ustensiles,mesures:r.mesures,description:r.description?.trim(),ingredients:r.ingredients?.trim(),preparation:r.etapes?.some(t=>t.trim())}
}
function nettoyer(){
 for(const img of document.querySelectorAll('.omettrePhoto'))img.classList.remove('omettrePhoto')
 delete document.body.dataset.impression
 sortie.replaceChildren()
}
function preparer(r,selection,images,photos){

 nettoyer()
 if(r.entiere){
  for(const p of photos)if(!images.has(p))p.original.classList.add('omettrePhoto')
 }else{
  sortie.append(champ('h1',r.titre))
  function ajouter(parent,i){
   const groupe=champ('div','')
   groupe.className='imagesPapier'
   for(const p of photos)if(p.etape===i&&images.has(p))groupe.append(images.get(p))
   if(groupe.childElementCount)parent.append(groupe)
  }
  if(selection.includes('description'))sortie.append(champ('p',r.description))
  ajouter(sortie,0)
  if(selection.includes('ingredients'))sortie.append(champ('h2','Ingrédients'),champ('p',r.ingredients))
  for(const [id,nom] of [['ustensiles','Ustensiles'],['mesures','Mesures']])
   if(selection.includes(id))sortie.append(champ('h2',nom),champ('p',r[id]))
  if(selection.includes('preparation')){
   const liste=document.createElement('ol')
   r.etapes.forEach((t,i)=>{
    if(!t.trim())return
    const li=champ('li',''),d=r.detailsEtapes?.[i]
    if(d?.phase)li.append(champ('small',d.phase))
    if(d?.titre&&d.titre!==t)li.append(champ('strong',d.titre))
    if(d?.ingredients?.length)li.append(champ('p',d.ingredients.join(' · ')))
    li.append(champ('div',t))
    ajouter(li,i+1)
    liste.append(li)
   })
   sortie.append(champ('h2','Préparation'),liste)
  }
  selection.push('simple')
 }
 document.body.dataset.impression=selection.join(' ')
}
export function imprimer(r,photos=album(r)){
 const presents=sections(r),liste=$('elementsImpression'),lancer=$('lancerImpression')
 const statut=champ('p',''),cases=[],vues=[]
 statut.setAttribute('role','status')
 presents.image=photos.some(p=>!p.etape)
 presents.photos=photos.some(p=>p.etape)
 liste.replaceChildren()
 const tour=choix.tour=Symbol()
 function actualiser(){
  const selection=vues.filter(v=>v.parent.checked&&v.caseVue.checked)
  const erreur=selection.find(v=>v.erreur)
  const attente=selection.some(v=>!v.prete)
  lancer.disabled=!!erreur||attente
  statut.textContent=erreur?erreur.p.nom+' indisponible. Décoche cette photo ou rouvre l’impression.':attente?'Chargement des photos…':''
 }
 for(const [id,nom,obligatoire] of rubriques){
  if(!presents[id])continue
  const label=champ('label',''),parent=champ('input','')
  parent.type='checkbox'
  parent.value=id
  parent.checked=id!=='photos'
  parent.disabled=!!obligatoire
  label.append(parent,champ('span',nom))
  liste.append(label)
  cases.push(parent)
  if(!['image','photos'].includes(id))continue
  const groupe=photos.filter(p=>!!p.etape===(id==='photos'))
  const grille=champ('div','')
  grille.className='choixPhotos'
  liste.append(grille)
  const options=[]
  function montrer(){
   grille.hidden=!parent.checked
   if(parent.checked){
    if(!options.some(v=>v.caseVue.checked))options[0].caseVue.checked=true
    for(const v of options)if(!v.demarre){
     v.demarre=true
     chargerImage(v.img,v.p).then(()=>{v.prete=true}).catch(()=>{v.erreur=true;v.img.alt='Indisponible'})
      .finally(()=>{if(choix.tour===tour)actualiser()})
    }
   }
   actualiser()
  }
  for(const p of groupe){
   const caseVue=champ('input',''),img=new Image(),vue=champ('label','')
   caseVue.type='checkbox'
   caseVue.checked=id==='photos'||p.rang===1
   caseVue.setAttribute('aria-label',p.nom)
   const v={p,parent,caseVue,img}
   options.push(v);vues.push(v)
   img.alt=''
   vue.append(img,caseVue,champ('span',p.etape?'Étape '+p.etape+' · '+p.rang:'Photo '+p.rang))
   grille.append(vue)
   caseVue.onchange=()=>{
    if(!options.some(x=>x.caseVue.checked))parent.checked=false
    montrer()
   }
  }
  parent.onchange=montrer
  montrer()
 }
 liste.append(statut)
 $('nomImpression').textContent=r.titre
 actualiser()
 lancer.onclick=()=>{
  const images=new Map()
  for(const v of vues)if(v.parent.checked&&v.caseVue.checked){
   if(r.entiere)images.set(v.p,v.img)
   else{
    // Figer la vue affichée de l’animation pour la durée de l’impression.
    const c=document.createElement('canvas')
    c.width=v.img.naturalWidth;c.height=v.img.naturalHeight
    c.getContext('2d').drawImage(v.img,0,0)
    c.setAttribute('aria-label',v.p.nom)
    images.set(v.p,c)
   }
  }
  preparer(r,cases.filter(e=>e.checked).map(e=>e.value),images,photos)
  window.print()
 }
 choix.onclose=()=>{
  if(choix.open)return
  choix.tour=null
  nettoyer()
  liste.replaceChildren()
  lancer.onclick=null
 }
 choix.showModal()
 choix.scrollTop=0
}
