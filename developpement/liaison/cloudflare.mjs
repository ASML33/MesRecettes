import {DurableObject} from 'cloudflare:workers'
import {identiteGoogle,serveur,turnstile} from '../api/worker.mjs'
import {Refus} from '../api/catalogue.mjs'
import {inscrireCompte} from '../api/membres.mjs'
import {partages} from '../api/partages.mjs'
import {discussion} from '../api/discussions.mjs'
import {diffusion,chercher,consulter,depart} from '../api/diffusion.mjs'
import {clientDev,origineDev,stockage,oauth} from './drive.mjs'

const repondre=(data,status=200)=>Response.json(data,{status,headers:{
  'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}})
const refus=(status=403,erreur='Accès DEV refusé.')=>repondre({erreur},status)
function erreur(e){return e instanceof Refus?refus(e.status,e.message):refus(503,'Service DEV indisponible.')}
function config(env){
  return env.STAGE==='dev' && origineDev(env.DEV_ORIGIN) && clientDev(env.GOOGLE_CLIENT_ID) &&
    env.OWNER_SUB && env.GOOGLE_SECRET && env.DRIVE_REFRESH && env.DRIVE_IDS
}
// Coordination des écritures et relais DEV des seules recettes partagées.
export class CoordinationDev extends DurableObject {
  async fetch(req){
    const env=this.env
    if(!config(env) || new URL(req.url).origin!==env.DEV_ORIGIN)return refus()
    const jeton=req.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/)?.[1]
    const publicLien=new URL(req.url).pathname==='/api/lien'
    if(!jeton&&!publicLien)return refus(401,'Connecte-toi avec ton compte de test.')
    try{
      const chemin=new URL(req.url).pathname
      const connexion=chemin==='/api/connexion'?await req.json().catch(()=>null):null
      const nonce=connexion?.nonce
      if(chemin==='/api/connexion'&&(typeof nonce!=='string'||!/^[a-f0-9-]{36}$/.test(nonce)))return refus(400)
      const code=publicLien?(await req.json().catch(()=>null))?.code:null
      if(publicLien)await chercher(this.ctx.storage,code)
      const identite=publicLien?null:await identiteGoogle(jeton,env.GOOGLE_CLIENT_ID,undefined,nonce)
      if(!publicLien&&(!identite.email || (identite.sub!==env.OWNER_SUB &&
        identite.email.toLowerCase()!==env.TEST_EMAIL?.toLowerCase())))return refus(403,'Compte hors du groupe de test.')
      if(chemin==='/api/connexion'&&!identite.at_hash)return refus(401)
      if(chemin==='/api/verification'){
        if(!env.TURNSTILE_SECRET || !env.TURNSTILE_SITE)return refus(503,'Turnstile non configuré.')
        const {preuve}=await req.json()
        await turnstile(preuve,env.TURNSTILE_SECRET,new URL(req.url).hostname,'verification_dev')
        return repondre({ok:true})
      }
      return await this.ctx.blockConcurrencyWhile(async()=>{
        try{
          if(!this.token || Date.now()>this.limite){
            const x=await oauth({client_id:env.GOOGLE_CLIENT_ID,client_secret:env.GOOGLE_SECRET,
              grant_type:'refresh_token',refresh_token:env.DRIVE_REFRESH})
            this.token=x.access_token
            this.limite=Date.now()+Math.max(0,Number(x.expires_in||300)-90)*1000
          }
          const ids=JSON.parse(env.DRIVE_IDS)
          const deadline=AbortSignal.timeout(16500)
          const send=(url,options)=>fetch(url,{...options,signal:deadline})
          const outils={STAGE:'dev',OWNER_SUB:env.OWNER_SUB,DEV_ORIGIN:env.DEV_ORIGIN,
            GOOGLE_CLIENT_ID:env.GOOGLE_CLIENT_ID,REGISTRE:stockage(this.token,ids,'registre',send),
            CATALOGUE:stockage(this.token,ids,'catalogue',send)}
          if(publicLien)return repondre(await consulter(this.ctx.storage,code,await outils.REGISTRE.lire(),env.OWNER_SUB))
          if(chemin==='/api/diffusion'){
            const demande=await req.json().catch(()=>null)
            if(!demande?.action)return refus(400)
            return repondre(await diffusion(this.ctx.storage,identite,env.OWNER_SUB,await outils.REGISTRE.lire(),demande))
          }
          if(chemin==='/api/connexion'){
            // Une authentification Google explicite uniquement. Une simple lecture ne réinscrit personne.
            await outils.REGISTRE.transaction(liste=>inscrireCompte(liste,identite,connexion.surnom))
            const {email,at_hash,exp}=identite
            return repondre({email,at_hash,exp})
          }
          if(chemin==='/api/discussion'){
            const demande=await req.json().catch(()=>null)
            if(!demande?.action)return refus(400)
            return repondre(await discussion(this.ctx.storage,identite,env.OWNER_SUB,await outils.REGISTRE.lire(),demande))
          }
          if(chemin==='/api/partages'){
            const demande=await req.json().catch(()=>null)
            if(!demande?.action)return refus(400)
            const membres=demande.action==='effacer'?[]:await outils.REGISTRE.lire()
            return repondre(await partages(this.ctx.storage,identite,env.OWNER_SUB,membres,demande))
          }
          // L’identité provient du jeton déjà vérifié pour cette requête.
          const membreSortant=chemin==='/api/desinscription'?
            (await outils.REGISTRE.lire()).find(m=>m.sub===identite.sub)?.id:undefined
          const resultat=await serveur(async()=>identite)(req,outils)
          if(chemin==='/api/desinscription' && resultat.ok){
            const stock=this.ctx.storage
            await depart(stock,identite,membreSortant)
            await stock.delete('carnet:'+identite.sub)
            for(const [cle,c] of await stock.list({prefix:'carnet:'})){
              const lecteurs=c.lecteurs.filter(x=>x.toLowerCase()!==identite.email.toLowerCase())
              if(lecteurs.length!==c.lecteurs.length){
                if(lecteurs.length)await stock.put(cle,{...c,lecteurs})
                else await stock.delete(cle)
              }
            }
          }
          if(resultat.status===503)this.token=null
          if(chemin==='/api/compte' && resultat.ok){
            // Clé stable propre au tableau, indépendante des changements d’adresse.
            const empreinte=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(env.DEV_ORIGIN+'|'+identite.sub))
            const profil=Array.from(new Uint8Array(empreinte),x=>x.toString(16).padStart(2,'0')).join('')
            return repondre({...await resultat.json(),profil,email:identite.email,
              ...(identite.sub===env.OWNER_SUB?{dossier:ids.root}:{})})
          }
          return resultat
        }catch(e){this.token=null;return erreur(e)}
      })
    }catch(e){return erreur(e)}
  }
}
export default {
  async fetch(req,env){
    const u=new URL(req.url)
    if(env.STAGE!=='dev' || !origineDev(u.origin) || u.origin!==env.DEV_ORIGIN || !config(env))
      return refus(503,'MesRecettes DEV en attente de configuration.')
    if(u.pathname==='/retour-google'&&req.method==='GET'){
      return new Response('<!doctype html><html lang="fr"><meta charset="utf-8"><title>MesRecettes DEV</title><body>Connexion en cours…<script src="/retour-google.js"></script></body></html>',{headers:{
        'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer',
        'Content-Security-Policy':"default-src 'none'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'",
        'X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex'}})
    }
    if(u.pathname==='/configuration' && req.method==='GET'){
      return repondre({client:env.GOOGLE_CLIENT_ID,turnstile:env.TURNSTILE_SECRET?env.TURNSTILE_SITE||null:null})
    }
    if(!u.pathname.startsWith('/api/'))return env.ASSETS.fetch(req)
    if(req.method!=='POST' || req.headers.get('origin')!==u.origin || u.search ||
      req.headers.get('content-type')?.split(';')[0]!=='application/json')return refus()
    if(u.pathname!=='/api/lien'&&!/^Bearer [^\s]{1,6000}$/.test(req.headers.get('authorization')||''))return refus(401)
    const n=req.headers.get('content-length')
    if(!n || Number(n)>(['/api/partages','/api/diffusion'].includes(u.pathname)?100000:8192))return refus(413,'Requête trop longue.')
    if(u.pathname==='/api/contact')return refus(404,'Messagerie désactivée en DEV.')
    const ip=req.headers.get('CF-Connecting-IP')
    const limite=['/api/verification','/api/lecteur'].includes(u.pathname)?env.LIMITE:env.REQUETES
    if(!ip || !(await limite.limit({key:ip})).success)return refus(429,'Réessaie dans une minute.')
    try{
      const file=env.FILE_DEV.get(env.FILE_DEV.idFromName('mesrecettes-dev-v1'))
      return await file.fetch(req)
    }catch{return refus(503,'File DEV indisponible. Actualise avant une nouvelle écriture.')}
  }
}

