import base64,os,re
D=os.path.dirname(os.path.abspath(__file__))
src=os.path.join(D,'src')+'/'
t=open(src+'index.tpl.html').read()
f=lambda n: base64.b64encode(open(os.path.join(D,'font',n),'rb').read()).decode()
core='\n'.join(open(src+n).read() for n in ['logic.js','render.js','scene.js','icons.js','levels.js'])
t=t.replace('/*FONT_LATIN*/',f('latin.woff2')).replace('/*FONT_LATINEXT*/',f('latinext.woff2'))
w3=os.path.join(D,'src3d','w3d.bundle.js')
w3d=open(w3).read() if os.path.exists(w3) else ''
t=t.replace('/*W3D*/',w3d.replace('</script','<\\/script'))
t=t.replace('/*CORE*/',core).replace('/*APP*/',open(src+'app.js').read())
open(os.path.join(D,'..','index.html'),'w').write(t)
print(len(t))
