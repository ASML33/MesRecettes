// Entrée Cloudflare DEV. Aucun compte de simulation, stockage local ou secret de secours.
import {gerer,inscription,desinscrire,rolePour,listePrivee,preferences} from './membres.mjs'
import {espacePour} from './espace.mjs'
import {createRemoteJWKSet,jwtVerify} from 'jose'
import {Refus, verifier, champs, vue, modifier, peutPublier} from './catalogue.mjs'

const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))
export async function identiteGoogle(token, audience, jwks=keys, nonce) {
  try {
    const {payload:p} = await jwtVerify(token,jwks,{
      audience, issuer:['https://accounts.google.com','accounts.google.com'],
      algorithms:['RS256'], requiredClaims:['sub','exp','iat']
    })
    verifier(typeof p.sub === 'string' && p.sub.length && p.sub.length <= 255)
    if(nonce)verifier(p.nonce===nonce)
    verifier(p.aud === audience && (!p.azp || p.azp === audience))
    return {sub:p.sub,email:p.email_verified===true?p.email:null,
      ...(nonce?{exp:p.exp,at_hash:p.at_hash}:{})}
  } catch { throw new Refus(401,'Connexion Google à renouveler.') }
}
export async function turnstile(token, secret, hostname, action, send=fetch) {
  verifier(typeof token === 'string' && token.length > 0 && token.length <= 2048)
  const res = await send('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
    method:'POST',body:new URLSearchParams({secret,response:token}),
    signal:AbortSignal.timeout(6000),redirect:'manual'
  })
  verifier(res.ok,503,'Vérification indisponible.')
  const data = await res.json()
  verifier(data.success === true && data.hostname === hostname && data.action === action,
    403,'Vérification refusée. Réessaie.')
}
async function lire(req) {
  verifier(req.headers.get('content-type')?.split(';')[0] === 'application/json',415)
  const reader=req.body?.getReader()
  verifier(reader)
  const decoder=new TextDecoder()
  let raw='', taille=0
  for (;;) {
    const {done,value}=await reader.read()
    if (done) break
    taille+=value.length
    if(taille>8192) { await reader.cancel(); throw new Refus(413,'Requête trop longue.') }
    raw+=decoder.decode(value,{stream:true})
  }
  try {return JSON.parse(raw+decoder.decode())} catch {throw new Refus(400,'JSON invalide.')}
}
function disponible(condition) {verifier(condition,503,'Service de développement non configuré.')}
function reponse(body,status=200) {
  return Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
}
// Uniquement même origine, hébergement de test dédié. Le stockage réel reste à raccorder.
export function serveur(auth=identiteGoogle, controle=turnstile) {
  return async (req,env) => {
    try {
      const url=new URL(req.url)
      disponible(env.STAGE==='dev' && env.DEV_ORIGIN && env.GOOGLE_CLIENT_ID && env.OWNER_SUB)
      verifier(url.protocol==='https:' && url.origin===env.DEV_ORIGIN &&
        !['mesrecettes.rondolat.com','asml33.github.io'].includes(url.hostname),403)
      verifier(req.method==='POST',405)
      verifier(req.headers.get('origin')===url.origin,403)
      const route=url.pathname
      verifier(['/api/catalogue','/api/edition','/api/contact','/api/compte','/api/inscription',
        '/api/desinscription','/api/membres','/api/gestion','/api/lecteur'].includes(route),404)
      const bearer=req.headers.get('authorization')
      if (bearer) verifier(/^Bearer [^\s]+$/.test(bearer),401)
      const identite=bearer ? await auth(bearer.slice(7),env.GOOGLE_CLIENT_ID) : null
      const sub=identite?.sub
      const owner=env.OWNER_SUB
      const body=await lire(req)
      const prive=route==='/api/membres'||route==='/api/gestion'
      if(prive)verifier(sub===owner,403,'Réservé au propriétaire.')
      if(prive||route==='/api/inscription'||route==='/api/desinscription'){
        verifier(sub,401,'Connexion Google requise.')
        disponible(env.REGISTRE?.lire && env.REGISTRE?.transaction)
        if(route==='/api/membres'){
          champs(body,[])
          return reponse({membres:listePrivee(await env.REGISTRE.lire(),sub,owner)})
        }
        if(route==='/api/gestion'){
          const liste=await env.REGISTRE.transaction(t=>gerer(t,sub,owner,body))
          return reponse({membres:listePrivee(liste,sub,owner)})
        }
        if(route==='/api/desinscription'){
          await env.REGISTRE.transaction(t=>desinscrire(t,sub,owner,body))
          return reponse({inscrit:false})
        }
        if(body?.action==='preferences'){
          const liste=await env.REGISTRE.transaction(t=>preferences(t,sub,body))
          return reponse({version:liste.find(m=>m.sub===sub).version})
        }
        const liste=await env.REGISTRE.transaction(t=>inscription(t,identite,body))
        return reponse({inscrit:true,role:rolePour(sub,liste,owner)})
      }
      // Le catalogue public et l’assistance restent disponibles sans registre.
      let liste=[]
      if(sub && !(route==='/api/contact' && body?.motif==='site')){
        disponible(env.REGISTRE?.lire)
        liste=await env.REGISTRE.lire()
      }
      const role=rolePour(sub,liste,owner)
      if(route==='/api/lecteur'){
        champs(body,['surnom'])
        verifier(role==='membre'||peutPublier(role),403,'Compte actif requis.')
        verifier(typeof body.surnom==='string'&&body.surnom.trim().length>0&&body.surnom.length<=32)
        const cle=s=>s.trim().normalize('NFC').toLowerCase()
        const candidats=liste.filter(m=>!m.suspendu&&cle(m.surnom)===cle(body.surnom))
        // Pas d’annuaire. Seul le propriétaire connaît déjà le registre complet.
        verifier(candidats.length===1&&candidats[0].sub!==sub&&
          (role==='superadmin'||candidats[0].visible===true),404,'Utilise l’adresse Google de cette personne.')
        return reponse({email:candidats[0].email})
      }
      if(route==='/api/compte') {
        champs(body,[])
        const fiche=liste.find(m=>m.sub===sub)
        return reponse({role,inscrit:!!fiche,espace:espacePour(role),
          ...(fiche?{surnom:fiche.surnom,visible:!!fiche.visible,version:fiche.version}:{})})
      }
      if(route==='/api/contact') {
        // Le texte et les notes restent dans le navigateur, même pour la validation.
        champs(body,['motif','preuve'])
        verifier(['site','recette'].includes(body.motif))
        if(body.motif==='recette') verifier(role==='membre'||peutPublier(role),sub?403:401,'Compte actif requis.')
        disponible(env.LIMITE && env.TURNSTILE_SECRET && /^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(env.CONTACT_ALIAS))
        const ip=req.headers.get('CF-Connecting-IP')
        disponible(sub || ip)
        const limite=await env.LIMITE.limit({key:sub?'compte:'+sub:'ip:'+ip})
        verifier(limite.success===true,429,'Trop de demandes. Réessaie dans une minute.')
        await controle(body.preuve,env.TURNSTILE_SECRET,url.hostname,'contact_'+body.motif)
        return reponse({adresse:env.CONTACT_ALIAS})
      }
      if(route==='/api/edition') {
        verifier(peutPublier(role),403,'Accès réservé aux administrateurs.')
        disponible(env.CATALOGUE?.transaction)
        const apres=await env.CATALOGUE.transaction(liste=>modifier(liste,role,body))
        return reponse({fiches:vue(apres,role)})
      }
      champs(body,[])
      disponible(env.CATALOGUE?.lire)
      return reponse({fiches:vue(await env.CATALOGUE.lire(),role)})
    } catch (e) {
      return e instanceof Refus ? reponse({erreur:e.message},e.status)
        : reponse({erreur:'Service temporairement indisponible.'},503)
    }
  }
}
export default {fetch:serveur()}

