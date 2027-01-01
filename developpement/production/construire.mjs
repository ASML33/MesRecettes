import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const cible=resolve(process.argv[2]||'production/sortie')
const site='https://mesrecettes.rondolat.com'
const api='https://mesrecettes-prod.laurent-068.workers.dev'
const lire=p=>fs.readFileSync(p,'utf8').replaceAll('\r\n','\n')
const client=JSON.parse(lire('../google.json')).clientId
if(!client.startsWith('510847639731-'))throw Error('Client non conforme')
const ecrire=(p,s)=>fs.writeFileSync(p,s)
const web=(p,s)=>ecrire(resolve(cible,p),s)
fs.mkdirSync(cible,{recursive:true})
fs.mkdirSync('production/service',{recursive:true})
execFileSync(process.execPath,['apercu/cuisine.mjs'])
const remplacer=(texte,a,b)=>{if(texte.split(a).length!==2)throw Error('Ancre absente ou ambiguë '+a);return texte.replace(a,()=>b)}
let script=lire('webdev/cuisine/recette.js')
.replace(/^ if\(document.querySelector\('script\[data-cuisine-dev\]'.*$/m,'')
.replace(/^const cuisineDev=.*$/m,"const cuisineDev=location.origin==='"+site+"'")
.replace(/^const essaiOnglet=.*$/m,'const essaiOnglet=false')
.replace(/^const homeTag=.*$/m,"const homeTag='home'")
.replace("fetch('/configuration'","fetch('/google.json'")
.replace("clientId:(await res.json()).client,connecter:","...await res.json(),connecter:")
.replaceAll('cuisineDev','carnetActif')
if(script.includes('cuisine-test-v1')||script.includes('/configuration'))throw Error('Configuration incorrecte')
let html=lire('webdev/cuisine/index.html').replace('DEV · Entremets','Entremets')
.replace('MesRecettes · Cuisine DEV','MesRecettes').replace('inscris-toi au test','confirme ton inscription')
.replace('Mon inscription DEV','Mon inscription').replace('Supprimer mon inscription de test','Supprimer mon inscription')
.replace('DEV · Données d’essai uniquement','Carnets et discussions sur invitation')
const css=lire('webdev/carnet.css').replace(/^.*#accountButton::before.*$/gm,'')
html=remplacer(html,'<link rel="stylesheet" href="/carnet.css">','<style>'+css+'</style>')
html=remplacer(html,'<script src="./recette.js" data-cuisine-dev></script>','<script>'+script+'</script>')
web('index.html',html)
for(const f of ['connexion.js','discussion.js','carnet.js','drive-personnel.js','retour-google.js']){
 let s=lire('webdev/'+f).replaceAll("fetch('/api/","fetch('"+api+"/api/")
 .replaceAll('/retour-google\'','/retour-google.html\'')
 .replaceAll('mrPersoDev1','mrPersoProd1').replaceAll('mr-perso-dev/1','mr-perso-prod/1')
 .replaceAll(' · DEV','').replaceAll(' DEV','')
 .replace('Vérifie le compte.','Vérifie le compte invité.')
 web(f,s)
}
web('retour-google.html','<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\'; base-uri \'none\'"><title>MesRecettes</title><body>Connexion en cours…<script src="/retour-google.js"></script></body></html>')
web('confidentialite.html',lire('../confidentialite.html').replace('31 décembre 2026','1er janvier 2027').replace('<h2>Modifier ou supprimer tes données</h2>',[
'<h2>Carnets et notes partagées</h2>',
'<p>La recette est publique. Les carnets et discussions sont réservés aux invités. Le service Cloudflare vérifie ton identité Google. Le jeton personnel d’accès à Drive reste dans ton navigateur. Le propriétaire autorise séparément le service à gérer hors connexion le registre privé sur son Drive. L’inscription y conserve ton identifiant Google, ton adresse vérifiée, ton surnom, la date et tes droits. La recherche par surnom exact est facultative.</p>',
'<p>Ton espace personnel reste dans ton Drive. Le partage donne accès en lecture au dossier Mes recettes et à ses versions. Cloudflare conserve une copie des recettes partagées et les références nécessaires au contrôle des accès. Retire le partage depuis MesRecettes pour supprimer cet accès et mettre à jour le relais. Après un retrait dans Drive, actualise le partage dans MesRecettes.</p>',
'<p>Les notes privées restent privées. Les messages envoyés dans une discussion sont visibles des membres autorisés à lire la recette, y compris les futurs lecteurs. Cloudflare conserve ces messages, leur auteur, les dates, les préférences de réduction et l’état de lecture. La désinscription ne supprime pas les messages déjà envoyés ni les partages Drive. Pour faire supprimer une contribution, contacte le propriétaire.</p>',
'<h2>Modifier ou supprimer tes données</h2>'].join('\n')).replace('Google et GitHub peuvent','Google, Cloudflare et GitHub peuvent'))
const cfg=JSON.parse(lire('wrangler.dev.jsonc'))
delete cfg.build
delete cfg.assets
Object.assign(cfg,{name:'mesrecettes-prod',main:'service/cloudflare.mjs',vars:{STAGE:'production',GOOGLE_CLIENT_ID:client,API_ORIGIN:api}})
cfg.durable_objects.bindings=[{name:'FILE_PROD',class_name:'CoordinationProd'}]
cfg.migrations=[{tag:'prod-v1',new_sqlite_classes:['CoordinationProd']}]
cfg.ratelimits.forEach((v,i)=>v.namespace_id=String(50201+i))
ecrire('production/wrangler.jsonc',JSON.stringify(cfg,null,2))
let drive=lire('liaison/drive.mjs').replaceAll('../api/','../../api/').replaceAll('mrDev1','mrProd1').replaceAll('mesrecettes-dev-1','mesrecettes-prod-1').replaceAll('-dev.json','-prod.json')
.replace('MesRecettes DEV','MesRecettes · Administration production').replaceAll(' DEV','')
drive=drive.slice(0,drive.indexOf('export function origineDev'))+drive.slice(drive.indexOf('function exiger'))
ecrire('production/service/drive.mjs',drive)
let backend=lire('api/worker.mjs').replaceAll("from './","from '../../api/").replaceAll('DEV_ORIGIN','API_ORIGIN').replaceAll("'dev'","'production'").replace("req.headers.get('origin')===url.origin","req.headers.get('origin')==='"+site+"'")
ecrire('production/service/worker.mjs',backend)
let w=lire('liaison/cloudflare.mjs').replace('../api/worker.mjs','./worker.mjs').replaceAll('../api/','../../api/').replace('clientDev,origineDev,','')
.replaceAll("origineDev(env.DEV_ORIGIN) && clientDev(env.GOOGLE_CLIENT_ID)","env.DEV_ORIGIN==='"+api+"' && env.GOOGLE_CLIENT_ID==='"+client+"' && env.REGISTRY_CLIENT && env.TEST_EMAIL")
.replaceAll('DEV_ORIGIN','API_ORIGIN').replaceAll('FILE_DEV','FILE_PROD').replaceAll('CoordinationDev','CoordinationProd')
.replaceAll('TEST_EMAIL','MEMBER_EMAIL').replaceAll("'dev'","'production'").replace('mesrecettes-dev-v1','mesrecettes-prod-v1')
.replace('client_id:env.GOOGLE_CLIENT_ID','client_id:env.REGISTRY_CLIENT')
.replace("env.API_ORIGIN+'|'+identite.sub","'"+site+"|'+identite.sub")
.replaceAll(' DEV','').replaceAll(' de test','')
w=w.slice(0,w.indexOf('export default {'))+lire('production/entree.txt')
ecrire('production/service/cloudflare.mjs',w)
