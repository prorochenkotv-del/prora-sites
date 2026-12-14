import { defineConfig } from 'astro/config';

// Поменять на настоящий домен, когда он появится (например https://proradesign.com)
export default defineConfig({
  site: 'https://proradesign.com',
  trailingSlash: 'always',
  // Стилі вбудовуємо в сторінку: телефон не чекає окремого файлу перед показом
  build: { inlineStylesheets: 'always' },
});
