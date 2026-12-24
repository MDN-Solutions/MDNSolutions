/*
 * Os três desenhos de "Como funciona": o mesmo site à mão, na planta e pronto (quadro de 320 × 196; as cores estão em
 * css/sections/process.css). Ficam fora do HTML porque só interessam quando a seção chega perto: a primeira tela não
 * espera por eles.
 */
export const desenhos = {
  rascunho: `
    <path d="M9.7 12C108.3 12 214.3 12.6 311 12.1M309.4 12C311.1 69.8 310.3 129.2 310.3 184.1M310.6 183.4C210 183.9 105.9 184.8 9.2 183.6M10 185.2C11.1 128.3 10.7 67.5 9.9 10.5"/>
    <path d="M9 33.4C109.8 33.8 215 34.8 311 33.9M19 22.5C18.7 21.3 20.3 20.4 22 20C23.7 20 25 21.3 25 23.5C25 24.7 23.7 25.9 21.6 26C20.3 26 18.4 24.7 20.2 21.5M30 23.1C30.3 21.3 31.3 19.8 33 20C34.7 20 35.6 21.3 36 22.8C36 24.7 34.7 26.5 33.3 26C31.3 26 29.4 24.7 31.2 21.5M41 22.6C40.7 21.3 42.3 19.6 44 20C45.7 20 46.6 21.3 47 23.3C47 24.7 45.7 25.7 44.1 26C42.3 26 40.4 24.7 42.2 21.5"/>
    <path d="M25.4 44.5C31.1 44.5 36.5 45.8 42.8 44.5M42.5 43.2C42.2 47.9 42.5 51.5 41.9 56.2M42.4 54.7C36.9 54.5 31.3 54.8 24.1 54.4M26 56C25.6 52.2 26.4 47.9 26.5 43M206 51q4 -1.3 8 0.2q4 1.9 8 -0.3q4 -1.9 8 0.4M238 51q4 -1.6 8 -0.1q4 1.2 8 -0.5q4 -1.9 8 -0.3"/>
    <path d="M167.2 66.1C210.7 65.1 254.4 66.1 296.4 65.5M295.7 65.2C295.5 91 295 117 295.6 142.4M296.3 141.8C254.1 142.4 209.1 141.2 167.5 142.7M168.6 142.6C168.3 116.9 168.5 89.9 168.6 65"/>
    <path class="fino" d="M168.1 66.3C210.9 92 256.4 117.2 296.6 142.3M296.5 65.9C254 91.5 208.6 117.9 168.4 142.5"/>
    <path class="forte" d="M25.1 74.7C63.3 74.6 103.7 73.8 141 74.3M25 87.3C53.7 88.5 84.5 88.3 112.6 88"/>
    <path d="M26 102q5.8 -2.6 11.6 -0.2q5.8 1.6 11.6 -0.2q5.8 -2.3 11.6 -0.3q5.8 1.7 11.6 0.4q5.8 -2.3 11.6 -0.1q5.8 2.5 11.6 -0.2q5.8 -2.3 11.6 -0.3q5.8 2 11.6 0.3q5.8 -2.5 11.6 0.4M26 112q5.9 -2 11.7 0.1q5.9 1.9 11.7 -0.4q5.9 -2.1 11.7 0.3q5.9 2.5 11.7 0.2q5.9 -2.6 11.7 -0.2q5.9 1.7 11.7 -0q5.9 -1.8 11.7 -0.3"/>
    <path d="M25.1 123.7C45.7 123.1 65.8 124.8 87.6 124.7M86.1 123.4C85.3 129.5 85.1 136.2 86.4 141.6M86 141.2C66.5 141.7 46.2 141.4 25.4 141.2M25.6 140.9C25.4 135 25.7 129.8 26 123.4M38 133q4.5 -1.5 9 0.1q4.5 1.7 9 -0.1q4.5 -1.8 9 0.4q4.5 1.2 9 0.4"/>
    <path d="M24.7 154.2C53.9 154.8 83.8 155 111.1 153.8M109.6 153.4C110.5 160.6 110.9 170 110.4 177.4M112 175.7C81.9 175.1 52.7 176.1 25.6 176.5M25.3 177.7C25.3 168.4 26.6 160.2 25.4 153.5M118.8 154.5C146.7 155 175.2 153.4 204.2 154.6M203.3 153.2C203.1 160.8 202.7 169.7 203 177.2M205 176.7C174.6 176.1 145.9 176.2 118.4 176.1M119 176.2C119 169.2 118 161.1 119.4 152.5M211.7 153.7C239.6 154.7 270 153.9 297.5 153.5M296.2 153.9C295 160.6 295.4 169.4 295.5 177M296.9 175.4C268.3 175.5 238.2 176.1 211.5 175.5M211.9 176.9C212.3 169 212.1 161.8 211.5 152.8"/>
    <path class="nota" d="M20 133C18 117 92 114 95 131C97 149 24 152 19 136C17 128 40 119 62 118M97 128C112 118 121 113 134 112M127 107.5L134.5 112L128.5 118"/>
  `,

  planta: `
    <path class="eixo" d="M26 2V194M168 2V194M296 2V194M2 66H318M2 142H318"/>
    <rect x="10" y="12" width="300" height="172" rx="9"/><path d="M10 34H310"/>
    <rect x="26" y="45" width="16" height="10" rx="2"/><path d="M206 50H230M238 50H262M270 50H296"/>
    <rect x="168" y="66" width="128" height="76" rx="6"/><path class="fino" d="M168 66L296 142M296 66L168 142"/>
    <rect x="26" y="69" width="114" height="10" rx="2"/><rect x="26" y="83" width="86" height="10" rx="2"/>
    <path d="M26 102H130M26 111H108"/>
    <rect x="26" y="124" width="60" height="17" rx="8.5"/>
    <rect x="26" y="154" width="84" height="22" rx="4"/><rect x="119" y="154" width="84" height="22" rx="4"/><rect x="212" y="154" width="84" height="22" rx="4"/>
    <path class="cota" d="M168 60H296M168 57V63M296 57V63M302 66V142M299 66H305M299 142H305M26 148H110M26 145V151M110 145V151"/>
    <rect class="etiqueta" x="203" y="97.5" width="58" height="13" rx="6.5"/><text x="232" y="106.8">640 × 380</text><text x="133" y="150.6">3 colunas</text>
  `,

  pronta: `
    <rect class="pagina" x="10" y="12" width="300" height="172" rx="9"/>
    <path class="barra" d="M10 34V21a9 9 0 0 1 9-9h282a9 9 0 0 1 9 9v13z"/><g class="bolas"><circle cx="22" cy="23" r="2.6"/><circle cx="32" cy="23" r="2.6"/><circle cx="42" cy="23" r="2.6"/></g><rect class="endereco" x="104" y="18.5" width="112" height="9" rx="4.5"/>
    <rect class="acao" x="26" y="45" width="16" height="10" rx="2.5"/><rect class="texto" x="206" y="48" width="24" height="4" rx="2"/><rect class="texto" x="238" y="48" width="24" height="4" rx="2"/><rect class="texto" x="270" y="48" width="26" height="4" rx="2"/>
    <rect class="titulo" x="26" y="69" width="114" height="10" rx="3"/><rect class="titulo" x="26" y="83" width="86" height="10" rx="3"/>
    <rect class="texto" x="26" y="100" width="104" height="4" rx="2"/><rect class="texto" x="26" y="109" width="82" height="4" rx="2"/>
    <g class="botao"><rect class="acao" x="26" y="124" width="60" height="17" rx="8.5"/><rect class="claro" x="40" y="131" width="32" height="3.2" rx="1.6"/></g>
    <g class="foto"><rect class="foto__fundo" x="168" y="66" width="128" height="76" rx="6"/><circle class="foto__sol" cx="262" cy="90" r="11"/><path class="foto__morro" d="M168 128l30-26 24 19 22-15 52 34v-4 0a6 6 0 0 1-6 6H174a6 6 0 0 1-6-6z"/></g>
    <g class="cartao"><rect class="cartao__f" x="26" y="154" width="84" height="22" rx="5"/><rect class="cartao__i" x="32" y="159.5" width="11" height="11" rx="3"/><rect class="titulo" x="49" y="161" width="44" height="3.4" rx="1.7"/><rect class="texto" x="49" y="167" width="32" height="3" rx="1.5"/></g>
    <g class="cartao"><rect class="cartao__f" x="119" y="154" width="84" height="22" rx="5"/><rect class="cartao__i" x="125" y="159.5" width="11" height="11" rx="3"/><rect class="titulo" x="142" y="161" width="44" height="3.4" rx="1.7"/><rect class="texto" x="142" y="167" width="32" height="3" rx="1.5"/></g>
    <g class="cartao"><rect class="cartao__f" x="212" y="154" width="84" height="22" rx="5"/><rect class="cartao__i" x="218" y="159.5" width="11" height="11" rx="3"/><rect class="titulo" x="235" y="161" width="44" height="3.4" rx="1.7"/><rect class="texto" x="235" y="167" width="32" height="3" rx="1.5"/></g>
    <g class="zap"><circle cx="292" cy="166" r="10"/><path d="M288 169.4l-.9 2.6 2.7-.8a5 5 0 1 0-1.8-1.8z"/></g>
    <circle class="onda" cx="70" cy="133" r="9"/><path class="seta" d="M66 128l13.5 5.4-5.8 2-2.2 5.7z"/>
  `
};
