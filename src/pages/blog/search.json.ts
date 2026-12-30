// 記事の検索に使う本文。検索を開いたときだけ読み込まれる
import { getPosts } from '../../lib/posts';

export const GET = () => new Response(
  JSON.stringify(getPosts().map((p) => ({ u: p.url, x: p.text }))),
  { headers: { 'Content-Type': 'application/json' } },
);
