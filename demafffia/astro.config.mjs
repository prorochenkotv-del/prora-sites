import { defineConfig } from 'astro/config';

// Поменять на настоящий домен, когда он появится
export default defineConfig({
  site: 'https://demafffia.vercel.app',
  // Сторінки як veduchyi.html; на Vercel адреси без .html дає cleanUrls у vercel.json
  build: { format: 'file', inlineStylesheets: 'always' },
});
