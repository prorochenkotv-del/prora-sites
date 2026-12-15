import sys
d='/home/user/kk4/'
sh=open(d+'src/shell.html').read()
meta=sys.argv[1] if len(sys.argv)>1 else 'preview'
m={'preview':'<meta name="claude:search" content="Журнал KUKU про ламінування вій у Києві: сторінки гортаються як справжній папір (WebGL), обкладинка, зміст на фото, до і після, реклама 1000 грн, правила, купон запису.">\n<meta name="robots" content="noindex,nofollow">','vercel':'<meta name="robots" content="noindex,nofollow">'}[meta]
out=sh.replace('<!--META-->',m).replace('/*FONTS*/',open(d+'src/fonts.css').read()).replace('/*PCSS*/',open(d+'src/pcss.css').read()).replace('<!--PAGES-->',open(d+'src/pages.html').read()).replace('/*JS*/',open(d+'src/app.js').read())
open(d+('index.html' if meta=='preview' else 'index-vercel.html'),'w').write(out)
print(len(out))
