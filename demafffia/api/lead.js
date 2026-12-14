// Серверная функция Vercel: принимает заявку с сайта и отправляет её в Telegram.
// Нужны переменные окружения в настройках Vercel:
//   TELEGRAM_BOT_TOKEN — токен бота от @BotFather
//   TELEGRAM_CHAT_ID   — id чата, куда слать заявки (Артур или группа)
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });

  const { name = '', contact = '', format = '', date = '', guests = '', comment = '', website = '' } = req.body || {};
  if (website) return res.status(200).json({ ok: true }); // ловушка для ботов
  if (!name.trim() || !contact.trim()) return res.status(400).json({ ok: false, error: 'required' });

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return res.status(503).json({ ok: false, error: 'not_configured' });

  const clip = (s) => String(s).slice(0, 500);
  const text = [
    '🎭 Нова заявка DE.MAFFFIA',
    `Ім'я: ${clip(name)}`,
    `Контакт: ${clip(contact)}`,
    format && `Формат: ${clip(format)}`,
    date && `Дата: ${clip(date)}`,
    guests && `Гостей: ${clip(guests)}`,
    comment && `Коментар: ${clip(comment)}`,
  ].filter(Boolean).join('\n');

  const tg = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text }),
  });
  return res.status(tg.ok ? 200 : 502).json({ ok: tg.ok });
}
