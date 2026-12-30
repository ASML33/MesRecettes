// Entrée Cloudflare DEV. Aucun compte de simulation, stockage local ou secret de secours.
import {espacePour} from './espace.mjs'
import {createRemoteJWKSet,jwtVerify} from 'jose'
import {Refus, verifier, champs, rolePour, vue, modifier, peutPublier} from './catalogue.mjs'

const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))
export async function identiteGoogle(token, audience, jwks=keys) {
  try {
    const {payload:p} = await jwtVerify(token,jwks,{
      audience, issuer:['https://accounts.google.com','accounts.google.com'],
      algorithms:['RS256'], requiredClaims:['sub','exp','iat']
    })
    verifier(typeof p.sub === 'string' && p.sub.length && p.sub.length <= 255)
    verifier(p.aud === audience && (!p.azp || p.azp === audience))
    return p.sub
  } catch { throw new Refus(401,'Connexion Google à renouveler.') }
}
export async function turnstile(token, secret, hostname, action, send=fetch) {
  verifier(typeof token === 'string' && token.length > 0 && token.length <= 2048)
  const res = await send('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
    method:'POST',body:new URLSearchParams({secret,response:token}),
    signal:AbortSignal.timeout(6000),redirect:'error'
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
      verifier(['/api/catalogue','/api/edition','/api/contact','/api/compte'].includes(route),404)
      const bearer=req.headers.get('authorization')
      if (bearer) verifier(/^Bearer [^\s]+$/.test(bearer),401)
      const sub=bearer ? await auth(bearer.slice(7),env.GOOGLE_CLIENT_ID) : null
      const admins=JSON.parse(env.ADMIN_SUBS || '[]')
      disponible(Array.isArray(admins) && admins.every(s=>typeof s==='string' && s.length))
      const role=rolePour(sub,{proprietaire:env.OWNER_SUB,admins})
      const body=await lire(req)
      if(route==='/api/compte') {champs(body,[]);return reponse({role,espace:espacePour(role)})}
      if(route==='/api/contact') {
        // Le texte et les notes restent dans le navigateur, même pour la validation.
        champs(body,['motif','preuve'])
        verifier(['site','recette'].includes(body.motif))
        if(body.motif==='recette') verifier(sub,401,'Connecte-toi pour poser une question.')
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

