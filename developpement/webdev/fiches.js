import {recevoirClassement} from './categories.js'
import {cleRecette} from './drive-personnel.js'
import {album,installerGaleries} from './galeries.js'
import {ouvrirDrive,selection,details,limites} from './drive-personnel.js'
let discussion
import {initialiserImpression,imprimer,partageSimple,boutonPartage} from './impression.js'
const $=id=>document.getElementById(id)
const lignes=t=>(t||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
const element=(tag,texte)=>{const e=document.createElement(tag);e.textContent=texte;return e}
const bouton=(texte,action)=>{const b=element('button',texte);b.type='button';b.onclick=action;return b}
let partage,lecture,form
const message=(id,t)=>{$(id).textContent=t}
export function initialiserFiches(moduleDiscussion){
 discussion=moduleDiscussion
 partage=$('diffusion')
 lecture=$('ficheLecture')
 form=$('editionFiche')
 for(const b of document.querySelectorAll('[data-fermer]'))b.onclick=()=>b.closest('dialog').close()
 const creation=$('creation')
 creation.addEventListener('close',()=>{
  if(creation.open)return
  $('zipIA').value=$('promptIA').value=''
  $('destinationIA').replaceChildren()
  $('zipIA').onchange=$('typePrompt').onchange=null
  for(const id of ['sauverPrompt','retablirPrompt','copierPrompt','preparerIA','manuel','avecIA'])$(id).onclick=null
 })
 lecture.addEventListener('close',()=>{
  if(lecture.open)return
  form.onsubmit=null
  form.reset()
  $('apercuIA').replaceChildren()
  $('contenuLecture').replaceChildren()
 })
 initialiserImpression()
}
async function api(s,route,body={}){
 const r=await fetch('/api/'+route,{method:'POST',headers:{'Content-Type':'application/json',...(s?{Authorization:'Bearer '+s.identite}:{})},
  signal:s?AbortSignal.any([s.abort.signal,AbortSignal.timeout(25000)]):AbortSignal.timeout(25000),
  redirect:'error',cache:'no-store',body:JSON.stringify(body)})
 const reponse=await r.json()
 s?.abort.signal.throwIfAborted()
 if(!r.ok)throw Error(reponse.erreur||'Lecture impossible.')
 return reponse
}
export const diffuser=(s,action,options={})=>api(s,'diffusion',{action,...options})
export {details}
async function ouvrir(s,prompts=false){
 const compte=await api(s,'compte')
 if(!compte.surnom||compte.email?.toLowerCase()!==s.email.toLowerCase())throw Error('Reconnecte-toi pour choisir ton surnom.')
 const drive=await ouvrirDrive({jeton:s.token,profil:compte.profil,origine:location.origin,signal:s.abort.signal,avecClassement:!prompts,avecFiches:!prompts,avecPrompts:prompts})
 const data=await drive.lire()
 return {compte,drive,data}
}
export async function actualiser(s,data){
 const etat=await diffuser(s,'etat')
 if(!etat.items?.length&&!etat.acces?.length)return
 data??=(await ouvrir(s)).data
 await diffuser(s,'publier',{fiches:await selection(data,null,etat)})
}
export function signature(carte,nom){
 const e=element('small','Fiche créée par '+(nom||'MesRecettes'))
 e.className='signatureFiche'
 carte.append(e)
}
function rendre(r,nom,photos,proprietaire){
 const bloc=$('contenuLecture')
 bloc.replaceChildren()
 message('titreLecture',r.titre)
 bloc.append(boutonPartage(r.titre,()=>proprietaire&&!r.secrete
  ?partagerCarnet(proprietaire,r.titre,r,photos)
  :partageSimple(r,r.code?location.href:r.url,photos)))
 if(r.description)bloc.append(element('p',r.description))
 if(r.ingredients)bloc.append(element('h3','Ingrédients'),element('p',r.ingredients))
 if(r.ustensiles)bloc.append(element('h3','Ustensiles'),element('p',r.ustensiles))
 if(r.mesures)bloc.append(element('h3','Mesures'),element('p',r.mesures))
 if(r.etapes?.length){
  const liste=document.createElement('ol')
  for(const t of r.etapes)liste.append(element('li',t))
  bloc.append(element('h3','Préparation'),liste)
 }
 if(!r.description&&!r.ingredients&&!r.etapes?.length)bloc.append(element('p','Seul le titre est renseigné pour le moment.'))
 if(r.fil)bloc.append(discussion().bouton(r,true))
 signature(bloc,nom)
}
function ouvrirLecture(titre){
 lecture.tour=Symbol()
 message('titreLecture',titre)
 message('etatFiche','Chargement…')
 form.hidden=true
 form.onsubmit=null
 $('contenuLecture').replaceChildren()
 lecture.showModal()
}
async function convertirPhotos(titre){
 const medias=[]
 const etape=Number($('destinationPhoto').value)
 const fichiers=Array.from($('fichiersPhoto').files)
 if(!fichiers.length)return medias
 const {convertir}=await import('./images.js')
 let total=0
 for(const [i,fichier] of fichiers.entries()){
  const etat=t=>message('etatFiche','Image '+(i+1)+' sur '+fichiers.length+' · '+t)
  etat('Conversion en cours…')
  const resultat=await convertir(fichier,!etape&&!i,etat)
  total+=resultat.blob.size
  if(total>32000000)throw Error('Ajoute ces images en plusieurs fois (32 Mo après conversion).')
  medias.push({titre,etape,...resultat})
 }
 message('etatFiche','Enregistrement et vérification dans Drive…')
 return medias
}
// Utiliser uniquement des images WebP embarquées autorisées par la politique du site.
export function afficherPhoto(img,blob){
 const lecteur=new FileReader()
 const erreur=()=>{img.alt='Photo indisponible'}
 lecteur.onerror=img.onerror=erreur
 lecteur.onload=()=>{if(img.isConnected)img.src=lecteur.result}
 lecteur.readAsDataURL(blob.slice(0,blob.size,'image/webp'))
}
export function voir(r,nom,chargerPhoto,proprietaire){
 ouvrirLecture(r.titre)
 const photos=album(r,chargerPhoto)
 rendre(r,nom,photos,proprietaire)
 message('etatFiche','Lecture seule')
 installerGaleries($('contenuLecture'),photos)
}
function photosPrivees(data,r){
 const v=data.stockage,item=v?.parTitre.get(r.titre)
 return album(r,item?p=>v.photo(item,p):null)
}
export function creerFiche(s,apres){
 const dialog=$('creation')
 const tour=dialog.tour=Symbol()
 $('promptIA').value=''
 $('zipIA').disabled=true
 $('importIA').hidden=true
 $('aideCreation').hidden=false
 $('manuel').disabled=$('avecIA').disabled=false
 $('etatIA').textContent=''
 $('manuel').onclick=()=>{dialog.close();editer(s,'',apres)}
 $('avecIA').onclick=async()=>{
  if(!$('importIA').hidden)return
  try{
   const {importer}=await import('./importer.js')
   if(dialog.open&&dialog.tour===tour)importer(s,ouvrir,(titre,d)=>editer(s,titre,apres,d))
  }catch{message('etatIA','Import indisponible. Actualise la page.')}
 }
 dialog.showModal()
}
async function editer(s,titre,apres,d){
 const creation=!titre
 ouvrirLecture(creation?'Créer une recette':titre)
 const tour=lecture.tour
 try{
  const {drive,data,compte}=d?.contexte||await ouvrir(s)
  const infos=details(data)
  const r=d?.fiche||infos.find(x=>x.titre===titre)
  const etat=creation?{}:await diffuser(s,'etat')
  const item=etat.items?.find(i=>i.titre===titre)
  if(!lecture.open||tour!==lecture.tour)return
  if(item)$('contenuLecture').append(discussion().bouton({...item,etapes:r?.etapes},true))
  form.hidden=false
  const f=form.elements
  $('nouveauTitre').hidden=!creation
  f.titre.disabled=!creation
  f.titre.value=creation&&r?r.titre:''
  $('classementCreation').hidden=!creation
  f.categorie.value=creation?r?.categorie||'':''
  f.sousCategorie.value=creation?r?.sousCategorie||'':''
  const types=data.classement?JSON.parse(data.classement).types:[]
  $('suggestionsCat').replaceChildren(...types.filter(t=>!t.parent).map(t=>new Option(t.nom,t.nom)))
  f.categorie.oninput=()=>{
   const parent=types.find(t=>!t.parent&&t.nom===f.categorie.value)
   $('suggestionsSousCat').replaceChildren(...types.filter(t=>t.parent===parent?.id).map(t=>new Option(t.nom,t.nom)))
  }
  f.categorie.oninput()
  $('apercuIA').hidden=true
  $('apercuIA').replaceChildren()
  if(d)(await import('./importer.js')).afficherImport(d)
  f.ustensiles.value=r?.ustensiles||''
  f.mesures.value=r?.mesures||''
  form.oninput=()=>message('etatFiche','')
  if(creation)f.titre.focus()
  if(!creation)$('contenuLecture').append(boutonPartage(titre,()=>r&&!r.secrete?partagerCarnet(s,titre,r,photosPrivees(data,r)):partageSimple({secrete:true,titre,description:f.description.value,ingredients:f.ingredients.value,ustensiles:f.ustensiles.value,mesures:f.mesures.value,etapes:lignes(f.etapes.value)},null,r?photosPrivees(data,r):[])))
  for(const k of ['personnes','minutes','difficulte'])f[k].value=r?.infos?.[k]??''
  f.description.value=r?.description||''
  f.ingredients.value=r?.ingredients||''
  f.etapes.value=(r?.etapes||[]).join('\n')
  $('photosDrive').hidden=!data.stockage
  $('fichiersPhoto').value=''
  const destination=$('destinationPhoto')
  f.etapes.oninput=()=>{
   const choix=destination.value
   destination.replaceChildren(new Option('Présentation','0'),...lignes(f.etapes.value).map((_,i)=>new Option('Étape '+(i+1),String(i+1))))
   if(choix&&Number(choix)<destination.length)destination.value=choix
   else if(choix)$('fichiersPhoto').value=''
  }
  f.etapes.oninput()
  f.secrete.checked=creation||!!r?.secrete
  message('etatFiche','')
  signature($('contenuLecture'),compte.surnom)
  form.onsubmit=async e=>{
   e.preventDefault()
   const b=form.querySelector('button')
   b.disabled=true
   lecture.querySelector('[data-fermer]').disabled=true
   lecture.oncancel=ev=>ev.preventDefault()
   form.inert=true
   try{
    const secrete=f.secrete.checked
    if(creation){
     titre=f.titre.value.trim().normalize('NFC')
     if(!titre)throw Error('Indique le titre de la recette.')
     if([...lignes(data.recettes),...infos.map(x=>x.titre)].some(x=>x.localeCompare(titre,'fr',{sensitivity:'accent'})===0))
      throw Error('Ce titre existe déjà dans ton carnet. Choisis un autre titre.')
     if(!f.etapes.value.trim())throw Error('Ajoute au moins une étape de préparation.')
    }else if(!lignes(data.recettes).includes(titre))throw Error('Actualise ton carnet.')
    if(secrete&&drive.lecteurs.length)throw Error('Retire les anciens accès Drive dans Partage avant de rendre cette fiche secrète.')
    const fiche={titre,ingredients:f.ingredients.value.trim(),etapes:lignes(f.etapes.value),secrete}
    for(const k of ['ustensiles','mesures'])if(f[k].value.trim())fiche[k]=f[k].value.trim()
    if(f.description.value.trim())fiche.description=f.description.value.trim()
    if(f.personnes.value||f.minutes.value||f.difficulte.value)
     fiche.infos={personnes:Number(f.personnes.value)||null,minutes:Number(f.minutes.value)||null,difficulte:f.difficulte.value}
    if(fiche.etapes.length>100)throw Error('100 étapes maximum.')
    if(secrete&&item&&!confirm('Retirer les accès et les liens de cette fiche ? Les copies déjà effectuées restent chez leurs destinataires.'))return
    message('etatFiche','Enregistrement…')
    const medias=(d?.medias||[]).filter(m=>!m.exclue).map(m=>({...m,titre}))
    if(medias.some(m=>m.etape>fiche.etapes.length))throw Error('Une image vise une étape supprimée. Décoche-la.')
    if(data.stockage)medias.push(...await convertirPhotos(titre))
    if(medias.reduce((n,m)=>n+m.blob.size,0)>32000000)throw Error('Ajoute ces photos en plusieurs fois.')
    let classement=data.classement
    if(creation){
     const cat=f.categorie.value.trim(),sous=f.sousCategorie.value.trim()
     if(sous&&!cat)throw Error('Indique la catégorie de cette sous-catégorie.')
     if(cat)classement=recevoirClassement(classement,[{cle:await cleRecette('#personnelles',null,titre),chemin:[cat,sous].filter(Boolean)}])
    }
    if(secrete&&item)await diffuser(s,'priver',{titre})
    const fiches=JSON.stringify([...infos.filter(x=>x.titre!==titre),fiche])
    const recettes=creation?[data.recettes,titre].filter(Boolean).join('\n'):data.recettes
    if(recettes.length>limites.recettes)throw Error('Le carnet a atteint sa limite de titres.')
    // Écrire la confidentialité avant que le titre ne soit visible dans le carnet.
    let relu=data.stockage?await drive.enregistrer({...data,fiches,recettes,classement},medias):await drive.enregistrer({...data,fiches,classement})
    if(creation&&!data.stockage)relu=await drive.enregistrer({...relu,recettes})
    try{if(!creation||!secrete)await actualiser(s,relu)}
    catch{throw Error('Fiche enregistrée dans Drive. Actualise les partages pour mettre les copies à jour.')}
    $('carnet').dispatchEvent(new Event('lectureCarnet'))
    lecture.close()
    if(creation||d)apres()
    else $('relireAccueil').click()
    if(d&&!s.abort.signal.aborted){
     const ficheRelue=details(relu).find(x=>x.titre===titre)
     const entree=relu.stockage?.parTitre.get(titre)
     if(ficheRelue)voir(ficheRelue,compte.surnom,entree?p=>relu.stockage.photo(entree,p):null,s)
    }
   }catch(err){message('etatFiche',err.message);$('etatFiche').scrollIntoView({block:'nearest'})}
   finally{
    b.disabled=form.inert=lecture.querySelector('[data-fermer]').disabled=false
    lecture.oncancel=null
   }
  }
 }catch(e){if(tour===lecture.tour)message('etatFiche',e.message)}
}
export function commandes(carte,s,f){
 const modifier=bouton(f.secrete?'Fiche secrète':'Ma fiche',()=>editer(s,f.titre))
 const b=boutonPartage(f.titre,async()=>{
  try{
   const r=await f.charger()
   if(!s.abort.signal.aborted)return f.secrete?partageSimple(r,null,album(r,f.photo)):partagerCarnet(s,f.titre,r,album(r,f.photo))
  }catch(e){if(!s.abort.signal.aborted)alert(e.message)}
 })
 carte.append(modifier,b)
}
function lien(code,titre){
 const url=new URL('/cuisine/',location.origin)
 url.hash='fiche='+code
 $('urlFiche').value=url.href
 $('partageNatif').hidden=!navigator.share
 $('partageNatif').onclick=async()=>{
  try{await navigator.share({title:titre,text:titre,url:url.href})}
  catch(e){if(e.name!=='AbortError')message('etatDiffusion','Copie le lien pour le partager.')}
 }
 $('copierLien').onclick=async()=>{
  try{await navigator.clipboard.writeText(url.href);message('etatDiffusion','Lien copié.')}
  catch{$('urlFiche').select();message('etatDiffusion','Copie le lien sélectionné.')}
 }
 const codeURL=encodeURIComponent(url.href)
 $('courriel').href='mailto:?subject='+encodeURIComponent(titre)+'&body='+codeURL
 $('whatsapp').href='https://wa.me/?text='+encodeURIComponent(titre+' '+url.href)
 $('facebook').href='https://www.facebook.com/sharer/sharer.php?u='+codeURL
}
export async function partagerCarnet(s,titre=null,locale=null,photos=[]){
 const liste=$('droitsActifs'),demande=$('destinataire')
 const tour=Symbol()
 partage.tour=tour
 $('imprimerPerso').hidden=!locale
 $('imprimerPerso').onclick=locale?()=>imprimer(locale,photos):null
 partage.querySelectorAll('button').forEach(b=>b.disabled=false)
 liste.replaceChildren()
 demande.reset()
 $('actionsLien').hidden=true
 $('lienFiche').hidden=true
 $('nouvelAcces').hidden=true
 $('donnerAcces').disabled=true
 message('titreDiffusion',titre||'Partage')
 message('porteeAcces',titre?'Cette fiche uniquement, en lecture seule.':'Toutes tes recettes actuelles et futures, sauf les secrètes. Les lecteurs voient également leur classement. Tes notes privées et ta progression restent privées.')
 const etat=t=>message('etatDiffusion',t)
 function onglet(ajouter){
  $('nouvelAcces').hidden=!ajouter
  liste.hidden=ajouter
  $('voirAcces').setAttribute('aria-pressed',String(!ajouter))
  $('donnerAcces').setAttribute('aria-pressed',String(ajouter))
 }
 $('voirAcces').onclick=()=>onglet(false)
 $('donnerAcces').onclick=()=>onglet(true)
 onglet(false)
 etat('Lecture des accès…')
 partage.showModal()
 try{
  const [{drive,data},droits]=await Promise.all([ouvrir(s),diffuser(s,'etat')])
  if(!partage.open||partage.tour!==tour)return
  let courant=droits
  function afficher(){
   liste.replaceChildren()
   function ligne(label,action){
    const row=element('div','')
    row.className='ligneAcces'
    const retirer=bouton('×',()=>{if(confirm('Révoquer cet accès ? '+label))agir(action,'Accès retiré.')})
    retirer.setAttribute('aria-label','Révoquer '+label)
    row.append(element('span',label),retirer)
    liste.append(row)
   }
   for(const a of courant.acces||[])if(!titre||!a.titre||a.titre===titre)
    ligne(a.nom+' · '+(a.titre||'Tout le carnet'),()=>diffuser(s,'retirer',{id:a.id}))
   for(const i of courant.items||[])if(i.code&&(!titre||titre===i.titre))
    ligne('Lien · '+i.titre,()=>diffuser(s,'fermer',{code:i.code}))
   for(const p of drive.lecteurs)ligne(p.email+' · Ancien partage Drive',async()=>{
    await api(s,'partages',{action:'effacer'})
    await drive.retirer(p.id)
    if(drive.lecteurs.length)await api(s,'partages',{action:'publier',precedent:null,...await drive.partage(true)})
    return courant
   })
   if(!liste.childElementCount)liste.textContent='Aucun accès accordé.'
   if(!titre)liste.append(bouton('Actualiser les partages',()=>agir(async()=>{
    await actualiser(s)
    return diffuser(s,'etat')
   },'Partages actualisés.')))
   $('lienFiche').hidden=!titre
   const code=courant.items?.find(i=>i.titre===titre)?.code
   $('creerLien').hidden=!!code
   $('actionsLien').hidden=!code
   if(code)lien(code,titre)
  }
  async function agir(action,texte){
   if(partage.tour!==tour)return
   partage.querySelectorAll('button:not([data-fermer])').forEach(b=>b.disabled=true)
   etat('Vérification…')
   try{
    const resultat=await action()
    if(partage.tour!==tour)return
    courant=resultat
    afficher()
    etat(texte)
    demande.reset()
    $('relireAccueil').click()
   }catch(e){if(partage.tour===tour)etat(e.message)}
   finally{if(partage.tour===tour)partage.querySelectorAll('button').forEach(b=>b.disabled=false)}
  }
  const relire=async()=>{
   const contenu=await drive.lire()
   const fiches=await selection(contenu,titre)
   if(titre&&contenu.fiches!==data.fiches)throw Error('La fiche a changé. Rouvre le partage.')
   return fiches
  }
  demande.onsubmit=e=>{
   e.preventDefault()
   const dest=demande.elements.dest.value.trim()
   if(!dest||!confirm('Donner à '+dest+' un accès en lecture seule à '+(titre||'tout ton carnet hors recettes secrètes')+' ?'))return
   agir(async()=>diffuser(s,'inviter',{unique:!!titre,dest,fiches:await relire()}),'Lecture seule confirmée pour '+dest+'.')
  }
  $('creerLien').onclick=()=>agir(async()=>diffuser(s,'lien',{fiches:await relire()}),'Lien créé. Tu peux le retirer dans Accès accordés.')
  if(titre){
   const [fiche]=await selection(data,titre)
   if(partage.tour!==tour)return
   const originale=details(data).find(x=>x.titre===titre)
   $('imprimerPerso').onclick=()=>imprimer(originale||fiche,originale?photosPrivees(data,originale):[])
   $('imprimerPerso').hidden=false
  }
  if(!partage.open||partage.tour!==tour)return
  afficher()
  $('donnerAcces').disabled=false
  onglet(!!titre)
  etat('')
 }catch(e){if(partage.tour===tour)etat(e.message)}
}

export async function lienPublic(code,s,connecter){
 if(lecture.open)lecture.close()
 ouvrirLecture('Recette partagée')
 lecture.onclose=()=>{
  if(!lecture.open&&location.hash==='#fiche='+code)history.replaceState(null,'',location.pathname)
  lecture.onclose=null
 }
 try{
  const r=await api(null,'lien',{code})
  r.url=location.href
  if(s)Object.assign(r,await diffuser(s,'ouvrir',{code}),{code})
  if(!lecture.open||location.hash!=='#fiche='+code)return
  rendre(r,r.auteur)
  message('etatFiche','Lecture seule')
  if(!s)$('contenuLecture').append(bouton('Se connecter pour les notes',()=>{
   lecture.onclose=null
   lecture.close()
   connecter()
  }))
 }catch(e){message('etatFiche',e.message)}
}
