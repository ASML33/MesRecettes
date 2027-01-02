// Les sources privées restent dans la fenêtre de lecture. Aucun ajout au contenu diffusé.
const el=(tag,classe)=>Object.assign(document.createElement(tag),{className:classe})
export function adressePhoto(blob){
 return new Promise((ok,non)=>{
  const lecteur=new FileReader()
  lecteur.onerror=()=>non(Error('Lecture impossible.'))
  lecteur.onload=()=>ok(lecteur.result)
  lecteur.readAsDataURL(blob.slice(0,blob.size,'image/webp'))
 })
}
export function album(r,charger){
 const photos=[],rangs=new Map()
 function ajouter(etape,source,original){
  const rang=(rangs.get(etape)||0)+1
  rangs.set(etape,rang)
  let attente
  const lire=()=>attente??=source().catch(e=>{attente=null;throw e})
  photos.push({etape,rang,lire,original,nom:(etape?'Étape '+etape:'Présentation')+' · Photo '+rang})
 }
 if(r.entiere){
  const cover=document.querySelector('#cover[src]')
  if(cover)ajouter(0,async()=>cover.src,cover)
  document.querySelectorAll('#steps article').forEach((a,i)=>{
   for(const img of a.querySelectorAll('.photobox img[src]'))ajouter(i+1,async()=>img.src,img)
  })
 }else if(charger){
  for(const p of r.photos||[]){
   const etape=p.etape?r.etapeIds.indexOf(p.etape)+1:0
   if(p.etape&&!etape)continue
   ajouter(etape,async()=>adressePhoto(await charger(p)))
  }
 }
 return photos.sort((a,b)=>a.etape-b.etape)
}
function bouton(nom,classe,icone){
 const b=el('button',classe)
 b.type='button'
 b.title=nom
 b.setAttribute('aria-label',nom)
 if(icone)b.innerHTML='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+icone+'"/></svg>'
 return b
}
export function chargerImage(img,p){
 return p.lire().then(src=>new Promise((ok,non)=>{
  img.onload=()=>ok(img)
  img.onerror=()=>non(Error(p.nom+' indisponible.'))
  img.src=src
 }))
}
function galerie(groupe,agrandie=false,initial=0,retour){
 const nom=groupe[0].etape?'Étape '+groupe[0].etape:'Présentation'
 const zone=el('div','galerie'),cadre=el('div','cadrePhoto'),barre=el('div','bandePhotos')
 zone.setAttribute('role','group')
 zone.setAttribute('aria-label','Photos · '+nom)
 const centre=bouton(agrandie?'Fermer la photo':'Agrandir la photo','agrandirPhoto')
 const avant=bouton('Photo précédente','avantPhoto','M15 5l-7 7 7 7')
 const apres=bouton('Photo suivante','apresPhoto','M9 5l7 7-7 7')
 const compteur=el('span','comptePhotos')
 compteur.setAttribute('aria-live','polite')
 const erreur=el('span','erreurPhoto')
 erreur.setAttribute('role','status')
 cadre.append(centre,erreur)
 zone.append(cadre)
 let index=initial,tour=0
 const vignettes=[]
 function afficher(i){
  index=(i+groupe.length)%groupe.length
  const p=groupe[index],id=++tour
  const img=new Image()
  img.alt=p.nom
  centre.replaceChildren(img)
  erreur.textContent='Chargement…'
  chargerImage(img,p).then(()=>{
   if(id===tour)erreur.textContent=''
  }).catch(()=>{if(id===tour)erreur.textContent='Photo indisponible'})
  compteur.textContent=(index+1)+' / '+groupe.length
  vignettes.forEach((v,j)=>v.setAttribute('aria-pressed',String(j===index)))
  const v=vignettes[index]
  if(v)barre.scrollLeft=v.offsetLeft-(barre.clientWidth-v.offsetWidth)/2
  retour?.(index)
 }
 if(groupe.length>1){
  cadre.append(avant,apres,compteur)
  avant.onclick=()=>afficher(index-1)
  apres.onclick=()=>afficher(index+1)
  zone.onkeydown=e=>{
   if(['ArrowRight','ArrowLeft'].includes(e.key)){
    e.preventDefault()
    afficher(index+(e.key==='ArrowRight'?1:-1))
   }
  }
  let debut
  centre.ontouchstart=e=>{debut=e.touches.length===1?e.touches[0]:null}
  centre.addEventListener('touchend',e=>{
   if(!debut||e.touches.length)return
   const fin=e.changedTouches[0],dx=fin.clientX-debut.clientX
   if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(fin.clientY-debut.clientY)*1.5){
    e.preventDefault()
    afficher(index+(dx<0?1:-1))
   }
   debut=null
  },{passive:false})
  zone.append(barre)
  groupe.forEach((p,i)=>{
   const b=bouton(p.nom,'vignettePhoto'),img=new Image()
   img.alt=''
   b.append(img)
   b.onclick=()=>afficher(i)
   barre.append(b)
   vignettes.push(b)
   chargerImage(img,p).catch(()=>{b.textContent=String(i+1)})
  })
 }
 centre.onclick=()=>{
  if(agrandie){zone.closest('dialog').close();return}
  const d=el('dialog','zoomGalerie')
  d.setAttribute('aria-label',nom)
  const fermer=bouton('Fermer la galerie','fermerGalerie','M5 5l14 14M19 5L5 19')
  fermer.onclick=()=>d.close()
  d.onclose=()=>d.remove()
  d.append(fermer,galerie(groupe,true,index,afficher))
  document.body.append(d)
  d.showModal()
  d.querySelector('.agrandirPhoto').focus()
 }
 afficher(initial)
 return zone
}
const suivis=new WeakMap()
export function installerGaleries(bloc,photos){
 const etapes=bloc.querySelectorAll('ol > li')
 const dialogue=bloc.closest('#ficheLecture')
 suivis.get(dialogue)?.()
 const groupes=new Map()
 for(const p of photos){
  if(!groupes.has(p.etape))groupes.set(p.etape,[])
  groupes.get(p.etape).push(p)
 }
 if(!groupes.size)return
 const observateur=new IntersectionObserver(entrees=>{
  for(const {target,isIntersecting} of entrees)if(isIntersecting&&target.isConnected&&!dialogue.hidden){
   observateur.unobserve(target)
   target.replaceWith(galerie(groupes.get(Number(target.dataset.etape))))
  }
 },{root:null,rootMargin:'250px'})
 for(const etape of groupes.keys()){
  const place=el('div','placeGalerie')
  place.dataset.etape=etape
  if(!etape)(bloc.querySelector('.presentationFiche')||bloc).prepend(place)
  else etapes[etape-1]?.querySelector('.photobox')?.append(place)
  observateur.observe(place)
 }
 // Après un import, la même boîte est rouverte avant l’événement close de l’éditeur.
 function arreter(){
  observateur.disconnect()
  dialogue.removeEventListener('close',fermeture)
  suivis.delete(dialogue)
 }
 function fermeture(){if(dialogue.hidden)arreter()}
 suivis.set(dialogue,arreter)
 dialogue.addEventListener('close',fermeture)
}
