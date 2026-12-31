"""Exécute le tableau DEV hors ligne, avec une identité de test et des réponses locales."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
base = 'https://mesrecettes-dev.simulation.workers.dev'
web = Path(__file__).parent.parent / 'webdev'
def tester(b):
    p=b.new_page(viewport={'width':360,'height':750})
    p.set_default_timeout(5000)
    erreurs=[]
    p.on('pageerror',lambda e:erreurs.append(str(e)))
    fiches=[]
    profil='A'
    role='superadmin'
    refus=0
    envois=[]
    def repondre(route):
        req=route.request
        if req.url=='https://accounts.google.com/gsi/client':
            return route.fulfill(content_type='application/javascript',body="""window.google={accounts:{id:{
              initialize:({callback})=>window.ok=callback, disableAutoSelect:()=>{},
              renderButton:el=>{el.textContent='Tester Google';el.onclick=()=>window.ok({credential:'simulation'})}
            }}}""")
        cible=req.url.removeprefix(base)
        if cible in ['/','/app.js','/style.css','/personnel.js','/drive-personnel.js']:
            return route.fulfill(path=web/('index.html' if cible=='/' else cible[1:]))
        if cible=='/configuration':return route.fulfill(json={'client':'simulation'})
        if not cible.startswith('/api/'):return route.abort()
        assert req.headers.get('authorization')=='Bearer simulation'
        if cible=='/api/compte':
            return route.fulfill(json={'role':role,'inscrit':True,'dossier':'test',
                'email':profil+'@example.invalid','profil':profil})
        if cible=='/api/membres':return route.fulfill(json={'membres':[]})
        if cible=='/api/edition':
            d=req.post_data_json
            envois.append(d)
            if refus:return route.fulfill(status=refus,json={'erreur':'Refus de test'})
            if d['action']=='ajouter':fiches.append(dict(id='test',version=1,titre=d['titre'],resume=d['resume'],etat='brouillon'))
            if d['action']=='publier':fiches[0].update(etat='publiee',version=2)
        return route.fulfill(json={'fiches':fiches if role!='membre' else []})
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
    def connexion():
        p.click('#google')
        expect(p.locator('#identite')).to_contain_text(profil+'@example.invalid')
        expect(p.locator('#etat')).to_contain_text('Lecture de Drive réussie')
    def expiration():
        p.click('#enregistrer')
        expect(p.locator('#etat')).to_contain_text('Session expirée')
        expect(p.locator('#quitter')).to_be_hidden()
        expect(p.locator('#connexion')).to_be_visible()
        expect(p.locator('#titre')).to_have_value('')
        assert not p.locator('#ouvrir').get_attribute('href')
    refus=401
    p.fill('#titre','Saisie de A')
    p.fill('#resume','Présentation de A')
    expiration()
    profil,role='B','admin'
    connexion()
    expect(p.locator('#titre')).to_have_value('')
    expect(p.locator('#resume')).to_have_value('')
    p.click('#renouveler')
    profil,role='A','superadmin'
    connexion()
    expect(p.locator('#titre')).to_have_value('Saisie de A')
    expect(p.locator('#resume')).to_have_value('Présentation de A')
    assert len(envois)==3
    p.get_by_role('button',name='Modifier',exact=True).click()
    p.fill('#resume','Édition interrompue')
    expiration()
    p.reload()
    connexion()
    expect(p.locator('#resume')).to_have_value('Édition interrompue')
    refus=409
    p.click('#enregistrer')
    expect(p.locator('#etat')).to_contain_text('Droits et catalogue actualisés')
    assert envois[-1]==envois[-2] and envois[-1]['version']==2
    expect(p.locator('#resume')).to_have_value('Édition interrompue')
    refus,role=403,'membre'
    p.click('#enregistrer')
    expect(p.locator('#role')).to_have_text('Membre')
    expect(p.locator('#connexion')).to_be_hidden()
    expect(p.locator('#quitter')).to_be_visible()
    expect(p.locator('#creation')).to_be_hidden()
    expect(p.locator('#fiches')).not_to_contain_text('Tarte de test')
    role='admin'
    p.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    expect(p.locator('#role')).to_have_text('Administrateur')
    expect(p.locator('#resume')).to_have_value('Édition interrompue')
    role='membre'
    p.evaluate("new BroadcastChannel('mesrecettes-droits-dev').postMessage('actualiser')")
    expect(p.locator('#role')).to_have_text('Membre')
    expect(p.locator('#creation')).to_be_hidden()
    assert len(envois)==6
    p.click('#quitter')
    p.wait_for_selector('#connexion')
    assert not erreurs, erreurs
    b.close()
with sync_playwright() as pw:
    for nom in ['chromium','firefox']:
        tester(getattr(pw,nom).launch(**({'executable_path':os.getenv('CHROMIUM')} if nom=='chromium' else {})))
        print(nom,'OK')

