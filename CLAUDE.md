# prora-sites: правила

Репозиторий сайтов и демо студии Prora Design (Егор). Одна папка = один сайт = свой проект в Vercel.

## Vercel
- Команда: Egor, `team_jw7WsRH1dA07ZfZgdMG5b1X0` (slug `egor-085f`), план Hobby.
- У проекта Root Directory = папка сайта, Ignored Build Step = `git diff --quiet HEAD^ HEAD -- .`
  (проект пересобирается, только если изменилась его папка).
- Новый сайт: папка `<имя>-demo/` → `create_git_project` с `repo: prorochenkotv-del/prora-sites`,
  `rootDirectory: <папка>`, `projectName: <имя>-demo` → потом `update_project` с тем же Ignored Build Step.
- Существующий проект без Git к репо подключает только Егор: проект → Settings → Git → Connect → prora-sites.

## Папки
| Папка | Проект Vercel | Ссылка |
|---|---|---|
| tomkin-demo | tomkin-demo | tomkin-demo.vercel.app |
| interior-studio-demo | interior-studio-demo | prora-interior-demo.vercel.app (interior-studio-demo.vercel.app занят чужим сайтом), обезличенная копия tomkin для рассылки (фото Unsplash) |
| kuku-demo | kuku-demo-seven.vercel.app | журнал KUKU (Лера, ламинирование), с 16.12.2026 открыт по ссылке для проверки Лерой (noindex); собирается из src/ (см. src/README.md) |
| prora-design | prora-design (пока без Git) | proradesign.com, боевой сайт студии |
| demafffia | demafffia (пока без Git) | demafffia.vercel.app, сайт Артура (мафия) |

Отдельные репо (свои проекты Vercel): dimark-demo, soul-space-demo, format-demo, cube-remont-demo (закрыт, не выкладывать).

prora-design и demafffia: исходники восстановлены 14.12.2026 из последних production-деплоев Vercel
(дальше правим только здесь). Их проекты Vercel к репо ещё НЕ подключены и собираются старой
командой из кусочков. При подключении (делает Егор) в проекте поставить: Root Directory = папка,
Build Command = по умолчанию (`astro build`), Install = `npm install`, тот же Ignored Build Step.
Заявки идут через `api/lead.js`: переменные `TELEGRAM_BOT_TOKEN` и `TELEGRAM_CHAT_ID` живут только в Vercel.
Это живые сайты: noindex им не ставить.

## Правила
- Выкладка (push в main) только после «да» Егора. Публикация = push.
- prora-design не трогать без отдельного «да».
- Каждой демо-странице `<meta name="robots" content="noindex,nofollow">` и robots.txt `Disallow: /`.
- Закрыть демо: `update_project` → `ssoProtection: {deploymentType: "all"}`. Открыть: обратно `all_except_custom_domains`.
- Клиентам отправлять только короткие ссылки `<проект>.vercel.app`; длинные с хешем закрыты защитой.
- Не коммитить `.env*`, `.vercel/`, ключи и токены.
- Перед показом: проверка на почерк ИИ и телефон 375px (скилл studio-design-references).
