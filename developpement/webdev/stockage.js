// Une seule publication logique : le catalogue référence des objets déjà relus.
// Les anciennes révisions restent dans Drive. Aucun DELETE ni remplacement de contenu.
const lignes=s=>s.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
const egal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const conflit='Le carnet a changé. Actualise-le avant de réessayer.'
const uuid=()=>crypto.randomUUID()
function exiger(ok,msg='Stockage privé incohérent. Aucune réparation automatique.'){
 if(!ok)throw Error(msg)
}
function repertoire(a){
 const actifs=a.objets.filter(f=>!f.trashed)
 const index=new Map(actifs.map(f=>[f.id,f]))
 const catalogues=a.objets.filter(f=>f.appProperties.mr2==='catalogue')
 catalogues.sort((a,b)=>Number(b.appProperties.rev)-Number(a.appProperties.rev))
 const tete=catalogues[0]
 if(tete)exiger(!tete.trashed&&tete.parents[0]===a.dossiers.profil&&Number(tete.appProperties.rev)>0&&
  catalogues[1]?.appProperties.rev!==tete.appProperties.rev,conflit)
 else exiger(!a.objets.some(f=>f.appProperties.mr2==='catalogue'),'Catalogue absent. Restaure-le depuis la corbeille.')
 return {index,tete}
}
function verifierObjet(f,type,parent,id){
 exiger(f&&f.ownedByMe&&!f.shared&&!f.trashed&&f.parents?.length===1&&f.parents[0]===parent&&
  f.appProperties?.mr2===type&&f.appProperties.uid===id&&/^[\w-]{5,180}$/.test(f.id))
 return f
}
function prive(a){
 exiger(!a.acces.length,'Retire les anciens accès directs au dossier Drive dans Partage avant d’organiser les fiches.')
}
function identites(etapes,avant){
 const libres=new Set((avant?.etapes||[]).map((_,i)=>i))
 const ids=etapes.map(t=>{
  const i=[...libres].find(i=>avant.etapes[i]===t)
  if(i===undefined)return null
  libres.delete(i)
  return avant.etapeIds[i]
 })
 return ids.map((id,i)=>id||(libres.delete(i)?avant.etapeIds[i]:uuid()))
}
export function stockage({appel,sessionSignal,api,champs,marque,dossier,profil,verifier}){
 const url=f=>api+'/'+f.id
 async function json(f){
  exiger(f.mimeType==='application/json'&&Number(f.size)<5000000)
  const data=await appel(url(f)+'?alt=media',{},false,sessionSignal)
  exiger(data.format==='mesrecettes-dossiers/2'&&data.profil===profil&&data.id===f.appProperties.uid)
  return data
 }
 async function ajouter(type,parent,id,name,rev,contenu){
  const photo=contenu instanceof Blob
  const mimeType=photo?'image/webp':contenu?'application/json':dossier
  const meta={name,parents:[parent],mimeType,appProperties:{...marque,mr2:type,uid:id,rev:String(rev)}}
  const b='mr_'+uuid()
  const part=m=>'--'+b+'\r\nContent-Type: '+m+'\r\n\r\n'
  const debut=part('application/json; charset=UTF-8')+JSON.stringify(meta)+'\r\n'+part(mimeType)
  const fin='\r\n--'+b+'--\r\n'
  const corps=photo?new Blob([debut,contenu,fin]):debut+JSON.stringify(contenu)+fin
  const fichier=await appel((contenu?'/upload'+api+'?uploadType=multipart&':api+'?')+'fields='+champs,{
   method:'POST',headers:{'Content-Type':contenu?'multipart/related; boundary='+b:'application/json'},
   body:contenu?corps:JSON.stringify(meta)})
  verifierObjet(fichier,type,parent,id)
  exiger(fichier.name===name&&fichier.mimeType===mimeType)
  if(photo){
   const lu=await image(fichier)
   const octets=new Uint8Array(await lu.arrayBuffer()),source=new Uint8Array(await contenu.arrayBuffer())
   exiger(octets.length===source.length&&octets.every((n,i)=>n===source[i]),'Relecture de la photo incorrecte.')
  }else if(contenu)exiger(egal(await json(fichier),contenu),'La relecture Drive diffère de la fiche enregistrée.')
  return fichier
 }
 async function image(f){
  exiger(f.mimeType==='image/webp'&&Number(f.size)<8000000)
  return appel(url(f)+'?alt=media',{},true,sessionSignal)
 }
 async function nommer(f,name){
  if(f.name===name)return
  const retour=await appel(url(f)+'?fields='+champs,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({name})})
  exiger(retour.id===f.id&&retour.name===name)
 }
 const document=(id,contenu)=>({format:'mesrecettes-dossiers/2',profil,id,...contenu})
 async function ouvrir(a){
  const {index,tete}=repertoire(a)
  if(!tete)return null
  prive(a)
  const cat=await json(tete)
  exiger(cat.revision===Number(tete.appProperties.rev)&&cat.racine===a.dossiers.recettes&&Array.isArray(cat.fiches))
  const parTitre=new Map()
  for(const item of cat.fiches){
   exiger(typeof item.titre==='string'&&item.titre&&!parTitre.has(item.titre))
   verifierObjet(index.get(item.dossier),'dossier',cat.racine,item.id)
   verifierObjet(index.get(item.fichier),'fiche',item.dossier,item.id)
   parTitre.set(item.titre,item)
  }
  exiger(lignes(cat.recettes).every(t=>parTitre.has(t)))
  async function fiche(item){
   const doc=await json(index.get(item.fichier))
   const r=doc.recette
   exiger(r.id===item.id&&r.titre===item.titre&&!!r.secrete===item.secrete&&
    r.etapes.length===r.etapeIds.length&&egal(r.infos,item.infos))
   for(const p of r.photos)verifierObjet(index.get(p.fichier),'photo',item.dossier,p.id)
   return r
  }
  function photo(item,p){
   return image(verifierObjet(index.get(p.fichier),p.mini?'miniature':'photo',item.dossier,p.id))
  }
  // Qualification DEV sur demande. Les métadonnées en mémoire peuvent précéder les renommages.
  async function controlerPhotos(item){
   // Une actualisation du carnet peut annuler la liste, la fiche reste ouverte.
   const v=await ouvrir(await verifier(sessionSignal))
   exiger(v?.tete.id===tete.id,'Actualise le carnet avant le contrôle.')
   const cible=v.parTitre.get(item.titre)
   exiger(cible?.id===item.id)
   const r=await v.fiche(cible),nombres=Array(r.etapes.length+1).fill(0),lignes=[]
   const actifs=[...v.index.values()].filter(f=>!f.trashed&&f.parents?.[0]===cible.dossier&&/^\d+\.\d+\.webp$/i.test(f.name))
   exiger(actifs.length===r.photos.length,'Nombre de fichiers numérotés incohérent.')
   for(const p of r.photos){
    const no=p.etape?r.etapeIds.indexOf(p.etape)+1:0
    const nom=v.index.get(p.fichier).name
    exiger((!p.etape||no>0)&&nom===no+'.'+(++nombres[no])+'.webp','Numérotation Drive incohérente.')
    const blob=await v.photo(cible,p)
    const empreinte=new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))
    lignes.push(nom+' · '+Array.from(empreinte.slice(0,6),b=>b.toString(16).padStart(2,'0')).join(''))
   }
   exiger(repertoire(await verifier(sessionSignal)).tete?.id===tete.id,'Catalogue modifié. Actualise le carnet.')
   return ['Drive · révision '+cat.revision+' · '+nombres.join(' / '),...lignes].join('\n')
  }
  return {cat,parTitre,index,tete,fiche,photo,controlerPhotos}
 }
 async function complet(v){
  const fiches=[]
  for(const item of v.cat.fiches)fiches.push(await v.fiche(item))
  return fiches
 }
 async function publier(a,avant,recettes,source,medias=[],plan=null){
  prive(a)
  const titres=lignes(recettes)
  const parTitre=new Map(source.map(r=>[r.titre,r]))
  exiger(new Set(titres).size===titres.length&&parTitre.size===source.length,'Titres en double. Les originaux sont conservés.')
  for(const titre of titres)if(!parTitre.has(titre))parTitre.set(titre,{titre,etapes:[],ingredients:''})
  if(plan)exiger(parTitre.has(plan.titre)&&medias.every(m=>m.titre===plan.titre))
  const revision=(avant?.cat.revision||0)+1
  const fiches=[],renommages=[]
  for(const [titre,brut] of parTitre){
   exiger(titre?.trim()&&Array.isArray(brut.etapes)&&brut.etapes.every(t=>typeof t==='string'))
   const ancien=avant?.parTitre.get(titre)
   const precedent=ancien?await avant.fiche(ancien):null
   const reprise=!ancien&&a.objets.find(f=>!f.trashed&&f.name===titre&&f.parents[0]===a.dossiers.recettes&&
    f.appProperties.mr2==='dossier'&&Number(f.appProperties.rev)===revision)
   const id=ancien?.id||reprise?.appProperties.uid||uuid()
   const rep=ancien?.dossier||reprise?.id||(await ajouter('dossier',a.dossiers.recettes,id,titre,revision)).id
   const organiser=plan?.titre===titre
   const ids=organiser?plan.etapeIds:identites(brut.etapes,precedent)
   if(organiser){
    exiger(ids.length===brut.etapes.length&&ids.every(i=>i===null||precedent?.etapeIds.includes(i)))
    exiger(new Set(ids.filter(Boolean)).size===ids.filter(Boolean).length)
   }
   const r={...brut,id,etapeIds:ids.map(i=>i||uuid()),photos:organiser?[]:[...(precedent?.photos||[])]}
   if(!avant)exiger(Object.keys(brut).every(k=>egal(brut[k],r[k])),'Ancien format non reconnu. Originaux conservés.')
   let miniature=ancien?.miniature
   const lot=medias.filter(m=>m.titre===titre)
   const anciens=new Map((precedent?.photos||[]).map(p=>[p.id,p]))
   if(organiser){
    const couv=lot.find(m=>m.etape===0)
    if(miniature&&(!couv||miniature.id!==couv.id)){
     renommages.push([verifierObjet(avant.index.get(miniature.fichier),'miniature',rep,miniature.id),'Miniature.'+miniature.fichier+'.webp'])
     miniature=undefined
    }
    exiger(!couv||miniature||couv.mini instanceof Blob,'Miniature de présentation manquante.')
   }
   if(ancien&&!organiser&&egal(r,precedent)&&!medias.some(m=>m.titre===titre)){fiches.push(ancien);continue}
   for(const m of lot){
    exiger(Number.isInteger(m.etape)&&m.etape>=0&&m.etape<=r.etapes.length)
    const cible=m.etape?r.etapeIds[m.etape-1]:null
    const n=r.photos.filter(p=>p.etape===cible).length+1
    const uid=m.id||uuid()
    if(m.id){
     exiger(organiser&&anciens.has(uid),'Photo déjà utilisée ou étrangère à la fiche.')
     r.photos.push({...anciens.get(uid),etape:cible})
     anciens.delete(uid)
    }else{
     exiger(m.blob instanceof Blob&&(!organiser||m.blob.type==='image/webp'))
     const f=await ajouter('photo',rep,uid,m.etape+'.'+n+'.webp',revision,m.blob)
     r.photos.push({id:uid,fichier:f.id,etape:cible})
    }
    if(!miniature&&!cible&&m.mini){
     const mini=await ajouter('miniature',rep,uid,'Miniature.webp',revision,m.mini)
     miniature={id:uid,fichier:mini.id,mini:true}
    }
   }
   // Les anciennes révisions restent lisibles. Seuls les médias actifs portent un numéro.
   if(organiser)for(const p of anciens.values()){
    const f=verifierObjet(avant.index.get(p.fichier),'photo',rep,p.id)
    renommages.push([f,'Archive.'+f.id+'.webp'])
   }
   if(organiser&&ancien&&egal(r,precedent)&&egal(miniature,ancien.miniature)){fiches.push(ancien);continue}
   const positions=new Map()
   for(const p of r.photos){
    const no=p.etape?r.etapeIds.indexOf(p.etape)+1:0
    exiger(!p.etape||no,'Une étape illustrée ne peut pas être supprimée. Ses photos sont conservées.')
    const numero=(positions.get(no)||0)+1
    positions.set(no,numero)
    const f=avant?.index.get(p.fichier)
    if(f)renommages.push([f,no+'.'+numero+'.webp'])
   }
   for(const reste of a.objets)if(!reste.trashed&&reste.parents[0]===rep&&
    reste.appProperties.mr2==='fiche'&&reste.name==='Recette.json'&&reste.id!==ancien?.fichier)
     renommages.push([reste,'Recette.reprise.'+reste.id+'.json'])
   const f=await ajouter('fiche',rep,id,'Recette.json',revision,document(id,{revision,recette:r}))
   fiches.push({id,titre,dossier:rep,fichier:f.id,secrete:!!r.secrete,nombreEtapes:r.etapes.length,infos:r.infos,miniature})
   if(ancien)renommages.push([avant.index.get(ancien.fichier),'Recette.'+avant.cat.revision+'.json'])
  }
  const actuel=await verifier()
  prive(actuel)
  exiger(repertoire(actuel).tete?.id===avant?.tete.id&&['fiches','recettes'].every(k=>egal(a.derniers[k],actuel.derniers[k])),conflit)
  const id=avant?.cat.id||uuid()
  const cat=document(id,{revision,racine:a.dossiers.recettes,recettes,fiches})
  const fichier=await ajouter('catalogue',a.dossiers.profil,id,'Catalogue.json',revision,cat)
  const valide=await ouvrir(await verifier())
  exiger(valide?.tete.id===fichier.id,conflit)
  if(avant)renommages.push([avant.tete,'Catalogue.'+avant.cat.revision+'.json'])
  for(const [f,name] of renommages)await nommer(f,name)
  return valide
 }
 async function audit(a){
  const v=await ouvrir(a)
  exiger(v,'Aucun catalogue à vérifier.')
  let photos=0,miniatures=0
  for(const item of v.cat.fiches){
   const r=await v.fiche(item)
   for(const p of r.photos){await v.photo(item,p);photos++}
   if(item.miniature){await v.photo(item,item.miniature);miniatures++}
  }
  return {revision:v.cat.revision,fiches:v.cat.fiches.length,photos,miniatures}
 }
 return {ouvrir,complet,publier,audit}
}
