// Connexion directe du navigateur à Google. Aucun accès au Drive administratif du Worker.
const google='https://www.googleapis.com'
const api='/drive/v3/files'
const dossier='application/vnd.google-apps.folder'
const champs='id,name,mimeType,parents,ownedByMe,shared,trashed,appProperties,size,version'
const racine='MesRecettes · Espace personnel DEV'
export const portee=google+'/auth/drive.file'
export const rubriques={
  recettes:'Mes recettes',recues:'Recettes reçues',favoris:'Favoris',
  profil:'Profil',notes:'Notes',courses:'MesCourses'
}
export const limites={profil:32,notes:1500,recettes:8000,recues:8000,favoris:4000}
const valider=(ok,message='Espace privé non conforme. Vérifie les propriétaires, dossiers et partages dans Drive.')=>{
  if(!ok)throw Error(message)
}
const conflit='Drive a changé. Ta saisie reste disponible. Copie-la avant de relire Drive.'
export async function ouvrirDrive({jeton,profil,origine,signal,envoyer=fetch}){
  valider(/^[a-f0-9]{64}$/.test(profil)&&jeton)
  async function appel(path,options={}){
    signal.throwIfAborted()
    const r=await envoyer(google+path,{...options,signal:AbortSignal.any([signal,AbortSignal.timeout(20000)]),
      redirect:'error',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',
      headers:{...options.headers,Authorization:'Bearer '+jeton}})
    signal.throwIfAborted()
    if(r.status===401)throw Error('Autorisation expirée. Rouvre ton Drive avec le même compte.')
    valider(r.ok,'Échange Drive interrompu ('+r.status+'). Relis ton espace avant de réessayer.')
    return r.json()
  }
  const identite=await appel('/oauth2/v3/userinfo')
  const empreinte=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(origine+'|'+identite.sub))
  valider(identite.email_verified===true&&identite.sub&&
    Array.from(new Uint8Array(empreinte),x=>x.toString(16).padStart(2,'0')).join('')===profil,
    'Le compte Drive ne correspond pas au compte connecté. Aucun fichier ouvert.')
  const marque={mrPersoDev1:profil}
  const filtre="appProperties has { key='mrPersoDev1' and value='"+profil+"' }"
  async function lister(q=filtre){
    const fichiers=[]
    let pageToken=''
    do{
      const p=new URLSearchParams({spaces:'drive',q,pageSize:'1000',
        fields:'nextPageToken,incompleteSearch,files('+champs+')'})
      if(pageToken)p.set('pageToken',pageToken)
      const r=await appel(api+'?'+p)
      valider(!r.incompleteSearch&&Array.isArray(r.files))
      fichiers.push(...r.files)
      pageToken=r.nextPageToken
    }while(pageToken)
    return fichiers
  }
  function prive(m){
    valider(m?.ownedByMe===true&&m.shared===false&&m.trashed===false&&
      /^[\w-]{5,180}$/.test(m.id)&&m.parents?.length===1&&m.appProperties?.mrPersoDev1===profil)
  }
  async function arbre(creer=false){
    const fichiers=await lister()
    const dossiers={},derniers={},versions=new Set()
    for(const f of fichiers){
      prive(f)
      const k=f.appProperties.rubrique
      if(f.mimeType!==dossier)continue
      valider((k==='racine'||Object.hasOwn(rubriques,k))&&!dossiers[k]&&
        f.name===(k==='racine'?racine:rubriques[k]))
      dossiers[k]=f.id
    }
    if(dossiers.racine){
      const roots=await lister(filtre+" and 'root' in parents")
      valider(roots.length===1&&roots[0].id===dossiers.racine)
    }else valider(!fichiers.length)
    for(const f of fichiers){
      const {rubrique:k,revision}=f.appProperties
      if(f.mimeType===dossier){
        valider(k==='racine'||f.parents[0]===dossiers.racine)
        continue
      }
      valider(Object.hasOwn(limites,k)&&f.parents[0]===dossiers[k]&&f.mimeType==='application/json'&&
        Number(f.size)<=65536&&/^[1-9]\d{0,8}$/.test(revision)&&f.name===k+'-'+revision+'.json')
      valider(!versions.has(f.name),'Deux copies concurrentes sont conservées. Vérifie les versions dans Drive.')
      versions.add(f.name)
      if(!derniers[k]||Number(revision)>derniers[k].revision)
        derniers[k]={revision:Number(revision),id:f.id,version:f.version}
    }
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
    return {dossiers,derniers}
  }
  const initial=await arbre(true)
  let base=null
  async function verifier(){
    const a=await arbre()
    for(const k of Object.keys(initial.dossiers))valider(a.dossiers[k]===initial.dossiers[k],conflit)
    return a
  }
  function texte(k,valeur){
    valider(typeof valeur==='string'&&valeur.length<=limites[k]&&
      (k!=='profil'||!valeur.match(/[\r\n]/)),'Contenu personnel invalide ou trop long.')
    return valeur
  }
  async function lire(){
    const a=await verifier()
    const valeurs={}
    await Promise.all(Object.keys(limites).map(async k=>{
      const f=a.derniers[k]
      if(!f){valeurs[k]='';return}
      const doc=await appel(api+'/'+f.id+'?alt=media')
      valider(doc?.format==='mr-perso-dev/1'&&doc.rubrique===k&&doc.revision===f.revision&&
        doc.profil===profil&&Object.keys(doc).length===5)
      valeurs[k]=texte(k,doc.valeur)
    }))
    base={valeurs,derniers:a.derniers}
    return {...valeurs}
  }
  async function enregistrer(valeurs){
    valider(base&&Object.keys(valeurs).length===Object.keys(limites).length)
    const changes=Object.keys(limites).filter(k=>texte(k,valeurs[k])!==base.valeurs[k])
    const a=await verifier()
    for(const k of changes)valider(JSON.stringify(a.derniers[k])===JSON.stringify(base.derniers[k]),conflit)
    // Une révision est ajoutée sans écraser l'ancienne, y compris en cas de concurrence.
    const crees={}
    for(const k of changes){
      const revision=(a.derniers[k]?.revision||0)+1
      const meta={name:k+'-'+revision+'.json',parents:[a.dossiers[k]],mimeType:'application/json',
        appProperties:{...marque,rubrique:k,revision:String(revision)}}
      const contenu={format:'mr-perso-dev/1',profil,rubrique:k,revision,valeur:valeurs[k]}
      const b='mr_'+crypto.randomUUID()
      const part=o=>'--'+b+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(o)+'\r\n'
      const f=await appel('/upload'+api+'?uploadType=multipart&fields='+champs,{method:'POST',
        headers:{'Content-Type':'multipart/related; boundary='+b},body:part(meta)+part(contenu)+'--'+b+'--\r\n'})
      prive(f)
      valider(f.parents[0]===a.dossiers[k]&&f.name===meta.name)
      crees[k]=f.id
    }
    const avant=base
    const relu=await lire()
    for(const k of changes)if(base.derniers[k]?.id!==crees[k]||relu[k]!==valeurs[k]){
      base=avant
      throw Error(conflit)
    }
    return relu
  }
  return {racine:initial.dossiers.racine,lire,enregistrer}
}
