const champs=new URLSearchParams(location.hash.slice(1))
history.replaceState(null,'','/retour-google')
function aide(){
 document.body.textContent='Connexion non transmise. Ouvre MesRecettes directement dans Firefox ou Chrome, puis reconnecte-toi depuis ce navigateur. '
 const lien=document.createElement('a')
 lien.href='/cuisine/'
 lien.textContent='Revenir à MesRecettes'
 document.body.append(lien)
}
const state=champs.get('state')
if(state){
 const donnees={}
 for(const cle of ['state','id_token','access_token','expires_in','scope'])donnees[cle]=champs.get(cle)
 if(window.opener&&!window.opener.closed){
  window.opener.postMessage(donnees,location.origin)
  window.close()
 }else if(/^[a-f0-9-]{36}$/i.test(state)){
  try{
   const canal=new BroadcastChannel('mr-retour-'+state)
   const limite=setTimeout(()=>{canal.close();aide()},12000)
   canal.onmessage=e=>{
    if(e.origin!==location.origin||e.data?.recu!==true)return
    clearTimeout(limite)
    canal.close()
    document.body.textContent='Connexion transmise. Reviens dans ton onglet MesRecettes.'
    window.close()
   }
   document.body.textContent='Retour Google en cours. Si nécessaire, reviens dans ton onglet MesRecettes.'
   canal.postMessage(donnees)
  }catch{aide()}
 }else aide()
}else aide()
