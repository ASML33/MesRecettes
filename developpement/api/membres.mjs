import {verifier,champs} from './catalogue.mjs'

// Les identifiants Google restent internes. Le navigateur manipule des identifiants de fiche.
export function rolePour(sub, liste, proprietaire) {
  if (!sub) return 'visiteur'
  if (sub===proprietaire) return 'superadmin'
  const fiche=liste.find(m=>m.sub===sub)
  if (!fiche) return 'visiteur'
  if (fiche.suspendu) return 'suspendu'
  return fiche.admin===true?'admin':'membre'
}
export function inscription(liste,identite,demande) {
  const visible=Object.hasOwn(demande??{},'visible')
  champs(demande,visible?['surnom','confirmer','visible']:['surnom','confirmer'])
  if(visible)verifier(typeof demande.visible==='boolean')
  verifier(demande.confirmer===true,400,'Confirme ton inscription.')
  return inscrireCompte(liste,identite,demande.surnom,demande.visible)
}
const cleNom=s=>s.trim().normalize('NFC').toLowerCase()
function verifierNom(liste,sub,nom){
  verifier(typeof nom==='string'&&nom.trim().length&&nom.length<=32&&!/[@\x00-\x1f\x7f]/.test(nom),400,'Choisis un surnom de 1 à 32 caractères, sans @.')
  verifier(!liste.some(m=>m.sub!==sub&&cleNom(m.surnom)===cleNom(nom)),409,'Ce surnom est déjà pris.')
}
export function inscrireCompte(liste,identite,nom='',visible=false) {
  const {sub,email}=identite
  verifier(typeof sub==='string' && sub.length && typeof email==='string' &&
    email.length<=320 && /^[^\s@]+@[^\s@]+$/.test(email),403,'Adresse Google vérifiée requise.')
  verifier(typeof nom==='string' && nom.length<=32 && !/[\x00-\x1f\x7f]/.test(nom))
  const actuel=liste.find(m=>m.sub===sub)
  verifier(!actuel?.suspendu,403,'Compte suspendu.')
  if(actuel?.surnom?.trim())return liste
  verifier(nom.trim(),428,'Choisis ton surnom MesRecettes.')
  verifierNom(liste,sub,nom)
  if(actuel)return liste.map(m=>m===actuel?{...m,surnom:nom.trim(),version:m.version+1}:m)
  return [...liste,{id:crypto.randomUUID(),sub,email,surnom:nom.trim(),inscrit:new Date().toISOString(),
    ...(visible?{visible:true}:{}),admin:false,suspendu:false,version:1}]
}
export function preferences(liste,sub,demande){
  champs(demande,['action','surnom','visible','version'])
  const m=liste.find(x=>x.sub===sub)
  verifier(m&&!m.suspendu,403,'Compte actif requis.')
  verifier(m.version===demande.version,409,'Profil modifié. Recharge la page.')
  const {surnom,visible}=demande
  verifier(typeof surnom==='string'&&surnom.length<=32&&!/[\x00-\x1f\x7f]/.test(surnom)&&typeof visible==='boolean')
  verifierNom(liste,sub,surnom)
  if(m.surnom===surnom.trim()&&!!m.visible===visible)return liste
  return liste.map(x=>x===m?{...m,surnom:surnom.trim(),visible,version:m.version+1}:x)
}
export function listePrivee(liste,acteur,proprietaire) {
  verifier(acteur && acteur===proprietaire,403,'Réservé au propriétaire.')
  return liste.map(({id,surnom,email,inscrit,version,admin,suspendu,sub})=>({
    id,surnom,email,inscrit,version,suspendu,
    role:sub===proprietaire?'superadmin':admin?'admin':'membre'
  }))
}
export function gerer(liste,acteur,proprietaire,demande) {
  verifier(acteur && acteur===proprietaire,403,'Réservé au propriétaire.')
  champs(demande,['action','id','version'])
  const m=liste.find(m=>m.id===demande.id)
  verifier(m,404,'Inscription introuvable.')
  verifier(m.sub!==proprietaire,403,'Le compte du propriétaire est protégé.')
  verifier(m.version===demande.version,409,'Compte modifié entre-temps. Actualise la liste.')
  const action=demande.action
  if(action==='supprimer')return liste.filter(x=>x!==m)
  const permis=m.suspendu?['reactiver']:['suspendre',m.admin?'retirer':'nommer']
  verifier(permis.includes(action),409,'Action impossible pour ce compte.')
  // Réactiver un compte rend uniquement le statut de membre.
  return liste.map(x=>x!==m?x:{...m,admin:action==='nommer',suspendu:action==='suspendre',version:m.version+1})
}
export function desinscrire(liste,acteur,proprietaire,demande) {
  champs(demande,['confirmer'])
  verifier(acteur && acteur!==proprietaire,403,'Le compte du propriétaire est protégé.')
  verifier(demande.confirmer===true)
  return liste.filter(m=>m.sub!==acteur)
}

