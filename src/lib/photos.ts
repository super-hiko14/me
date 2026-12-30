// 日記の写真。元の画像は 1 枚で 20MB を超えるものもあるので、
// 一覧用(s)と拡大用(l)の軽い画像をビルドのときに作る(src/pages/images/diary/[size]/[name].webp.ts)
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const PUBLIC = join(process.cwd(), 'public');
const DIR = '/images/diary/';
export const LONG = { s: 640, l: 1800 } as const;   // 長いほうの辺(px)
export type Size = keyof typeof LONG;

/** 画像の寸法(スマホ写真の回転も反映する)。ファイルがなければ null */
export async function measure(src: string): Promise<{ w: number; h: number } | null> {
  const file = join(PUBLIC, decodeURIComponent(src));
  if (!src.startsWith('/') || !existsSync(file)) return null;
  const m = await sharp(file).metadata();
  return (m.orientation ?? 1) >= 5 ? { w: m.height!, h: m.width! } : { w: m.width!, h: m.height! };
}

const made = new Map<string, Promise<Buffer | null>>();
/** 軽い画像を作る。読めない形式なら null(そのときは元の画像をそのまま使う) */
export function shrink(name: string, size: Size): Promise<Buffer | null> {
  const key = `${size}/${name}`;
  if (!made.has(key)) made.set(key, sharp(join(PUBLIC, DIR, name)).rotate()
    .resize({ width: LONG[size], height: LONG[size], fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 }).toBuffer().catch(() => null));
  return made.get(key)!;
}

export const photoNames = () => readdirSync(join(PUBLIC, DIR)).filter((n) => /\.(png|jpe?g|webp|gif|avif)$/i.test(n));

/** 日記に置く 1 枚ぶんの情報 */
export async function photo(src: string) {
  const size = await measure(src);
  if (!size) return null;
  const name = src.startsWith(DIR) ? src.slice(DIR.length) : '';
  const light = name && await shrink(name, 's');
  const at = (s: Size) => light ? `${DIR}${s}/${name}.webp` : src;
  return { ...size, thumb: at('s'), large: at('l') };
}
