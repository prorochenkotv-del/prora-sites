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

Отдельные репо (свои проекты Vercel): dimark-demo, soul-space-demo, format-demo, cube-remont-demo (закрыт, не выкладывать).
Ещё не перенесены: demafffia, prora-design (боевой сайт proradesign.com).

## Правила
- Выкладка (push в main) только после «да» Егора. Публикация = push.
- prora-design не трогать без отдельного «да».
- Каждой демо-странице `<meta name="robots" content="noindex,nofollow">` и robots.txt `Disallow: /`.
- Закрыть демо: `update_project` → `ssoProtection: {deploymentType: "all"}`. Открыть: обратно `all_except_custom_domains`.
- Клиентам отправлять только короткие ссылки `<проект>.vercel.app`; длинные с хешем закрыты защитой.
- Не коммитить `.env*`, `.vercel/`, ключи и токены.
- Перед показом: проверка на почерк ИИ и телефон 375px (скилл studio-design-references).
