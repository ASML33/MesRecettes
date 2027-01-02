import test from 'node:test'
import assert from 'node:assert/strict'
import {Miniflare,convertV4MiniflareOptions as v4} from 'miniflare'
import {build} from 'esbuild'
import {generateKeyPair,SignJWT,exportJWK} from 'jose'
import {preparerDrive,stockage,retour} from '../liaison/drive.mjs'
import {verifierClient} from '../liaison/installer.mjs'
const origine='https://mesrecettes-dev.simulation.workers.dev'
const client='9999999-essai.apps.googleusercontent.com'
const web={project_id:'mesrecettes-dev',client_id:client,client_secret:'fictif',redirect_uris:[retour],javascript_origins:['https://mesrecettes-dev.laurent-068.workers.dev']}
test('Installation réservée au client DEV avec une seule origine',()=>{
  assert.equal(verifierClient({web}),web)
  for(const param of [{project_id:'autre-projet'},{project_id:'mesrecettes-519220'},{client_id:'510847639731-essai.apps.googleusercontent.com'},
    {javascript_origins:[origine]},{javascript_origins:['https://mesrecettes.rondolat.com']},{redirect_uris:['http://localhost']}]){
    assert.throws(()=>verifierClient({web:{...web,...param}}))
  }
})
function fauxDrive(){
  const data=new Map(),liste=new Map()
  const send=async(url,params={})=>{
    const u=new URL(url)
    assert.equal(u.host,'www.googleapis.com')
    const method=params.method||'GET'
    if(method==='POST'){
      const json=params.body.split('\r\n').filter(l=>l.startsWith('{')).map(l=>JSON.parse(l))
      const id='id_fictif_'+liste.size
      const m={...json[0],trashed:false,ownedByMe:true,shared:false,id,version:'1',size:'132'}
      liste.set(id,m)
      if(json[1])data.set(id,json[1])
      return Response.json(m)
    }
    const q=u.searchParams.get('q')
    if(q)return Response.json({files:[...liste.values()].filter(m=>m.appProperties.mrDev1===q.match(/value='([^']+)'/)[1])})
    const id=u.pathname.split('/').pop()
    const m=liste.get(id)
    assert.ok(m)
    if(method==='PATCH'){
      data.set(id,JSON.parse(params.body))
      m.version=String(Number(m.version)+1)
    }
    return Response.json(u.searchParams.has('alt')?data.get(id):m)
  }
  return {liste,data,send}
}
test('Provisionnement réutilisable et refus des fichiers partagés, déplacés ou croisés',async()=>{
  const {send,liste,data}=fauxDrive()
  const ids=await preparerDrive('test',send)
  assert.deepEqual(await preparerDrive('test',send),ids)
  assert.equal(liste.size,12)
  const m=liste.get(ids.registre.id)
  const r=stockage('test',ids,'registre',send)
  for(const modification of [{shared:true},{ownedByMe:false},{trashed:true},{parents:['ailleurs']}]){
    const avant={...m}
    Object.assign(m,modification)
    await assert.rejects(r.lire(),{status:503})
    Object.assign(m,avant)
  }
  data.get(m.id).cle='catalogue'
  await assert.rejects(r.transaction(()=>[]),{status:503})
})
test('Moteur Cloudflare local, jetons signés de test, deux comptes et modifications concurrentes',async t=>{
  const {send,liste,data}=fauxDrive()
  const ids=await preparerDrive('test',send)
  const {privateKey,publicKey}=await generateKeyPair('RS256')
  const jwk={...await exportJWK(publicKey),kid:'k',alg:'RS256'}
  const token=async (sub,claims={})=>new SignJWT({sub,email:sub+'@example.invalid',email_verified:true,...claims})
    .setProtectedHeader({alg:'RS256',kid:'k'}).setAudience(client).setIssuer('https://accounts.google.com')
    .setIssuedAt().setExpirationTime('5m').sign(privateKey)
  const {outputFiles}=await build({entryPoints:['liaison/cloudflare.mjs'],bundle:true,format:'esm',write:false,external:['cloudflare:workers']})
  const mf=new Miniflare(v4({script:outputFiles[0].text,host:'127.0.0.1',modules:true,compatibilityDate:'2026-03-01',
    durableObjects:{FILE_DEV:{className:'CoordinationDev',useSQLite:true}},
    ratelimits:{REQUETES:{namespace_id:'50102',simple:{limit:75,period:60}},LIMITE:{namespace_id:'50101',simple:{limit:5,period:60}}},
    bindings:{STAGE:'dev',OWNER_SUB:'chef',GOOGLE_CLIENT_ID:client,DEV_ORIGIN:origine,
      GOOGLE_SECRET:'fictif',DRIVE_REFRESH:'fictif',DRIVE_IDS:JSON.stringify(ids),TEST_EMAIL:'test@example.invalid',
      TURNSTILE_SECRET:'essai',TURNSTILE_SITE:'essai'},
    outboundService:async req=>{
      let value
      if(req.url==='https://www.googleapis.com/oauth2/v3/certs')value={keys:[jwk]}
      else if(req.url==='https://oauth2.googleapis.com/token')value={access_token:'essai',token_type:'Bearer'}
      else if(req.url==='https://challenges.cloudflare.com/turnstile/v0/siteverify')
        value={success:true,hostname:new URL(origine).hostname,action:'verification_dev'}
      else value=await(await send(req.url,{method:req.method,body:await req.text()})).json()
      return new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}})
    }
  }))
  t.after(()=>mf.dispose())
  const appel=async(j,route,body={})=>{
    const contenu=JSON.stringify(body)
    const r=await mf.dispatchFetch(origine+'/api/'+route,{method:'POST',headers:{Origin:origine,
      'Content-Type':'application/json','CF-Connecting-IP':j===b||j===preuveB?'192.0.2.4':'192.0.2.3',Authorization:'Bearer '+j},body:contenu})
    const resultat=await r.text()
    assert.ok(resultat.startsWith('{'),resultat.slice(0,200))
    return {code:r.status,...JSON.parse(resultat)}
  }
  const a=await token('chef'),b=await token('test')
  const nonce=crypto.randomUUID()
  const preuve=await token('chef',{nonce,at_hash:'simulation'})
  const preuveB=await token('test',{nonce,at_hash:'simulation'})
  const registre=()=>data.get(ids.registre.id).liste
  assert.equal((await appel(b,'compte')).role,'visiteur')
  assert.equal((await appel(b,'connexion',{nonce})).code,401)
  assert.equal((await appel(await token('test',{nonce}),'connexion',{nonce})).code,401)
  assert.equal(registre().length,0)
  assert.equal((await appel(preuve,'connexion',{nonce})).code,428)
  assert.equal(registre().length,0)
  assert.equal((await appel(preuve,'connexion',{nonce,surnom:'Cuisine A'})).email,'chef@example.invalid')
  assert.equal((await appel(a,'compte')).inscrit,true)
  assert.equal(registre().length,1)
  assert.equal((await appel(preuveB,'connexion',{nonce,surnom:'  cUiSiNe A '})).code,409)
  assert.equal(registre().length,1)
  const connexions=await Promise.all([appel(preuveB,'connexion',{nonce,surnom:'Cuisine B'}),appel(preuveB,'connexion',{nonce,surnom:'Cuisine B'})])
  assert.deepEqual(connexions.map(r=>r.code),[200,200])
  assert.equal(registre().length,2)
  const ficheB=registre().find(m=>m.sub==='test')
  assert.equal(ficheB.admin,false)
  assert.equal(ficheB.surnom,'Cuisine B')
  assert.ok(!ficheB.visible)
  const versionRegistre=liste.get(ids.registre.id).version
  await appel(preuveB,'connexion',{nonce,surnom:'Cuisine B'})
  assert.equal(liste.get(ids.registre.id).version,versionRegistre)
  assert.equal((await appel(preuve,'connexion',{nonce:crypto.randomUUID()})).code,401)
  assert.equal((await appel(preuve,'connexion',{})).code,400)
  assert.equal((await appel(await token('tiers',{nonce,at_hash:'simulation'}),'connexion',{nonce})).code,403)
  assert.equal((await mf.dispatchFetch(origine+'/retour-google')).headers.get('Cache-Control'),'no-store')
  assert.equal((await mf.dispatchFetch('https://mesrecettes.rondolat.com/configuration')).status,503)
  const config=await (await mf.dispatchFetch(origine+'/configuration')).json()
  assert.deepEqual(Object.keys(config).sort(),['client','turnstile'])
  const profil=await appel(a,'compte')
  assert.match(profil.profil,/^[a-f0-9]{64}$/)
  assert.equal(profil.email,'chef@example.invalid')
  const second=await appel(b,'compte')
  assert.notEqual(profil.profil,second.profil)
  assert.equal(second.dossier,undefined)
  assert.equal((await appel(a,'compte')).profil,profil.profil)
  assert.equal(profil.role,'superadmin',JSON.stringify(profil))
  assert.equal((await appel(await token('tiers'),'compte')).code,403)
  assert.equal((await appel(a,'verification',{preuve:'test'})).ok,true)
  assert.equal(second.role,'membre')
  assert.equal(second.inscrit,true)
  assert.equal(second.visible,false)
  assert.equal((await appel(a,'inscription',{action:'preferences',surnom:'Cuisine B',visible:false,version:1})).code,409)
  assert.equal((await appel(b,'inscription',{action:'preferences',surnom:'Démo',visible:false,version:1})).code,200)
  assert.equal((await appel(a,'lecteur',{surnom:'Absent'})).code,404)
  assert.equal((await appel(b,'desinscription',{confirmer:true})).code,200)
  assert.equal((await appel(b,'compte')).role,'visiteur')
  assert.equal((await appel(b,'lecteur',{surnom:'Démo'})).code,403)
  await appel(b,'inscription',{confirmer:true,surnom:'Atelier B'})
  assert.equal((await appel(a,'lecteur',{surnom:' atelier b '})).email,second.email)
  assert.equal((await appel(b,'lecteur',{surnom:'Démo'})).code,404)
  const publie={action:'publier',precedent:null,lecteurs:[second.email],versions:[{revision:1,valeur:'Tarte'}]}
  assert.equal((await appel(a,'partages',{...publie,notes:'privé'})).code,400)
  for(const chemins of [{1:['Entrée']},{0:['A','B','C']},{0:['']},{0:{note:'privé'}}])
    assert.equal((await appel(a,'partages',{...publie,chemins})).code,400)
  const partage=await appel(a,'partages',{...publie,chemins:{0:['Entrées','Froides']}})
  assert.equal(partage.code,200)
  assert.equal((await appel(a,'partages',publie)).code,409)
  assert.deepEqual((await appel(a,'partages',{action:'liste'})).versions,[])
  assert.equal((await appel(b,'partages',{action:'liste'})).versions.length,1)
  const lecture={action:'lire',revision:1,id:partage.id}
  const {fil,chemin}=(await appel(b,'partages',lecture)).recettes[0]
  assert.deepEqual(chemin,['Entrées','Froides'])
  const poster={action:'ecrire',fil,id:crypto.randomUUID(),requete:crypto.randomUUID(),texte:'Essai',version:0,etape:0}
  const fiche={titre:'Crème',description:'Crème légère',ingredients:'Lait',etapes:['Chauffer','Servir'],detailsEtapes:[{titre:'Chauffe',phase:'La veille',ingredients:['20 cl de lait']},{titre:'',phase:'',ingredients:[]}],chemin:['Dessert']}
  const partager=(j,d)=>appel(j,'diffusion',d)
  const publicLien=async code=>{
    const r=await mf.dispatchFetch(origine+'/api/lien',{method:'POST',headers:{Origin:origine,
      'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.3'},body:JSON.stringify({code})})
    return {status:r.status,...await r.json()}
  }
  const individuel=await partager(a,{action:'lien',fiches:[fiche]})
  assert.equal(individuel.code,200,JSON.stringify(individuel))
  const lien=individuel.items[0].code
  const prive=individuel.items[0].fil
  const lu=await publicLien(lien)
  assert.deepEqual(lu,{status:200,titre:fiche.titre,description:fiche.description,ingredients:'Lait',etapes:fiche.etapes,detailsEtapes:fiche.detailsEtapes,auteur:'Cuisine A'})
  assert.equal((await partager(b,{action:'fermer',code:lien})).code,404)
  const ecriture={...poster,fil:prive,etape:2}
  assert.equal((await appel(b,'discussion',ecriture)).code,403)
  assert.equal((await appel(b,'discussion',{...ecriture,code:lien})).code,200)
  assert.equal((await appel(b,'discussion',{...ecriture,code:lien,etape:3})).code,400)
  assert.equal((await appel(a,'discussion',{...ecriture,version:1})).code,403)
  const suppression={action:'supprimer',fil:prive,id:ecriture.id,version:1}
  assert.equal((await appel(a,'discussion',suppression)).code,200)
  assert.deepEqual((await appel(b,'discussion',{action:'lire',fil:prive,code:lien,depuis:1,vue:0})).notes,[])
  assert.equal((await partager(a,{action:'fermer',code:lien})).code,200)
  assert.equal((await publicLien(lien)).status,404)
  assert.equal((await appel(b,'discussion',{...ecriture,code:lien})).code,403)
  const infos={personnes:6,minutes:55,difficulte:'Moyenne'}
  const inviter=infos=>partager(a,{action:'inviter',dest:'Atelier B',fiches:[{...fiche,infos}]})
  assert.equal((await inviter({...infos,notes:'privé'})).code,400)
  const acces=await inviter(infos)
  assert.equal(acces.code,200)
  assert.ok(!JSON.stringify(acces).includes(second.email))
  const recue=(await partager(b,{action:'recues'})).groupes[0].recettes[0]
  assert.equal(recue.titre,'Crème')
  assert.equal(recue.description,fiche.description)
  assert.deepEqual(recue.infos,infos)
  await partager(a,{action:'priver',titre:fiche.titre})
  assert.deepEqual((await partager(b,{action:'recues'})).groupes,[])
  await partager(a,{action:'retirer',id:acces.acces[0].id})
  const lienB=(await partager(b,{action:'lien',fiches:[fiche]})).items[0].code
  const filB=()=>appel(b,'discussion',{action:'lire',fil,depuis:0,vue:0})
  assert.equal((await appel(b,'discussion',poster)).code,200)
  assert.equal((await filB()).notes[0].moi,true)
  assert.equal((await appel(a,'discussion',{...poster,version:1,texte:'Interdit'})).code,403)
  assert.equal((await appel(b,'partages',lecture)).valeur,'Tarte')
  await appel(b,'partages',{action:'effacer'})
  assert.equal((await appel(b,'partages',lecture)).valeur,'Tarte')
  assert.equal((await appel(a,'desinscription',{confirmer:true})).code,403)
  assert.equal((await appel(b,'desinscription',{confirmer:true})).code,200)
  assert.equal((await publicLien(lienB)).status,404)
  assert.ok(!registre().some(m=>m.surnom==='Atelier B'))
  assert.equal((await appel(b,'compte')).role,'visiteur')
  assert.equal((await appel(preuveB,'connexion',{nonce,surnom:'Cuisine B'})).code,200)
  assert.equal((await appel(b,'partages',lecture)).code,403)
  assert.equal((await appel(a,'partages',{action:'effacer'})).efface,true)
  assert.equal((await appel(b,'partages',lecture)).code,403)
  assert.equal((await filB()).code,403)
  assert.equal((await appel(b,'discussion',{...poster,version:1})).code,403)
  const cible=(await appel(a,'membres')).membres.find(m=>m.role==='membre')
  assert.equal((await appel(a,'gestion',{id:cible.id,version:cible.version,action:'nommer'})).code,200)
  assert.equal((await appel(preuveB,'connexion',{nonce,surnom:'Cuisine B'})).code,200)
  assert.equal((await appel(b,'compte')).role,'admin')
  assert.equal((await appel(b,'membres')).code,403)
  const r=await appel(b,'edition',{action:'ajouter',titre:'Test',resume:'Brouillon DEV'})
  assert.equal(r.code,200,JSON.stringify(r))
  const {id,version}=r.fiches[0]
  const ecrire=(j,titre)=>appel(j,'edition',{action:'modifier',id,version,titre,resume:'Test'})
  const resultats=await Promise.all([ecrire(a,'Premier'),ecrire(b,'Second')])
  assert.deepEqual(resultats.map(r=>r.code).sort(),[200,409])
  assert.equal(data.get(ids.catalogue.id).liste[0].version,2)
  assert.equal((await appel(a,'gestion',{id:cible.id,version:cible.version+1,action:'suspendre'})).code,200)
  assert.equal((await appel(preuveB,'connexion',{nonce,surnom:'Cuisine B'})).code,403)
  assert.equal((await appel(b,'compte')).role,'suspendu')
  liste.get(ids.registre.id).shared=true
  assert.equal((await appel(preuve,'connexion',{nonce})).code,503)
  assert.equal((await appel(a,'membres')).code,503)
})

