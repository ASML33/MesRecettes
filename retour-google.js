const champs=new URLSearchParams(location.hash.slice(1))
history.replaceState(null,'','/retour-google.html')
if(window.opener&&champs.get('state')){
  const donnees={}
  for(const cle of ['state','id_token','access_token','expires_in','scope'])donnees[cle]=champs.get(cle)
  window.opener.postMessage(donnees,location.origin)
  window.close()
}else document.body.textContent='Retourne à MesRecettes pour relancer la connexion.'
