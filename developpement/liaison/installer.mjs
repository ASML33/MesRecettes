import {createServer} from 'node:http'
import {createHash,randomBytes} from 'node:crypto'
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {autorisation,retour,origineDev,clientDev,preparerDrive,oauth} from './drive.mjs'
import {identiteGoogle} from '../api/worker.mjs'
import {Refus} from '../api/catalogue.mjs'
const dossier=fileURLToPath(new URL('../',import.meta.url))
const origineAttendue='https://mesrecettes-dev.laurent-068.workers.dev'
const cli=join(dossier,'node_modules','wrangler','bin','wrangler.js')
function exiger(ok,texte){if(!ok)throw new Refus(400,texte)}
export function verifierClient(fichier){
  const c=fichier.web
  exiger(c && clientDev(c.client_id) && c.project_id==='mesrecettes-dev'
    && c.client_secret,'Choisis le JSON du client Web du projet mesrecettes-dev. Tout autre projet est refusé.')
  exiger(c.redirect_uris?.includes(retour)&&c.redirect_uris.every(u=>[retour,origineAttendue+'/retour-google'].includes(u)),
    'Vérifie les adresses de retour DEV.')
  exiger(origineDev(origineAttendue)&&c.javascript_origins?.includes(origineAttendue)&&
    c.javascript_origins.every(u=>[origineAttendue,'http://localhost','http://localhost:43822'].includes(u)),
    'Vérifie les origines DEV.')
  return c
}
function wrangler(args){
  return new Promise((ok,non)=>{
    const enfant=spawn(process.execPath,[cli,...args],{cwd:dossier,stdio:'inherit',
      env:{...process.env,WRANGLER_SEND_METRICS:'false',WRANGLER_HIDE_BANNER:'true'}})
    enfant.once('error',non)
    enfant.once('exit',code=>code===0?ok():non(new Refus(503,'Étape Cloudflare interrompue. Vérifie la commande précédente.')))
  })
}
function ouvrir(url){
  const win=process.platform==='win32'
  const outil=win?'rundll32.exe':process.platform==='darwin'?'open':'xdg-open'
  const p=spawn(outil,win?['url.dll,FileProtocolHandler',url]:[url],{stdio:'ignore',detached:true})
  p.on('error',()=>console.log('Ouvre le lien affiché sur ce PC.'))
  p.unref()
}
export async function accordGoogle(c){
  const alea=()=>randomBytes(32).toString('base64url')
  const state=alea(),nonce=alea(),verifier=alea()
  const challenge=createHash('sha256').update(verifier).digest('base64url')
  const auth=new URL('https://accounts.google.com/o/oauth2/v2/auth')
  auth.search=new URLSearchParams({client_id:c.client_id,redirect_uri:retour,response_type:'code',
    scope:'openid email '+autorisation,access_type:'offline',prompt:'select_account consent',
    state,nonce,code_challenge:challenge,code_challenge_method:'S256'})
  const code=await new Promise((ok,non)=>{
    const s=createServer((req,res)=>{
      res.setHeader('Cache-Control','no-store')
      res.setHeader('Referrer-Policy','no-referrer')
      res.setHeader('Content-Type','text/plain; charset=UTF-8')
      const cible=new URL(req.url,'http://127.0.0.1:43821')
      if(req.method!=='GET'||req.headers.host!=='127.0.0.1:43821'||cible.origin+cible.pathname!==retour||
        cible.searchParams.get('state')!==state){res.writeHead(400);res.end('Requête ignorée.');return}
      const valeur=cible.searchParams.get('code')
      res.end(valeur?'Autorisation reçue. Reviens dans la fenêtre MesRecettes DEV.':'Autorisation annulée.')
      clearTimeout(timer);s.close()
      if(valeur)ok(valeur)
      else non(new Refus(403,'Autorisation annulée.'))
    })
    const timer=setTimeout(()=>{s.close();non(new Refus(408,'Délai dépassé. Relance le programme.'))},300000)
    s.once('error',()=>{clearTimeout(timer);non(new Refus(503,'Port 43821 indisponible sur ce PC.'))})
    s.listen(43821,'127.0.0.1',()=>{
      console.log('Connecte-toi avec le compte propriétaire. Ce lien temporaire reste sur ton PC.\n'+auth.href)
      ouvrir(auth.href)
    })
  })
  const jetons=await oauth({client_id:c.client_id,client_secret:c.client_secret,code,redirect_uri:retour,
    code_verifier:verifier,grant_type:'authorization_code'})
  exiger(jetons.refresh_token && jetons.id_token && jetons.scope?.split(' ').includes(autorisation),
    'Il manque l’autorisation Drive ou le renouvellement Google.')
  const identite=await identiteGoogle(jetons.id_token,c.client_id,undefined,nonce)
  exiger(identite.email,'Compte Google sans adresse vérifiée.')
  return {identite,jetons}
}
async function installer(){
  process.chdir(dossier)
  console.log('MesRecettes DEV · Installation réservée au propriétaire')
  const cfg=JSON.parse(await readFile('wrangler.dev.jsonc','utf8'))
  exiger(cfg.name==='mesrecettes-dev' && cfg.vars.STAGE==='dev' && cfg.workers_dev && !cfg.routes && !cfg.route &&
    !cfg.env && cfg.assets.directory==='./webdev','Configuration hors DEV refusée.')
  const rl=createInterface({input:process.stdin,output:process.stdout})
  const question=async texte=>(await rl.question(texte+' ')).trim()
  try{
    const chemin=(await question('Glisse le fichier JSON du client Web DEV ici puis appuie sur Entrée.')).replace(/^["']|["']$/g,'')
    const c=verifierClient(JSON.parse(await readFile(chemin,'utf8')))
    const origin=c.javascript_origins.find(u=>origineDev(u))
    console.log('Projet Google : '+c.project_id+'\nWorker de test : '+origin)
    const test=(await question('Adresse Google du deuxième testeur (Entrée pour le propriétaire seul)')).toLowerCase()
    exiger(!test||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(test),'Adresse de test non valide.')
    const args=['--config','wrangler.dev.jsonc']
    await wrangler(['deploy','--dry-run',...args])
    await wrangler(['login'])
    await wrangler(['whoami'])
    exiger(await question('Si ce compte Cloudflare est le bon et que mesrecettes-dev est disponible ou déjà dédié à cet essai, tape DEV.')==='DEV','Arrêt avant connexion au Drive.')
    const {identite,jetons}=await accordGoogle(c)
    console.log('Propriétaire : '+identite.email+'\nDestination : '+origin)
    exiger(await question('Créer ou retrouver MesRecettes DEV dans ce Drive privé et installer le Worker ? Tape DEV.')==='DEV','Aucun fichier créé.')
    const ids=await preparerDrive(jetons.access_token)
    console.log('Dossier de test vérifié. Installation des secrets Cloudflare…')
    const temporaire=await mkdtemp(join(tmpdir(),'mesrecettes-dev-'))
    try{
      const fichier=join(temporaire,'dev.json')
      await writeFile(fichier,JSON.stringify({GOOGLE_CLIENT_ID:c.client_id,GOOGLE_SECRET:c.client_secret,
        DEV_ORIGIN:origin,OWNER_SUB:identite.sub,DRIVE_REFRESH:jetons.refresh_token,
        DRIVE_IDS:JSON.stringify(ids),TEST_EMAIL:test||'aucun'}),{mode:0o600,flag:'wx'})
      await wrangler(['deploy',...args,'--secrets-file',fichier])
    }finally{await rm(temporaire,{recursive:true,force:true})}
    console.log('Ouvre '+origin+' et clique sur le bouton Google pour vérifier le registre et le catalogue.')
    ouvrir(origin)
  }finally{rl.close()}
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  installer().catch(e=>{
    console.error(e instanceof Refus?e.message:'Installation interrompue. Vérifie le chemin du fichier JSON, Node et le réseau.')
    process.exitCode=1
  })
}

