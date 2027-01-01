import {readFile,readdir} from 'node:fs/promises'
import {spawn} from 'node:child_process'
import {homedir} from 'node:os'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {accordGoogle} from '../liaison/installer.mjs'
import {preparerDrive,stockage,oauth} from './service/drive.mjs'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const [owner,member,path]=process.argv.slice(2)
const verifier=(ok,msg)=>{if(!ok)throw new Error(msg)}
let etape='Recherche locale de la configuration Google'
try{
 const rep=join(homedir(),'Downloads')
 const fichiers=path?[resolve(path)]:(await readdir(rep)).filter(n=>/^client_secret_510847639731-.*\.json$/i.test(n)).map(n=>join(rep,n))
 const config=new Map()
 for(const f of fichiers){
  const c=JSON.parse(await readFile(f,'utf8')).installed
  if(c?.project_id==='mesrecettes-519220'&&c.client_id?.startsWith('510847639731-')&&c.client_secret)config.set(c.client_id,c)
 }
 verifier(config.size===1,'Configuration manquante ou ambiguë')
 const [c]=config.values()
 console.log('Configuration du registre de production trouvée.')
 if(!owner&&!member)process.exit(0)
 verifier([owner,member].every(e=>/^[^@\s]+@[^@\s]+$/.test(e))&&owner!==member,'Adresses non conformes')
 etape='Accord du compte propriétaire'
 const log=console.log
 console.log=()=>log('Autorisation Google en cours sur cet appareil.')
 const {identite,jetons}=await accordGoogle(c)
 console.log=log
 etape='Vérification du propriétaire'
 verifier(identite.email?.toLowerCase()===owner,'Compte différent')
 etape='Création du registre de production'
 const ids=await preparerDrive(jetons.access_token)
 etape='Relecture du registre après renouvellement'
 const nouveau=await oauth({client_id:c.client_id,client_secret:c.client_secret,grant_type:'refresh_token',refresh_token:jetons.refresh_token})
 await stockage(nouveau.access_token,ids,'registre').lire()
 etape='Enregistrement des secrets de production'
 const valeurs={REGISTRY_CLIENT:c.client_id,GOOGLE_SECRET:c.client_secret,DRIVE_REFRESH:jetons.refresh_token,OWNER_SUB:identite.sub,DRIVE_IDS:JSON.stringify(ids),MEMBER_EMAIL:member}
 const enfant=spawn(process.execPath,['node_modules/wrangler/bin/wrangler.js','secret','bulk','--config','production/wrangler.jsonc'],{stdio:['pipe','ignore','ignore']})
 const resultat=new Promise((ok,non)=>{enfant.on('exit',ok);enfant.on('error',non);enfant.stdin.on('error',non)})
 enfant.stdin.end(JSON.stringify(valeurs))
 verifier(await resultat===0,'Erreur Cloudflare')
 log('Registre relu et configuration de production enregistrée.')
}catch{console.error('Arrêt pendant cette étape — '+etape);process.exitCode=1}
