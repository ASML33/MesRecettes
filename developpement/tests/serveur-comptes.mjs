// Exécuter avec Node 24, sans dépendance. Aucune configuration de publication.
import { readFileSync } from 'node:fs'
import { createHash, randomBytes } from 'node:crypto'
import { createInterface } from 'node:readline/promises'
import { createServer } from 'node:http'
import { execFile } from 'node:child_process'

const host = 'localhost:43822'
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('\r\n','\n')
const original = read('../../index.html')
// Refuser les révisions pour lesquelles l’isolation n’a pas été vérifiée.
if (createHash('sha256').update(original).digest('hex') !== '62efcd3304a1926401f2b4846953be6246967bccdb0f1473d70cc2a15ab630db')
  throw Error('Version de la recette incompatible. Utilise le dossier complet de la version DEV dédiée au test.')
console.log('MesRecettes DEV · projet mesrecettes-dev · aucune clé secrète requise.')
console.log('Origines JavaScript à autoriser : http://localhost et http://' + host)
const rl = createInterface({input:process.stdin, output:process.stdout})
const clientId = (await rl.question('Colle uniquement l’ID client Web DEV finissant par .apps.googleusercontent.com puis Entrée : ')).trim()
rl.close()
if (!/^[1-9]\d*-[\w-]+\.apps\.googleusercontent\.com$/.test(clientId) || clientId.startsWith('510847639731-')) {
  console.error('Arrêt. Identifiant invalide ou projet de production détecté.')
  process.exit(1)
}
const run = randomBytes(12).toString('hex')
const prefix = 'essai-' + run
const folder = 'MesRecettes DEV - Essai ' + run.slice(0,8)
const expiration = process.argv.includes('--expiration')
const runner = read('./parcours-comptes.js').replaceAll('__RUN__',run).replaceAll('__FOLDER__',folder)
  .replace("'__MODE__'",JSON.stringify(expiration?'expiration':'comptes'))
const html = original
  .replace('<head>', '<head><style>body > :not(#qa):not(script){pointer-events:none}body:not(:has(#qa)) > *{visibility:hidden}</style>')
  .replace('<title>', '<title>ESSAI DEV · ')
  .replace('name="referrer" content="no-referrer"', 'name="referrer" content="no-referrer-when-downgrade"')
  .replace('async function prepareOffline(){', 'async function prepareOffline(){offlineButton.hidden=true;return;')
  .replaceAll("'mesrecettes:", "'"+prefix+":").replaceAll('mesrecettes-session',prefix+'-session')
  .replaceAll('entremets-clocks-v1',prefix+'-clocks').replaceAll('poire-guide-v3',prefix+'-guide')
  .replaceAll("'home'", "'"+prefix+"'")
  .replace('id="folderName" value="MesRecettes"', 'id="folderName" readonly value="'+folder+'"')
  .replace("$('#folderName').value='MesRecettes'", () => "$('#folderName').value='"+folder+"'")
  .replace('async function request(s,url,opts={}){','async function request(s,url,opts={}){qa.guard(opts.method);')
  .replace('s.owner=user.permissionId', 'qa.identity(user.permissionId);s.owner=user.permissionId')
  .replace('try{migrateGuest()}', () => runner+'\ntry{migrateGuest()}')
if (html.includes("'home'") || !html.includes('qa.identity(user.permissionId)') || !html.includes('const qa ='))
  throw Error('Isolation du test impossible.')
const server = createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer-when-downgrade')
  res.setHeader('Cross-Origin-Opener-Policy','same-origin-allow-popups')
  res.setHeader('X-Frame-Options','DENY')
  res.setHeader('X-Content-Type-Options','nosniff')
  if (req.headers.host !== host || req.method !== 'GET' || req.headers['sec-fetch-site']==='cross-site') {
    res.writeHead(403).end();return
  }
  if (req.url === '/') res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html)
  else if (req.url === '/google.json') res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({clientId}))
  else res.writeHead(404).end()
})
server.on('error',()=>{console.error('Impossible de démarrer. Ferme l’ancien lanceur si le port 43822 est occupé.');process.exitCode=1})
server.listen(43822,'127.0.0.1',()=>{
  console.log('\nDossier privé dans chaque Drive : '+folder)
  console.log('Garde cette fenêtre ouverte. Dans un seul onglet, ouvre http://'+host+'/')
  console.log('Ferme la fenêtre de commande à la fin du test.')
  if (process.platform==='win32'&&!process.argv.includes('--sans-ouvrir')) execFile('rundll32.exe',['url.dll,FileProtocolHandler','http://'+host+'/'],()=>{})
})
