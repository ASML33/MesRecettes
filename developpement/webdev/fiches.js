import {recevoirClassement,parDefaut} from './categories.js'
import {cleRecette} from './drive-personnel.js'
import {album,installerGaleries} from './galeries.js'
import {ouvrirDrive,selection,details,limites,clePersonnelle} from './drive-personnel.js'
let discussion
import {initialiserImpression,imprimer,partageSimple,boutonPartage} from './impression.js'
const $=id=>document.getElementById(id)
const lignes=t=>(t||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
const element=(tag,texte)=>{const e=document.createElement(tag);e.textContent=texte;return e}
const bouton=(texte,action)=>{const b=element('button',texte);b.type='button';b.onclick=action;return b}
let partage,lecture,form,retour=0,origineFiche
export function fermerFiche(historique=true){
 if(lecture.hidden||form.inert)return
 lecture.hidden=true
 lecture.tour=null
 document.body.classList.remove('enFiche')
 lecture.dispatchEvent(new Event('close'))
 if(historique&&history.state?.ficheLocale)history.back()
 origineFiche?.focus({preventScroll:true})
 scrollTo({top:retour,behavior:'instant'})
}
const message=(id,t)=>{$(id).textContent=t}
export function initialiserFiches(moduleDiscussion){
 discussion=moduleDiscussion
 partage=$('diffusion')
 lecture=$('ficheLecture')
 form=$('editionFiche')
 $('accueil')?.append(lecture)
 for(const b of document.querySelectorAll('[data-fermer]'))b.onclick=()=>b.closest('dialog')?.close()
 lecture.querySelector('[data-fermer]').onclick=()=>fermerFiche()
 addEventListener('popstate',()=>{if(!lecture.hidden&&!history.state?.ficheLocale)fermerFiche(false)})
 document.addEventListener('keydown',e=>{
  if(!e.defaultPrevented&&e.key==='Escape'&&!lecture.hidden&&!document.querySelector('dialog[open]'))fermerFiche()
 })
 for(const logo of document.querySelectorAll('.switch .logo,.switch .brandIcon'))logo.addEventListener('click',e=>{
  if(!lecture.hidden){e.preventDefault();fermerFiche()}
 })
 const creation=$('creation')
 creation.addEventListener('close',()=>{
  if(creation.open)return
  $('zipIA').value=$('promptIA').value=''
  $('destinationIA').replaceChildren()
  $('zipIA').onchange=$('typePrompt').onchange=null
  for(const id of ['sauverPrompt','retablirPrompt','copierPrompt','preparerIA','manuel','avecIA'])$(id).onclick=null
 })
 lecture.addEventListener('close',()=>{
  if(!lecture.hidden)return
  form.onsubmit=null
  form.elements.etapes.oninput=form.elements.etapes.onchange=$('fichiersPhoto').onchange=null
  form.reset()
  $('apercuIA').replaceChildren()
  nettoyerLecture()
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
// La lecture reprend le bandeau, la couverture et les icônes de la recette illustrée.
export function nettoyerLecture(){
 $('reader')?.fermerFiche?.()
 $('sommaireFiche')?.remove()
 lecture.classList.remove('enLecture')
 lecture.insertBefore($('titreLecture'),$('contenuLecture'))
 $('contenuLecture').replaceChildren()
}
function icone(cible,selecteur){
 const svg=document.querySelector(selecteur)
 if(svg)cible.prepend(svg.cloneNode(true))
}
function rendre(r,nom,photos=[],proprietaire,categorie){
 const bloc=$('contenuLecture'),titre=$('titreLecture')
 lecture.classList.add('enLecture')
 const entete=element('div'),intro=element('div'),meta=element('div'),actions=element('div')
 entete.className='cover'
 intro.className='intro'
 meta.className='meta'
 actions.className='start'
 const libelle=categorie||(typeof r.categorie==='string'?r.categorie:'')
 if(libelle){
  const etiquette=element('header')
  const [famille,...suite]=libelle.split(' · ')
  etiquette.append(famille)
  if(suite.length){
   const etoile=document.querySelector('#accueil > .cover header svg')
   etiquette.append(etoile?.cloneNode(true)||'✦',suite.join(' · '))
  }
  intro.append(etiquette)
 }
 const parties=r.titre.match(/^(.+?(?:,| [–—-]))\s+(.+)$/)
 if(parties)titre.replaceChildren(parties[1],' ',element('em',parties[2]))
 else titre.textContent=r.titre
 intro.append(titre)
 if(r.description)intro.append(element('p',r.description))
 function info(texte,source){
  if(!texte)return
  const champ=element('span',texte)
  if(source)icone(champ,source)
  if(meta.childElementCount)meta.append(element('i'))
  meta.append(champ)
 }
 info(r.temps||(r.infos?.minutes?r.infos.minutes+' min':''),'#accueil > .cover .meta span:first-child svg')
 const n=r.etapes?.length||0
 if(n)info(n+' étape'+(n>1?'s':''),'#accueil > .cover .meta > span:last-child svg')
 if(r.infos?.personnes)info(r.infos.personnes+' pers.','#vedette .metaLigne span:last-child svg')
 info(r.infos?.difficulte,'#vedette .metaLigne span:nth-child(2) svg')
 if(meta.childElementCount)intro.append(meta)
 intro.append(actions)
 entete.append(intro)
 if(photos?.some(p=>!p.etape)){
  const emplacement=element('div')
  emplacement.className='presentationFiche'
  entete.append(emplacement)
 }
 bloc.append(entete)
 const nav=element('nav'),liens=element('div')
 nav.id='sommaireFiche'
 nav.className='recipeNav'
 nav.setAttribute('aria-label','Sommaire de la recette')
 liens.className='sections'
 nav.append(liens)
 const partager=boutonPartage(r.titre,()=>proprietaire&&!r.secrete
  ?partagerCarnet(proprietaire,r.titre,r,photos)
  :partageSimple(r,r.code?location.href:r.url,photos))
 const bandeau=document.querySelector('#accueil > .switch')
 if(bandeau){
  partager.append(element('span','Partager'))
  nav.append(partager)
  bandeau.append(nav)
 }else bloc.append(partager)
 function rubrique(ancre,label,titre=label){
  const section=element('section'),h=element('h2',titre)
  section.className='block rubriqueFiche'
  section.append(h)
  bloc.append(section)
  const lien=bouton('',()=>section.scrollIntoView({block:'start'}))
  lien.append(element('span',label))
  icone(lien,'.switch a[href="#'+ancre+'"] svg')
  liens.append(lien)
  return section
 }
 const materiel=element('div')
 materiel.className='prep'
 for(const [cle,ancre,label] of [['ingredients','liste','Ingrédients'],['ustensiles','materiel','Ustensiles'],['mesures','pesees','Mesures']]){
  const lignesFiche=lignes(r[cle])
  if(!lignesFiche.length)continue
  const section=rubrique(ancre,label,cle==='mesures'?'À mesurer en cuisine':label)
  if(cle!=='ingredients'){
   section.classList.add(cle==='mesures'?'ingredients':'equipment')
   for(const ligne of lignesFiche)section.append(element('p',ligne))
   materiel.append(section)
   bloc.append(materiel)
   continue
  }
  const courses=element('div'),commandes=element('div'),barre=element('div'),etat=element('small')
  courses.className='coursesFiche'
  commandes.className='cartActions'
  barre.className='cartButtons'
  etat.setAttribute('role','status')
  for(const ligne of lignesFiche){
   const item=element('label'),caseItem=element('input')
   item.className='item'
   caseItem.type='checkbox'
   caseItem.autocomplete='off'
   caseItem.value=ligne
   item.append(caseItem,element('b',ligne))
   courses.append(item)
  }
  const copier=bouton('Copier les ingrédients',async()=>{
   try{
    await navigator.clipboard.writeText(lignesFiche.join('\n'))
    etat.textContent='Ingrédients copiés.'
   }catch{etat.textContent='Copie indisponible sur cet appareil.'}
  })
  copier.className='primary'
  barre.append(bouton('Décocher la liste',()=>{
   for(const c of courses.querySelectorAll('input:checked'))c.click()
  }),copier)
  commandes.append(barre,etat)
  section.append(courses,commandes)
  const aller=bouton(label,()=>section.scrollIntoView({block:'start'}))
  icone(aller,'.switch a[href="#liste"] svg')
  actions.append(aller)
 }
 if(n){
  const preparation=rubrique('recipe','Préparation',photos?.some(p=>p.etape)?'La recette illustrée':'Préparation')
  preparation.classList.add('method')
  const liste=element('ol'),lecteur=$('reader')
  const titres=r.etapes.map((texte,i)=>r.detailsEtapes?.[i]?.titre||(texte.length<=85?texte:'Étape '+(i+1)))
  function mots(i){
   const d=r.detailsEtapes?.[i]
   const texte=element('div'),rang=element('div',d?.phase||'Étape '+(i+1))
   rang.className='over'
   texte.append(rang)
   if(d?.titre||titres[i]===r.etapes[i])texte.append(element('h3',titres[i]))
   if(d?.ingredients?.length){
    const quantites=element('div')
    quantites.className='qty'
    for(const ligne of d.ingredients)quantites.append(element('span',ligne))
    texte.append(quantites)
   }
   if(titres[i]!==r.etapes[i])texte.append(element('p',r.etapes[i]))
   return texte
  }
  let tour
  function ouvrir(depart){
   const suivi=bloc.querySelector('.suiviPlat')
   if(!lecteur?.ouvrirFiche){liste.children[depart||0].scrollIntoView();return}
   lecteur.ouvrirFiche({
    titres,
    afficher(i){
     suivi?.aller(i+1)
     const texte=mots(i),groupe=photos.filter(p=>p.etape===i+1)
     $('instructions').replaceChildren(texte)
     lecteur.classList.toggle('sansPhoto',!groupe.length)
     const img=$('photo')
     img.hidden=!groupe.length
     img.removeAttribute('src')
     const afficher=j=>{
      const demande=tour=Symbol()
      const photo=groupe[j]
      img.alt=photo.nom
      photo.lire().then(src=>{if(tour===demande)img.src=src})
       .catch(()=>{if(tour===demande)img.alt='Photo indisponible'})
     }
     if(groupe.length)afficher(0)
     if(groupe.length>1){
      const choix=element('select')
      choix.setAttribute('aria-label','Photo de cette étape')
      groupe.forEach((p,j)=>choix.add(new Option('Photo '+(j+1)+' / '+groupe.length,j)))
      choix.onchange=()=>afficher(+choix.value)
      texte.prepend(choix)
     }
    },
    sortir(fin){
     tour=null
     if(fin){suivi?.aller(-1);window.scrollTo(0,0)}
     else liste.children[this.position]?.scrollIntoView({block:'center'})
    }
   },depart??((suivi?.position?.()||1)-1))
  }
  r.etapes.forEach((t,i)=>{
   const ligne=element('li'),article=element('article'),texte=mots(i)
   if(photos.some(p=>p.etape===i+1)){
    const cadre=element('div')
    cadre.className='photobox'
    cadre.append(element('b',String(i+1).padStart(2,'0')))
    article.append(cadre)
   }
   if(lecteur){
    const outils=element('div'),aller=bouton('Pas à pas dès cette étape',()=>ouvrir(i))
    outils.className='guideActions'
    aller.className='enter'
    outils.append(aller)
    texte.append(outils)
   }
   article.append(texte)
   ligne.append(article)
   liste.append(ligne)
  })
  preparation.append(liste)
  const pas=bouton('Pas à pas',()=>ouvrir())
  pas.className='primary'
  icone(pas,'#topGuide svg')
  actions.prepend(pas)
 }
 if(!r.description&&!liens.childElementCount)bloc.append(element('p','Seul le titre est renseigné pour le moment.'))
 if(r.fil)intro.append(discussion().bouton(r,true))
 signature(bloc,nom)
}
function ouvrirLecture(titre){
 lecture.proprietaire=null
 lecture.tour=Symbol()
 message('titreLecture',titre)
 message('etatFiche','Chargement…')
 form.hidden=true
 form.onsubmit=null
 nettoyerLecture()
 if(lecture.hidden){
  retour=scrollY
  origineFiche=document.activeElement
  if($('bibliotheque')&&!location.hash.startsWith('#fiche=')&&!location.hash.startsWith('#demo=')&&!history.state?.ficheLocale)
   history.pushState({ficheLocale:true},'',location.href)
  document.body.classList.add('enFiche')
  lecture.hidden=false
  scrollTo({top:0,behavior:'instant'})
  $('titreLecture').focus({preventScroll:true})
 }
}
// Utiliser uniquement des images WebP embarquées autorisées par la politique du site.
export function afficherPhoto(img,blob){
 const lecteur=new FileReader()
 const erreur=()=>{img.alt='Photo indisponible'}
 lecteur.onerror=img.onerror=erreur
 lecteur.onload=()=>{if(img.isConnected)img.src=lecteur.result}
 lecteur.readAsDataURL(blob.slice(0,blob.size,'image/webp'))
}
export function voir(r,nom,chargerPhoto,proprietaire,categorie){
 ouvrirLecture(r.titre)
 const photos=album(r,chargerPhoto)
 rendre(r,nom,photos,proprietaire,categorie)
 message('etatFiche','')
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
 lecture.proprietaire=s.email
 const tour=lecture.tour
 try{
  const {drive,data,compte}=d?.contexte||await ouvrir(s)
  const infos=details(data)
  const r=d?.fiche||infos.find(x=>x.titre===titre)
  const etat=creation?{}:await diffuser(s,'etat')
  const item=etat.items?.find(i=>i.titre===titre)
  if(lecture.hidden||tour!==lecture.tour)return
  if(item)$('contenuLecture').append(discussion().bouton({...item,etapes:r?.etapes},true))
  const photosModule=await import('./photos.js')
  if(lecture.hidden||tour!==lecture.tour)return
  form.hidden=false
  form.querySelector('button.primary').disabled=false
  const f=form.elements
  $('nouveauTitre').hidden=!creation
  f.titre.disabled=!creation
  f.titre.value=creation&&r?r.titre:''
  const modele=data.classement?JSON.parse(data.classement):parDefaut()
  const {types}=modele,index=new Map(modele.choix)
  const cle=creation?null:await clePersonnelle(titre,index)
  if(lecture.hidden||tour!==lecture.tour)return
  const courant=types.find(t=>t.id===index.get(cle))
  const parent=courant?.parent?types.find(t=>t.id===courant.parent):courant
  const initiale=parent?.nom||'',sousInitiale=courant?.parent?courant.nom:''
  f.categorie.value=creation?r?.categorie||'':initiale
  f.sousCategorie.value=creation?r?.sousCategorie||'':sousInitiale
  f.categorie.placeholder='Sans catégorie'
  $('suggestionsCat').replaceChildren(...types.filter(t=>!t.parent).map(t=>new Option(t.nom,t.nom)))
  f.categorie.oninput=e=>{
   if(e)f.sousCategorie.value=''
   const parent=types.find(t=>!t.parent&&t.nom===f.categorie.value)
   $('suggestionsSousCat').replaceChildren(...types.filter(t=>t.parent===parent?.id).map(t=>new Option(t.nom,t.nom)))
  }
  f.categorie.oninput()
  $('apercuIA').hidden=true
  $('apercuIA').replaceChildren()

  f.ustensiles.value=r?.ustensiles||''
  f.mesures.value=r?.mesures||''
  form.oninput=()=>message('etatFiche','')
  if(creation)f.titre.focus()
  for(const k of ['personnes','minutes','difficulte'])f[k].value=r?.infos?.[k]??''
  f.description.value=r?.description||''
  f.ingredients.value=r?.ingredients||''
  f.etapes.value=(r?.etapes||[]).join('\n')
  $('photosDrive').hidden=false
  $('fichiersPhoto').value=''
  let preparer
  f.etapes.onchange=null
  $('fichiersPhoto').onchange=null
  preparer=photosModule.editeurPhotos(form,r,data.stockage,d)
  f.secrete.checked=creation||!!r?.secrete
  message('etatFiche','')
  signature($('contenuLecture'),compte.surnom)
  form.onsubmit=async e=>{
   e.preventDefault()
   const b=form.querySelector('button.primary')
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
    const {medias,plan,detailsEtapes}=await preparer(titre)
    if(detailsEtapes)fiche.detailsEtapes=detailsEtapes
    let classement=data.classement
    const cat=f.categorie.value.trim(),sous=f.sousCategorie.value.trim()
    if(sous&&!cat)throw Error('Indique la catégorie de cette sous-catégorie.')
    if(cat!==initiale||sous!==sousInitiale){
     const cible=cle||await cleRecette('#personnelles',null,titre)
     const choix=modele.choix.filter(([k])=>k!==cible)
     if(!cat)choix.push([cible,'libre'])
     classement=JSON.stringify({...modele,choix})
     if(cat)classement=recevoirClassement(classement,[{cle:cible,chemin:[cat,sous].filter(Boolean)}])
    }
    if(secrete&&item)await diffuser(s,'priver',{titre})
    const fiches=JSON.stringify([...infos.filter(x=>x.titre!==titre),fiche])
    const recettes=creation?[data.recettes,titre].filter(Boolean).join('\n'):data.recettes
    if(recettes.length>limites.recettes)throw Error('Le carnet a atteint sa limite de titres.')
    // Écrire la confidentialité avant que le titre ne soit visible dans le carnet.
    let relu=data.stockage?await drive.enregistrer({...data,fiches,recettes,classement},medias,plan):await drive.enregistrer({...data,fiches,classement})
    if(creation&&!data.stockage)relu=await drive.enregistrer({...relu,recettes})
    try{if(!creation||!secrete)await actualiser(s,relu)}
    catch{throw Error('Fiche enregistrée dans Drive. Actualise les partages pour mettre les copies à jour.')}
    $('carnet').dispatchEvent(new Event('lectureCarnet'))
    form.inert=false
    fermerFiche(!d)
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
 const modifier=bouton('Modifier',()=>editer(s,f.titre))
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
 if(!lecture.hidden)fermerFiche()
 ouvrirLecture('Recette partagée')
 lecture.onclose=()=>{
  if(lecture.hidden&&location.hash==='#fiche='+code)history.replaceState(null,'',location.pathname)
  lecture.onclose=null
 }
 try{
  const r=await api(null,'lien',{code})
  r.url=location.href
  if(s)Object.assign(r,await diffuser(s,'ouvrir',{code}),{code})
  if(lecture.hidden||location.hash!=='#fiche='+code)return
  rendre(r,r.auteur)
  message('etatFiche','Lecture seule')
  if(!s)$('contenuLecture').append(bouton('Se connecter pour les notes',()=>{
   lecture.onclose=null
   fermerFiche()
   connecter()
  }))
 }catch(e){message('etatFiche',e.message)}
}
