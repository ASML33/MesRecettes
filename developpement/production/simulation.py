from pathlib import Path
import sys
racine=Path(__file__).resolve().parent.parent
script=(racine/'tests/cuisine.py').read_text(encoding='utf8')
script=script.replace("Path(__file__).parent.parent/'webdev'","Path(sys.argv[1]).resolve()")
script=script.replace('mesrecettes-dev.simulation.workers.dev','mesrecettes.rondolat.com')
script=script.replace("    if not url.startswith(base):","    url=url.replace('https://mesrecettes-prod.laurent-068.workers.dev/',base)\n    if not url.startswith(base):")
script=script.replace("base+'retour-google'","base+'retour-google.html'").replace("base+'retour-google#","base+'retour-google.html#")
script=script.replace("body='<script src=\"/retour-google.js\"></script>'","body=(web/'retour-google.html').read_text(encoding='utf8')")
script=script.replace("'cuisine-test-v1'","'home'").replace("path=url[len(base):]","path=url[len(base):] or 'index.html'")
script=script.replace("base+'cuisine/'+('?session=onglet' if width==320 else '')","base")
script=script.replace('320,390,1366','320,390,580,720,761,1366').replace('p.set_default_timeout(4000)','p.set_default_timeout(10000)')
exec(compile(script,'parcours-production','exec'))
