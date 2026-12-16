import { defineConfig } from "@playwright/test";

// CHROME_PATH: usa um Chrome já instalado (ex.: /usr/bin/google-chrome). Sem ele, usa o Chromium do Playwright.
const executablePath = process.env.CHROME_PATH;

export default defineConfig({
  testDir: "./e2e",
  outputDir: "./test-results",
  timeout: 60_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  workers: Number(process.env.WORKERS || 2),
  retries: 0,
  reporter: [["list"], ["./reporter.mjs"]],
  use: {
    baseURL: process.env.BASE_URL || "http://127.0.0.1:4173",
    browserName: "chromium",
    // Nada sai da máquina: o tráfego para fora do servidor local vai para um proxy inexistente (porta 9),
    // o que também barra pré-conexões especulativas do Chrome a links como wa.me. As navegações externas
    // que os testes conferem são interceptadas antes (helpers.mjs). Os casos de produção (PROD_URL) usam a rede.
    launchOptions: { ...(executablePath ? { executablePath } : {}), args: ["--dns-prefetch-disable", "--no-pings"], ...(process.env.PROD_URL ? {} : { proxy: { server: "http://127.0.0.1:9", bypass: "127.0.0.1,localhost" } }) },
    locale: "pt-BR",
    screenshot: "only-on-failure",
    serviceWorkers: "block"
  },
  webServer: process.env.BASE_URL ? undefined : {
    command: "node server.mjs",
    url: "http://127.0.0.1:4173/",
    reuseExistingServer: true,
    timeout: 20_000
  },
  projects: [{ name: "chromium" }]
});
