import {verifier,champs} from './catalogue.mjs'
import {rolePour} from './membres.mjs'

const nom=s=>s.trim().normalize('NFC').toLowerCase()
const actif=(id,membres,owner)=>['membre','admin','superadmin'].includes(rolePour(id,membres,owner))
const auteur=(id,membres)=>membres.find(m=>m.sub===id)?.surnom||'Membre'
const valide=s=>typeof s==='string'&&s.trim()&&s.length<=8000
function fiche(r){
  const cles=['titre','ingredients','etapes','chemin']
  if(r&&Object.hasOwn(r,'description')){
    cles.push('description')
    verifier(valide(r.description)&&r.description.length<=1500)
  }
  if(r&&Object.hasOwn(r,'detailsEtapes')){
    cles.push('detailsEtapes')
    verifier(Array.isArray(r.etapes)&&Array.isArray(r.detailsEtapes)&&r.detailsEtapes.length===r.etapes.length)
    const ligne=(s,max)=>typeof s==='string'&&s.length<=max&&!/[\r\n\0]/.test(s)
    for(const d of r.detailsEtapes){
      champs(d,['titre','phase','ingredients'])
      verifier(ligne(d.titre,140)&&ligne(d.phase,80)&&Array.isArray(d.ingredients)&&d.ingredients.length<=60&&
        d.ingredients.every(q=>ligne(q,240)&&q.trim())&&d.ingredients.join('\n').length<=2500)
    }
  }
  if(r?.infos){
    cles.push('infos')
    champs(r.infos,['personnes','minutes','difficulte'])
    const {personnes,minutes,difficulte}=r.infos
    const entier=(n,max)=>n===null||Number.isInteger(n)&&n>=1&&n<=max
    verifier(entier(personnes,999)&&entier(minutes,99999)&&['','Facile','Moyenne','Technique'].includes(difficulte))
  }
  champs(r,cles)
  verifier(valide(r.titre)&&typeof r.ingredients==='string'&&r.ingredients.length<=6000&&
    Array.isArray(r.etapes)&&r.etapes.length<=100&&r.etapes.every(valide)&&
    Array.isArray(r.chemin)&&r.chemin.length<=2&&r.chemin.every(x=>valide(x)&&x.length<=40))
  return r
}
// Les invitations à des membres suivent leur inscription. Compatibilité avec les anciens accès par adresse.
function destinataire(a,membres){
 return membres.find(m=>a.membre?m.id===a.membre:m.email&&nom(m.email)===a.email)
}
function pour(a,identite,membres){
 return a.membre?destinataire(a,membres)?.sub===identite.sub:a.email===nom(identite.email)
}
function cible(dest,membres,sub){
  verifier(valide(dest)&&dest.length<=254)
  const email=nom(dest)
  if(email.includes('@')){
    verifier(/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email))
    return email
  }
  const autres=membres.filter(m=>!m.suspendu&&m.sub!==sub&&nom(m.surnom)===email)
  verifier(autres.length===1,404,'Surnom inconnu ou indisponible.')
  return nom(autres[0].email)
}
export async function chercher(stock,code){
  verifier(typeof code==='string'&&/^[a-f0-9-]{36}$/.test(code),404)
  for(const d of (await stock.list({prefix:'diffusion:'})).values()){
    const item=d.items.find(r=>r.code===code)
    if(item)return {d,item}
  }
  verifier(false,404,'Lien retiré ou introuvable.')
}
export async function consulter(stock,code,membres,owner){
  const {d,item}=await chercher(stock,code)
  verifier(actif(d.sub,membres,owner),404)
  const {titre,ingredients,etapes}=item
  return {titre,ingredients,etapes,...(item.detailsEtapes?{detailsEtapes:item.detailsEtapes}:{}),...(item.description?{description:item.description}:{}),auteur:auteur(d.sub,membres)}
}
export async function autorisation(stock,identite,membres,owner,fil,code){
  for(const d of (await stock.list({prefix:'diffusion:'})).values()){
    if(!actif(d.sub,membres,owner))continue
    const item=d.items.find(r=>r.fil===fil)
    if(item&&(d.sub===identite.sub||d.acces.some(a=>pour(a,identite,membres)&&(!a.fil||a.fil===fil))||
      (item.code&&item.code===code)))return {...item,sub:d.sub}
  }
}
export async function depart(stock,id,membre){
  await stock.delete('diffusion:'+id.sub)
  for(const [k,d] of await stock.list({prefix:'diffusion:'})){
    d.acces=d.acces.filter(a=>a.membre?a.membre!==membre:a.email!==nom(id.email))
    d.items=d.items.filter(i=>i.code||d.acces.some(a=>!a.fil||a.fil===i.fil))
    await stock.put(k,d)
  }
  for(const [k,n] of await stock.list({prefix:'discussion:'})){
    if(n.auteur===id.sub)await stock.put(k,{...n,nom:'Ancien membre',auteur:null})
    if(k.endsWith(':vue:'+id.sub))await stock.delete(k)
  }
}
export async function diffusion(stock,id,owner,membres,d){
  const {sub,email}=id
  verifier(actif(sub,membres,owner),403)
  const cle='diffusion:'+sub
  const p=await stock.get(cle)||{sub,acces:[],items:[]}
  const etat=()=>({acces:p.acces.map(a=>({id:a.id,nom:a.nom.includes('@')?a.nom:(destinataire(a,membres)?.surnom||'Membre'),titre:p.items.find(i=>i.fil===a.fil)?.titre})),
    items:p.items.map(({titre,fil,code})=>({titre,fil,code}))})
  if(d.action==='etat')return etat()
  if(d.action==='recues'){
    const groupes=[]
    for(const c of (await stock.list({prefix:'diffusion:'})).values()){
      if(!actif(c.sub,membres,owner)||c.sub===sub)continue
      const recettes=c.items.filter(i=>c.acces.some(a=>pour(a,id,membres)&&(!a.fil||a.fil===i.fil)))
        .map(({code,...r})=>r)
      if(recettes.length)groupes.push({nom:auteur(c.sub,membres),id:membres.find(m=>m.sub===c.sub)?.id,recettes})
    }
    return {groupes}
  }
  if(d.action==='ouvrir'){
    const {d:c,item}=await chercher(stock,d.code)
    verifier(actif(c.sub,membres,owner),404)
    return {fil:item.fil}
  }
  if(d.action==='retirer'){
    verifier(p.acces.some(a=>a.id===d.id),409)
    p.acces=p.acces.filter(a=>a.id!==d.id)
  }else if(d.action==='fermer'){
    const i=p.items.find(i=>i.code&&i.code===d.code)
    verifier(i,404)
    delete i.code
  }else if(d.action==='priver'){
    p.acces=p.acces.filter(a=>!p.items.some(i=>i.titre===d.titre&&a.fil===i.fil))
    p.items=p.items.filter(i=>i.titre!==d.titre)
  }else{
    verifier(['publier','inviter','lien'].includes(d.action)&&Array.isArray(d.fiches))
    const toutes=d.action==='publier'||(d.action==='inviter'&&!d.unique)
    verifier(toutes||d.fiches.length===1)
    const items=d.fiches.map(fiche).map(r=>{
      const ancien=p.items.find(i=>i.titre===r.titre)
      return {...r,fil:ancien?.fil||crypto.randomUUID(),revision:(ancien?.revision||0)+1,code:ancien?.code}
    })
    verifier(new Set(items.map(i=>i.titre)).size===items.length,400,'Donne un titre différent à chaque recette.')
    if(toutes)p.items=items
    else p.items=[...p.items.filter(i=>i.fil!==items[0].fil),items[0]]
    if(d.action==='lien')items[0].code??=crypto.randomUUID()
    if(d.action==='inviter'){
      const adresse=cible(d.dest,membres,sub),fil=d.unique?items[0].fil:null
      const candidats=membres.filter(m=>m.email&&nom(m.email)===adresse)
      verifier(candidats.length<=1,409,'Plusieurs inscriptions correspondent à cette adresse.')
      const membre=candidats[0]?.id
      verifier(adresse!==nom(email)&&candidats[0]?.sub!==sub&&!p.acces.some(a=>(a.membre?a.membre===membre:a.email===adresse)&&a.fil===fil),409,'Accès déjà accordé ou compte identique.')
      p.acces.push({id:crypto.randomUUID(),nom:d.dest.trim(),email:adresse,...(membre?{membre}:{}),fil})
    }
  }
  p.acces=p.acces.filter(a=>!a.fil||p.items.some(i=>i.fil===a.fil))
  p.items=p.items.filter(i=>i.code||p.acces.some(a=>!a.fil||a.fil===i.fil))
  verifier(new TextEncoder().encode(JSON.stringify(p)).length<110000,413,'Carnet partagé trop volumineux.')
  await stock.put(cle,p)
  return etat()
}
