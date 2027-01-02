import {initialiserFiches,voir} from './fiches.js'
const sources=[...document.querySelectorAll('#exemples img')]
await Promise.all(sources.map(img=>img.decode()))
const images=sources.map(img=>{
 const d=document.createElement('canvas')
 d.width=img.naturalWidth;d.height=img.naturalHeight
 d.getContext('2d').drawImage(img,0,0)
 return new Promise(ok=>d.toBlob(ok,'image/webp'))
})
const fiche={url:new URL(location.pathname,location.origin).href,titre:'Dessert aux poires · Essai DEV',description:'Démonstration locale des galeries et de l’impression. Cette fiche n’est pas enregistrée.',
 ingredients:'Poires, vanille, amandes',etapes:['Préparer les ingrédients.','Terminer la préparation.'],etapeIds:['a','b'],
 photos:[null,null,null,'a','a','b'].map((etape,i)=>({etape,i}))}
initialiserFiches(()=>null)
const ouvrir=()=>voir(fiche,'MesRecettes',p=>images[p.i])
document.getElementById('rouvrir').onclick=ouvrir
ouvrir()
