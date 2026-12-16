# Turns `npx expo export -p web --output-dir dist-web` into ONE self-contained HTML file
# (dist-web-single/index.html) so the playable preview can be hosted anywhere.
# Needs expo-router asyncRoutes=false (set in app.json) so there is a single JS bundle.
import re, base64, glob, os, sys
D='dist-web/'
html=open(D+'index.html').read()
js=open(glob.glob(D+'_expo/static/js/web/entry-*.js')[0]).read()
def data(path):
    ext=path.rsplit('.',1)[1]
    mime={'png':'image/png','ttf':'font/ttf'}[ext]
    return f'data:{mime};base64,'+base64.b64encode(open(D+path.lstrip('/'),'rb').read()).decode()
used=set(re.findall(r'"(/assets/assets/art/[^"]+\.png)"',js))|set(re.findall(r'"(/assets/node_modules/@expo-google-fonts/caveat-brush/[^"]+\.ttf)"',js))
for u in used: js=js.replace('"'+u+'"','"'+data(u)+'"')
js=js.replace('</script','<\\/script')
# keep the page's own URL out of the router: it must always start at "/"
boot='<script>try{history.replaceState(null,"","/")}catch(e){}</script>'
html=re.sub(r'<script src="[^"]*" defer></script>','',html)
html=html.replace('<title>A Five Focus</title>','<title>A Five Focus: playable web preview</title>\n    <meta name="claude:search" content="Playable web preview of A Five Focus, a study timer game. Focus to earn coins, repair a wrecked ship, grow a study buddy named Pip and plan exams. Painted, cozy ocean look, like a pet or island-builder game."/>')
html=html.replace('<meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />','<meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover" />')
html=html.replace('</head>','<style>html,body{background:#0B1B2B}#root{max-width:430px;margin:0 auto;background:#fff;position:relative;overflow:hidden}</style></head>')
html=html.replace('</body>',boot+'<script>'+js+'</script></body>')
os.makedirs('dist-web-single',exist_ok=True)
open('dist-web-single/index.html','w').write(html)
print(len(html)//1024,'KB; inlined',len(used),'assets')
