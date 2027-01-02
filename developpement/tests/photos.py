# Tests locaux sans écriture sur Drive
from pathlib import Path
import os
from playwright.sync_api import sync_playwright,expect
web=Path(__file__).parent.parent/'webdev'
base='https://mesrecettes-dev.simulation.workers.dev/'
def servir(route):
    path=route.request.url.split('?')[0]
    f=web/path[len(base):]
    if path.startswith(base) and f.is_file():return route.fulfill(path=f)
    route.abort()
with sync_playwright() as pw:
    firefox=os.getenv('TEST_FIREFOX')=='1'
    b=pw.firefox.launch() if firefox else pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for width in [320,390,1366]:
        p=b.new_page(viewport={'width':width,'height':820},has_touch=True)
        p.route('**/*',servir)
        p.set_default_timeout(5000)
        erreurs=[]
        p.on('pageerror',lambda e:erreurs.append(str(e)))
        p.goto(base+'cuisine/galeries.html?edition=1')
        lots=p.locator('.lotPhotos')
        def vues(i):return lots.nth(i).locator('.vuePhoto')
        def compte(ns):
            for i,n in enumerate(ns):expect(vues(i)).to_have_count(n)
        compte([3,2,1])
        assert p.locator('#ficheLecture').evaluate('d=>d.scrollWidth<=d.clientWidth+1')
        def source(i,j):return vues(i).nth(j).locator('img').get_attribute('src')
        p.wait_for_function("document.querySelectorAll('.vuePhoto img[src]').length===6")
        original=source(0,0)
        a=lots.first.locator('.poigneePhoto').first
        a.scroll_into_view_if_needed()
        dest=vues(0).nth(1)
        if width==390 and not firefox:
            c=p.context.new_cdp_session(p)
            def toucher(type,b):
                c.send('Input.dispatchTouchEvent',dict(type=type,touchPoints=[] if not b else [dict(x=b['x']+16,y=b['y']+12)]))
            toucher('touchStart',a.bounding_box())
            p.wait_for_timeout(360)
            toucher('touchMove',dest.bounding_box())
            toucher('touchEnd',None)
        else:a.drag_to(dest)
        p.wait_for_timeout(200)
        assert source(0,1)==original,'glisser'
        def action(i,j,nom,k=None):
            vues(i).nth(j).click()
            d=p.locator('.optionsPhoto')
            p.wait_for_function("document.querySelector('.optionsPhoto img')?.naturalWidth>0")
            assert d.evaluate('d=>d.scrollWidth<=d.clientWidth+1')
            if k is not None:d.locator('select').first.select_option(str(k))
            d.get_by_role('button',name=nom,exact=True).click()
        action(0,1,'Déplacer',2)
        compte([2,2,2])
        action(2,1,'Copier',1)
        compte([2,3,2])
        action(0,0,'Supprimer')
        compte([1,3,2])
        p.get_by_text('Annuler le retrait',exact=True).click()
        compte([2,3,2])
        with p.expect_file_chooser() as fc:lots.nth(1).locator('.ajouterPhoto').click()
        fc.value.set_files(str(web/'cuisine/mesrecettes-192.png'))
        compte([2,4,2])
        t=p.locator('[name=etapes]')
        lignes=t.input_value().splitlines()
        p.locator('[data-detail=ingredients]').first.fill('2 poires')
        t.fill(lignes[1]+'\nRepos\n'+lignes[0])
        t.blur()
        compte([2,2,0,4])
        expect(p.locator('[data-detail=ingredients]').last).to_have_value('2 poires')
        t.fill(lignes[1]+'\n'+lignes[0])
        t.blur()
        compte([2,2,4])
        t.fill(lignes[1])
        t.blur()
        p.click('#editionFiche button.primary')
        expect(p.locator('#etatFiche')).to_contain_text('étapes retirées')
        t.fill(lignes[1]+'\n'+lignes[0])
        t.blur()
        compte([2,2,4])
        p.click('#editionFiche button.primary')
        expect(p.locator('.galerie').first.locator('.comptePhotos')).to_have_text('1 / 2')
        p.locator('#contenuLecture ol li').last.scroll_into_view_if_needed()
        expect(p.locator('.galerie').last.locator('.comptePhotos')).to_have_text('1 / 4')
        assert not erreurs,erreurs
        print(width,'OK')
        p.close()
    b.close()
