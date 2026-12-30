// Comptes fictifs, sans accès à Google. Le sélecteur de profils est réservé à cet aperçu.
const identiteEssai=sub=>({sub,email:noms[sub].toLowerCase()+'@example.invalid'})
let registre=['proprio','contrib','client'].map((sub,i)=>({
  ...identiteEssai(sub),id:'dev-'+i,inscrit:'2026-12-'+(24+i)+'T10:00:00Z',
  surnom:noms[sub],version:1,admin:sub==='contrib',suspendu:false
}))
const titresRoles={superadmin:'Propriétaire',admin:'Administrateur',membre:'Membre',
  suspendu:'Suspendu',visiteur:'À inscrire'}
function mettreAJourProfils(){
  for(const opt of $('personne').options){
    if(!opt.value || opt.value===proprietaire)continue
    opt.textContent=noms[opt.value]+' · '+titresRoles[rolePour(opt.value,registre,proprietaire)]
  }
}
function gestionMembres(retour=''){
  if(role()!=='superadmin')return
  afficher('Gestion des utilisateurs')
  const liste=listePrivee(registre,personne(),proprietaire)
  const nb=liste.filter(m=>m.suspendu).length
  corps.append(element('p','Superadministration · Privé','surTitre'),
    element('p',liste.length+' inscription'+(liste.length>1?'s':'')+' · '+nb+' compte'+(nb>1?'s suspendus':' suspendu'),'aide'))
  if(retour){
    const avis=element('p',retour,'infoGestion')
    avis.setAttribute('role','status')
    corps.append(avis)
  }
  const recherche=element('input')
  recherche.type='search'
  recherche.placeholder='Rechercher un surnom ou une adresse'
  recherche.setAttribute('aria-label','Rechercher un utilisateur')
  const resultats=element('section','','membres')
  function filtrer(){
    const filtre=recherche.value.toLocaleLowerCase('fr').trim()
    resultats.replaceChildren()
    for(const fiche of liste){
      if(!(fiche.surnom+' '+fiche.email).toLocaleLowerCase('fr').includes(filtre))continue
      const carte=element('div','','membre')
      const ligne=element('div','','row')
      ligne.append(element('strong',fiche.surnom||'Sans surnom'),
        element('span',fiche.suspendu?'Suspendu':titresRoles[fiche.role],fiche.suspendu?'etat suspendu':'etat'))
      const date=new Date(fiche.inscrit).toLocaleDateString('fr-FR')
      carte.append(ligne,element('div',fiche.email,'courriel'),element('div','Inscription le '+date,'dateInscrit'))
      if(fiche.role!=='superadmin'){
        const actions=element('div','','actions row')
        const options=fiche.suspendu?['reactiver']:[fiche.role==='admin'?'retirer':'nommer','suspendre']
        for(const cle of [...options,'supprimer']){
          actions.append(bouton(libelles[cle],()=>confirmationGestion(fiche,cle),cle==='supprimer'?'danger':''))
        }
        carte.append(actions)
      }
      resultats.append(carte)
    }
    if(!resultats.childElementCount)resultats.append(element('p','Aucun résultat.'))
  }
  recherche.oninput=filtrer
  corps.append(recherche,resultats)
  filtrer()
  boite.scrollTop=0
}
const libelles={nommer:'Nommer administrateur',retirer:'Retirer les droits',suspendre:'Suspendre',reactiver:'Réactiver',supprimer:'Supprimer'}
const effets={
  nommer:'Ce compte pourra publier, modifier et supprimer toutes les recettes publiques. La liste des utilisateurs restera privée.',
  retirer:'Ce compte redeviendra membre et perdra son accès à l’administration.',
  suspendre:'Les fonctions réservées aux membres et les droits d’administration seront retirés. Les recettes publiques resteront lisibles.',
  reactiver:'Ce compte retrouvera le statut de membre. Tu pourras ensuite le nommer administrateur.',
  supprimer:'L’inscription et les droits seront effacés. Les données personnelles dans Drive et sur l’appareil seront conservées. Une nouvelle inscription sera possible.'
}
function confirmationGestion(fiche,action){
  if(role()!=='superadmin')return
  afficher(libelles[action]+' ?',libelles[action],()=>{
    const cible=registre.find(m=>m.id===fiche.id)?.sub
    registre=gerer(registre,personne(),proprietaire,{action,id:fiche.id,version:fiche.version})
    if(action==='supprimer'||action==='suspendre')preferences.delete(cible)
    mettreAJourProfils()
    gestionMembres(action==='supprimer'?'Inscription supprimée.':'Droits mis à jour.')
    return false
  })
  corps.append(element('p',fiche.surnom+' · '+fiche.email),element('p',effets[action],'aide'),
    bouton('Annuler',()=>gestionMembres()))
}
function monInscription(){
  const sub=personne()
  if(!sub||sub===proprietaire)return
  const compte=registre.find(m=>m.sub===sub)
  if(!compte){
    afficher('Mon inscription','Confirmer mon inscription',()=>{
      registre=inscription(registre,identiteEssai(sub),{surnom:surnom.value,confirmer:true})
      mettreAJourProfils()
      rendu('Inscription de test confirmée.')
    })
    corps.append(element('p','Compte de test · '+identiteEssai(sub).email),
      element('p','Le propriétaire pourra consulter ton adresse, ton surnom, la date d’inscription, ton rôle et le statut du compte. Tes notes, recettes privées et listes restent personnelles.','aide'))
    const surnom=champ('Surnom de test','input',noms[sub],32)
    return
  }
  afficher('Mon inscription')
  corps.append(element('p',compte.surnom+' · '+compte.email),element('p',titresRoles[role()],'aide'),
    bouton('Supprimer mon inscription',()=>{
      afficher('Supprimer mon inscription ?','Confirmer la suppression',()=>{
        registre=desinscrire(registre,sub,proprietaire,{confirmer:true})
        preferences.delete(sub)
        mettreAJourProfils()
        $('personne').value=''
        onglet='publiee'
        rendu('Inscription supprimée. Les fichiers personnels sont conservés.')
      })
      corps.append(element('p',effets.supprimer,'aide'),bouton('Annuler',monInscription))
    },'danger'))
}
$('organisation').onclick=()=>gestionMembres()
$('adhesion').onclick=monInscription

