/* Link direto para uma pergunta (/duvidas/#preco-de-um-site): ela já aparece aberta. */
const abrir = () => { const alvo = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (alvo && alvo.matches("details")) alvo.open = true; };
window.addEventListener("hashchange", abrir);
abrir();
