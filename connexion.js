// Une seule fenêtre Google pour la recette et le carnet. Le jeton Drive reste sur cet appareil.
export function connecter(client_id,scope,hint){
  const state=crypto.randomUUID(),nonce=crypto.randomUUID()
  const url=new URL('https://accounts.google.com/o/oauth2/v2/auth')
  url.search=new URLSearchParams({client_id,redirect_uri:location.origin+'/retour-google.html',
    response_type:'id_token token',scope:'openid email '+scope,state,nonce,
    ...(hint?{login_hint:hint}:{prompt:'select_account'})})
  const popup=window.open(url.href,'_blank','popup,width=520,height=720')
  if(!popup)throw Error('Autorise les fenêtres Google puis réessaie.')
  return new Promise((ok,non)=>{
    let ferme=0
    const minuterie=setInterval(()=>{
      if(popup.closed&&++ferme>3)fin(null)
    },400)
    const limite=setTimeout(()=>fin(null),180000)
    function fin(resultat){
      clearInterval(minuterie)
      clearTimeout(limite)
      window.removeEventListener('message',reception)
      if(resultat)ok(resultat)
      else non(Error('Connexion interrompue. Réessaie avec Google.'))
    }
    function reception(e){
      if(e.origin!==location.origin||e.source!==popup||e.data?.state!==state)return
      const {id_token,access_token,expires_in,scope:accord}=e.data
      if(!id_token||!access_token||!accord?.split(' ').includes(scope)){fin(null);return}
      fin({id_token,access_token,expires_in})
    }
    window.addEventListener('message',reception)
  }).then(async r=>{
    const reponse=await fetch('https://mesrecettes-prod.laurent-068.workers.dev/api/connexion',{method:'POST',redirect:'error',cache:'no-store',
      signal:AbortSignal.timeout(20000),headers:{'Content-Type':'application/json',Authorization:'Bearer '+r.id_token},
      body:JSON.stringify({nonce})})
    if(!reponse.ok)throw Error('Connexion Google non validée. Vérifie le compte invité.')
    const {email,exp,at_hash}=await reponse.json()
    // Vérification OIDC du lien entre les deux justificatifs, signature RS256 vérifiée par le Worker.
    const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(r.access_token))
    const empreinte=btoa(String.fromCharCode(...new Uint8Array(hash,0,16))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
    if(!email||empreinte!==at_hash)throw Error('Identité Google incohérente. Recommence la connexion.')
    return {...r,email,expires_in:Math.min(Number(r.expires_in),exp-Date.now()/1000)}
  })
}
