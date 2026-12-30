
// Démo autonome. Les clés locales de test ne croisent pas celles de la recette en production.
function monEspace() {
  const plan=espacePour(role())
  if(!plan)return
  const compte=personne()
  const cle='mr:essai:espace:1:'+compte
  const initial={format:'mesrecettes-dev/1',surnom:noms[compte],note:'Mes poires étaient très mûres.'}
  let exemple=initial,mode='drive'
  let avertissement=''
  try{
    const saved=localStorage.getItem(cle)
    if(saved){exemple=donneesLocales(JSON.parse(saved));mode='local'}
  }catch{avertissement='Lecture locale indisponible. Tu peux toujours exporter le dossier.'}
  afficher('Mon espace')
  corps.oninput=null
  const onglets=element('div','','modes')
  const drive=bouton('Google Drive',()=>choisir('drive'))
  const local=bouton('Sur cet appareil',()=>choisir('local'))
  onglets.append(drive,local)
  const description=element('p','','aide')
  const arbre=element('section','','arbre')
  arbre.append(element('strong',plan.racine))
  const prives=element('ul')
  for(const dossier of plan.personnel)prives.append(element('li',dossier))
  arbre.append(prives)
  const commun=element('section','','commun')
  if(plan.administration){
    commun.append(element('strong','Administration · '+plan.administration.acces))
    const partages=element('ul')
    for(const item of plan.administration.enfants)partages.append(element('li',item))
    commun.append(partages)
  }
  const prive=element('section','','commun prive')
  if(plan.superadministration){
    prive.append(element('strong','Superadministration · privé'))
    const sections=element('ul')
    for(const nom of plan.superadministration.enfants)sections.append(element('li',nom))
    prive.append(sections,bouton('Gestion des utilisateurs',gestionMembres))
  }
  arbre.append(commun,prive)
  corps.append(onglets,description,arbre)
  const essai=element('div','','essai')
  essai.append(element('p','Essai avec des données fictives','essaiTitre'))
  const surnom=champ('Surnom de test','input',exemple.surnom,32)
  const note=champ('Note de test · Étape 2','textarea',exemple.note,1500)
  essai.append(surnom.parentElement,note.parentElement)
  const statut=element('p','','infoLocal')
  statut.setAttribute('role','status')
  statut.textContent=avertissement
  function donnees(){return donneesLocales({format:initial.format,surnom:surnom.value,note:note.value})}
  function retour(texte,erreur=false){
    statut.textContent=texte
    statut.classList.toggle('danger',erreur)
    statut.scrollIntoView({block:'nearest'})
  }
  const action=(titre,fn,classe)=>bouton(titre,async()=>{
    try{await fn()}
    catch(e){
      if(e.name==='AbortError')retour('Sélection annulée.')
      else retour(e instanceof Refus?e.message:'Opération impossible. Vérifie le fichier, les autorisations et l’espace disponible.',true)
    }
  },classe)
  const enregistrer=action('Enregistrer dans ce navigateur',()=>{
    localStorage.setItem(cle,JSON.stringify(donnees()))
    retour('Surnom et note enregistrés pour '+noms[compte]+' dans ce navigateur.')
  },'plein')
  const telecharger=action('Télécharger le dossier ZIP',()=>{
    const contenu={}
    for(const [nom,texte] of fichiersPrives(donnees())) contenu[nom]=fflate.strToU8(texte??'')
    const url=URL.createObjectURL(new Blob([fflate.zipSync(contenu,{level:0})],{type:'application/zip'}))
    const a=element('a')
    a.href=url
    a.download='MesRecettes-DEV.zip'
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
    retour('Téléchargement demandé. Décompresse le ZIP pour obtenir le dossier MesRecettes.')
  })
  essai.append(enregistrer,telecharger)
  if(typeof window.showDirectoryPicker==='function' && window.isSecureContext){
    essai.append(action('Créer un dossier sur l’appareil',async()=>{
      const snapshot=donnees()
      const parent=await window.showDirectoryPicker({mode:'readwrite'})
      await exporterDossier(parent,snapshot)
      retour('Dossier MesRecettes créé avec les données de test.')
    }))
  }
  const restaurer=element('details')
  restaurer.append(element('summary','Relire une sauvegarde décompressée'))
  const choisirFichier=libelle=>{
    const label=element('label',libelle), champ=element('input')
    champ.type='file'
    champ.accept='.json,application/json'
    label.append(champ)
    restaurer.append(label)
    return champ
  }
  const profil=choisirFichier('Profil / profil.json'),notes=choisirFichier('Notes / entremets.json')
  restaurer.append(action('Prévisualiser les données',async()=>{
    const lire=async champ=>{
      const fichier=champ.files[0]
      verifier(fichier && fichier.size<=16384,400,'Choisis les deux fichiers JSON de la démonstration.')
      return JSON.parse(await fichier.text())
    }
    const charge=importerDocuments(await lire(profil),await lire(notes))
    surnom.value=charge.surnom
    note.value=charge.note
    retour('Données chargées dans le formulaire. Enregistre-les pour les conserver dans ce navigateur.')
  }))
  essai.append(restaurer,statut,element('p','Le stockage du navigateur peut être effacé. Le dossier exporté est une copie sans synchronisation. Les droits et les fichiers d’administration restent exclus.','aide'))
  corps.append(essai)
  function choisir(m){
    drive.setAttribute('aria-pressed',String(m==='drive'))
    local.setAttribute('aria-pressed',String(m==='local'))
    prive.hidden=!plan.superadministration||m==='local'
    commun.hidden=!plan.administration||m==='local'
    essai.hidden=m!=='local'
    surnom.disabled=note.disabled=essai.hidden
    description.textContent=m==='drive'
      ? (plan.administration
        ? 'Aperçu Drive. Les dossiers personnels restent privés. Seul le dossier Administration est commun aux administrateurs.'
        : 'Aperçu Drive. Tes dossiers sont privés. Aucun dossier réel n’est modifié.')
      :'Copie personnelle sans Google Drive. Tu peux enregistrer le test dans ton navigateur ou exporter le dossier.'
  }
  choisir(mode)
}
$('espace').onclick=monEspace

