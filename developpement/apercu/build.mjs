import {readFileSync as lire,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const fichier=nom=>lire(new URL(nom,import.meta.url),'utf8')
const source=fichier('../../index.html')
const photo=source.match(/"hero":\s*"(data:image\/jpeg;base64,[a-zA-Z0-9+/=]+)"/)?.[1]
if (!photo) throw Error('Photo de la recette introuvable')
const logo=lire(new URL('../../mesrecettes-192.png',import.meta.url)).toString('base64')
const zip='/*\n'+fichier('../node_modules/fflate/LICENSE')+'\n*/\n'+fichier('../node_modules/fflate/umd/index.js')
const commun=nom=>fichier('../api/'+nom+'.mjs').replace(/^import .*$/gm,'').replace(/^export /gm,'')
const page=fichier('page.html').replace('LOGO64',logo).replace('PHOTO64',photo)
  .replace('/* STYLE */',()=>fichier('style.css'))
  .replace('/* ZIP */',()=>zip)
  .replace('// CODE',()=>[commun('catalogue'),commun('membres'),commun('espace'),fichier('simulation.js'),fichier('espace.js'),fichier('membres.js'),fichier('nouveautes.js'),'rendu()'].join('\n'))
const sortie=fileURLToPath(new URL('../MesRecettes-DEV.html',import.meta.url))
writeFileSync(sortie,page)
console.log(sortie)

