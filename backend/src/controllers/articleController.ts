import type { RequestHandler } from 'express';
import type { ArticleService } from '../services/articles.js';

export function createArticleController(service: ArticleService) {
  return {
    list: (async (req, res) => {
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      const category = typeof req.query.category === 'string' ? req.query.category : undefined;
      res.json(await service.list(q, category));
    }) satisfies RequestHandler,

    get: (async (req, res) => {
      res.json(await service.get(String(req.params.slug)));
    }) satisfies RequestHandler,
  };
}
