import base64,re
import os
src=os.path.dirname(os.path.abspath(__file__))+'/'
t=open(src+'index.tpl.html').read()
f=lambda n: base64.b64encode(open(src+n,'rb').read()).decode()
core='\n'.join(open(src+n).read() for n in ['logic.js','render.js','icons.js','cards.js','levels.js'])
t=t.replace('/*FONT_LATIN*/',f('latin.woff2')).replace('/*FONT_LATINEXT*/',f('latinext.woff2'))
t=t.replace('/*CORE*/',core).replace('/*APP*/',open(src+'app.js').read()).replace('/*POP*/',open(src+'popstick.js').read())

open(os.path.join(src,'..','index.html'),'w').write(t)
print(len(t))
