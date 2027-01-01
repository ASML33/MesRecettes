import assert from 'node:assert/strict'
import {Miniflare,convertV4MiniflareOptions as v4} from 'miniflare'
import {build} from 'esbuild'
import {generateKeyPair,SignJWT,exportJWK} from 'jose'
import fs from 'node:fs'
const cfg=JSON.parse(fs.readFileSync('production/wrangler.jsonc'))
assert.equal(cfg.assets.run_worker_first,true)
const site='https://mesrecettes.rondolat.com',api=cfg.vars.API_ORIGIN
const {privateKey,publicKey}=await generateKeyPair('RS256')
const jwk={...await exportJWK(publicKey),kid:'k',alg:'RS256'}
const token=sub=>new SignJWT({sub,email:sub+'@example.invalid',email_verified:true})
 .setProtectedHeader({alg:'RS256',kid:'k'}).setAudience(cfg.vars.GOOGLE_CLIENT_ID)
 .setIssuer('https://accounts.google.com').setIssuedAt().setExpirationTime('5m').sign(privateKey)
const {outputFiles}=await build({entryPoints:['production/service/cloudflare.mjs'],bundle:true,format:'esm',write:false,external:['cloudflare:workers']})
let demandes=0
const mf=new Miniflare(v4({script:outputFiles[0].text,host:'127.0.0.1',modules:true,compatibilityDate:'2026-03-01',
 durableObjects:{FILE_PROD:{className:'CoordinationProd',useSQLite:true}},
 ratelimits:{REQUETES:{namespace_id:'50202',simple:{limit:75,period:60}},LIMITE:{namespace_id:'50201',simple:{limit:5,period:60}}},
 bindings:{...cfg.vars,OWNER_SUB:'chef',GOOGLE_SECRET:'fictif',DRIVE_REFRESH:'fictif',DRIVE_IDS:'{}',MEMBER_EMAIL:'membre@example.invalid',REGISTRY_CLIENT:'test'},
 serviceBindings:{PRIVE:async req=>{assert.equal(req.url,api+'/fiche.bin');demandes++;return new Response('contenu privé')}},
 outboundService:async req=>{
  assert.equal(req.url,'https://www.googleapis.com/oauth2/v3/certs')
  return Response.json({keys:[jwk]})
 }
}))
try{
 const appel=async(sub,origin=site)=>mf.dispatchFetch(api+'/api/fiche',{method:'POST',headers:{Origin:origin,
 'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.3',...(sub?{Authorization:'Bearer '+await token(sub)}:{})},body:'{}'})
 assert.equal((await mf.dispatchFetch(api+'/fiche.bin')).status,404)
 assert.equal((await appel('')).status,401)
 assert.equal((await appel('membre')).status,204)
 assert.equal((await appel('autre')).status,403)
 assert.equal((await appel('chef','https://example.invalid')).status,403)
 assert.equal(demandes,0)
 const r=await appel('chef')
 assert.equal(r.status,200)
 assert.match(r.headers.get('cache-control'),/no-store/)
 assert.equal(await r.text(),'contenu privé')
 assert.equal(demandes,1)
 console.log('Accès privé vérifié avec identités simulées')
}finally{await mf.dispose()}
