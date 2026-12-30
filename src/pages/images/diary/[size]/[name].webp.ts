// 日記の写真の軽い版。public/images/diary/ に画像を置けば、自動で作られる
import type { APIRoute } from 'astro';
import { LONG, photoNames, shrink, type Size } from '../../../../lib/photos';

export async function getStaticPaths() {
  const out = [];
  for (const name of photoNames()) {
    if (!await shrink(name, 's')) continue;
    for (const size of Object.keys(LONG)) out.push({ params: { size, name } });
  }
  return out;
}

export const GET: APIRoute = async ({ params }) => {
  const buf = await shrink(params.name!, params.size as Size);
  return buf
    ? new Response(new Uint8Array(buf), { headers: { 'Content-Type': 'image/webp' } })
    : new Response(null, { status: 404 });
};
