"""Interface principale DEV. Construire avec node apercu/cuisine.mjs avant ce test hors ligne."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright, expect
web=Path(__file__).parent.parent/'webdev'
base='https://mesrecettes-dev.simulation.workers.dev/'
def repondre(route):
    url=route.request.url.split('?')[0]
    def js(body):
        route.fulfill(content_type='application/javascript',body=body)
    if url=='https://accounts.google.com/gsi/client':
        return js("""window.google={accounts:{oauth2:{
          initTokenClient:({callback})=>({requestAccessToken:()=>callback({access_token:'essai',expires_in:3600})}),
          hasGrantedAllScopes:()=>true},id:{initialize:({callback})=>window.test=callback,
          renderButton:el=>{el.textContent='Valider';el.onclick=()=>window.test({credential:'identite'})}}}}""")
    if url=='https://www.googleapis.com/drive/v3/about':
        return route.fulfill(json={'user':{'permissionId':'12345678901234567','emailAddress':'a@example.org'}})
    if url=='https://www.googleapis.com/drive/v3/files':
        assert 'cuisine-test-v1' in route.request.url
        return route.fulfill(json={'files':[]})
    if not url.startswith(base):
        return route.abort()
    path=url[len(base):]
    if path=='configuration':
        return route.fulfill(json={'client':'dev'})
    if path.startswith('api/'):
        assert route.request.headers['authorization']=='Bearer identite'
        if path=='api/partages':
            data=route.request.post_data_json
            if data['action']=='liste':
                return route.fulfill(json={'versions':[{'email':'c@example.org','id':'c','revision':i} for i in [3,1,2]]})
            if data['action']=='lire':
                assert data['revision']==3
                return route.fulfill(json={'valeur':'Tarte aux poires\n\nCrumble'})
            return route.fulfill(json={'versions':[],'id':None})
        return route.fulfill(json={'email':'b@example.org'} if path=='api/lecteur' else
            {'email':'a@example.org','profil':'A','role':'superadmin'})
    if path=='drive-personnel.js':
        return js("""export const limites={profil:32,notes:1500,recettes:8000,recues:8000,favoris:4000}
          export const ouvrirDrive=async()=>({lecteurs:[],lire:async()=>({profil:'A',notes:'privé',recettes:'poires',recues:'',favoris:''}),
          enregistrer:async d=>d,partage:async()=>({lecteurs:['b@example.org'],versions:[]}),actualiserAcces:async()=>{},async inviter(email){this.lecteurs=[{id:'b',email}]},
          async retirer(){this.lecteurs=[]},recus:async()=>[{email:'b@example.org',revision:2,lire:async()=>'<b>Pommes</b>'},
          {email:'C@example.org',revision:2,lire:async()=>'Ancienne recette supprimée'}]})""")
    f=web/(path+'index.html' if path.endswith('/') else path)
    if f.is_file():
        return route.fulfill(path=f)
    route.abort()

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for width in [320,390,1366]:
        p=b.new_page(viewport={'width':width,'height':750})
        p.set_default_timeout(4000)
        errs=[]
        p.on('pageerror',lambda e:errs.append(str(e)))
        p.on('dialog',lambda d:d.accept())
        p.route('**/*',repondre)
        p.goto(base+'cuisine/'+('?session=onglet' if width==320 else ''))
        p.click('#accountButton')
        p.click('#connectDrive')
        if width==1366:
            p.wait_for_selector('#carnetConnexion')
            p.reload()
            p.click('#accountButton[aria-controls=accountActions]')
            p.click('#monCarnet')
        else:
            p.click('#carnetConnexion')
        p.get_by_text('Valider',exact=True).click()
        expect(p.locator('#editerCarnet [name=recettes]')).to_have_value('poires')
        p.fill('#editerCarnet [name=recettes]','crumble')
        p.click('#editerCarnet button')
        expect(p.locator('#etatEdition')).to_contain_text('vérifié')
        for dest in ['Atelier B','b@example.org']:
            p.click('[data-page=partager]')
            p.fill('[name=dest]',dest)
            p.click('#inviterCarnet button')
            expect(p.locator('#etatPartageCarnet')).to_contain_text('Lecture seule confirmée')
            assert p.locator('#carnet').evaluate('e=>e.scrollWidth<=e.clientWidth')
            p.click('#listeCarnet button')
            expect(p.locator('#etatPartageCarnet')).to_contain_text('Accès retiré')
        p.click('[data-page=recu]')
        expect(p.locator('#lectures h3')).to_have_text(['b@example.org','c@example.org'])
        expect(p.locator('#lectures li')).to_have_text(['<b>Pommes</b>','Tarte aux poires','Crumble'])
        expect(p.locator('#lectures button, #lectures textarea')).to_have_count(0)
        assert 'Version' not in p.locator('#lectures').inner_text()
        p.click('#lirePartages')
        expect(p.locator('#lectures li')).to_have_count(3)
        p.click('#carnet [data-close]')
        p.click('#accountButton')
        p.click('#monCarnet')
        p.click('#carnet [data-close]')
        p.click('#accountButton')
        p.click('#menuLogout')
        expect(p.locator('#editerCarnet [name=notes]')).to_have_value('')
        assert not errs,errs
        print(width,'OK')
        p.close()
    b.close()
