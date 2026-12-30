
// Démonstration autonome. Aucune connexion réseau. Le catalogue et les droits restent en mémoire.
const $=id=>document.getElementById(id)
const droits={proprietaire:'proprio',admins:['contrib']}
const noms={proprio:'Laurent',contrib:'Camille',client:'Sacha','':'Visiteur'}
const etats={publiee:'En ligne',brouillon:'Brouillons',archivee:'Corbeille'}
let catalogue=[{id:'poire',version:1,titre:'Entremets champagne, poire et vanille',
 resume:'Poires pochées, financier aux amandes, mousse vanille et gelée de champagne.',etat:'publiee'}]
let onglet='publiee'
const personne=()=>$('personne').value
const role=()=>rolePour(personne(),droits)
function element(type,txt,classe) {
  const node=document.createElement(type)
  if (txt) node.textContent=txt
  if (classe) node.className=classe
  return node
}
function bouton(label,fn,classe) {
  const b=element('button',label,classe)
  b.type='button'
  b.onclick=fn
  return b
}
function menu(ouvert=false) {
  $('profil').setAttribute('aria-expanded',String(ouvert))
  $('menu').hidden=!ouvert
}
$('profil').onclick=()=>menu($('menu').hidden)
document.addEventListener('click',e=>{if(!e.target.closest('header'))menu()})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('menu').hidden){menu();$('profil').focus()}})
const boite=$('fenetre'), corps=$('corps')
$('fermer').onclick=()=>boite.close()
boite.onclose=()=>{corps.replaceChildren();$('edition').onsubmit=null}
function afficher(titre,boutonOk,action) {
  menu()
  $('titreDialogue').textContent=titre
  $('ok').textContent=boutonOk || ''
  $('ok').hidden=!boutonOk
  $('erreur').textContent=''
  corps.replaceChildren()
  $('edition').onsubmit=e=>{
    e.preventDefault()
    try {if(action && action()!==false) boite.close()}
    catch(erreur){$('erreur').textContent=erreur.message}
  }
  boite.showModal()
  boite.scrollTop=0
}
function champ(label,type,valeur,max) {
  const bloc=element('label',label)
  const entree=element(type)
  entree.value=valeur || ''
  entree.maxLength=max
  entree.required=true
  bloc.append(entree)
  corps.append(bloc)
  return entree
}
function changer(f,action,details={}) {
  const demande=f?{action,id:f.id,version:f.version,...details}:{action,...details}
  catalogue=modifier(catalogue,role(),demande)
  onglet=(f?catalogue.find(r=>r.id===f.id):catalogue.at(-1)).etat
  rendu({ajouter:'Brouillon ajouté.',modifier:'Fiche modifiée.',retirer:'Fiche retirée du catalogue.',
    publier:'Fiche publiée dans la simulation.',archiver:'Fiche placée dans la corbeille.',restaurer:'Fiche restaurée en brouillon.'}[action])
}
function editer(f) {
  afficher(f?'Modifier la fiche':'Ajouter une fiche',!f?'Enregistrer le brouillon':f.etat==='publiee'?'Mettre à jour la fiche publique':'Enregistrer',()=>{
    changer(f,f?'modifier':'ajouter',{titre:titre.value,resume:resume.value})
  })
  const titre=champ('Titre','input',f?.titre,100)
  const resume=champ('Présentation','textarea',f?.resume,400)
  corps.append(element('p','Essai sur la présentation uniquement. Les quantités et les étapes de la recette restent intactes.','aide'))
  titre.focus()
}
function verifierAction(f,action,label,explication) {
  afficher(label+' la fiche ?',label,()=>changer(f,action))
  corps.append(element('p',f.titre),element('p',explication,'aide'))
}
function carte(f,admin) {
  const article=element('article')
  article.append(f.id==='poire'?$('image').content.cloneNode(true):element('div','MR','vide'))
  const bloc=element('div','','fiche')
  bloc.append(element('small',({publiee:'Publiée',brouillon:'Brouillon',archivee:'Retirée'})[f.etat]+(admin?'  ·  Version '+f.version:'')),
    element('h3',f.titre),element('p',f.resume))
  const actions=element('div','','row actions')
  if(admin) {
    if(f.etat==='archivee') actions.append(bouton('Restaurer',()=>changer(f,'restaurer'),'plein'))
    else {
      actions.append(bouton('Modifier',()=>editer(f),'plein'))
      if(f.etat==='publiee') actions.append(bouton('Retirer',()=>verifierAction(f,'retirer','Retirer','La fiche redevient un brouillon.')))
      else actions.append(bouton('Publier',()=>verifierAction(f,'publier','Publier','Tous les profils de la simulation pourront lire cette fiche.')))
      actions.append(bouton('Supprimer',()=>verifierAction(f,'archiver','Supprimer','Tu pourras la restaurer depuis la corbeille.'),'danger'))
    }
  }
  if(f.etat==='publiee' && personne())actions.append(bouton('Poser une question',()=>contact(f)))
  if(!personne())actions.append(element('p','Connecte-toi pour poser une question.','aide'))
  bloc.append(actions)
  article.append(bloc)
  return article
}
function rendu(message='') {
  menu()
  const r=role(),admin=peutPublier(r)
  $('profil').textContent=noms[personne()]+'  ▾'
  $('espace').hidden=!personne()
  $('organisation').hidden=r!=='superadmin'
  $('titre').textContent=admin?'Gérer les recettes':'Recettes publiques'
  $('ajouter').hidden=!admin
  $('legende').textContent=({superadmin:'Propriétaire · Tu gères les recettes et les accès des administrateurs.',
    admin:'Administrateur · Tu peux publier, modifier et supprimer les recettes.',
    membre:'Tu peux consulter les recettes et joindre des notes à tes questions.',
    visiteur:'La lecture est ouverte à tous.'})[r]
  $('retour').textContent=message
  const visibles=vue(catalogue,r)
  $('onglets').replaceChildren()
  if(admin) for(const [cle,libelle] of Object.entries(etats)) {
    const b=bouton(libelle+' ('+visibles.filter(f=>f.etat===cle).length+')',()=>{onglet=cle;rendu()})
    b.setAttribute('aria-pressed',String(cle===onglet))
    $('onglets').append(b)
  }
  const fiches=visibles.filter(f=>f.etat===onglet)
  $('liste').replaceChildren(...fiches.map(f=>carte(f,admin)))
  if(!fiches.length)$('liste').append(element('p',({archivee:'La corbeille est vide.',brouillon:'Aucun brouillon.',publiee:'Aucune recette publique.'})[onglet]))
}
$('personne').onchange=()=>{onglet='publiee';rendu()}
$('ajouter').onclick=()=>editer()
$('organisation').onclick=()=>{
  if(role()!=='superadmin')return
  afficher('Droits des comptes','Enregistrer les accès',()=>{
    if(role()!=='superadmin')return
    droits.admins=choix.filter(([,box])=>box.checked).map(([id])=>id)
    for(const option of $('personne').options)if(['contrib','client'].includes(option.value)){
      option.textContent=noms[option.value]+' · '+(droits.admins.includes(option.value)?'Administrateur':'Membre')
    }
    rendu('Accès de simulation mis à jour.')
  })
  corps.append(element('p','Laurent · Superadministrateur et propriétaire'),element('p','Coche les comptes qui peuvent gérer toutes les recettes publiques.','aide'))
  const choix=['contrib','client'].map(id=>[id,caseChoix(noms[id]+' · Administrateur',droits.admins.includes(id))])
}
function caseChoix(texte,checked=false) {
  const label=element('label'), box=element('input')
  box.type='checkbox'
  box.checked=checked
  label.append(box,texte)
  corps.append(label)
  return box
}
function contact(f) {
  if(f&&!personne())return
  afficher(f?'Question sur la recette':'Contacter MesRecettes','Prévisualiser le courriel',()=>{
    verifier(message.value.trim(),400,'Écris ton message.')
    const sujet='[MesRecettes] '+motif.value+(f?' — '+f.titre:'')
    const lignes=[sujet,'',message.value.trim()]
    if(config?.checked)lignes.push('','Gâteau Ø 24 cm · Insert Ø 20 cm')
    for(const [box,note] of cases)if(box.checked)lignes.push('',note)
    resultat.textContent=lignes.join('\n')
    resultat.hidden=false
    resultat.scrollIntoView({block:'nearest'})
    return false
  })
  if(f)corps.append(element('p',f.titre))
  const motif=element('select')
  motif.setAttribute('aria-label','Objet')
  for(const sujet of f?['Question','Difficulté rencontrée','Suggestion','Remerciements']:['Problème technique','Suggestion','Demande d’aide','Autre'])
    motif.add(new Option(sujet,sujet))
  corps.append(motif)
  const message=champ('Ton message','textarea','',2000)
  const cases=[]
  let config
  if(f?.id==='poire') {
    corps.append(element('p','Joindre une note de démonstration'))
    for(const note of ['Étape 2 · Mes poires étaient très mûres.','Étape 21 · La gelée est restée souple.'])
      cases.push([caseChoix(note),note])
    config=caseChoix('Joindre les diamètres des cercles')
  }
  const resultat=element('pre')
  resultat.setAttribute('aria-live','polite')
  resultat.hidden=true
  corps.oninput=()=>{resultat.hidden=true;resultat.textContent=''}
  corps.append(element('p','Aperçu local uniquement. Aucun courriel ne sera envoyé.','aide'),resultat)
}
$('site').onclick=()=>contact()
rendu()

