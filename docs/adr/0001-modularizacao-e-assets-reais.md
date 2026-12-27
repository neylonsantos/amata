# ADR-0001: Modularização de A Mata com Three.js 0.182 e Assets Reais do Sempre Nove

- **Data:** 2026-12-27
- **Status:** aceita

## Contexto
`A Mata — 7 Itens Perdidos` existe hoje como um único arquivo HTML de ~3.100 linhas (`a_mata_7_itens_perdidos.html`) usando Three.js `r128`, áudio 100% sintetizado em Web Audio API e texturas geradas em Canvas 2D. Para incorporar as gravações reais (`.mp3`), texturas PBR reais (`.webp`), física de câmera, stealth completo e novos marcos no cenário sem explodir a complexidade de manutenção, o modelo monolítico impede paralelismo e dificulta depuração.

## Decisão
Modularizar o jogo em `index.html` + módulos ES em `js/` usando Three.js `0.182.0` via `importmap`, copiando para o repositório de *A Mata* os assets de áudio (`som/`), texturas PBR (`a/tex/`, `a/casa/`) e tipografia (`letra.css`) do projeto *Sempre Nove*. O arquivo original `a_mata_7_itens_perdidos.html` será preservado intacto como backup.

## Alternativas Consideradas
- **Manter arquivo único HTML:** descartada porque impede servir assets `.mp3`/`.webp` de forma limpa, inviabiliza paralelismo de desenvolvimento e dificulta manutenção.
- **Usar bundler (Vite/Webpack):** descartada porque o jogo é 100% estático e módulos ES nativos com `importmap` (como no *Sempre Nove*) permitem deploy direto no GitHub Pages / Cloudflare Pages sem etapa de build.

## Consequencias
- **Positivas:** salto imediato de realismo (áudio real + PBR), código dividido por responsabilidade (1 escritor por arquivo nos lotes), zero dependência de build e compatibilidade direta com hospedagem estática.
- **Trade-offs / riscos:** exige servidor HTTP local para testar (`python3 -m http.server`) por causa de CORS em ES modules, e aumenta o tamanho da pasta de ~132 KB para ~10–12 MB devido aos `.mp3` e `.webp` copiados.
