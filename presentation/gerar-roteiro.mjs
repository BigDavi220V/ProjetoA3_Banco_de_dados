/**
 * Roteiro de bolso (A4, uma página por apresentador + uma página de como apresentar).
 * Lê o mesmo deck-content.json da apresentação, então roteiro e slide nunca divergem.
 *
 * Uso: node gerar-roteiro.mjs
 *      soffice --headless --convert-to pdf --outdir output output/Roteiro-de-Bolso.pptx
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import PptxGenJS from "pptxgenjs";

const here = dirname(fileURLToPath(import.meta.url));
const content = JSON.parse(readFileSync(resolve(here, "deck-content.json"), "utf8"));
const output = resolve(here, "output/Roteiro-de-Bolso.pptx");

const pptx = new PptxGenJS();
pptx.lang = "pt-BR";
pptx.theme = { headFontFace: "Aptos Display", bodyFontFace: "Aptos", lang: "pt-BR" };
pptx.defineLayout({ name: "A4_RETRATO", width: 8.27, height: 11.69 });
pptx.layout = "A4_RETRATO";

const C = {
  forest: "0B4F3D", green: "14755B", leaf: "2FA27B", mint: "DDF3E9",
  pale: "F2F8F5", ink: "17312B", muted: "66756F", line: "D6E3DD", white: "FFFFFF"
};
const S = pptx.ShapeType;
const M = 0.6;
const W = 8.27 - 2 * M;

function folha() {
  const slide = pptx.addSlide();
  slide.background = { color: C.white };
  slide.addShape(S.rect, { x: 0, y: 0, w: 0.12, h: 11.69, line: { color: C.forest, transparency: 100 }, fill: { color: C.forest } });
  slide.addShape(S.line, { x: M, y: 11.05, w: W, h: 0, line: { color: C.line, pt: 0.8 } });
  slide.addText("Roteiro de bolso · A3 Caderneta Digital da Criança", {
    x: M, y: 11.12, w: 5.6, h: 0.24, fontFace: "Aptos", fontSize: 8, color: C.muted, margin: 0, valign: "mid"
  });
  return slide;
}

function bloco(slide, titulo, y, altura) {
  slide.addText(titulo, {
    x: M, y, w: W, h: 0.26, fontFace: "Aptos", fontSize: 9, bold: true,
    color: C.ink, charSpacing: 1.4, margin: 0, valign: "mid"
  });
  slide.addShape(S.roundRect, {
    x: M, y: y + 0.3, w: W, h: altura, rectRadius: 0.06,
    line: { color: C.line, pt: 0.8 }, fill: { color: C.pale }
  });
  return y + 0.42;
}

/* --------------------------------------------------- página de abertura --- */

{
  const slide = folha();
  slide.addText("ROTEIRO DE BOLSO", {
    x: M, y: 0.7, w: W, h: 0.3, fontFace: "Aptos", fontSize: 9, bold: true, color: C.leaf, charSpacing: 1.8, margin: 0
  });
  slide.addText("Como apresentar sem ter decorado", {
    x: M, y: 1.0, w: W, h: 0.9, fontFace: "Aptos Display", fontSize: 25, bold: true, color: C.forest, margin: 0, valign: "top"
  });
  slide.addText("Seis pessoas, uma parte cada, de 45 a 60 segundos. O slide mostra o caminho; esta folha mostra a fala.", {
    x: M, y: 1.95, w: W, h: 0.6, fontFace: "Aptos", fontSize: 11.5, color: C.muted, margin: 0, valign: "top"
  });

  const passos = [
    ["1", "Fale devagar e em ordem", "O slide tem itens numerados: 01, 02, 03. Uma frase sua para cada item. Não pule e não volte."],
    ["2", "Aponte com a mão", "Ao falar do item 01, aponte para o 01 na tela. Isso mostra domínio do conteúdo, não leitura."],
    ["3", "Cite um número por parte", "Cada um tem um dado concreto: 8 eventos, 9 monitoramentos, 310 mil iterações, 14 testes. Número citado separa quem estudou de quem leu."],
    ["4", "Se travar, use a frase pronta", "Cada folha tem a linha SE TRAVAR, DIGA. Fale essa frase, respire e passe para o próximo."],
    ["5", "Pergunta difícil: responda curto", "Responda em uma frase. Se não souber, diga: não temos esse número agora, o grupo confirma e responde no fim. Nunca invente."]
  ];
  let y = 2.7;
  passos.forEach(([n, titulo, texto]) => {
    slide.addText(n, {
      x: M, y, w: 0.34, h: 0.34, fontFace: "Aptos", fontSize: 11, bold: true, color: C.white,
      align: "center", valign: "mid", margin: 0, shape: S.ellipse, fill: { color: C.green }, line: { color: C.green, pt: 0.5 }
    });
    slide.addText(titulo, {
      x: M + 0.5, y: y - 0.02, w: W - 0.5, h: 0.26, fontFace: "Aptos", fontSize: 11.5, bold: true, color: C.forest, margin: 0, valign: "mid"
    });
    slide.addText(texto, {
      x: M + 0.5, y: y + 0.26, w: W - 0.5, h: 0.6, fontFace: "Aptos", fontSize: 10, color: C.ink, margin: 0, valign: "top", lineSpacingMultiple: 0.95
    });
    y += 1.16;
  });

  slide.addShape(S.roundRect, { x: M, y: 8.72, w: W, h: 1.55, rectRadius: 0.08, line: { color: C.forest, transparency: 100 }, fill: { color: C.forest } });
  slide.addText("O QUE A BANCA VÊ", {
    x: M + 0.25, y: 8.9, w: W - 0.5, h: 0.22, fontFace: "Aptos", fontSize: 8.5, bold: true, color: C.white, charSpacing: 1.4, margin: 0
  });
  slide.addText("Se vocês sabem o que entra, o que sai e o que limita o projeto, parecem autores do trabalho. Se pularem o fluxo e inventarem número, parece cópia. Em dúvida, diga o que o sistema não faz.", {
    x: M + 0.25, y: 9.16, w: W - 0.5, h: 0.95, fontFace: "Aptos", fontSize: 10.5, color: "DDF3E9", margin: 0, valign: "top", lineSpacingMultiple: 0.98
  });
}

/* ------------------------------------------------------- página da parte --- */

content.slides.forEach((item) => {
  const slide = folha();
  slide.addText(`PARTE ${String(item.part).padStart(2, "0")} DE 06`, {
    x: M, y: 0.62, w: 3.4, h: 0.26, fontFace: "Aptos", fontSize: 9, bold: true, color: C.leaf, charSpacing: 1.8, margin: 0
  });
  slide.addText("45 a 60 segundos", {
    x: M + W - 2.0, y: 0.62, w: 2.0, h: 0.26, fontFace: "Aptos", fontSize: 9, color: C.muted, align: "right", margin: 0
  });
  slide.addText(item.title, {
    x: M, y: 0.92, w: W, h: 0.5, fontFace: "Aptos Display", fontSize: 20, bold: true, color: C.forest, margin: 0, valign: "top"
  });
  slide.addText(`O que está na tela: “${item.headline}”`, {
    x: M, y: 1.44, w: W, h: 0.34, fontFace: "Aptos", fontSize: 10.5, color: C.muted, margin: 0, valign: "top"
  });

  let y = bloco(slide, "1 · O QUE DIZER (leia em voz alta no ensaio)", 1.9, 2.5);
  slide.addText(item.notes, {
    x: M + 0.22, y, w: W - 0.44, h: 2.35, fontFace: "Aptos", fontSize: 11.5, color: C.ink, margin: 0, valign: "top", lineSpacingMultiple: 1.12
  });

  y = bloco(slide, "2 · COMPARAÇÃO, SE ALGUÉM FRANCAR A SOBRANCELHA", 4.66, 0.76);
  slide.addText(item.analogia, {
    x: M + 0.22, y, w: W - 0.44, h: 0.66, fontFace: "Aptos", fontSize: 10.5, color: C.ink, italic: true, margin: 0, valign: "top", lineSpacingMultiple: 0.98
  });

  y = bloco(slide, "3 · SE PERGUNTAREM", 5.68, 1.55);
  (item.qa || []).forEach(([pergunta, resposta], i) => {
    const linha = y + i * 0.8;
    slide.addText(pergunta, {
      x: M + 0.22, y: linha, w: W - 0.44, h: 0.24, fontFace: "Aptos", fontSize: 10.5, bold: true, color: C.green, margin: 0, valign: "mid"
    });
    slide.addText(resposta, {
      x: M + 0.22, y: linha + 0.24, w: W - 0.44, h: 0.48, fontFace: "Aptos", fontSize: 10, color: C.ink, margin: 0, valign: "top", lineSpacingMultiple: 0.96
    });
  });

  slide.addShape(S.roundRect, { x: M, y: 7.72, w: W, h: 1.1, rectRadius: 0.08, line: { color: C.leaf, pt: 1 }, fill: { color: C.mint } });
  slide.addText("SE TRAVAR, DIGA", {
    x: M + 0.22, y: 7.86, w: W - 0.44, h: 0.22, fontFace: "Aptos", fontSize: 8.5, bold: true, color: C.forest, charSpacing: 1.4, margin: 0
  });
  slide.addText(item.emergency, {
    x: M + 0.22, y: 8.12, w: W - 0.44, h: 0.56, fontFace: "Aptos", fontSize: 11.5, bold: true, color: C.forest, margin: 0, valign: "top", lineSpacingMultiple: 0.98
  });

  slide.addShape(S.roundRect, { x: M, y: 9.06, w: W, h: 0.86, rectRadius: 0.08, line: { color: C.line, pt: 0.8 }, fill: { color: C.white } });
  slide.addText("TRANSIÇÃO — última frase, passa a palavra", {
    x: M + 0.22, y: 9.18, w: W - 0.44, h: 0.2, fontFace: "Aptos", fontSize: 8.5, bold: true, color: C.muted, charSpacing: 1.2, margin: 0
  });
  slide.addText(item.transition, {
    x: M + 0.22, y: 9.42, w: W - 0.44, h: 0.4, fontFace: "Aptos", fontSize: 10.5, color: C.ink, margin: 0, valign: "top"
  });

  slide.addText(`${String(item.part).padStart(2, "0")} / 06`, {
    x: M + W - 0.6, y: 11.12, w: 0.6, h: 0.24, fontFace: "Aptos", fontSize: 8, bold: true, color: C.green, align: "right", margin: 0, valign: "mid"
  });
});

await pptx.writeFile({ fileName: output, compression: true });
console.log(`generated=${output}`);
