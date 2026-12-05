import type { PrismaClient } from '@prisma/client';
import { NotFoundError } from '../utils/errors.js';

function toSummary(article: {
  slug: string;
  title: string;
  summary: string;
  category: string;
  tags: string[];
  readMinutes: number;
}) {
  return {
    slug: article.slug,
    title: article.title,
    summary: article.summary,
    category: article.category,
    tags: article.tags,
    readMinutes: article.readMinutes,
  };
}

export function createArticleService(db: PrismaClient) {
  return {
    async list(query?: string, category?: string) {
      const q = query?.trim();
      const [rows, categoryRows] = await Promise.all([
        db.educationalArticle.findMany({
          where: {
            published: true,
            category: category || undefined,
            OR: q
              ? [
                  { title: { contains: q, mode: 'insensitive' } },
                  { summary: { contains: q, mode: 'insensitive' } },
                  { body: { contains: q, mode: 'insensitive' } },
                  { category: { contains: q, mode: 'insensitive' } },
                ]
              : undefined,
          },
          orderBy: { title: 'asc' },
        }),
        db.educationalArticle.findMany({
          where: { published: true },
          select: { category: true },
          distinct: ['category'],
        }),
      ]);
      return {
        categories: categoryRows.map((row) => row.category).sort((a, b) => a.localeCompare(b, 'fa')),
        articles: rows.map(toSummary),
      };
    },

    async get(slug: string) {
      const article = await db.educationalArticle.findFirst({ where: { slug, published: true } });
      if (!article) throw new NotFoundError('مطلب آموزشی پیدا نشد.');
      return {
        ...toSummary(article),
        body: article.body,
        updatedAt: article.updatedAt.toISOString(),
        notice: 'این مطلب آموزشی است و بخشنامه یا شرط رسمی هیچ بانکی نیست.',
      };
    },
  };
}

export type ArticleService = ReturnType<typeof createArticleService>;
