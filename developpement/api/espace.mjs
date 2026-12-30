import {peutPublier,verifier} from './catalogue.mjs'

const dossiersPrives = ['Mes recettes', 'Recettes reçues', 'Favoris', 'Profil', 'Notes', 'MesCourses']
const dossiersCommuns = ['Contributions', 'Recettes publiques', 'Corbeille', 'Archives']

// Cette arborescence décrit l’affichage. Elle ne donne aucun droit dans Drive.
export function espacePour(role) {
  if (!['membre','admin','superadmin'].includes(role)) return null
  return {
    racine:'MesRecettes',
    personnel:[...dossiersPrives],
    ...(role==='superadmin'?{superadministration:{
      dossier:'Superadministration',enfants:['Utilisateurs','Statistiques','Paramètres de l’application']
    }}:{}),
    administration:peutPublier(role) ? {
      dossier:'Administration',
      acces:role==='superadmin'?'propriétaire':'contributeur',
      enfants:[...dossiersCommuns]
    } : null
  }
}

// La sauvegarde personnelle DEV ne contient ni rôles ni identifiants de connexion.
export function donneesLocales(valeur) {
  verifier(valeur?.format==='mesrecettes-dev/1' &&
    typeof valeur.surnom==='string' && valeur.surnom.trim() && valeur.surnom.length<=32 &&
    typeof valeur.note==='string' && valeur.note.length<=1500 &&
    Object.keys(valeur).length===3,400,'Fichier personnel de démonstration invalide.')
  return {format:'mesrecettes-dev/1',surnom:valeur.surnom.trim(),note:valeur.note}
}

export function fichiersPrives(valeur) {
  const {surnom,note}=donneesLocales(valeur)
  const racine='MesRecettes/'
  const contenu = new Map([[racine,null]])
  for (const nom of dossiersPrives) contenu.set(racine+nom+'/',null)
  contenu.set(racine+'Profil/profil.json',JSON.stringify({surnom},null,2))
  contenu.set(racine+'Notes/entremets.json',JSON.stringify({recette:'poire',etape:2,note},null,2))
  return contenu
}

export function importerDocuments(profil,notes) {
  verifier(profil && Object.keys(profil).length===1 &&
    notes?.recette==='poire' && notes.etape===2 && Object.keys(notes).length===3,
    400,'Sélectionne profil.json et entremets.json de la démonstration.')
  return donneesLocales({format:'mesrecettes-dev/1',surnom:profil.surnom,note:notes.note})
}

export async function exporterDossier(parent, valeur) {
  const fichiers=fichiersPrives(valeur)
  // Un export ne fusionne ni ne remplace un espace existant.
  verifier(parent.name.toLowerCase()!=='mesrecettes',409,'Choisis le dossier parent du nouveau dossier MesRecettes.')
  try {
    await parent.getDirectoryHandle('MesRecettes')
    verifier(false,409,'MesRecettes existe déjà. Choisis un autre emplacement pour préserver tes fichiers.')
  } catch(e) { if(e.name!=='NotFoundError')throw e }
  for(const [chemin,texte] of fichiers) {
    const morceaux=chemin.split('/')
    const fichier=morceaux.pop()
    let dossier=parent
    for(const nom of morceaux)dossier=await dossier.getDirectoryHandle(nom,{create:true})
    if(!fichier)continue
    const handle=await dossier.getFileHandle(fichier,{create:true})
    const flux=await handle.createWritable()
    try {await flux.write(texte);await flux.close()}
    catch(e){await flux.abort().catch(()=>{});throw e}
  }
}

