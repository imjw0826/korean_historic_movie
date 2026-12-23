// 왓챠 CDN 포스터를 public/posters/에 받아 두고 catalog.json이 저장소 안의 파일을 가리키게 한다.
// 왓챠 포스터 주소에는 서명값(jwt)이 붙어 있어 언젠가 만료될 수 있기 때문이다.
// 사용: node scripts/cache-posters.mjs   (이미 받은 포스터는 건너뜀, --force 로 다시 받기)
import { mkdir, readFile, writeFile, access } from "node:fs/promises";

const catalogPath = new URL("../src/catalog.json", import.meta.url);
const postersDir = new URL("../public/posters/", import.meta.url);
const force = process.argv.includes("--force");

const extFor = (contentType, url) => {
  if (/webp/.test(contentType)) return "webp";
  if (/png/.test(contentType)) return "png";
  if (/jpe?g/.test(contentType) || /\.jpe?g(\?|$)/i.test(url)) return "jpg";
  return null;
};

const exists = async (url) => access(url).then(() => true, () => false);

const main = async () => {
  const movies = JSON.parse(await readFile(catalogPath, "utf8"));
  await mkdir(postersDir, { recursive: true });
  let saved = 0;
  let skipped = 0;
  const failed = [];

  for (const movie of movies) {
    const source = movie.posterSourceUrl ?? movie.posterUrl;
    if (!/^https?:\/\//.test(source)) {
      skipped += 1;
      continue;
    }
    if (!force && movie.posterUrl.startsWith("posters/") && (await exists(new URL(movie.posterUrl.slice(8), postersDir)))) {
      skipped += 1;
      continue;
    }
    try {
      const response = await fetch(source, { headers: { "User-Agent": "korean-historic-movie-poster-cache" } });
      const type = response.headers.get("content-type") ?? "";
      const ext = extFor(type, source);
      if (!response.ok || !ext) throw new Error(`${response.status} ${type}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length < 2000) throw new Error(`too small (${bytes.length} bytes)`);
      const file = `${movie.id.replace(/[^\p{L}\p{N}_-]+/gu, "-")}.${ext}`;
      await writeFile(new URL(file, postersDir), bytes);
      movie.posterSourceUrl = source;
      movie.posterUrl = `posters/${file}`;
      saved += 1;
    } catch (error) {
      failed.push(`${movie.title}: ${error.message}`);
    }
  }

  await writeFile(catalogPath, `${JSON.stringify(movies, null, 2)}\n`);
  console.log(`saved ${saved}, skipped ${skipped}, failed ${failed.length}`);
  for (const line of failed) console.log(`  - ${line}`);
  if (failed.length) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
