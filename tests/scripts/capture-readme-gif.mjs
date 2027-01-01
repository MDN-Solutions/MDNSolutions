import { chromium } from "@playwright/test";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDir, "../..");
const outputPath = path.join(repositoryRoot, "docs", "media", "site-overview.gif");
const targetUrl = process.env.SITE_URL || "https://www.mdnsolutions.com.br/";
const width = 960;
const height = 540;
const framesPerLeg = 16;
const frameRate = 8;

function requireCommand(command, installHint) {
  const result = spawnSync(command, ["-version"], { stdio: "ignore" });
  if (result.error || result.status !== 0) {
    throw new Error(`${command} não foi encontrado. Instale com: ${installHint}`);
  }
}

function runFfmpeg(args) {
  execFileSync("ffmpeg", args, { stdio: "inherit" });
}

async function main() {
  requireCommand("ffmpeg", "brew install ffmpeg (macOS), sudo dnf install ffmpeg (Fedora) ou sudo apt-get install ffmpeg (Debian/Ubuntu)");

  const tempDir = await mkdtemp(path.join(tmpdir(), "mdn-readme-gif-"));
  await mkdir(path.dirname(outputPath), { recursive: true });

  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1,
      reducedMotion: "no-preference",
    });
    page.setDefaultTimeout(15000);

    console.log(`Abrindo ${targetUrl}`);
    const response = await page.goto(targetUrl, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    if (!response || response.status() >= 400) {
      throw new Error(`A página respondeu com status ${response?.status() ?? "desconhecido"}.`);
    }

    await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
    await page.evaluate(() => document.fonts?.ready);
    await page.waitForTimeout(1200);

    const maxScroll = await page.evaluate(() =>
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
    );
    const positions = [];
    for (let i = 0; i < framesPerLeg; i += 1) {
      positions.push(Math.round((maxScroll * i) / (framesPerLeg - 1)));
    }
    for (let i = framesPerLeg - 2; i >= 0; i -= 1) {
      positions.push(positions[i]);
    }

    for (let index = 0; index < positions.length; index += 1) {
      const scrollY = positions[index];
      await page.evaluate((y) => window.scrollTo(0, y), scrollY);
      await page.waitForTimeout(150);
      await page.evaluate(async () => {
        const viewportImages = [...document.images].filter((image) => {
          const rect = image.getBoundingClientRect();
          return rect.bottom > 0 && rect.top < window.innerHeight;
        });
        await Promise.all(viewportImages.map((image) => image.decode().catch(() => {})));
      });
      const frameName = `frame-${String(index).padStart(3, "0")}.png`;
      await page.screenshot({
        path: path.join(tempDir, frameName),
        type: "png",
        fullPage: false,
      });
      process.stdout.write(`\rCapturando quadro ${index + 1}/${positions.length}`);
    }
    process.stdout.write("\n");

    const palettePath = path.join(tempDir, "palette.png");
    const framePattern = path.join(tempDir, "frame-%03d.png");
    const gifFilter = `fps=${frameRate},scale=${width}:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=112[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3`;

    runFfmpeg([
      "-y",
      "-framerate", String(frameRate),
      "-i", framePattern,
      "-vf", "fps=8,scale=960:-1:flags=lanczos,palettegen=max_colors=112",
      palettePath,
    ]);
    runFfmpeg([
      "-y",
      "-framerate", String(frameRate),
      "-i", framePattern,
      "-i", palettePath,
      "-lavfi", "fps=8,scale=960:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=3",
      "-loop", "0",
      outputPath,
    ]);

    const info = await stat(outputPath);
    console.log(`GIF criado: ${path.relative(repositoryRoot, outputPath)} (${Math.round(info.size / 1024)} KB)`);
    console.log("Confira a animação antes de adicioná-la ao Git/README.");
  } finally {
    if (browser) await browser.close().catch(() => {});
    await rm(tempDir, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(`Falha ao gerar o GIF: ${error.message}`);
  process.exitCode = 1;
});
