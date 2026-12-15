Журнал KUKU на WebGL-движке (из теста Егора). Сборка: `python3 src/build.py vercel` (пути внутри скрипта под /home/user/kk4, поправить под себя) — склеивает shell.html + fonts.css + pcss.css + pages.html + app.js в index.html.
Страницы — обычный HTML (.pgw). При загрузке каждая снимается в текстуру через SVG foreignObject (шрифты и фото встраиваются data URL), в покое поверх текстуры лежит живая HTML-страница.
Шрифты пока временные (Yeseva One, Piazzolla, Oswald, Caveat), ждём KyivType Titling/Serif.
Vercel: проект kuku-demo, закрыт Vercel Authentication (ssoProtection all).
- Радиус изгиба: множители старта и финиша раздельные, к финишу R→0 (на компе мин. 0.01), последний кадр = состояние после finish().
