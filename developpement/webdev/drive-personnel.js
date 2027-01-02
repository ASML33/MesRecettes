import {stockage} from './stockage.js'
// Connexion directe du navigateur à Google. Aucun accès au Drive administratif du Worker.
const google='https://www.googleapis.com'
const api='/drive/v3/files'
const dossier='application/vnd.google-apps.folder'
const droits='id,type,role,emailAddress,deleted,pendingOwner'
const champs='id,name,mimeType,parents,ownedByMe,shared,trashed,appProperties,size,version,permissions('+droits+')'
const racine='MesRecettes · Espace personnel DEV'
export const portee=google+'/auth/drive.file'
export const rubriques={
  recettes:'Mes recettes',recues:'Recettes reçues',favoris:'Favoris',
  profil:'Profil',notes:'Notes',courses:'MesCourses'
}
export const limites={profil:32,notes:1500,recettes:8000,recues:8000,favoris:4000}
export async function cleRecette(rayon,auteur,titre){
  const texte=JSON.stringify([rayon,auteur,titre])
  const empreinte=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(texte))
  return btoa(String.fromCharCode(...new Uint8Array(empreinte)))
}
export async function clePersonnelle(titre,index){
  const cle=await cleRecette('#personnelles',null,titre)
  if(index.has(cle)||!index.size)return cle
  // La première version prenait le premier h3 du catalogue pour un nom d’auteur.
  const ancienne=await cleRecette('#personnelles','Ingrédients',titre)
  return index.has(ancienne)?ancienne:cle
}
// Les choix privés, les identifiants locaux et les catégories non utilisées ne sortent pas du navigateur.
export async function cheminsPartages(json,recettes){
  if(!json)return {}
  const {types,choix}=JSON.parse(json)
  const chemins={}
  const lignes=recettes.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
  const index=new Map(choix)
  await Promise.all(lignes.map(async(titre,i)=>{
    const id=index.get(await clePersonnelle(titre,index))
    const c=types.find(x=>x.id===id)
    if(!c)return
    const parent=types.find(x=>x.id===c.parent)
    chemins[i]=parent?[parent.nom,c.nom]:[c.nom]
  }))
  return chemins
}
const valider=(ok,message='Espace privé non conforme. Vérifie les propriétaires, dossiers et partages dans Drive.')=>{
  if(!ok)throw Error(message)
}
const conflit='Drive a changé. Ta saisie reste disponible. Copie-la avant de relire Drive.'
export const details=data=>JSON.parse(data.fiches||'[]')
export async function selection(data,nom,etat){
 if(data.leger)throw Error('Relis les fiches avant de partager.')
 const titres=data.recettes.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),prive=details(data)
 const chemins=await cheminsPartages(data.classement,data.recettes)
 const resultat=[]
 for(const [i,titre] of titres.entries()){
  if(nom&&titre!==nom)continue
  if(etat&&!etat.acces.some(a=>!a.titre)&&!etat.items.some(r=>r.titre===titre))continue
  const f=prive.find(r=>r.titre===titre)
  if(!f?.secrete)resultat.push({titre,...(f?.description?{description:f.description}:{}),ingredients:f?.ingredients||'',etapes:f?.etapes||[],...(f?.detailsEtapes?{detailsEtapes:f.detailsEtapes}:{}),...(f?.infos?{infos:f.infos}:{}),chemin:chemins[i]||[]})
 }
 if(nom&&!resultat.length)throw Error('Fiche absente ou secrète.')
 return resultat
}
export async function ouvrirDrive({jeton,profil,origine,signal,sessionSignal=signal,envoyer=fetch,creer=true,avecClassement=false,avecFiches=false,avecPrompts=false,lectureImmediate=false}){
  const schema={...limites,...(avecPrompts?{prompts:14000}:{}),...(avecClassement?{classement:14000}:{}),...(avecFiches?{fiches:48000}:{})}
  const dossierDe=k=>['classement','fiches','prompts'].includes(k)?'profil':k
  valider(/^[a-f0-9]{64}$/.test(profil)&&jeton)
  async function appel(path,options={},binaire=false,controle=signal){
    controle.throwIfAborted()
    const r=await envoyer(google+path,{...options,signal:AbortSignal.any([controle,AbortSignal.timeout(20000)]),
      redirect:'error',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',
      headers:{...options.headers,Authorization:'Bearer '+jeton}})
    controle.throwIfAborted()
    if(r.status===401)throw Error('Autorisation expirée. Rouvre ton Drive avec le même compte.')
    valider(r.ok,'Échange Drive interrompu ('+r.status+'). Relis ton espace avant de réessayer.')
    return r.status===204?null:binaire?r.blob():r.json()
  }
  const identite=await appel('/oauth2/v3/userinfo')
  const empreinte=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(origine+'|'+identite.sub))
  valider(identite.email_verified===true&&identite.sub&&
    Array.from(new Uint8Array(empreinte),x=>x.toString(16).padStart(2,'0')).join('')===profil,
    'Le compte Drive ne correspond pas au compte connecté. Aucun fichier ouvert.')
  const marque={mrPersoDev1:profil}
  const filtre="appProperties has { key='mrPersoDev1' and value='"+profil+"' }"
  async function lister(q=filtre,projection=champs,controle=signal){
    const fichiers=[]
    let pageToken=''
    do{
      const p=new URLSearchParams({spaces:'drive',q,pageSize:'1000',
        fields:'nextPageToken,incompleteSearch,files('+projection+')'})
      if(pageToken)p.set('pageToken',pageToken)
      const r=await appel(api+'?'+p,{},false,controle)
      valider(!r.incompleteSearch&&Array.isArray(r.files))
      fichiers.push(...r.files)
      pageToken=r.nextPageToken
    }while(pageToken)
    return fichiers
  }
  function lecteurs(m){
    if(m.shared===false)return []
    valider(m.shared===true&&m.appProperties.rubrique==='recettes'&&Array.isArray(m.permissions))
    const liste=m.permissions.filter(p=>p.role!=='owner')
    valider(liste.length&&liste.every(p=>p.type==='user'&&p.role==='reader'&&p.emailAddress&&
      /^[\w-]+$/.test(p.id)&&!p.deleted&&!p.pendingOwner),
      'Accès inattendu. Vérifie les autorisations du dossier Mes recettes dans Google Drive.')
    return liste.map(p=>({id:p.id,email:p.emailAddress.toLowerCase()})).sort((a,b)=>a.id.localeCompare(b.id))
  }
  function prive(m){
    valider(m?.ownedByMe===true&&m.trashed===false&&
      /^[\w-]{5,180}$/.test(m.id)&&m.parents?.length===1&&m.appProperties?.mrPersoDev1===profil)
    lecteurs(m)
  }
  async function arbre(creer=false,facultatif=false,controle=signal){
    // Le parent de la racine peut changer dans Mon Drive. Les descendants restent liés par ID.
    const tous=await lister(filtre,champs,controle)
    const objets=tous.filter(f=>f.appProperties?.mr2)
    for(const f of objets)if(!f.trashed)prive(f)
    const fichiers=tous.filter(f=>!f.trashed&&!f.appProperties?.mr2)
    const dossiers={},derniers={},versions=new Set()
    let acces=[]
    for(const f of fichiers){
      prive(f)
      const k=f.appProperties.rubrique
      if(f.mimeType!==dossier)continue
      valider((k==='racine'||Object.hasOwn(rubriques,k))&&!dossiers[k]&&
        f.name===(k==='racine'?racine:rubriques[k]))
      dossiers[k]=f.id
      if(k==='recettes')acces=lecteurs(f)
    }
    if(!dossiers.racine)valider(!fichiers.length)
    for(const f of fichiers){
      const {rubrique:k,revision}=f.appProperties
      if(f.mimeType===dossier){
        valider(k==='racine'||f.parents[0]===dossiers.racine)
        continue
      }
      valider((['classement','fiches','prompts'].includes(k)||Object.hasOwn(limites,k))&&f.parents[0]===dossiers[dossierDe(k)]&&f.mimeType==='application/json'&&
        Number(f.size)<=65536&&/^[1-9]\d{0,8}$/.test(revision)&&f.name===k+'-'+revision+'.json')
      if(k==='recettes'&&lecteurs(f).some(p=>!acces.some(a=>a.id===p.id)))
        throw Object.assign(Error('Un fichier possède un accès distinct. Vérifie son partage dans Drive.'),{accesDistinct:true})
      valider(!versions.has(f.name),'Deux copies concurrentes sont conservées. Vérifie les versions dans Drive.')
      versions.add(f.name)
      if(!derniers[k]||Number(revision)>derniers[k].revision)
        derniers[k]={revision:Number(revision),id:f.id,version:f.version}
    }
    if(facultatif&&!dossiers.racine)return null
    async function ajouter(k,name,parent){
      if(dossiers[k])return
      valider(creer,'Dossier manquant. Rouvre ton espace personnel.')
      const f=await appel(api+'?fields='+champs,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({name,parents:[parent],mimeType:dossier,appProperties:{...marque,rubrique:k}})})
      prive(f)
      valider(f.mimeType===dossier&&f.name===name&&(parent==='root'||f.parents[0]===parent))
      dossiers[k]=f.id
    }
    await ajouter('racine',racine,'root')
    for(const [k,nom] of Object.entries(rubriques))await ajouter(k,nom,dossiers.racine)
    return {dossiers,derniers,acces,objets,recettes:fichiers.filter(f=>f.appProperties.rubrique==='recettes'&&f.mimeType==='application/json')}
  }
  const initial=await arbre(creer,!creer)
  if(!initial)return null
  const depot=stockage({appel,sessionSignal,api,champs,marque,dossier,profil,verifier})
  let base=null
  async function verifier(controle=signal){
    const a=await arbre(false,false,controle)
    for(const k of Object.keys(initial.dossiers))valider(a.dossiers[k]===initial.dossiers[k],conflit)
    return a
  }
  function texte(k,valeur){
    valider(typeof valeur==='string'&&valeur.length<=schema[k]&&
      (!['fiches','prompts'].includes(k)||new TextEncoder().encode(JSON.stringify(valeur)).length<65000)&&
      (k!=='profil'||!valeur.match(/[\r\n]/)),'Contenu personnel invalide ou trop long.')
    return valeur
  }
  async function lire(){return lireFichiers(await verifier())}
  // Un seul inventaire de métadonnées, sans les photos ni les textes privés.
  async function lireFichiers(a,leger=false,fond=false){
    const v=await depot.ouvrir(a)
    const valeurs={}
    await Promise.all(Object.keys(schema).map(async k=>{
      if(v&&k==='recettes'){valeurs.recettes=v.cat.recettes;return}
      if(v&&k==='fiches'){
        valeurs.fiches=JSON.stringify(leger?v.cat.fiches:await depot.complet(v))
        return
      }
      const f=a.derniers[k]
      if(!f){valeurs[k]='';return}
      const doc=await appel(api+'/'+f.id+'?alt=media',{},false,fond?sessionSignal:signal)
      valider(doc?.format==='mr-perso-dev/1'&&doc.rubrique===k&&doc.revision===f.revision&&
        doc.profil===profil&&Object.keys(doc).length===5)
      valeurs[k]=texte(k,doc.valeur)
    }))
    if(!fond)base={valeurs,derniers:a.derniers,acces:a.acces,v,leger}
    const data={...valeurs}
    if(avecFiches)Object.defineProperty(data,'nouveautes',{value:async()=>{
      const suivis=v?['classement','favoris']:['classement','favoris','recettes','fiches']
      const condition=(k,val)=>"appProperties has { key='"+k+"' and value='"+val+"' }"
      const termes=[condition('mr2','catalogue'),...suivis.map(k=>condition('rubrique',k))]
      const objets=await lister(filtre+' and trashed=false and ('+termes.join(' or ')+')','id,appProperties,trashed',sessionSignal)
      const ids=new Set(objets.filter(f=>!f.trashed).map(f=>f.id))
      const changement=objets.some(f=>{
        if(f.trashed)return false
        const m=f.appProperties
        if(m.mr2==='catalogue')return !v||Number(m.rev)>v.cat.revision||Number(m.rev)===v.cat.revision&&f.id!==v.tete.id
        return suivis.includes(m.rubrique)&&Number(m.revision)>(a.derniers[m.rubrique]?.revision||0)
      })
      if(!changement&&(!v||ids.has(v.tete.id))&&suivis.every(k=>!a.derniers[k]||ids.has(a.derniers[k].id)))return null
      return lireFichiers(await verifier(sessionSignal),true,true)
    }})
    if(v){
      Object.defineProperty(data,'stockage',{value:v})
      if(leger)Object.defineProperty(data,'leger',{value:true})
    }
    return data
  }
  async function organiser(){
    const a=await verifier()
    if(!await depot.ouvrir(a)){
      valider(avecFiches)
      const data=await lireFichiers(a)
      const v=await depot.publier(a,null,data.recettes,details(data))
      const copies=await depot.complet(v)
      for(const r of details(data)){
        const copie=copies.find(c=>c.titre===r.titre)
        valider(copie&&Object.keys(r).every(k=>JSON.stringify(r[k])===JSON.stringify(copie[k])),conflit)
      }
    }
    return depot.audit(await verifier())
  }
  async function enregistrer(valeurs,medias=[],plan=null){
    valider(base&&Object.keys(valeurs).length===Object.keys(schema).length)
    const changes=Object.keys(schema).filter(k=>{
      if(k==='fiches'&&base.v)return valeurs[k]!==base.valeurs[k]
      return texte(k,valeurs[k])!==base.valeurs[k]
    })
    const a=await verifier()
    const structure=await depot.ouvrir(a)
    valider(structure?.tete.id===base.v?.tete.id,conflit)
    if(plan||medias.length)valider(structure&&avecFiches,'Organise les dossiers avant d’ajouter des photos.')
    if(changes.includes('recettes'))valider(JSON.stringify(a.acces)===JSON.stringify(base.acces),
      'Les lecteurs ont changé. Vérifie les accès avant de modifier tes recettes.')
    for(const k of changes)valider(JSON.stringify(a.derniers[k])===JSON.stringify(base.derniers[k]),conflit)
    if(structure&&(changes.some(k=>k==='recettes'||k==='fiches')||plan||medias.length)){
      valider(!base.leger,'Rouvre la fiche complète avant de modifier le carnet.')
      const source=avecFiches?details(valeurs):await depot.complet(structure)
      await depot.publier(a,structure,valeurs.recettes,source,medias,plan)
    }
    // Une révision est ajoutée sans écraser l'ancienne, y compris en cas de concurrence.
    const crees={}
    for(const k of changes){
      if(structure&&['recettes','fiches'].includes(k))continue
      const revision=(a.derniers[k]?.revision||0)+1
      const meta={name:k+'-'+revision+'.json',parents:[a.dossiers[dossierDe(k)]],mimeType:'application/json',
        appProperties:{...marque,rubrique:k,revision:String(revision)}}
      const contenu={format:'mr-perso-dev/1',profil,rubrique:k,revision,valeur:valeurs[k]}
      const b='mr_'+crypto.randomUUID()
      const part=o=>'--'+b+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(o)+'\r\n'
      const f=await appel('/upload'+api+'?uploadType=multipart&fields='+champs,{method:'POST',
        headers:{'Content-Type':'multipart/related; boundary='+b},body:part(meta)+part(contenu)+'--'+b+'--\r\n'})
      prive(f)
      valider(f.parents[0]===a.dossiers[dossierDe(k)]&&f.name===meta.name)
      crees[k]=f.id
    }
    const avant=base
    const relu=await lire()
    for(const k of Object.keys(crees))if(base.derniers[k]?.id!==crees[k]||relu[k]!==valeurs[k]){
      base=avant
      throw Error(conflit)
    }
    return relu
  }
  const cible=initial.dossiers.recettes
  async function partage(inclureClassement=false){
    const {acces,recettes,derniers}=await verifier()
    const versions=[]
    if(acces.length)for(const f of recettes){
      const doc=await appel(api+'/'+f.id+'?alt=media')
      valider(doc?.format==='mr-perso-dev/1'&&doc.rubrique==='recettes'&&doc.profil===profil&&
        doc.revision===Number(f.appProperties.revision)&&Object.keys(doc).length===5,'Version de recette invalide.')
      versions.push({revision:doc.revision,valeur:texte('recettes',doc.valeur)})
    }
    versions.sort((a,b)=>b.revision-a.revision)
    const resultat={lecteurs:acces.map(p=>p.email),versions}
    const f=derniers.classement
    if(inclureClassement&&f&&versions.length){
      const doc=await appel(api+'/'+f.id+'?alt=media')
      valider(doc?.format==='mr-perso-dev/1'&&doc.rubrique==='classement'&&doc.profil===profil&&
        doc.revision===f.revision&&typeof doc.valeur==='string'&&doc.valeur.length<=14000)
      const chemins=await cheminsPartages(doc.valeur,versions[0].valeur)
      if(Object.keys(chemins).length)resultat.chemins=chemins
    }
    valider(JSON.stringify(acces)===JSON.stringify(await actualiserAcces()),conflit)
    return resultat
  }
  // Lecture uniquement. Aucun identifiant reçu d’un autre utilisateur ne sert de chemin.
  const projection='id,name,mimeType,parents,ownedByMe,trashed,appProperties,size,owners(emailAddress),capabilities(canEdit)'
  const lisible=f=>f.ownedByMe===false&&f.trashed===false&&f.capabilities?.canEdit===false&&
    /^[\w-]{5,180}$/.test(f.id)&&f.appProperties?.rubrique==='recettes'&&f.owners?.length===1
  async function recus(){
    const liste=await lister("sharedWithMe and trashed=false and mimeType='"+dossier+"' and name='Mes recettes'",projection)
    const resultats=[]
    for(const dir of liste){
      const source=dir.appProperties?.mrPersoDev1
      if(!lisible(dir)||dir.mimeType!==dossier||!/^[a-f0-9]{64}$/.test(source)||source===profil)continue
      const email=dir.owners[0].emailAddress
      if(!email)continue
      const versions=await lister("'"+dir.id+"' in parents and trashed=false and mimeType='application/json'",projection)
      const fichiers=versions.filter(f=>lisible(f)&&f.parents?.length===1&&f.parents[0]===dir.id&&
        f.owners[0].emailAddress===email&&f.appProperties.mrPersoDev1===source&&f.mimeType==='application/json'&&
        /^[1-9]\d{0,8}$/.test(f.appProperties.revision)&&f.name==='recettes-'+f.appProperties.revision+'.json'&&Number(f.size)<=65536)
      for(const f of fichiers.sort((a,b)=>b.appProperties.revision-a.appProperties.revision)){
        const revision=Number(f.appProperties.revision)
        resultats.push({email,revision,lire:async()=>{
          const doc=await appel(api+'/'+f.id+'?alt=media')
          valider(doc?.format==='mr-perso-dev/1'&&doc.rubrique==='recettes'&&doc.revision===revision&&
            doc.profil===source&&Object.keys(doc).length===5,'Version reçue non reconnue.')
          return texte('recettes',doc.valeur)
        }})
      }
    }
    return resultats
  }
  const url=api+'/'+cible+'/permissions'
  async function actualiserAcces(){
    const a=await verifier()
    if(base)base.acces=a.acces
    return a.acces
  }
  // Drive peut mettre à jour le dossier avant ses descendants. Ne jamais répéter la mutation.
  async function confirmerAcces(id,attendu){
    for(const delai of [0,500,1200,2500,4000]){
      if(delai)await new Promise(fin=>setTimeout(fin,delai))
      signal.throwIfAborted()
      try{
        const liste=await actualiserAcces()
        if(liste.some(p=>p.id===id)===attendu)return liste
      }catch(e){
        if(signal.aborted||!e.accesDistinct)throw e
      }
    }
    throw Error('Propagation non confirmée. Actualise les lecteurs avant toute autre action.')
  }
  async function inviter(adresse){
    const email=adresse.trim().toLowerCase()
    valider(/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email)&&email.length<=254&&
      email!==identite.email?.toLowerCase(),'Choisis une autre adresse Google valide.')
    const avant=await verifier()
    valider(!avant.objets.length,'Utilise le menu Partage de MesRecettes.')
    valider(!avant.acces.some(p=>p.email===email),'Ce compte est déjà lecteur.')
    const p=await appel(url+'?sendNotificationEmail=false&fields='+droits,{method:'POST',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'user',role:'reader',emailAddress:email})})
    valider(p.type==='user'&&p.role==='reader'&&p.id,'Vérifie les accès dans Drive.')
    return confirmerAcces(p.id,true)
  }
  async function retirer(id){
    const a=await verifier()
    valider(a.acces.some(p=>p.id===id),'Ce lecteur a changé. Actualise les accès.')
    await appel(url+'/'+encodeURIComponent(id),{method:'DELETE'})
    return confirmerAcces(id,false)
  }
  // Lecture lancée sur l’arbre tout juste validé. Toute écriture et relecture vérifie à nouveau les droits.
  return {racine:initial.dossiers.racine,recettes:cible,lire,enregistrer,organiser,inviter,retirer,actualiserAcces,recus,partage,
    premiereLecture:lectureImmediate?lireFichiers(initial,true):null,
    get lecteurs(){return base?.acces||[]}}
}
