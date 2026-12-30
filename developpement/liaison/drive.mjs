import {Refus,verifier} from '../api/catalogue.mjs'
const API='https://www.googleapis.com/drive/v3/files'
const UPLOAD='https://www.googleapis.com/upload/drive/v3/files'
const champs='id,name,mimeType,shared,trashed,ownedByMe,parents,appProperties,version,size'
const dossier='application/vnd.google-apps.folder'
export const autorisation='https://www.googleapis.com/auth/drive.file'
export const retour='http://127.0.0.1:43821/retour'
const verifID=id=>typeof id==='string' && /^[a-zA-Z0-9_-]{5,180}$/.test(id)
export function origineDev(s){
  return typeof s==='string' && /^https:\/\/mesrecettes-dev\.[a-z0-9][a-z0-9-]*\.workers\.dev$/.test(s)
}
export function clientDev(id){
  return typeof id==='string' && /^[0-9]+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(id)
    && !id.startsWith('510847639731-')
}
function exiger(ok,texte='Espace Drive DEV non conforme. Accès interrompu.') {
  verifier(ok,503,texte)
}
export async function oauth(params,send=fetch){
  const res=await send('https://oauth2.googleapis.com/token',{method:'POST',
    body:new URLSearchParams(params),redirect:'manual',signal:AbortSignal.timeout(9000)})
  if(!res.ok){
    const motif=(await res.json().catch(()=>({}))).error
    throw new Refus(503,motif==='invalid_grant'?'Autorisation Drive expirée. Relance l’installation DEV.':'Autorisation Google refusée. Vérifie le client DEV.')
  }
  const token=await res.json()
  exiger(token.access_token && token.token_type?.toLowerCase()==='bearer')
  return token
}
export function surDrive(access,send=fetch){
  return async (url,options={})=>{
    const res=await send(url,{...options,redirect:'manual',signal:AbortSignal.timeout(8000),
      headers:{...options.headers,Authorization:'Bearer '+access}})
    if(!res.ok){
      await res.body?.cancel()
      throw new Refus(503,'Drive DEV indisponible ('+res.status+'). Vérifie le projet, les droits et les fichiers de test.')
    }
    return res.json()
  }
}
function controle(meta,cle,parent,type) {
  exiger(meta && verifID(meta.id) && meta.ownedByMe===true && meta.shared===false && meta.trashed===false &&
    meta.mimeType===type && meta.appProperties?.mrDev1===cle &&
    (!parent || (meta.parents?.length===1 && meta.parents[0]===parent)))
}
export async function preparerDrive(access,send=fetch) {
  const appeler=surDrive(access,send)
  async function trouver(cle,name,parent,contenu){
    const type=contenu?'application/json':dossier
    const params=new URLSearchParams({spaces:'drive',fields:'nextPageToken,incompleteSearch,files('+champs+')',
      q:"trashed = false and appProperties has { key='mrDev1' and value='"+cle+"' }"})
    const r=await appeler(API+'?'+params)
    exiger(!r.nextPageToken && !r.incompleteSearch && r.files.length<=1,'Plusieurs éléments DEV identiques ou recherche incomplète. Aucun remplacement.')
    let m=r.files[0]
    if(!m){
      const meta={name,mimeType:type,appProperties:{mrDev1:cle},parents:[parent||'root']}
      if(contenu){
        const limite='mr_'+crypto.randomUUID()
        const body='--'+limite+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+
          '\r\n--'+limite+'\r\nContent-Type: application/json\r\n\r\n'+JSON.stringify(contenu)+'\r\n--'+limite+'--\r\n'
        m=await appeler(UPLOAD+'?uploadType=multipart&fields='+champs,{method:'POST',
          headers:{'Content-Type':'multipart/related; boundary='+limite},body})
      }else m=await appeler(API+'?fields='+champs,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(meta)})
    }
    controle(m,cle,parent,type)
    return m.id
  }
  const root=await trouver('racine','MesRecettes DEV')
  const admin=await trouver('admin','Administration',root)
  const prive=await trouver('prive','Superadministration',root)
  for(const [cle,nom] of [['contributions','Contributions'],['corbeille','Corbeille'],['archives','Archives']])
    await trouver(cle,nom,admin)
  for(const [cle,nom] of [['stats','Statistiques'],['parametres','Paramètres de l’application']])
    await trouver(cle,nom,prive)
  const publicDir=await trouver('public','Recettes publiques',admin)
  const usersDir=await trouver('utilisateurs','Utilisateurs',prive)
  const ids={root}
  for(const [cle,parent] of [['catalogue',publicDir],['registre',usersDir]]){
    const id=await trouver(cle,cle+'-dev.json',parent,{format:'mesrecettes-dev-1',cle,liste:[]})
    ids[cle]={id,parent}
  }
  return ids
}
function valide(cle,liste){
  exiger(Array.isArray(liste) && liste.every(x=>x && typeof x.id==='string' && Number.isSafeInteger(x.version) && x.version>0))
  exiger(new Set(liste.map(m=>m.id)).size===liste.length)
  if(cle==='registre'){
    exiger(new Set(liste.map(m=>m.sub)).size===liste.length)
    exiger(liste.every(m=>typeof m.sub==='string' && !!m.sub && typeof m.email==='string' &&
      typeof m.surnom==='string' && typeof m.inscrit==='string' && typeof m.admin==='boolean' && typeof m.suspendu==='boolean'))
  }else exiger(liste.every(m=>typeof m.titre==='string' && typeof m.resume==='string' &&
    ['publiee','brouillon','archivee'].includes(m.etat)))
}
// Toutes les écritures passent par le même coordinateur DEV. Aucun éditeur Drive externe.
export function stockage(access,ids,cle,send=fetch){
  exiger(['registre','catalogue'].includes(cle) && verifID(ids?.[cle]?.id) && verifID(ids[cle].parent))
  const {id,parent}=ids[cle],appel=surDrive(access,send)
  async function version(){
    const m=await appel(API+'/'+id+'?fields='+champs)
    controle(m,cle,parent,'application/json')
    exiger(m.id===id && m.version && Number(m.size)<=1024*1024)
    return m.version
  }
  async function lire(){
    const v=await version()
    const data=await appel(API+'/'+id+'?alt=media')
    exiger(data.format==='mesrecettes-dev-1' && data.cle===cle)
    valide(cle,data.liste)
    return {liste:data.liste,v}
  }
  return {lire:async()=>(await lire()).liste,transaction:async transformer=>{
    const {liste,v}=await lire()
    const suite=transformer(liste)
    if(suite===liste)return liste
    valide(cle,suite)
    const body=JSON.stringify({format:'mesrecettes-dev-1',cle,liste:suite})
    exiger(new TextEncoder().encode(body).length<=1024*1024,'Limite du fichier de test atteinte.')
    verifier(await version()===v,409,'Fichier modifié. Recharge avant de poursuivre.')
    const m=await appel(UPLOAD+'/'+id+'?uploadType=media&fields='+champs,
      {method:'PATCH',headers:{'Content-Type':'application/json'},body})
    controle(m,cle,parent,'application/json')
    exiger(m.id===id && m.version && m.version!==v)
    return suite
  }}
}

