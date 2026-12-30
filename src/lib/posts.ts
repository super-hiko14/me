// ブログ記事の一覧を作る(一覧ページと記事ページの両方で使う)
export interface Post {
  url: string;
  slug: string;
  title: string;
  date: string;       // 2026.07.17
  category: string;
  excerpt: string;    // 本文の書き出し
  minutes: number;    // 読了時間(日本語 約500字/分)
  text: string;       // 本文(検索用)
}

interface Mod {
  frontmatter?: { title?: string; date?: string; category?: string; description?: string };
  rawContent?: () => string;
}

/** Markdown の記号を落として、ふつうの文章にする */
export function plainText(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/[*_~`|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function readingMinutes(md: string): number {
  return Math.max(1, Math.ceil(plainText(md).replace(/\s/g, '').length / 500));
}

// 記事 → レイアウト → この一覧 → 記事 …と輪になって読み込まれるので、
// 読み込んだ時点ではなく、ページを作るときに初めて一覧を作る
let cache: Post[] | null = null;

export function getPosts(): Post[] {
  return cache ??= build();
}

function build(): Post[] {
  const modules = import.meta.glob<Mod>('../pages/blog/*.md', { eager: true });
  return Object.entries(modules)
  .filter(([, m]) => m.frontmatter?.title)
  .map(([path, m]) => {
    const slug = path.match(/\/([^/]+)\.md$/)?.[1] ?? '';
    const raw = m.rawContent?.() ?? '';
    const body = plainText(raw);
    const text = m.frontmatter?.description ?? body;
    return {
      url: `/blog/${slug}/`,
      slug,
      title: m.frontmatter!.title!,
      date: m.frontmatter?.date ?? '',
      category: m.frontmatter?.category ?? '',
      excerpt: text.length > 90 ? text.slice(0, 90) + '…' : text,
      minutes: readingMinutes(raw),
      text: body,
    };
  })
  .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}
