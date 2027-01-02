// Ce worker est détruit après chaque fichier, y compris en cas d'erreur.
const max=8000000
function refuser(message){throw new RangeError(message)}
function dimensions(w,h,n=1){
 if(!w||!h||w*h>50000000||w>20000||h>20000)refuser('Dimensions trop importantes. Limite de 50 mégapixels.')
 if(n>1&&(n>500||w*h>10000000||w*h*n>180000000))
  refuser('Animation trop volumineuse. Réduis ses dimensions ou sa durée.')
}
function toile(w,h,taille){
 const r=Math.min(1,taille/Math.max(w,h))
 return new OffscreenCanvas(Math.max(1,Math.round(w*r)),Math.max(1,Math.round(h*r)))
}
async function encoder(source,c){
 const ctx=c.getContext('2d',{alpha:true})
 ctx.clearRect(0,0,c.width,c.height)
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(source,0,0,c.width,c.height)
 const blob=await c.convertToBlob({type:'image/webp',quality:0.87})
 if(blob.type!=='image/webp'||!blob.size)refuser('Ce navigateur ne sait pas créer de WebP.')
 if(blob.size>=max)refuser('Image trop lourde après conversion (8 Mo maximum).')
 return blob
}
const octets=(n,k)=>Uint8Array.from({length:k},(_,i)=>n>>>(8*i)&255)
const texte=(b,i)=>String.fromCharCode(...b.subarray(i,i+4))
function bloc(nom,contenu){
 const b=new Blob(contenu)
 return new Blob([nom,octets(b.size,4),b,new Uint8Array(b.size%2)])
}
// Un ANMF contient uniquement les sous-blocs de pixels et de transparence.
// Chaque image couvre toute la toile et remplace la précédente, même aux pixels transparents.
async function trame(blob,c,ms){
 const b=new Uint8Array(await blob.arrayBuffer()),vue=new DataView(b.buffer)
 const parties=[new Uint8Array(6),octets(c.width-1,3),octets(c.height-1,3),octets(ms,3),octets(2,1)]
 let pixels=false,alpha=false
 for(let i=12;i+8<=b.length;){
  const nom=texte(b,i),n=vue.getUint32(i+4,true),fin=i+8+n+(n%2)
  if(fin>b.length)throw Error()
  if(['VP8 ','VP8L','ALPH'].includes(nom))parties.push(b.subarray(i,fin))
  if(nom==='VP8 '||nom==='VP8L')pixels=true
  if(nom==='ALPH'||(nom==='VP8L'&&(b[i+12]&16)))alpha=true
  i=fin
 }
 if(!pixels)throw Error()
 return {morceau:bloc('ANMF',parties),alpha}
}
async function gif(fichier,miniature){
 importScripts('/cuisine/gif.js')
 const b=new Uint8Array(await fichier.arrayBuffer())
 if(b.length<14||b[b.length-1]!==0x3b&&!b.subarray(-32).includes(0x3b))throw Error()
 const g=new GifReader(b),w=g.width,h=g.height,n=g.numFrames()
 if(!n)throw Error()
 dimensions(w,h,n)
 const source=new OffscreenCanvas(w,h),ctx=source.getContext('2d')
 const sortie=toile(w,h,1600),rgba=new ImageData(w,h)
 const boucle=g.loopCount(),tours=boucle===null?1:boucle===0?0:Math.min(65535,boucle+1)
 const parties=['WEBP',null,
  bloc('ANIM',[new Uint8Array(4),octets(tours,2)])]
 let mini,total=44,transparent=false
 for(let i=0;i<n;i++){
  const f=g.frameInfo(i)
  if(!f.width||!f.height||f.x+f.width>w||f.y+f.height>h||!f.palette_size)throw Error()
  const avant=f.disposal===3?rgba.data.slice():null
  g.decodeAndBlitFrameRGBA(i,rgba.data)
  ctx.putImageData(rgba,0,0)
  if(i===0&&miniature)mini=await encoder(source,toile(w,h,224))
  const image=await encoder(source,sortie)
  if(n===1)return {blob:image,mini}
  const {morceau,alpha}=await trame(image,sortie,f.delay*10)
  transparent||=alpha
  total+=morceau.size
  if(total>=max)refuser('GIF trop lourd après conversion. Choisis une animation plus courte (8 Mo maximum en WebP).')
  parties.push(morceau)
  if(avant)rgba.data.set(avant)
  else if(f.disposal===2)for(let y=f.y;y<f.y+f.height;y++){
   const debut=(y*w+f.x)*4
   rgba.data.fill(0,debut,debut+f.width*4)
  }
  if(i%10===0)postMessage({progres:'Animation '+(i+1)+' / '+n})
 }
 parties[1]=bloc('VP8X',[octets(transparent?18:2,4),octets(sortie.width-1,3),octets(sortie.height-1,3)])
 const corps=new Blob(parties)
 return {blob:new Blob(['RIFF',octets(corps.size,4),corps],{type:'image/webp'}),mini}
}
async function heif(fichier){
 importScripts('/cuisine/heif.js')
 const codec=await libheif()
 const images=new codec.HeifDecoder().decode(new Uint8Array(await fichier.arrayBuffer()))
 const image=images.find(x=>x.is_primary?.())||images[0]
 if(!image)throw Error()
 const w=image.get_width(),h=image.get_height()
 dimensions(w,h)
 const pixels=new ImageData(w,h)
 const ok=await new Promise(resolve=>image.display(pixels,resolve))
 if(!ok)throw Error()
 return createImageBitmap(pixels)
}
async function fixe(fichier,type,miniature){
 let source
 try{source=await createImageBitmap(fichier,{imageOrientation:'from-image'})}
 catch(e){if(type!=='heif')throw e;source=await heif(fichier)}
 try{
  const {width:w,height:h}=source
  dimensions(w,h)
  const mini=miniature?await encoder(source,toile(w,h,224)):undefined
  const blob=await encoder(source,toile(w,h,1600))
  return {blob,mini}
 }finally{source.close()}
}
onmessage=async({data:{fichier,type,miniature}})=>{
 try{
  if(typeof OffscreenCanvas==='undefined')refuser('Conversion indisponible. Utilise une version récente de Chrome.')
  postMessage(await (type==='gif'?gif(fichier,miniature):fixe(fichier,type,miniature)))
 }catch(e){
  postMessage({erreur:e instanceof RangeError?e.message:'Lecture '+type.toUpperCase()+' impossible. Vérifie le fichier ou essaie un autre format.'})
 }
}
