"""Rendu audio local en mémoire, sans haut-parleur ni compte Google."""
from pathlib import Path
src=(Path(__file__).parent/'cuisine.py').read_text(encoding='utf8')
exec(compile(src.split('with sync_playwright()')[0],'simulation-cuisine','exec'))

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    p=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    erreurs=[]
    p.on('pageerror',lambda e:erreurs.append(str(e)))
    p.set_default_timeout(5000)
    p.context.route('**/*',repondre)
    p.clock.install()
    p.add_init_script("""
        window.AudioContext=class {
            constructor(){
                const ctx=window.rendu=new OfflineAudioContext(1,48000*3,48000)
                this.state='running'
                this.currentTime=0
                this.destination=ctx.destination
                this.createOscillator=()=>ctx.createOscillator()
                this.createGain=()=>ctx.createGain()
            }
        }
    """)
    def ouvrir():
        p.goto(base+'cuisine/#recette')
        p.click('#step2 .enter')
        p.click('#timed [data-edit=pear]')
        p.click('#setAlarm')
    def mesurer():
        return p.evaluate("""async()=>{
            const pcm=(await rendu.startRendering()).getChannelData(0)
            let peak=0,power=0,blocs=0,avant=false
            for(let i=0;i<pcm.length;i+=480){
                let max=0
                for(const x of pcm.subarray(i,i+480)){
                    max=Math.max(max,Math.abs(x))
                    power+=x*x
                }
                peak=Math.max(peak,max)
                if(!avant&&max>.01)blocs++
                avant=max>.01
            }
            return [blocs,peak,Math.sqrt(power/pcm.length)]
        }""")
    sons={}
    for mode,n in [('alternate',4),('classic',3),('bell',2)]:
        ouvrir()
        p.check('input[name=alarmTone][value='+mode+']')
        if mode=='alternate':
            assert p.locator('#alarmVolume').input_value()=='80'
            if os.getenv('CAPTURE'):
                p.screenshot(path=Path(os.environ['CAPTURE'])/'sonnerie-390.png')
        p.click('#previewAlarm')
        blocs,peak,rms=sons[mode]=mesurer()
        print(mode,blocs,round(peak,3),round(rms,3))
        assert blocs==n and 0.4<peak<1
        p.goto('about:blank')
    ouvrir()
    expect(p.locator('input[name=alarmTone]:checked')).to_have_value('bell')
    p.locator('#alarmVolume').fill('40')
    p.click('#previewAlarm')
    moitie=mesurer()
    print('Cloche à 40 %',moitie)
    assert abs(moitie[1]/sons['bell'][1]-.5)<.001
    p.goto('about:blank')
    ouvrir()
    expect(p.locator('#alarmVolume')).to_have_value('40')
    p.click('#alarmPanel [data-close]')
    p.click('#closeClock')
    p.click('#timed .startTimer[data-clock=pear]')
    p.clock.fast_forward(601000)
    expect(p.locator('#ring')).to_be_visible()
    blocs,peak,rms=mesurer()
    assert blocs==2 and abs(peak/sons['bell'][1]-.5)<.001
    p.click('#silence')
    expect(p.locator('#ring')).to_be_hidden()
    assert not erreurs,erreurs
    b.close()
    print('Volume, persistance, déclenchement et arrêt OK')
