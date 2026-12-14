// Серверна функція Vercel: приймає заявку з сайту і надсилає її в Telegram.
// Потрібні змінні оточення в налаштуваннях Vercel (Production і Preview):
//   TELEGRAM_BOT_TOKEN — токен бота від @BotFather
//   TELEGRAM_CHAT_ID   — id чату, куди слати заявки
const str = (v) => (typeof v === 'string' ? v.trim() : '');
const clip = (s) => s.slice(0, 800);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  if (str(body.website)) return res.status(200).json({ ok: true }); // пастка для ботів
  const name = str(body.name);
  const contact = str(body.contact);
  if (!name || !contact) return res.status(400).json({ ok: false, error: 'required' });

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.error('lead: TELEGRAM_BOT_TOKEN або TELEGRAM_CHAT_ID не задані');
    return res.status(503).json({ ok: false, error: 'not_configured' });
  }

  const business = str(body.business);
  const pkg = str(body.package);
  const level = str(body.level);
  const comment = str(body.comment);
  const source = str(body.source).slice(0, 100) || 'невідомо';
  const text = [
    '⛵ Нова заявка Prora Design',
    `Імʼя: ${clip(name)}`,
    `Контакт: ${clip(contact)}`,
    business && `Сфера: ${clip(business)}`,
    pkg && `Пакет: ${clip(pkg)}${level ? ` · ${clip(level)}` : ''}`,
    comment && `Задача: ${clip(comment)}`,
    `Джерело: ${source}`,
  ].filter(Boolean).join('\n');

  try {
    const tg = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
      signal: AbortSignal.timeout(8000),
    });
    if (!tg.ok) {
      console.error('lead: Telegram відповів помилкою', tg.status, await tg.text());
      return res.status(502).json({ ok: false });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('lead: не вдалося звʼязатися з Telegram', err);
    return res.status(502).json({ ok: false });
  }
}
