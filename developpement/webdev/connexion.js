// Une seule fenêtre Google pour la recette et le carnet. Le jeton Drive reste sur cet appareil.
export function connecter(client_id,scope,hint){
  const state=crypto.randomUUID(),nonce=crypto.randomUUID()
  const url=new URL('https://accounts.google.com/o/oauth2/v2/auth')
  url.search=new URLSearchParams({client_id,redirect_uri:location.origin+'/retour-google',
    response_type:'id_token token',scope:'openid email '+scope,state,nonce,
    ...(hint?{login_hint:hint}:{prompt:'select_account'})})
  const popup=window.open(url.href,'_blank','popup,width=520,height=720')
  if(!popup)throw Error('Autorise les fenêtres Google puis réessaie.')
  return new Promise((ok,non)=>{
    let ferme=0,canal
    // Le nom aléatoire est propre à cette tentative et à cette origine.
    try{
      canal=new BroadcastChannel('mr-retour-'+state)
      canal.onmessage=e=>{
        if(e.origin!==location.origin||e.data?.state!==state)return
        canal.postMessage({recu:true})
        accepter(e.data)
      }
    }catch{ /* Le retour direct reste disponible. */ }
    const minuterie=setInterval(()=>{
      if(document.hidden||!popup.closed){ferme=0;return}
      if(++ferme>12)fin(null)
    },400)
    const limite=setTimeout(()=>fin(null),180000)
    function fin(resultat,message){
      canal?.close()
      clearInterval(minuterie)
      clearTimeout(limite)
      window.removeEventListener('message',reception)
      if(resultat)ok(resultat)
      else non(Error(message||'Retour Google interrompu. Ouvre MesRecettes directement dans Firefox ou Chrome et réessaie.'))
    }
    function reception(e){
      if(e.origin!==location.origin||e.source!==popup||e.data?.state!==state)return
      accepter(e.data)
    }
    function accepter(d){
      const {id_token,access_token,expires_in,scope:accord}=d
      if(!id_token||!access_token){fin(null,'Connexion Google annulée ou incomplète. Réessaie avec le même compte.');return}
      if(!accord?.split(' ').includes(scope)){fin(null,'Accès Drive manquant. Coche la case des fichiers Google Drive lors de la connexion.');return}
      fin({id_token,access_token,expires_in})
    }
    window.addEventListener('message',reception)
  }).then(async r=>{
    const verifier=surnom=>fetch('/api/connexion',{method:'POST',redirect:'error',cache:'no-store',
      signal:AbortSignal.timeout(20000),headers:{'Content-Type':'application/json',Authorization:'Bearer '+r.id_token},
      body:JSON.stringify({nonce,surnom})})
    let reponse=await verifier()
    if(reponse.status===428){
      const d=document.getElementById('choisirNom')
      if(!d)throw Error('Ouvre le tableau de bord pour choisir ton surnom.')
      const f=d.querySelector('form'),etat=d.querySelector('[role=status]')
      f.reset()
      d.querySelector('[data-fermer]').onclick=()=>d.close()
      etat.textContent=''
      reponse=await new Promise((ok,non)=>{
        d.onclose=()=>{d.oncancel=null;non(Error('Inscription annulée.'))}
        d.oncancel=e=>{if(f.querySelector('button[type=submit]').disabled)e.preventDefault()}
        f.onsubmit=async e=>{
          e.preventDefault()
          const bouton=f.querySelector('button[type=submit]')
          bouton.disabled=d.querySelector('[data-fermer]').disabled=true
          try{
            const r=await verifier(f.elements.surnom.value.trim())
            if(!d.open)return
            if([400,409,428].includes(r.status)){etat.textContent=(await r.json()).erreur;return}
            ok(r)
            d.close()
          }catch{etat.textContent='Connexion interrompue. Réessaie.'}
          finally{bouton.disabled=d.querySelector('[data-fermer]').disabled=false}
        }
        d.showModal()
      })
    }
    if(!reponse.ok)throw Error('Connexion Google non validée. Vérifie le compte DEV.')
    const {email,exp,at_hash}=await reponse.json()
    // Vérification OIDC du lien entre les deux justificatifs, signature RS256 vérifiée par le Worker.
    const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(r.access_token))
    const empreinte=btoa(String.fromCharCode(...new Uint8Array(hash,0,16))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
    if(!email||empreinte!==at_hash)throw Error('Identité Google incohérente. Recommence la connexion.')
    return {...r,email,expires_in:Math.min(Number(r.expires_in),exp-Date.now()/1000)}
  })
}
