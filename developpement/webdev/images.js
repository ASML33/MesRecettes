// Conversion locale. Le type déclaré par Android peut être vide ou générique.
function format(h){
 const tag=(i,n)=>String.fromCharCode(...h.subarray(i,i+n))
 if(/^GIF8[79]a$/.test(tag(0,6)))return 'gif'
 if(h[0]===255&&h[1]===216&&h[2]===255)return 'jpeg'
 if(h[0]===137&&tag(1,3)==='PNG')return 'png'
 if(tag(0,4)==='RIFF'&&tag(8,4)==='WEBP')return 'webp'
 if(tag(4,4)==='ftyp'){
  if(tag(8,4)==='avif')return 'avif'
  if(/^(heic|heix|heim|heis|mif1|heif)$/.test(tag(8,4)))return 'heif'
 }
 throw Error('Format non reconnu. Choisis une image JPG, PNG, GIF, WebP, AVIF ou HEIC/HEIF.')
}
export async function convertir(fichier,miniature=true,progres=()=>{}){
 if(!fichier.size||fichier.size>25000000)throw Error('Choisis une image non vide de 25 Mo maximum.')
 const h=new Uint8Array(await fichier.slice(0,64).arrayBuffer())
 const type=format(h)
 return new Promise((ok,non)=>{
  const w=new Worker(new URL('./conversion.js',import.meta.url))
  const fin=()=>{clearTimeout(timer);w.terminate()}
  const erreur=message=>{fin();non(Error(message))}
  const timer=setTimeout(()=>erreur('Conversion trop longue. Essaie une image plus petite.'),90000)
  w.onerror=()=>erreur('Conversion indisponible. Actualise la page et réessaie.')
  w.onmessage=({data})=>{
   if(data.progres)return progres(data.progres)
   if(data.erreur)return erreur(data.erreur)
   fin()
   ok(data)
  }
  w.postMessage({fichier,type,miniature})
 })
}
