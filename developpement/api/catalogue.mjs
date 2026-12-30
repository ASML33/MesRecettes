// Seules des identités déjà vérifiées arrivent ici. Les rôles ne sont jamais lus dans une fiche.
export class Refus extends Error {
  constructor(status, message) { super(message); this.status = status }
}
export function verifier(condition, status = 400, message = 'Données invalides.') {
  if (!condition) throw new Refus(status, message)
}
export function rolePour(sub, droits) {
  if (!sub) return 'visiteur'
  if (sub === droits.proprietaire) return 'superadmin'
  return droits.admins.includes(sub) ? 'admin' : 'membre'
}
export function peutPublier(role) { return role === 'admin' || role === 'superadmin' }

export function vue(catalogue, role) {
  return catalogue.filter(f => peutPublier(role) || f.etat === 'publiee')
    .map(({id, titre, resume, etat, version}) => ({id, titre, resume, etat, version}))
}
export function champs(obj, noms) {
  verifier(obj && typeof obj === 'object' && !Array.isArray(obj) &&
    Object.keys(obj).length === noms.length && noms.every(n => Object.hasOwn(obj,n)))
}
function texte(s, max) {
  verifier(typeof s === 'string' && s.trim() && s.length <= max &&
    !/[\u0000-\u001f\u007f]/u.test(s))
  return s.trim()
}
// Transformation pure. Le stockage doit relire et valider la version sous verrou.
export function modifier(catalogue, role, demande) {
  verifier(peutPublier(role),403,'Accès réservé aux administrateurs.')
  const action = demande?.action
  const contenu = ['ajouter','modifier'].includes(action)
  const cles = action === 'ajouter' ? ['action'] : ['action','id','version']
  champs(demande, contenu ? [...cles,'titre','resume'] : cles)
  const details = contenu ? {titre:texte(demande.titre,100),resume:texte(demande.resume,400)} : {}
  if (action === 'ajouter') {
    return [...catalogue,{...details,id:crypto.randomUUID(),version:1,etat:'brouillon'}]
  }
  const fiche = catalogue.find(f=>f.id === demande.id)
  verifier(fiche,404,'Fiche introuvable.')
  verifier(demande.version === fiche.version,409,'Fiche modifiée entre-temps. Actualise le catalogue.')
  const transitions = {
    brouillon:{publier:'publiee',archiver:'archivee',modifier:'brouillon'},
    publiee:{retirer:'brouillon',archiver:'archivee',modifier:'publiee'},
    archivee:{restaurer:'brouillon'}
  }
  const etat = transitions[fiche.etat]?.[action]
  verifier(typeof action === 'string' && typeof etat === 'string',409,'Action impossible pour cette fiche.')
  return catalogue.map(f => f === fiche ? {...f,...details,etat,version:f.version+1} : f)
}

