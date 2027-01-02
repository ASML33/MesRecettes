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
async function ouvrir(s){
 const compte=await api(s,'compte')
 if(!compte.surnom||compte.email?.toLowerCase()!==s.email.toLowerCase())throw Error('Reconnecte-toi pour choisir ton surnom.')
 const drive=await ouvrirDrive({jeton:s.token,profil:compte.profil,origine:location.origin,signal:s.abort.signal,avecClassement:true,avecFiches:true})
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
function rendre(r,nom){
 const bloc=$('contenuLecture')
 bloc.replaceChildren()
 message('titreLecture',r.titre)
 bloc.append(boutonPartage(r.titre,()=>partageSimple(r,r.code?location.href:r.url)))
 if(r.description)bloc.append(element('p',r.description))
 if(r.ingredients)bloc.append(element('h3','Ingrédients'),element('p',r.ingredients))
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
 for(const fichier of $('fichiersPhoto').files){
  if(!['image/jpeg','image/png','image/webp'].includes(fichier.type)||fichier.size>25000000)
   throw Error('Choisis une image JPEG, PNG ou WebP de 25 Mo maximum.')
  const source=await createImageBitmap(fichier)
  async function reduire(taille){
   const c=document.createElement('canvas'),ratio=Math.min(1,taille/Math.max(source.width,source.height))
   c.width=Math.max(1,Math.round(source.width*ratio))
   c.height=Math.max(1,Math.round(source.height*ratio))
   c.getContext('2d').drawImage(source,0,0,c.width,c.height)
   const blob=await new Promise(ok=>c.toBlob(ok,'image/webp',0.87))
   if(blob?.type!=='image/webp'||blob.size>=8000000)throw Error('Conversion WebP impossible.')
   return blob
  }
  try{medias.push({titre,etape,blob:await reduire(1600),mini:etape?null:await reduire(224)})}
  finally{source.close()}
 }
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
export function voir(r,nom,chargerPhoto){
 ouvrirLecture(r.titre)
 rendre(r,nom)
 message('etatFiche','Lecture seule')
 if(chargerPhoto){
  const bloc=$('contenuLecture'),galerie=element('div','')
  bloc.prepend(galerie)
  for(const p of r.photos){
   const i=r.etapeIds.indexOf(p.etape)
   const cible=p.etape?bloc.querySelectorAll('ol li')[i]:galerie
   if(!cible)continue
   const img=new Image()
   img.alt=p.etape?'Étape '+(i+1):r.titre
   img.className='photoDrive'
   cible.append(img)
   chargerPhoto(p).then(blob=>{
    if(!img.isConnected||!lecture.open)return
    afficherPhoto(img,blob)
   }).catch(()=>{img.alt='Photo indisponible'})
  }
 }
}
export function creerFiche(s,apres){
 return editer(s,'',apres)
}
async function editer(s,titre,apres){
 const creation=!titre
 ouvrirLecture(creation?'Créer une recette':titre)
 const tour=lecture.tour
 try{
  const {drive,data,compte}=await ouvrir(s)
  const infos=details(data)
  const r=infos.find(x=>x.titre===titre)
  const etat=creation?{}:await diffuser(s,'etat')
  const item=etat.items?.find(i=>i.titre===titre)
  if(!lecture.open||tour!==lecture.tour)return
  if(item)$('contenuLecture').append(discussion().bouton({...item,etapes:r?.etapes},true))
  form.hidden=false
  const f=form.elements
  $('nouveauTitre').hidden=!creation
  f.titre.disabled=!creation
  f.titre.value=''
  form.oninput=()=>message('etatFiche','')
  if(creation)f.titre.focus()
  if(!creation)$('contenuLecture').append(boutonPartage(titre,()=>partageSimple({titre,description:f.description.value,ingredients:f.ingredients.value,etapes:lignes(f.etapes.value)})))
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
    if(f.description.value.trim())fiche.description=f.description.value.trim()
    if(f.personnes.value||f.minutes.value||f.difficulte.value)
     fiche.infos={personnes:Number(f.personnes.value)||null,minutes:Number(f.minutes.value)||null,difficulte:f.difficulte.value}
    if(fiche.etapes.length>100)throw Error('100 étapes maximum.')
    if(secrete&&item&&!confirm('Retirer les accès et les liens de cette fiche ? Les copies déjà effectuées restent chez leurs destinataires.'))return
    message('etatFiche','Enregistrement…')
    const medias=data.stockage?await convertirPhotos(titre):[]
    if(secrete&&item)await diffuser(s,'priver',{titre})
    const fiches=JSON.stringify([...infos.filter(x=>x.titre!==titre),fiche])
    const recettes=creation?[data.recettes,titre].filter(Boolean).join('\n'):data.recettes
    if(recettes.length>limites.recettes)throw Error('Le carnet a atteint sa limite de titres.')
    // Écrire la confidentialité avant que le titre ne soit visible dans le carnet.
    let relu=data.stockage?await drive.enregistrer({...data,fiches,recettes},medias):await drive.enregistrer({...data,fiches})
    if(creation&&!data.stockage)relu=await drive.enregistrer({...relu,recettes})
    try{if(!creation||!secrete)await actualiser(s,relu)}
    catch{throw Error('Fiche enregistrée dans Drive. Actualise les partages pour mettre les copies à jour.')}
    $('carnet').dispatchEvent(new Event('lectureCarnet'))
    lecture.close()
    if(creation)apres()
    else $('relireAccueil').click()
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
   if(!s.abort.signal.aborted)return f.secrete?partageSimple(r):partagerCarnet(s,f.titre,r)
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
export async function partagerCarnet(s,titre=null,locale=null){
 const liste=$('droitsActifs'),demande=$('destinataire')
 const tour=Symbol()
 partage.tour=tour
 $('imprimerPerso').hidden=!locale
 $('imprimerPerso').onclick=locale?()=>imprimer(locale):null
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
   $('imprimerPerso').onclick=()=>imprimer(fiche)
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
