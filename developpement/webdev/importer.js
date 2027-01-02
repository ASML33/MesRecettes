import {archive,modeles} from './archive.js'
import {convertir} from './images.js'
import {adressePhoto} from './galeries.js'
import {details} from './drive-personnel.js'
const $=id=>document.getElementById(id)
const poids=n=>n<1000000?Math.ceil(n/1000)+' ko':(n/1000000).toLocaleString('fr',{maximumFractionDigits:2})+' Mo'
export function afficherImport(d){
 const zone=$('apercuIA')
 zone.replaceChildren()
 zone.hidden=!d
 if(!d)return
 const resume=document.createElement('p')
 const compter=()=>{
 const retenues=d.medias.filter(m=>!m.exclue)
 const total=retenues.reduce((n,m)=>n+m.blob.size,0)+(retenues.find(m=>m.mini)?.mini.size||0)
 resume.textContent=d.medias.length?retenues.length+' / '+d.medias.length+' image(s) · '+poids(d.source)+' dans le lot initial · '+poids(total)+' à enregistrer, miniature comprise si créée.':'Fiche sans photo.'
 }
 compter()
 zone.append(resume)
 for(const m of d.medias){
  const element=document.createElement('label'),caseVue=document.createElement('input'),img=new Image()
  caseVue.type='checkbox'
  caseVue.checked=true
  caseVue.onchange=()=>{m.exclue=!caseVue.checked;compter()}
  img.alt=''
  adressePhoto(m.blob).then(src=>img.src=src)
  element.append(caseVue,img,(m.etape?'Étape '+m.etape:'Présentation')+' · '+poids(m.blob.size))
  zone.append(element)
 }
}
export async function importer(s,ouvrir,suite){
 const dialog=$('creation'),select=$('typePrompt'),zone=$('promptIA'),zip=$('zipIA')
 const bouton=$('preparerIA'),cible=$('destinationIA'),etat=$('etatIA'),retour=$('etatPrompt')
 const actif=()=>dialog.open&&!s.abort.signal.aborted&&dialog.tour===tour
 const tour=dialog.tour
 let brouillons,choix=0,source,occupe=false
 const bloquer=b=>{
  occupe=b
  for(const el of dialog.querySelectorAll('button:not([data-fermer]),select,input,textarea'))el.disabled=b
  bouton.disabled=b||!source
 }
 const erreur=e=>{if(actif())etat.textContent=e.name==='Error'?e.message:'Lecture impossible. Vérifie le ZIP ou la connexion.'}
 $('importIA').hidden=false
 $('aideCreation').hidden=true
 $('cibleIA').hidden=true
 zip.value='';zone.value='';retour.textContent=''
 select.replaceChildren(...modeles.map((m,i)=>new Option(m.nom,i)))
 bloquer(true)
 etat.textContent='Lecture des modèles privés…'
 try{
  const {drive,data}=await ouvrir(s,true)
  if(!actif())return
  let base=data
  brouillons=modeles.map((m,i)=>JSON.parse(data.prompts||'[]')[i]??m.texte)
  zone.value=brouillons[0]
  select.onchange=()=>{
   brouillons[choix]=zone.value
   choix=Number(select.value)
   zone.value=brouillons[choix]
   retour.textContent=''
  }
  $('retablirPrompt').onclick=()=>{zone.value=modeles[choix].texte;retour.textContent='Modèle rétabli. Enregistre pour le conserver.'}
  $('sauverPrompt').onclick=async()=>{
   if(!zone.value.trim()){retour.textContent='Le prompt est vide.';return}
   bloquer(true)
   retour.textContent='Enregistrement…'
   try{
    const options=JSON.parse(base.prompts||'[]')
    options[choix]=zone.value
    base=await drive.enregistrer({...base,prompts:JSON.stringify(options)})
    if(actif())retour.textContent='Prompt enregistré et relu dans Drive.'
   }catch(e){if(actif())retour.textContent=e.message}
   finally{if(actif())bloquer(false)}
  }
  $('copierPrompt').onclick=async()=>{
   try{await navigator.clipboard.writeText(zone.value);retour.textContent='Prompt copié. Colle-le dans ton IA avec ta recette.'}
   catch{zone.parentNode.open=true;zone.select();retour.textContent='Copie le texte sélectionné.'}
  }
  zip.onchange=async()=>{
   source=null;bloquer(true)
   $('cibleIA').hidden=true
   try{
    const f=zip.files[0]
    if(!f)return
    if(f.size>50000000)throw Error('ZIP de 50 Mo maximum.')
    etat.textContent='Vérification du ZIP…'
    const {inflateSync}=await import('./cuisine/zip.js')
    const contenu=archive(new Uint8Array(await f.arrayBuffer()),inflateSync)
    if(!actif())return
    if(!contenu.fiche){
     const titres=base.recettes.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
     if(!titres.length)throw Error('Ce ZIP contient seulement des photos. Crée la fiche ou ajoute Recette.json.')
     cible.replaceChildren(new Option('Choisir une recette',''),...titres.map(t=>new Option(t,t)))
     $('cibleIA').hidden=false
    }
    source=contenu
    etat.textContent=(source.fiche?.titre||'Photos seules')+' · '+source.images.length+' image(s)'
   }catch(e){erreur(e)}
   finally{if(actif())bloquer(false)}
  }
  bouton.onclick=async()=>{
   if(occupe||!source)return
   bloquer(true)
   try{
    if(!source.fiche&&!cible.value)throw Error('Choisis la recette qui recevra les photos.')
    etat.textContent='Vérification du carnet…'
    const contexte=await ouvrir(s)
    if(!actif())return
    const {data}=contexte
    const r=source.fiche||details(data).find(x=>x.titre===cible.value)
    if(!r)throw Error('Fiche introuvable. Actualise le carnet.')
    if(source.images.length&&!data.stockage)throw Error('Pour importer des photos, organise d’abord tes dossiers dans Tableau de bord → Stockage Google Drive.')
    let total=0,avant=0,couverture=!!data.stockage?.parTitre.get(r.titre)?.miniature&&!source.fiche
    const medias=[]
    for(const {nom,etape,source:fichier} of source.images){
     if(!actif())return
     if(etape>r.etapes.length)throw Error('Étape inexistante pour '+nom)
     etat.textContent='Conversion de '+nom+'…'
     const {blob,mini}=await convertir(fichier,!etape&&!couverture)
     avant+=fichier.size
     total+=blob.size
     if(total>32000000)throw Error('Images trop lourdes. Importe-les en plusieurs fois.')
     medias.push({etape,blob,mini})
    }
    if(!actif())return
    dialog.close()
    suite(source.fiche?'':cible.value,{contexte,fiche:r,medias,source:avant})
   }catch(e){erreur(e)}
   finally{if(actif())bloquer(false)}
  }
  etat.textContent=''
 }catch(e){erreur(e);$('importIA').hidden=true}
 finally{if(actif())bloquer(false)}
}
