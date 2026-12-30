// Alertes locales à la session de démonstration. Pas de courriel, push ni liste d’abonnés.
const preferences=new Map()
const dejaPubliees=new Set(catalogue.filter(f=>f.etat==='publiee').map(f=>f.id))
function signalerPublication(id){
  if(dejaPubliees.has(id))return
  dejaPubliees.add(id)
  for(const [sub,attente] of preferences)if(sub!==personne())attente.add(id)
}
function nonLues(){
  const attente=preferences.get(personne())
  return catalogue.filter(f=>f.etat==='publiee'&&attente?.has(f.id))
}
function rafraichirAlertes(){
  const nb=nonLues().length
  $('alertes').hidden=!actif()
  $('avis').hidden=!actif()||!nb
  $('avis').textContent=nb===1?'1 nouvelle recette à découvrir':nb+' nouvelles recettes à découvrir'
}
function ouvrirAlertes(){
  if(!actif())return
  afficher('Nouvelles recettes')
  const sub=personne()
  const check=caseChoix('Me prévenir dans MesRecettes',preferences.has(sub))
  const liste=element('div','','membres')
  corps.append(element('p','Lors de ta prochaine visite du catalogue, un bouton signalera les premières publications des autres auteurs. Cet essai reste actif jusqu’au rechargement du fichier. Aucun envoi extérieur.','aide'),liste)
  function actualiser(){
    rafraichirAlertes()
    liste.replaceChildren()
    if(!check.checked)return
    if(!nonLues().length)liste.append(element('p','Aucune nouvelle recette.'))
    for(const fiche of nonLues()){
      const carte=element('div','','membre')
      carte.append(element('strong',fiche.titre),element('p',fiche.resume,'aide'),bouton('Marquer comme lue',()=>{
        preferences.get(sub)?.delete(fiche.id)
        actualiser()
      }))
      liste.append(carte)
    }
  }
  check.onchange=()=>{
    if(check.checked)preferences.set(sub,new Set())
    else preferences.delete(sub)
    actualiser()
  }
  actualiser()
}
$('alertes').onclick=ouvrirAlertes
$('avis').onclick=ouvrirAlertes

