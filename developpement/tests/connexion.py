"""Exécute le tableau DEV hors ligne, avec une identité de test et des réponses locales."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
base = 'https://mesrecettes-dev.simulation.workers.dev'
web = Path(__file__).parent.parent / 'webdev'
def tester(b):
    p=b.new_page(viewport={'width':360,'height':750})
    p.set_default_timeout(5000)
    erreurs=[]
    p.on('pageerror',lambda e:erreurs.append(str(e)))
    fiches=[]
    def repondre(route):
        req=route.request
        if req.url=='https://accounts.google.com/gsi/client':
            return route.fulfill(content_type='application/javascript',body="""window.google={accounts:{id:{
              initialize:({callback})=>window.ok=callback, disableAutoSelect:()=>{},
              renderButton:el=>{el.textContent='Tester Google';el.onclick=()=>window.ok({credential:'simulation'})}
            }}}""")
        cible=req.url.removeprefix(base)
        if cible in ['/','/app.js','/style.css']:
            return route.fulfill(path=web/('index.html' if cible=='/' else cible[1:]))
        if cible=='/configuration':return route.fulfill(json={'client':'simulation'})
        if not cible.startswith('/api/'):return route.abort()
        assert req.headers.get('authorization')=='Bearer simulation'
        if cible=='/api/compte':
            return route.fulfill(json={'role':'superadmin','inscrit':True,'dossier':'test'})
        if cible=='/api/membres':return route.fulfill(json={'membres':[]})
        if cible=='/api/edition':
            d=req.post_data_json
            if d['action']=='ajouter':fiches.append(dict(id='test',version=1,titre=d['titre'],resume=d['resume'],etat='brouillon'))
            if d['action']=='publier':fiches[0].update(etat='publiee',version=2)
        return route.fulfill(json={'fiches':fiches})
    p.route('**/*',repondre)
    p.goto(base)
    p.click('#google')
    p.wait_for_selector('#comptes')
    p.fill('#titre','Tarte de test')
    p.fill('#resume','Essai de fiche')
    p.get_by_text('Créer un brouillon').click()
    p.on('dialog',lambda dialog:dialog.accept())
    p.get_by_text('Publier en DEV',exact=True).click()
    p.get_by_text('Publiée · Version 2').wait_for()
    for w in [320,390,800,1280]:
        p.set_viewport_size({'width':w,'height':800})
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
    p.click('#quitter')
    p.wait_for_selector('#connexion')
    assert not erreurs, erreurs
    b.close()
with sync_playwright() as pw:
    for nom in ['chromium','firefox']:
        tester(getattr(pw,nom).launch(**({'executable_path':os.getenv('CHROMIUM')} if nom=='chromium' else {})))
        print(nom,'OK')

