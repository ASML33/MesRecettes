import {convertir} from './images.js'
import {adressePhoto} from './galeries.js'
const el=(tag,texte='',classe='')=>Object.assign(document.createElement(tag),{textContent:texte,className:classe})
function bouton(texte,action,classe=''){
 const b=el('button',texte,classe)
 b.type='button'
 b.onclick=action
 return b
}
const taille=n=>n<1000000?Math.ceil(n/1000)+' ko':(n/1000000).toLocaleString('fr',{maximumFractionDigits:2})+' Mo'
const groupe=(texte,id=null,d)=>({texte,id,photos:[],phase:d?.phase||'',titre:d?.titre||'',ingredients:d?.ingredients?.join('\n')||''})
function champsEtape(section,g){
 const zone=el('div','','champsEtape')
 for(const [cle,libelle,exemple,max] of [
  ['phase','Repère','La veille · Pochage',80],
  ['titre','Titre de l’étape','Prépare les fruits',140],
  ['ingredients','Ingrédients et quantités · un par ligne','650 g de poires\n18 ml de jus de citron',2500]
 ]){
  const label=el('label',libelle),saisie=el(cle==='ingredients'?'textarea':'input')
  saisie.maxLength=max
  saisie.placeholder=exemple
  saisie.value=g[cle]
  saisie.dataset.detail=cle
  saisie.oninput=()=>{g[cle]=saisie.value}
  label.append(saisie)
  zone.append(label)
 }
 section.append(zone)
}
function details(g,i){
 const ingredients=g.ingredients.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
 if(ingredients.length>60||ingredients.some(x=>x.length>240))throw Error('Étape '+(i+1)+' · 60 ingrédients maximum et 240 caractères par ligne.')
 return {titre:g.titre.trim(),phase:g.phase.trim(),ingredients}
}
function source(lire){
 let attente
 return ()=>attente??=lire().catch(e=>{attente=null;throw e})
}
async function miniature(lire){
 const img=new Image()
 img.src=await adressePhoto(await lire())
 await img.decode()
 const c=document.createElement('canvas'),ratio=Math.min(1,224/Math.max(img.naturalWidth,img.naturalHeight))
 c.width=Math.max(1,Math.round(img.naturalWidth*ratio))
 c.height=Math.max(1,Math.round(img.naturalHeight*ratio))
 c.getContext('2d').drawImage(img,0,0,c.width,c.height)
 return new Promise((ok,non)=>c.toBlob(b=>b?ok(b):non(Error('Miniature indisponible.')),'image/webp',.82))
}
export function editeurPhotos(form,r,stockage,importation){
 const zone=form.querySelector('#apercuIA'),champ=form.elements.etapes
 const fichier=form.querySelector('#fichiersPhoto'),dialogue=form.closest('#ficheLecture')
 const tour=dialogue.tour
 const actif=()=>!dialogue.hidden&&dialogue.tour===tour
 const item=stockage?.parTitre.get(r?.titre)
 for(const a of form.querySelectorAll('#photosDrive > small:not(:first-of-type)'))a.hidden=!stockage
 const presentation=groupe('Présentation')
 let etapes=(r?.etapes||[]).map((t,i)=>groupe(t,r.etapeIds?.[i],r.detailsEtapes?.[i]))
 const orphelins=[],retraits=[]
 const liste=()=>[presentation,...etapes]
 const nom=g=>g===presentation?'Présentation':etapes.includes(g)?'Étape '+(etapes.indexOf(g)+1):'Étape retirée'
 const etat=el('p','','etatPhotos'),resume=el('small'),contenu=el('div'),annuler=bouton('Annuler le retrait',()=>{
  const {g,p,i}=retraits.pop()
  if(!liste().includes(g)&&!orphelins.includes(g))orphelins.push(g)
  g.photos.splice(i,0,p)
  afficher()
 })
 etat.setAttribute('role','status')
 zone.replaceChildren(resume,contenu,annuler,etat)
 zone.hidden=false
 let cible=presentation,occupe=false
 for(const p of r?.photos||[]){
  const g=p.etape?etapes.find(x=>x.id===p.etape):presentation
  if(!g||!item)throw Error('Photo sans galerie. Rouvre la fiche.')
  g.photos.push({id:p.id,lire:source(async()=>stockage.photo(item,p))})
 }
 const ajout=m=>({lire:async()=>m.blob,mini:m.mini,poids:m.blob.size})
 for(const m of importation?.medias||[])liste()[m.etape].photos.push(ajout(m))
 function synchroniser(){
  const textes=champ.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
  if(textes.length===etapes.length&&textes.every((t,i)=>t===etapes[i].texte))return
  const libres=new Set(etapes)
  const suite=textes.map(t=>{
   const g=[...libres].find(g=>g.texte===t)
   if(g)libres.delete(g)
   return g
  })
  for(let i=0;i<suite.length;i++)if(!suite[i]){
   const g=libres.has(etapes[i])?etapes[i]:orphelins.find(g=>g.texte===textes[i])||groupe(textes[i])
   libres.delete(g)
   if(orphelins.includes(g))orphelins.splice(orphelins.indexOf(g),1)
   g.texte=textes[i]
   suite[i]=g
  }
  for(const g of libres)if(g.photos.length||g.phase||g.titre||g.ingredients)orphelins.push(g)
  etapes=suite
  afficher()
 }
 champ.onchange=synchroniser
 let attente
 champ.oninput=()=>{
  clearTimeout(attente)
  attente=setTimeout(()=>{if(actif()&&document.activeElement===champ)synchroniser()},350)
 }
 fichier.onchange=async()=>{
  const fichiers=Array.from(fichier.files),g=cible
  fichier.value=''
  if(!fichiers.length||occupe)return
  occupe=true
  const b=form.querySelector('button.primary')
  b.disabled=true
  try{
   const lot=[]
   let poids=0
   for(const f of fichiers){
    if(!actif())return
    etat.textContent='Conversion de la photo '+(lot.length+1)+' sur '+fichiers.length+'…'
    const m=await convertir(f,g===presentation)
    poids+=m.blob.size
    if(poids>32000000)throw Error('Limite de 32 Mo après conversion. Choisis moins de photos.')
    lot.push(ajout(m))
   }
   if(!actif())return
   if(!liste().includes(g))throw Error('Cette étape a été retirée. Choisis une autre galerie.')
   g.photos.push(...lot)
   afficher()
  }catch(e){etat.textContent=e.message}
  finally{occupe=false;if(actif())b.disabled=false}
 }
 function placer(g,p,dest,i,copie=false){
  if(!liste().includes(dest))return
  const avant=g.photos.indexOf(p)
  if(avant<0)return
  if(!copie)g.photos.splice(avant,1)
  dest.photos.splice(i,0,copie?{...p,id:null}:p)
  afficher()
  etat.textContent=(copie?'Copie ajoutée':'Photo déplacée')+' · '+nom(dest)
 }
 function options(g,p,i){
  const d=el('dialog','','optionsPhoto accountDialog partageUI')
  const titre=nom(g)+' · Photo '+(i+1)
  d.setAttribute('aria-label',titre)
  const img=new Image()
  img.alt=titre
  p.src().then(src=>img.src=src).catch(()=>img.alt='Photo indisponible')
  const dest=el('select'),rang=el('select')
  dest.setAttribute('aria-label','Galerie de destination')
  rang.setAttribute('aria-label','Position')
  liste().forEach((a,j)=>dest.add(new Option(nom(a)+(j?' · '+a.texte.slice(0,32):''),j,false,g===a)))
  const cible=()=>liste()[Number(dest.value)]
  dest.onchange=()=>{
   const n=cible().photos.length
   rang.replaceChildren(...Array.from({length:n+1},(_,j)=>new Option(j===n?'À la fin':'Position '+(j+1),j)))
   rang.value=String(cible()===g?i:n)
  }
  dest.onchange()
  const appliquer=copie=>{d.close();placer(g,p,cible(),Number(rang.value),copie)}
  const barre=el('div','','barrePhoto')
  barre.append(bouton('Déplacer',()=>appliquer(false),'primary'),bouton('Copier',()=>appliquer(true)))
  const retirer=bouton('Supprimer',()=>{
   d.close()
   g.photos.splice(i,1)
   retraits.push({g,p,i})
   afficher()
   etat.textContent='Photo retirée. Enregistre pour confirmer.'
  },'retirerPhoto')
  retirer.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg>')
  const tete=el('div','','dlgHead')
  const fermer=bouton('×',()=>d.close())
  fermer.setAttribute('aria-label','Fermer')
  tete.append(el('strong',titre),fermer)
  d.append(tete,img,dest,rang,barre,retirer)
  document.body.append(d)
  d.onclose=()=>d.remove()
  const fermerAvecFiche=()=>{if(!actif())d.close()}
  dialogue.addEventListener('close',fermerAvecFiche)
  d.addEventListener('close',()=>dialogue.removeEventListener('close',fermerAvecFiche),{once:true})
  d.showModal()
 }
 function glisser(poignee,g,p){
  poignee.onpointerdown=e=>{
   if(e.button!==0||!e.isPrimary)return
   const x=e.clientX,y=e.clientY
   let depart=false,lieu,pret=e.pointerType==='mouse',raf,position,dy=0
   const delai=setTimeout(()=>{pret=true;poignee.classList.add('pret')},280)
   poignee.setPointerCapture(e.pointerId)
   const survol=()=>{
    const point=document.elementFromPoint(position.clientX,position.clientY)
    lieu?.classList.remove('survol')
    lieu=point?.closest('[data-depot]')
    lieu?.classList.add('survol')
    if(dy){window.scrollBy(0,dy);raf=requestAnimationFrame(survol)}
   }
   function fin(){
    clearTimeout(delai)
    cancelAnimationFrame(raf)
    lieu?.classList.remove('survol')
    poignee.classList.remove('pret')
    poignee.onpointermove=poignee.onpointerup=poignee.onlostpointercapture=null
   }
   poignee.onlostpointercapture=fin
   poignee.onpointermove=ev=>{
    if(!pret||Math.hypot(ev.clientX-x,ev.clientY-y)<5&&!depart)return
    depart=true
    position=ev
    const rect={top:document.querySelector('.switch')?.getBoundingClientRect().bottom||0,bottom:innerHeight}
    dy=ev.clientY<rect.top+85?-8:ev.clientY>rect.bottom-45?8:0
    cancelAnimationFrame(raf)
    survol()
   }
   poignee.onpointerup=ev=>{
    fin()
    if(!depart)return
    ev.preventDefault()
    if(!lieu||!zone.contains(lieu))return
    const dest=liste()[Number(lieu.dataset.depot)]
    if(dest)placer(g,p,dest,Number(lieu.dataset.rang??dest.photos.length),ev.ctrlKey)
   }
  }
  poignee.oncontextmenu=e=>e.preventDefault()
 }
 function afficher(){
  contenu.replaceChildren()
  etat.textContent=''
  annuler.hidden=!retraits.length
  resume.hidden=!stockage
  const groupes=[...liste(),...orphelins.filter(g=>g.photos.length)]
  const photos=groupes.flatMap(g=>g.photos)
  const octets=photos.reduce((n,p)=>n+(p.poids||0),0)
  resume.textContent=(importation?.source?taille(importation.source)+' avant conversion · ':'')+photos.length+(photos.length>1?' photos':' photo')+(octets?' · '+taille(octets)+' de nouvelles images hors miniature':'')
  groupes.forEach((g,j)=>{
   if(!stockage&&!j)return
   const section=el('section','','lotPhotos'),grille=el('div','','grillePhotos')
   const retire=orphelins.includes(g)
   const titre=el('div','','barrePhoto')
   titre.append(el('strong',nom(g)))
   if(!retire){
    section.dataset.depot=j
    if(stockage)titre.append(bouton('+ Ajouter',()=>{cible=g;fichier.click()},'ajouterPhoto'))
   }else section.append(el('small','Déplace ou supprime les photos de cette étape retirée.','retirerPhoto'))
   section.append(titre)
   if(j)section.append(el('small',g.texte))
   if(j&&!retire)champsEtape(section,g)
   g.photos.forEach((p,i)=>{
    const tuile=el('div','','tuilePhoto')
    if(!retire){tuile.dataset.depot=j;tuile.dataset.rang=i}
    const b=bouton('',()=>options(g,p,i),'vuePhoto'),img=new Image()
    const label=nom(g)+' · Photo '+(i+1)
    b.setAttribute('aria-label',label+' · Gérer')
    img.alt=label
    img.draggable=false
    b.append(img)
    if(!p.src)p.src=source(async()=>adressePhoto(await p.lire()))
    p.src().then(src=>{if(img.isConnected)img.src=src}).catch(()=>img.alt='Indisponible')
    const poignee=el('span',(i===0&&!j?'Couverture':String(i+1))+' ⠿','poigneePhoto')
    poignee.title='Maintenir et glisser pour déplacer'
    glisser(poignee,g,p)
    tuile.append(b,poignee)
    grille.append(tuile)
   })
   section.append(grille)
   contenu.append(section)
  })
 }
 afficher()
 return async titre=>{
  if(occupe)throw Error('Attends la fin de la conversion.')
  synchroniser()
  if(orphelins.some(g=>g.photos.length))throw Error('Déplace ou supprime les photos des étapes retirées.')
  const medias=[]
  let total=0
  for(const [etape,g] of liste().entries())for(const [i,p] of g.photos.entries()){
   const m={titre,etape,id:p.id}
   if(!p.id){
    m.blob=await p.lire()
    total+=m.blob.size
    if(total>32000000)throw Error('Ajoute ces photos en plusieurs fois (32 Mo après conversion).')
   }
   if(!etape&&!i&&(!p.id||p.id!==item?.miniature?.id))m.mini=p.mini||await miniature(p.lire)
   medias.push(m)
  }
  const detailsEtapes=etapes.map(details)
  const enrichie=detailsEtapes.some(d=>d.phase||d.titre||d.ingredients.length)
  return {medias,plan:{titre,etapeIds:etapes.map(g=>g.id)},detailsEtapes:enrichie?detailsEtapes:undefined}
 }
}
