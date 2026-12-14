// Главные данные студии. Поменяли тут — поменялось на всём сайте.
// ЗАГЛУШКИ: telegram, instagram и email нужно заменить на настоящие.
export const site = {
  name: 'Prora Design',
  short: 'Prora',
  logoSub: 'design', // друге слово в логотипі
  founder: 'Єгор Пророченко',
  city: 'Київ',
  email: '', // поки немає робочої пошти; коли зʼявиться, вписати сюди — вона сама зʼявиться на сайті
  telegram: 'https://t.me/prora_design', // порожньо = Telegram ніде не показується; вставити https://t.me/нік, коли буде робочий акаунт
  telegramLabel: '@prora_design',
  phone: '+380734106657',
  phoneLabel: '+380 73 410 66 57',
  instagram: 'https://www.instagram.com/proradesign/', // порожньо = Instagram ніде не показується; вставити посилання, коли буде робочий акаунт
};

export const nav = [
  { href: '/services/', label: 'Послуги' },
  { href: '/work/', label: 'Кейси' },
  { href: '/pricing/', label: 'Ціни' },
  { href: '/about/', label: 'Студія' },
  { href: '/sketch/', label: 'Ескіз сайту' },
  { href: '/contact/', label: 'Контакти' },
];
