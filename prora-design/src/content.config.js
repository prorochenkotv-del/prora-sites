import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Кейси: один файл .md у папці src/content/work = один кейс на сайті.
// Файли, що починаються з «_», ігноруються (це шаблони).
const work = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/work' }),
  schema: z.object({
    title: z.string(),                 // назва проєкту
    client: z.string(),                // клієнт
    category: z.string(),              // ніша: «Розваги», «Бʼюті», ...
    year: z.number(),
    summary: z.string(),               // 1–2 речення для картки
    cover: z.string().optional(),      // шлях до картинки в public/, напр. /work/demafffia/cover.jpg
    accent: z.string().default('#FF4A1C'), // колір картки, якщо немає обкладинки
    url: z.string().optional(),        // посилання на живий сайт
    services: z.array(z.string()).default([]),
    results: z.array(z.object({ value: z.string(), label: z.string() })).default([]),
    order: z.number().default(100),    // менше число = вище в списку
    draft: z.boolean().default(false), // true = кейс схований
  }),
});

export const collections = { work };
