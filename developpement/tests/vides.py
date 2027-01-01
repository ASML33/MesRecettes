"""Cinq rubriques sans fiches, avant la création du premier carnet."""
from pathlib import Path
source=Path(__file__).with_name('cuisine.py').read_text(encoding='utf8')
exec(compile(source.split('with sync_playwright()')[0],'simulation-cuisine','exec'))

def vide(route):
    path=urlsplit(route.request.url).path
    if path=='/accueil.js':
        js=(web/'accueil.js').read_text(encoding='utf8')
        js=js[:js.index('const publicDev=')]+"const publicDev=[];document.getElementById('vedette').hidden=true;"+js[js.index('const local='):]
        return route.fulfill(content_type='application/javascript',body=js)
    return repondre(route)

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for width in [390,1366]:
        demandes,publications,fichiers,contenus,lectures,messages=[],[],{},{},[],{}
        p=b.new_page(viewport={'width':width,'height':810})
        p.set_default_timeout(6000)
        erreurs=[]
        p.on('pageerror',lambda e:erreurs.append(str(e)))
        p.context.route('**/*',vide)
        p.goto(base+'cuisine/')
        for nom,titre in [('toutes','Ton carnet est vide'),('publiques','Aucune recette publique'),
                          ('favoris','Aucun favori'),('partagees','Aucune recette reçue'),('personnelles','Ta première recette')]:
            p.click('#vueCarnet')
            p.click('#rubriques a[href="#'+nom+'"]')
            expect(p.locator('#accueilVide')).to_be_visible()
            expect(p.locator('#titreVide')).to_have_text(titre)
            assert p.locator('#aideVide').inner_text()
            assert p.locator('#creerAccueil').is_visible()==(nom=='personnelles')
        p.click('#creerAccueil')
        p.click('#connectDrive')
        expect(p.locator('#nouveauTitre input')).to_be_visible(timeout=14000)
        p.click('#ficheLecture [data-fermer]')
        assert not publications and not erreurs,erreurs
        p.close()
        print(width,'OK')
    b.close()
