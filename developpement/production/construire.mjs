import {catalogue} from './catalogue.mjs'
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
// Invalider ensemble les modules du portail et de la fiche après une mise à jour.
const versionner=s=>s.replace(/((?:from |import\()['"](?:\.\/|\/)[\w-]+\.js)(?:\?([^'"]+))?(['"])/g,
 (_,nom,param,fin)=>nom+'?v=carnet3'+(param?'&'+param:'')+fin)
const web=(p,s)=>ecrire(resolve(cible,p),versionner(s))
fs.mkdirSync(cible,{recursive:true})
fs.mkdirSync('production/service',{recursive:true})
execFileSync(process.execPath,['apercu/cuisine.mjs','--accueil'])
const remplacer=(texte,a,b)=>{if(texte.split(a).length!==2)throw Error('Ancre absente ou ambiguë '+a);return texte.replace(a,()=>b)}
let script=lire('webdev/cuisine/recette.js')
.replace(/^ if\(document.querySelector\('script\[data-cuisine-dev\]'.*$/m,'')
.replace(/^const cuisineDev=.*$/m,"const cuisineDev=location.origin==='"+site+"'")
.replace(/^const essaiOnglet=.*$/m,'const essaiOnglet=false')
.replace(/^const homeTag=.*$/m,"const homeTag='home'")
.replace("fetch('/configuration'","fetch('/google.json'")
.replace("clientId:(await res.json()).client,connecter:","...await res.json(),connecter:")
.replaceAll('cuisineDev','carnetActif')
.replaceAll(' · Cuisine DEV','').replaceAll('dossiers DEV','dossiers').replaceAll('cuisine-dev:', 'mesrecettes:')
if(script.includes('cuisine-test-v1')||script.includes('/configuration'))throw Error('Configuration incorrecte')
let html=lire('webdev/cuisine/index.html').replace('DEV · Entremets','Entremets')
.replace('MesRecettes · Cuisine DEV','MesRecettes')
.replace('Mon inscription DEV','Mon inscription').replace('Supprimer mon inscription de test','Supprimer mon inscription')
.replace('DEV · Données d’essai uniquement','Carnets et discussions sur invitation')
html=html.replace('Dossier privé DEV','Dossier privé').replace('La synchronisation de la préparation est facultative.','')
html=remplacer(html,'<link rel="stylesheet" href="/impression.css">','<style>'+lire('webdev/impression.css')+'</style>')
const css=lire('webdev/carnet.css').replace(/^.*#accountButton::before.*$/gm,'')
html=remplacer(html,'<link rel="stylesheet" href="/carnet.css">','<style>'+css+'</style>')
catalogue({html,script,api,lire,web,ecrire:(p,s)=>ecrire(p,versionner(s)),remplacer})
for(const f of ['connexion.js','discussion.js','carnet.js','drive-personnel.js','retour-google.js','categories.js','progression.js','impression.js','fiches.js','depart.js']){
 let s=lire('webdev/'+f).replaceAll("fetch('/api/","fetch('"+api+"/api/")
 .replaceAll('/retour-google\'','/retour-google.html\'')
 .replaceAll('mrPersoDev1','mrPersoProd1').replaceAll('mr-perso-dev/1','mr-perso-prod/1')
 .replaceAll(' · DEV','').replaceAll(' DEV','')
 .replace('Vérifie le compte.','Vérifie le compte invité.')
 if(f==='impression.js')s=s.replace("partageSimple(principale(),new URL('#recette',location.href).href)","partageSimple(principale())")
 if(f==='fiches.js')s=s.replace("new URL('/cuisine/',","new URL('/',")
 if(f==='depart.js')s=s.replace(/exiger\(\/.*test\(origine\)&&\n    client.startsWith\('461961548322-'\)/,"exiger(origine==='"+site+"'&&client==='"+client+"'")
  .replace("appeler('/api/","appeler('"+api+"/api/")
 if(f==='discussion.js')s=s.replace("titre='Champagne, poire & vanille'","titre=document.querySelector('#vedette')?.dataset.titre||'Recette'").replace('export async function actualiser(){',"export async function actualiser(){if(fil===principal&&!document.querySelector('#vedette'))return")
 web(f,s)
}
web('retour-google.html','<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\'; base-uri \'none\'"><title>MesRecettes</title><body>Connexion en cours…<script src="/retour-google.js"></script></body></html>')
web('confidentialite.html',lire('../confidentialite.html').replace('31 décembre 2026','1er janvier 2027').replace('<h2>Modifier ou supprimer tes données</h2>',[
'<h2>Carnets et notes partagées</h2>',
'<p>Les carnets et discussions sont réservés aux invités. La fiche privée du propriétaire est conservée par Cloudflare et accessible au seul propriétaire après vérification de son identité Google. Elle ne fait pas partie du dossier partagé. Son classement reste dans son Drive privé. Le jeton personnel d’accès à Drive reste dans ton navigateur. Le propriétaire autorise séparément le service à gérer hors connexion le registre privé sur son Drive. L’inscription y conserve ton identifiant Google, ton adresse vérifiée, ton surnom, la date et tes droits. Ton surnom est obligatoire et permet de recevoir des partages.</p>',
'<p>Ton espace personnel reste dans ton Drive. Le partage du carnet donne accès en lecture aux fiches non secrètes. Un lien individuel donne accès à la fiche et au surnom de son auteur à toute personne disposant du lien, jusqu’à révocation. Cloudflare conserve une copie des recettes partagées et les références nécessaires au contrôle des accès. Retire le partage depuis MesRecettes pour supprimer cet accès et mettre à jour le relais. Après un retrait dans Drive, actualise le partage dans MesRecettes.</p>',
'<p>Les notes privées restent privées. Les messages envoyés dans une discussion sont visibles des membres autorisés à lire la recette, y compris les futurs lecteurs. Cloudflare conserve ces messages, leur auteur, les dates, les préférences de réduction et l’état de lecture. Seul l’auteur modifie sa note. L’auteur et le propriétaire de la fiche peuvent la supprimer. La désinscription retire les accès et les liens, conserve les dossiers Drive et la progression et anonymise les notes déjà publiées.</p>',
'<h2>Modifier ou supprimer tes données</h2>'].join('\n')).replace('Google et GitHub peuvent','Google, Cloudflare et GitHub peuvent'))
web('conditions.html',lire('../conditions.html')
 .replace('29 décembre 2026','1er janvier 2027')
 .replace(/Tu peux consulter et imprimer la recette,[^<]*/,'Les fiches privées nécessitent une connexion avec le compte Google autorisé. Les recettes publiques restent accessibles sans inscription.')
 .replace(/Après la première ouverture en ligne,[^<]*/,'Une connexion Internet est nécessaire pour ouvrir une fiche privée. Tu peux poursuivre une préparation déjà ouverte en cas de coupure. La synchronisation reprendra avec le réseau. Les commandes vocales dépendent de ton navigateur.')
 .replaceAll('Retour à la recette','Retour à l’accueil').replace('← La recette','← Le carnet'))
web('confidentialite.html',lire(resolve(cible,'confidentialite.html'))
 .replace('L’inscription y conserve','La première connexion Google crée automatiquement ton compte. Le registre privé conserve')
 .replace('La recette est accessible sans compte.','Les fiches privées nécessitent le compte Google autorisé.')
 .replace('Il garde également une copie de la recette et de ses images pour la consultation hors connexion.','Les fiches privées et leurs photos ne sont pas ajoutées au cache public hors connexion.')
 .replace('La recette revient au mode sans compte.','Le carnet revient au mode sans compte et la fiche privée se ferme.')
 .replaceAll('Retour à la recette','Retour à l’accueil').replace('← La recette','← Le carnet'))
const cfg=JSON.parse(lire('wrangler.dev.jsonc'))
delete cfg.build
cfg.assets={directory:'./service/prive',binding:'PRIVE',run_worker_first:true,html_handling:'none'}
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
w=remplacer(w,"if(chemin==='/api/verification'){",`if(chemin==='/api/fiche'){
        if(identite.sub!==env.OWNER_SUB)return new Response(null,{status:204})
        const fichier=await env.PRIVE.fetch(new Request(env.API_ORIGIN+'/fiche.bin'))
        if(fichier.status!==200)return refus(503)
        return new Response(fichier.body,{headers:{'Content-Type':'application/octet-stream','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
      }
      if(chemin==='/api/verification'){`)
w=remplacer(w,"if(!demande?.action)return refus(400)\n            return repondre(await discussion","if(!demande?.action)return refus(400)\n            if(demande.fil==='poire-vanille-1'&&identite.sub!==env.OWNER_SUB)return refus(403)\n            return repondre(await discussion")
ecrire('production/service/cloudflare.mjs',w)
