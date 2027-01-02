"""Galeries et aperçu papier sur le site DEV simulé, sans Drive."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
web=Path(__file__).parent.parent/'webdev'
base='https://mesrecettes-dev.simulation.workers.dev/'
def servir(route):
    url=route.request.url.split('?')[0]
    if not url.startswith(base):return route.abort()
    f=web/url[len(base):]
    if f.is_file():return route.fulfill(path=f)
    route.abort()
with sync_playwright() as pw:
    navigateur=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for width in [320,390,1366]:
        p=navigateur.new_page(viewport={'width':width,'height':810},has_touch=True,is_mobile=width<500)
        erreurs=[]
        p.on('pageerror',lambda e:erreurs.append(str(e)))
        p.set_default_timeout(5000)
        p.route('**/*',servir)
        p.goto(base+'cuisine/galeries.html')
        p.evaluate("window.print=()=>window.imprime=true")
        g=p.locator('#contenuLecture .galerie')
        expect(g.first.locator('.comptePhotos')).to_have_text('1 / 3')
        g.first.locator('.apresPhoto').click()
        expect(g.first.locator('.comptePhotos')).to_have_text('2 / 3')
        g.first.locator('.agrandirPhoto').click()
        p.keyboard.press('ArrowRight')
        expect(p.locator('.zoomGalerie .comptePhotos')).to_have_text('3 / 3')
        p.keyboard.press('Escape')
        expect(g.first.locator('.comptePhotos')).to_have_text('3 / 3')
        p.locator('#contenuLecture ol li').last.scroll_into_view_if_needed()
        expect(g).to_have_count(3)
        expect(g.last.locator('.apresPhoto')).to_have_count(0)
        g.nth(1).locator('.vignettePhoto').last.click()
        expect(g.nth(1).locator('.comptePhotos')).to_have_text('2 / 2')
        expect(g.first.locator('.comptePhotos')).to_have_text('3 / 3')
        assert p.locator('#ficheLecture').evaluate('d=>d.scrollWidth<=d.clientWidth+1')
        p.locator('#contenuLecture .partagerFiche').click()
        p.click('#imprimerSimple')
        expect(p.locator('[value=titre]')).to_be_disabled()
        expect(p.locator('[value=preparation]')).to_be_disabled()
        expect(p.locator('[value=photos]')).not_to_be_checked()
        grilles=p.locator('.choixPhotos')
        expect(grilles.first.locator(':checked')).to_have_count(1)
        grilles.first.locator('label').nth(1).click()
        grilles.first.locator('label').first.click()
        p.check('[value=photos]')
        grilles.last.locator('label').first.click()
        grilles.last.locator('label').last.click()
        assert p.locator('#choixImpression').evaluate('d=>d.scrollWidth<=d.clientWidth+1')
        p.click('#lancerImpression')
        assert p.evaluate('window.imprime')
        p.emulate_media(media='print')
        expect(p.locator('#papierFiche')).to_be_visible()
        expect(p.locator('#papierFiche canvas')).to_have_count(2)
        expect(p.locator('#papierFiche li').first.locator('canvas')).to_have_attribute('aria-label','Étape 1 · Photo 2')
        expect(p.locator('#papierFiche > .imagesPapier canvas')).to_have_attribute('aria-label','Présentation · Photo 2')
        expect(p.locator('dialog:visible')).to_have_count(0)
        assert not erreurs,erreurs
        pdf=p.pdf(format='A4')
        assert len(pdf)>20000,len(pdf)
        print(width,'galeries, agrandissement, sélection, PDF OK',len(pdf))
        p.close()
    navigateur.close()
