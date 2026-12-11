import { execFile } from "node:child_process";
import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const rootDir = fileURLToPath(new URL("../", import.meta.url));
const dataDir = path.join(rootDir, "src", "data");
const imagesDir = path.resolve(rootDir, "public", "images");
const DEFAULT_CONCURRENCY = 8;
const MAX_CONCURRENCY = 16;
const MAX_DELAY_MS = 5_000;
const REQUEST_TIMEOUT_MS = 30_000;
const MAX_ATTEMPTS = 2;

const requestedSeason = process.argv.find((arg) => arg.startsWith("--season="))?.split("=")[1];
const requestedKind = process.argv.find((arg) => arg.startsWith("--kind="))?.split("=")[1];
const forceDownload = process.argv.includes("--force");
// --reprocess：不对来源站发请求，只对已下载的本地文件重新套用尺寸上限（maxWidth）。
const reprocessOnly = process.argv.includes("--reprocess");
// 来源站对高频请求会返回 403（IP 封禁），需要时可用 --concurrency=2 --delay=300 降速。
const requestedConcurrency = Number(
  process.argv.find((arg) => arg.startsWith("--concurrency="))?.split("=")[1],
);
const CONCURRENCY =
  Number.isInteger(requestedConcurrency) && requestedConcurrency > 0
    ? Math.min(requestedConcurrency, MAX_CONCURRENCY)
    : DEFAULT_CONCURRENCY;
const requestedDelay = Number(
  process.argv.find((arg) => arg.startsWith("--delay="))?.split("=")[1],
);
const REQUEST_DELAY_MS =
  Number.isFinite(requestedDelay) && requestedDelay > 0
    ? Math.min(Math.round(requestedDelay), MAX_DELAY_MS)
    : 0;
const config = JSON.parse(await readFile(path.join(rootDir, "seasons.config.json"), "utf8"));
const seasonIds = requestedSeason
  ? config.seasons.filter((season) => season.id === requestedSeason).map((season) => season.id)
  : config.seasons.map((season) => season.id);
if (requestedSeason && seasonIds.length === 0) {
  throw new Error(`未知赛季：${requestedSeason}`);
}

const sources = [
  // S2 的 cardImage 是 607×848 的整张卡面（含卡名横幅与效果文字），放进方形图框会被裁掉上下、露出半截文字；
  // icon 才是与 S1 thumbnail 同构的方形头像/图标（900×900），卡片与详情抽屉统一取 icon。
  // S1 没有 cardImage，icon 要么不存在、要么与 thumbnail 相同，规则等价于原来的 thumbnail || image。
  { file: "heroes.json", kind: "hero", remote: (item) => item.icon || item.thumbnail || item.image },
  { file: "equipment.json", kind: "equipment", remote: (item) => item.icon || item.thumbnail || item.image },
  { file: "talents.json", kind: "talent", remote: (item) => item.icon || item.thumbnail || item.image },
  { file: "effects.json", kind: "effect", remote: (item) => item.icon || item.thumbnail || item.image },
  // S2 棋手的 avatar 只有 112×112，卡片里会发虚；优先用 900×900 的 portrait 作为主图。
  { file: "players.json", kind: "player", remote: (item) => item.portrait || item.avatar },
];
const activeSources = requestedKind
  ? sources.filter((source) => source.kind === requestedKind)
  : sources;
if (requestedKind && activeSources.length === 0) {
  throw new Error(`未知分类：${requestedKind}`);
}

function isWebpBuffer(buffer) {
  return (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  );
}

async function detectPillowWebp() {
  for (const pythonBin of ["python3", "python"]) {
    try {
      const { stdout } = await execFileAsync(
        pythonBin,
        ["-c", "from PIL import features; print('ok' if features.check('webp') else '')"],
        { timeout: 5000 },
      );
      if (stdout.trim() === "ok") return pythonBin;
    } catch {
      // try next python binary
    }
  }
  return null;
}

const pillowPythonBin = await detectPillowWebp();

async function transcodeToWebp(inputPath, outputPath, maxWidth) {
  if (!pillowPythonBin) return false;
  const script = [
    "import sys, shutil",
    "from PIL import Image",
    "src, dst, max_w = sys.argv[1], sys.argv[2], int(sys.argv[3])",
    "with Image.open(src) as img:",
    "    if max_w > 0 and img.width > max_w:",
    "        if img.mode not in ('RGB', 'RGBA'):",
    "            img = img.convert('RGBA' if 'A' in img.getbands() else 'RGB')",
    "        h = max(1, round(img.height * max_w / img.width))",
    "        img = img.resize((max_w, h), Image.Resampling.LANCZOS)",
    "        img.save(dst, format='WEBP', quality=84, method=6)",
    "    elif img.format == 'WEBP':",
    "        # 已在上限以内且已是 WebP：原样复制，避免二次有损编码",
    "        shutil.copyfile(src, dst)",
    "    else:",
    "        if img.mode not in ('RGB', 'RGBA'):",
    "            img = img.convert('RGBA' if 'A' in img.getbands() else 'RGB')",
    "        img.save(dst, format='WEBP', quality=84, method=6)",
  ].join("\n");
  await execFileAsync(
    pillowPythonBin,
    ["-c", script, inputPath, outputPath, String(maxWidth ?? 0)],
    { timeout: 30_000 },
  );
  return true;
}

async function readSeasonJson(seasonId, filename) {
  return JSON.parse(
    await readFile(path.join(dataDir, "seasons", seasonId, filename), "utf8"),
  );
}

function remoteUrl(value, season) {
  if (!value || typeof value !== "string") return null;
  if (/^https?:\/\//.test(value)) return value;
  return new URL(value, season.sourceUrl).href;
}

function resolveTarget(localPath, seasonId, fieldLabel = "localImage") {
  if (
    typeof localPath !== "string" ||
    !localPath.startsWith(`/images/${seasonId}/`) ||
    !localPath.endsWith(".webp")
  ) {
    throw new Error(`非法 ${fieldLabel}：${localPath ?? "缺失"}`);
  }
  const target = path.resolve(
    rootDir,
    "public",
    localPath.replace(/^\/+/, ""),
  );
  if (!target.startsWith(`${imagesDir}${path.sep}`)) {
    throw new Error(`图片目标越出 public/images：${target}`);
  }
  return target;
}

async function fileExists(target) {
  try {
    return (await stat(target)).isFile();
  } catch (error) {
    if (error?.code === "ENOENT") return false;
    throw error;
  }
}

async function fetchImage(url) {
  let lastError;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          Accept: "image/avif,image/webp,image/*,*/*;q=0.8",
          "User-Agent": "wanxiangqi-compendium-image-sync/1.0",
        },
        redirect: "follow",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!response.ok) {
        // 403/429 是来源站的限流或 IP 封禁信号，继续重试只会延长封禁，直接标记为整体停止。
        if (response.status === 403 || response.status === 429) originBlocked = true;
        throw new Error(`HTTP ${response.status} ${response.statusText}`.trim());
      }
      const bytes = await response.arrayBuffer();
      if (bytes.byteLength === 0) throw new Error("远程图片为空");
      return Buffer.from(bytes);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

const jobs = [];
let originBlocked = false;
for (const season of config.seasons.filter((entry) => seasonIds.includes(entry.id))) {
  for (const source of activeSources) {
    const items = await readSeasonJson(season.id, source.file);
    for (const item of items) {
      if (item.kind !== source.kind) {
        throw new Error(`${season.id}/${source.file} 中 ${item.id} 的 kind 应为 ${source.kind}`);
      }
      jobs.push({
        season: season.id,
        id: item.id,
        name: item.name,
        kind: item.kind,
        url: remoteUrl(source.remote(item), season),
        target: resolveTarget(item.localImage, season.id, "localImage"),
        // 方形头像在卡片与抽屉里最多显示到约 240 CSS px（2x 屏 480 设备像素），再大只是徒增体积。
        maxWidth: item.kind === "player" ? (item.portrait ? 450 : 360) : item.icon ? 480 : undefined,
      });
      if (item.localPoster) {
        jobs.push({
          season: season.id,
          id: `${item.id}-portrait`,
          name: `${item.name}立绘`,
          kind: item.kind,
          url: remoteUrl(item.poster, season),
          target: resolveTarget(item.localPoster, season.id, "localPoster"),
          maxWidth: 450,
        });
      }
    }
  }
}

await mkdir(imagesDir, { recursive: true });
const failures = [];
let downloaded = 0;
let skipped = 0;
let reprocessed = 0;
let completed = 0;
let cursor = 0;

async function processJob(job, index) {
  const label = `${job.season}/${job.kind}/${job.id}（${job.name}）`;
  let rawTemporary;
  let webpTemporary;
  try {
    if (!job.url) throw new Error("缺少远程图片 URL");
    await mkdir(path.dirname(job.target), { recursive: true });

    if (reprocessOnly) {
      if (!(await fileExists(job.target))) throw new Error("本地文件不存在，无法重处理");
      if (!pillowPythonBin || !(job.maxWidth > 0)) {
        skipped += 1;
        return;
      }
      rawTemporary = `${job.target}.${process.pid}.${index}.raw.tmp`;
      await writeFile(rawTemporary, await readFile(job.target));
      webpTemporary = `${job.target}.${process.pid}.${index}.tmp.webp`;
      await transcodeToWebp(rawTemporary, webpTemporary, job.maxWidth);
      await rm(rawTemporary, { force: true });
      rawTemporary = undefined;
      await rename(webpTemporary, job.target);
      webpTemporary = undefined;
      reprocessed += 1;
      return;
    }

    if (!forceDownload && (await fileExists(job.target))) {
      skipped += 1;
      return;
    }

    if (REQUEST_DELAY_MS > 0) {
      await new Promise((resolve) => setTimeout(resolve, REQUEST_DELAY_MS));
    }
    const bytes = await fetchImage(job.url);
    rawTemporary = `${job.target}.${process.pid}.${index}.raw.tmp`;
    await writeFile(rawTemporary, bytes);

    // 来源站图片本身多为 WebP；设置了 maxWidth 时也要重编码，否则尺寸上限对 WebP 源不生效。
    if (pillowPythonBin && (!isWebpBuffer(bytes) || job.maxWidth > 0)) {
      webpTemporary = `${job.target}.${process.pid}.${index}.tmp.webp`;
      await transcodeToWebp(rawTemporary, webpTemporary, job.maxWidth);
      await rm(rawTemporary, { force: true });
      rawTemporary = undefined;
      await rename(webpTemporary, job.target);
      webpTemporary = undefined;
    } else {
      await rename(rawTemporary, job.target);
      rawTemporary = undefined;
    }
    downloaded += 1;
  } catch (error) {
    failures.push({
      season: job.season,
      id: job.id,
      name: job.name,
      kind: job.kind,
      url: job.url,
      error: error instanceof Error ? error.message : String(error),
    });
    for (const tempFile of [rawTemporary, webpTemporary]) {
      if (tempFile) {
        // 临时路径由已校验的 job.target 派生，且仍位于 public/images 内。
        await rm(tempFile, { force: true }).catch(() => {});
      }
    }
    console.error(`失败 ${label}：${failures.at(-1).error}`);
  } finally {
    completed += 1;
    if (completed % 50 === 0 || completed === jobs.length) {
      console.log(`进度 ${completed}/${jobs.length}：新下载 ${downloaded}，跳过 ${skipped}，失败 ${failures.length}`);
    }
  }
}

async function worker() {
  while (!originBlocked) {
    const index = cursor;
    cursor += 1;
    if (index >= jobs.length) return;
    await processJob(jobs[index], index);
  }
}

console.log(
  `准备处理 ${jobs.length} 张主条目图片（赛季：${seasonIds.join("、")}），并发 ${CONCURRENCY}` +
    `${REQUEST_DELAY_MS > 0 ? `，请求间隔 ${REQUEST_DELAY_MS}ms` : ""}` +
    `${reprocessOnly ? "，仅重处理本地文件（不联网）" : ""}。`,
);
await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

console.log("\n图片处理完成");
if (originBlocked) {
  console.log("来源站返回 403/429（限流或 IP 封禁），已提前停止，避免继续触发封禁。");
  process.exitCode = 1;
}
console.log(`总数：${jobs.length}`);
console.log(`新下载：${downloaded}`);
if (reprocessOnly) console.log(`重处理：${reprocessed}`);
console.log(`已存在跳过：${skipped}`);
console.log(`成功可用（下载+跳过）：${downloaded + skipped}`);
console.log(`失败：${failures.length}`);
if (failures.length > 0) {
  console.log("失败清单：");
  for (const failure of failures) {
    console.log(`- ${failure.season}/${failure.kind}/${failure.id}（${failure.name}）\n  URL: ${failure.url ?? "缺失"}\n  原因: ${failure.error}`);
  }
}
