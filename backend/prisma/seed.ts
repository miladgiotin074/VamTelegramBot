import { PrismaClient } from '@prisma/client';
import { articles } from './articles.js';

const prisma = new PrismaClient();

async function main() {
  for (const article of articles) {
    await prisma.educationalArticle.upsert({
      where: { slug: article.slug },
      create: article,
      update: {
        title: article.title,
        summary: article.summary,
        body: article.body,
        category: article.category,
        tags: article.tags,
        readMinutes: article.readMinutes,
        published: true,
      },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error(error instanceof Error ? error.message : 'seed failed');
    await prisma.$disconnect();
    process.exit(1);
  });
