import {verifier,champs} from './catalogue.mjs'
import {rolePour} from './membres.mjs'
import {indexer} from './discussions.mjs'

// Les deux identités sont contrôlées côté Worker. Jamais de jeton Drive ni de fichier arbitraire.
export async function partages(stock,identite,owner,liste,demande){
  const {sub,email}=identite
  const actif=id=>['membre','admin','superadmin'].includes(rolePour(id,liste,owner))
  const auteur='carnet:'+sub
  verifier(stock&&sub&&email,403)
  const {action}=demande
  if(action==='effacer'){
    champs(demande,['action'])
    await stock.delete(auteur)
    verifier(!await stock.get(auteur),503,'Suppression à vérifier.')
    return {efface:true}
  }
  verifier(actif(sub),403,'Compte actif requis.')
  if(action==='publier'){
    champs(demande,['action','lecteurs','versions','precedent'])
    const {lecteurs,versions,precedent}=demande
    verifier(Array.isArray(lecteurs)&&lecteurs.length>0&&lecteurs.length<=100&&
      lecteurs.every(x=>typeof x==='string'&&x.length<=254&&/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(x)&&x!==email.toLowerCase()))
    verifier(Array.isArray(versions)&&versions.every(v=>{
      champs(v,['revision','valeur'])
      return Number.isSafeInteger(v.revision)&&v.revision>0&&typeof v.valeur==='string'&&v.valeur.length<=8000
    })&&new Set(versions.map(v=>v.revision)).size===versions.length)
    const ancien=await stock.get(auteur)
    verifier((ancien?.id??null)===precedent,409,'Les accès ont changé. Actualise le partage.')
    const id=crypto.randomUUID()
    await stock.put(auteur,{id,sub,email,lecteurs,versions,recettes:indexer(versions,ancien)})
    return {id}
  }
  if(action==='etat'){
    champs(demande,['action'])
    const partage=await stock.get(auteur)
    return {id:partage?.id??null,recettes:partage?.recettes||[]}
  }
  verifier(action==='liste'||action==='lire')
  champs(demande,action==='liste'?['action']:['action','id','revision'])
  const disponibles=[]
  for(const item of (await stock.list({prefix:'carnet:'})).values()){
    if(!actif(item.sub)||item.sub===sub||!item.lecteurs.includes(email.toLowerCase()))continue
    for(const v of item.versions){
      if(action==='lire'&&demande.id===item.id&&demande.revision===v.revision)
        return {valeur:v.valeur,recettes:item.recettes?.filter(r=>r.revision===v.revision)||[]}
      disponibles.push({id:item.id,email:item.email,revision:v.revision})
    }
  }
  verifier(action==='liste',403,'Accès retiré ou version remplacée. Actualise les recettes reçues.')
  return {versions:disponibles}
}
