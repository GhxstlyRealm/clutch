"""Build index.html from src/ (python3 build.py)."""
import os
here=os.path.dirname(os.path.abspath(__file__))
order=['engine.js','textures.js','map.js','models.js','game.js','ai.js','audio.js','render.js','sens.js','binds.js','touch.js','net.js','cloud.js','career.js','social.js','ui.js']
js='\n'.join(open(os.path.join(here,'src',f)).read() for f in order)
html=open(os.path.join(here,'src','template.html')).read().replace('/*__JS__*/',js)
open(os.path.join(here,'index.html'),'w').write(html)
print('index.html',len(html),'bytes')
