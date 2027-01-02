import {verifier,champs} from './catalogue.mjs'
import {rolePour} from './membres.mjs'
import {autorisation} from './diffusion.mjs'

const guid=x=>typeof x==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(x)
const entier=n=>Number.isSafeInteger(n)&&n>=0
const principal='poire-vanille-1'

// Le carnet est un texte libre. Conserver les identifiants des lignes inchangées,
// y compris après permutation. Ne jamais associer une ligne remplacée à un ancien fil.
export function indexer(versions,ancien){
  const dernier=versions.reduce((a,b)=>a.revision>b.revision?a:b,{revision:0,valeur:''})
  const lignes=dernier.valeur.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
  const restants=[...(ancien?.recettes||[])]
  return lignes.map(titre=>{
    const i=restants.findIndex(x=>x.titre===titre)
    return {titre,fil:i<0?crypto.randomUUID():restants.splice(i,1)[0].fil,revision:dernier.revision}
  })
}

// Appelé dans la file sérialisée du Worker, après validation Google et relecture du registre.
export async function discussion(stock,identite,owner,membres,d){
  const {sub,email}=identite
  const actif=id=>['membre','admin','superadmin'].includes(rolePour(id,membres,owner))
  const {action,fil}=d
  verifier(sub&&email&&actif(sub),403,'Inscription active requise pour la discussion.')
  verifier(fil===principal||guid(fil))
  let revision=1,limite=36,createur=owner
  const {code,...demande}=d
  d=demande
  if(fil!==principal){
    const partages=await stock.list({prefix:'carnet:'})
    const acces=[...partages.values()].find(c=>actif(c.sub)&&(c.sub===sub||
      c.lecteurs.includes(email.toLowerCase()))&&c.recettes?.some(r=>r.fil===fil))
    const fiche=await autorisation(stock,identite,membres,owner,fil,code)
    verifier(acces||fiche,403,'Cette recette ne fait plus partie de tes partages.')
    revision=fiche?.revision||acces.recettes.find(r=>r.fil===fil).revision
    createur=fiche?.sub||acces.sub
    limite=fiche?.etapes.length||0
  }
  const prefix='discussion:'+fil+':',compteur=prefix+'seq',vue=prefix+'vue:'+sub
  let seq=await stock.get(compteur)||0
  const pref=await stock.get(vue)||{lu:null,reduites:[],version:0}
  const cle=id=>prefix+'note:'+id
  const maintenant=Date.now()
  if(action==='lire'){
    champs(d,['action','fil','depuis','vue'])
    verifier(entier(d.depuis)&&entier(d.vue))
    if(pref.lu===null){
      pref.lu=seq
      await stock.put(vue,pref)
    }
    const meta={seq,lu:pref.lu,vue:pref.version}
    if(d.depuis===seq&&d.vue===pref.version)return meta
    const signatures=new Map(membres.map(m=>[m.sub,m.surnom]))
    const notes=[...(await stock.list({prefix:prefix+'note:'})).values()]
      .filter(n=>!n.supprimee)
      .sort((a,b)=>a.creation-b.creation)
      .map(({auteur,requete,...note})=>({...note,nom:auteur?(signatures.get(auteur)||'Membre'):'Ancien membre',moi:auteur===sub,proprietaire:auteur===createur,
        peutSupprimer:auteur===sub||createur===sub,reduite:pref.reduites.includes(note.id)}))
    return {...meta,notes}
  }
  if(action==='vu'){
    champs(d,['action','fil','seq'])
    verifier(entier(d.seq)&&d.seq<=seq)
    pref.lu=Math.max(pref.lu||0,d.seq)
    await stock.put(vue,pref)
    return {lu:pref.lu}
  }
  verifier(guid(d.id))
  const n=await stock.get(cle(d.id))
  verifier(!n?.supprimee,409,'Cette note a déjà été supprimée.')
  if(action==='supprimer'){
    champs(d,['action','fil','id','version'])
    verifier(n,404,'Note introuvable.')
    verifier(n.auteur===sub||createur===sub,403,'Seuls l’auteur et le propriétaire de la fiche peuvent supprimer cette note.')
    verifier(d.version===n.version,409,'Cette note a changé. Relis-la avant de la supprimer.')
    // Garder uniquement un marqueur pour bloquer la répétition tardive de l’envoi initial.
    await stock.put({[cle(d.id)]:{supprimee:true},[compteur]:seq+1})
    return {ok:true}
  }
  if(action==='reduire'){
    champs(d,['action','fil','id','reduite'])
    verifier(n&&n.auteur!==sub&&typeof d.reduite==='boolean')
    pref.reduites=pref.reduites.filter(x=>x!==d.id)
    if(d.reduite)pref.reduites.push(d.id)
    pref.version++
    await stock.put(vue,pref)
    return {ok:true}
  }
  champs(d,['action','fil','id','requete','version','texte','etape'])
  verifier(action==='ecrire'&&guid(d.requete)&&entier(d.version))
  verifier(typeof d.texte==='string'&&d.texte.trim()&&d.texte.length<=1500,400,'Note vide ou trop longue.')
  verifier(entier(d.etape)&&d.etape<=limite)
  if(n){
    verifier(n.auteur===sub,403,'Seul l’auteur peut modifier sa note.')
    if(n.requete===d.requete)return {ok:true}
    verifier(n.version===d.version&&d.etape===n.etape,409,'Note modifiée ailleurs. Ta saisie est conservée. Relis la correction.')
  }else verifier(d.version===0,409,'Note introuvable.')
  const nom=membres.find(m=>m.sub===sub)?.surnom||'Membre'
  const note={id:d.id,auteur:sub,nom,etape:d.etape,creation:n?.creation||maintenant,revision:n?.revision||revision,
    texte:d.texte.trim(),modification:maintenant,version:d.version+1,requete:d.requete,seq:++seq}
  await stock.put({[cle(d.id)]:note,[compteur]:seq})
  return {ok:true}
}
