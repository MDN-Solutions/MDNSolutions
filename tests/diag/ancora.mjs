// A pergunta: no WebKit, um elemento que anda por transform, escolhido como âncora de rolagem, faz a página rolar sozinha?
import { webkit, chromium, firefox } from "playwright";
const html = (css) => `<!doctype html><meta charset=utf-8><style>*{margin:0}body{font:16px/1.5 sans-serif}.m{overflow:hidden}.l{height:60px;font-size:40px}${css}</style><div style="height:2000px">antes</div><div class=m><div class=l id=a>Um título que sobe</div></div><div id=b style="height:3000px">depois <span id=x>x</span></div>`;
for (const [nome, t] of Object.entries({ webkit, chromium, firefox })) {
  let b; try { b = await t.launch(); } catch (e) { console.log(nome, "não abriu"); continue; }
  for (const [caso, css] of [["sem nada", ""], ["overflow-anchor: none no que anda", ".m{overflow-anchor:none}"]]) {
    const p = await b.newPage({ viewport: { width: 1000, height: 700 } }); await p.setContent(html(css));
    const r = await p.evaluate(async () => { const q = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))), a = document.getElementById("a"), x = document.getElementById("x"), saida = [];
      for (const de of [58, 30, 20]) { a.style.transform = `translateY(${de}px)`; window.scrollTo(0, 1990); await q(); await q(); const antes = scrollY; a.style.transform = "none"; await q(); const soTransform = scrollY; x.textContent += "y"; document.body.offsetHeight; const comLayout = scrollY; await q(); saida.push(`andou ${de}px: rolagem ${antes} -> ${soTransform} -> ${comLayout} -> ${scrollY}`); window.scrollTo(0, 0); await q(); }
      return saida; });
    console.log(`${nome} ${b.version()} | ${caso}\n   ${r.join("\n   ")}`); await p.close();
  }
  await b.close();
}
