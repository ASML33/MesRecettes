"""Tests isolés avec Chrome, Playwright, Pillow avec WebP et AVIF, et pillow-heif."""
import os,base64,io
from pathlib import Path
from PIL import Image,ImageDraw
from pillow_heif import register_heif_opener
from playwright.sync_api import sync_playwright
register_heif_opener()
web=Path(__file__).parent.parent/'webdev'
base='https://mesrecettes-dev.simulation.workers.dev/'
csp=(web/'_headers').read_text().split('Content-Security-Policy: ')[1].splitlines()[0]
def route(req):
    path=req.request.url
    assert path.startswith(base)
    f=web/path[len(base):]
    if not f.is_file():return req.abort()
    req.fulfill(path=f,content_type='application/javascript' if f.suffix=='.js' else 'text/html',
                headers={'Content-Security-Policy':csp})
def convertir(data):
    src=base64.b64encode(data).decode()
    out=p.evaluate("""async b=>{
      const {convertir}=await import('/images.js')
      const url=blob=>new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result.split(',')[1]);f.readAsDataURL(blob)})
      try{
       const r=await convertir(new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt(0))]))
       return [await url(r.blob),await url(r.mini)]
      }catch(e){return e.message}
    }""",src)
    assert isinstance(out,list),out
    return [Image.open(io.BytesIO(base64.b64decode(v))) for v in out]
def gif(loop):
    frames=[]
    for x,color in [(10,'red'),(50,'green'),(90,'blue'),(130,'gold')]:
        im=Image.new('RGBA',(200,100))
        ImageDraw.Draw(im).rectangle((x,20,x+28,80),fill=color)
        frames.append(im)
    buf=io.BytesIO()
    frames[0].save(buf,'GIF',save_all=True,append_images=frames[1:],disposal=[1,3,2,1],
        duration=[130,240,350,460],**({} if loop is None else {'loop':loop}))
    data=buf.getvalue()
    src=Image.open(io.BytesIO(data))
    a,b=convertir(data)
    assert a.n_frames==4 and not getattr(b,'is_animated',False)
    assert a.info['loop']==(1 if loop is None else 0 if loop==0 else loop+1),a.info
    for i in range(4):
        src.seek(i);a.seek(i)
        got=a.convert('RGBA')
        assert a.info['duration']==src.info['duration'],a.info
        for x in [20,60,100,140]:
            target=src.convert('RGBA').getpixel((x,50))
            pixel=got.getpixel((x,50))
            assert pixel[3]==target[3] and (not pixel[3] or max(abs(c-d) for c,d in zip(pixel,target))<20),(i,pixel,target)
with sync_playwright() as pw:
    firefox=os.getenv('TEST_FIREFOX')=='1'
    chrome=pw.firefox.launch() if firefox else pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
    for mobile in [False,True]:
        opts=pw.devices['Pixel 7'] if mobile else {'viewport':{'width':1366,'height':768}}
        if firefox:opts.pop('is_mobile',None)
        p=chrome.new_page(**opts)
        p.route('**/*',route)
        p.on('pageerror',lambda e:print('erreur',str(e)[:160]))
        p.on('console',lambda msg:print(msg.text[:170]) if msg.type=='error' else None)
        p.goto(base+'essai-images.html')
        p.locator('#relancer:enabled').wait_for(timeout=10000)
        assert '4 sur 4' in p.inner_text('#bilan'),p.inner_text('#bilan')
        print('Mobile simulé' if mobile else 'PC',p.inner_text('#bilan'))
        for typ in ['JPEG','PNG','AVIF','WEBP','HEIF','GIF']:
            buf=io.BytesIO()
            Image.new('RGB',(480,1920),'coral').save(buf,typ)
            a,b=convertir(buf.getvalue())
            assert a.format==b.format=='WEBP' and a.size==(400,1600) and b.size==(56,224)
            assert a.convert('RGB').getpixel((200,800))[0]>225
            print(typ,'OK')
        buf=io.BytesIO()
        Image.new('RGB',(2400,1200),'coral').save(buf,'GIF',save_all=True,
            append_images=[Image.new('RGB',(2400,1200),'green')],duration=240,loop=0)
        a,b=convertir(buf.getvalue())
        assert a.size==(1600,800) and a.n_frames==2 and b.size==(224,112)
        buf=io.BytesIO()
        exif=Image.Exif()
        exif[274]=6
        Image.new('RGB',(1600,800),'green').save(buf,'JPEG',exif=exif)
        a,b=convertir(buf.getvalue())
        assert a.size==(800,1600) and b.size==(112,224) and not a.getexif()
        print('Redimensionnement du GIF et rotation JPEG OK')
        for loop in [None,0,2]:gif(loop)
        print('GIF durée, boucles, transparence, restauration et effacement OK')
        assert p.evaluate("""async()=>{
         const {convertir}=await import('/images.js')
         for(const data of ['faux','GIF89a',new Uint8Array(25000001)]){
          try{await convertir(new Blob([data]));return false}catch{}
         }
         return true
        }""")
        p.close()
    chrome.close()
