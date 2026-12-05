import { useEffect, useState } from 'react';
import { toPersianDigits } from '@vam/shared';
import { Banner, EmptyState, ListRow, SkeletonLines, TextField } from '@/components/ui';
import { errorText, useServices } from '@/lib/services';
import type { ArticleDetail, ArticleSummary } from '@/lib/models';
import { useNavigation } from '@/navigation/NavigationProvider';

export function EducationScreen() {
  const { push } = useNavigation();
  const { api } = useServices();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [articles, setArticles] = useState<ArticleSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (category) params.set('category', category);
      api<{ articles: ArticleSummary[]; categories: string[] }>(`/api/articles?${params.toString()}`, { auth: false })
        .then((response) => {
          setArticles(response.articles);
          setCategories(response.categories);
          setError(null);
        })
        .catch((reason) => setError(errorText(reason)));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [api, category, query]);

  return (
    <div className="stack">
      <Banner>مطالب این بخش آموزشی هستند و بخشنامه یا شرط رسمی هیچ بانکی نیستند.</Banner>
      <TextField label="جستجو" value={query} onChange={setQuery} hint="مثلاً بهره، قسط یا کارمزد" />
      <div className="chips">
        <button type="button" className="chip" aria-pressed={category === ''} onClick={() => setCategory('')}>همه</button>
        {categories.map((item) => (
          <button key={item} type="button" className="chip" aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>
        ))}
      </div>
      {error ? <Banner tone="danger">{error}</Banner> : null}
      {articles === null && !error ? <SkeletonLines /> : null}
      {articles?.length === 0 ? <EmptyState title="مطلبی پیدا نشد" body="عبارت دیگری را جستجو کنید." /> : null}
      {articles && articles.length > 0 ? (
        <div className="card">
          {articles.map((article) => (
            <ListRow
              key={article.slug}
              title={article.title}
              subtitle={article.summary}
              onClick={() => push({ name: 'article', slug: article.slug })}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function ArticleScreen() {
  const { current } = useNavigation();
  const slug = current.name === 'article' ? current.slug : '';
  const { api } = useServices();
  const [article, setArticle] = useState<ArticleDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return undefined;
    let active = true;
    api<ArticleDetail>(`/api/articles/${slug}`, { auth: false })
      .then((response) => { if (active) setArticle(response); })
      .catch((reason) => { if (active) setError(errorText(reason)); });
    return () => { active = false; };
  }, [api, slug]);

  if (error) return <Banner tone="danger">{error}</Banner>;
  if (!article) return <SkeletonLines />;
  return (
    <article className="stack">
      <Banner tone="warning">{article.notice}</Banner>
      <h2 className="section-title" style={{ margin: 0 }}>{article.title}</h2>
      <p className="muted tiny" style={{ margin: 0 }}>{article.category} · حدود {toPersianDigits(article.readMinutes)} دقیقه</p>
      <div className="card selectable prose">
        {article.body.split('\n\n').map((paragraph) => <p key={paragraph.slice(0, 24)} style={{ margin: 0 }}>{paragraph}</p>)}
      </div>
    </article>
  );
}
