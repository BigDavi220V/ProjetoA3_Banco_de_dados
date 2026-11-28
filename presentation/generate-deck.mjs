import { readFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import PptxGenJS from "pptxgenjs";

const here = dirname(fileURLToPath(import.meta.url));
const content = JSON.parse(readFileSync(resolve(here, "deck-content.json"), "utf8"));
const output = resolve(here, "output/A3-Caderneta-Digital-MongoDB.pptx");

const pptx = new PptxGenJS();
pptx.layout = "LAYOUT_WIDE";
pptx.author = "Equipe A3 — Caderneta Digital da Criança";
pptx.company = "Projeto acadêmico A3";
pptx.subject = "Caderneta Digital com MongoDB Atlas";
pptx.title = content.title;
pptx.lang = "pt-BR";
pptx.theme = {
  headFontFace: "Aptos Display",
  bodyFontFace: "Aptos",
  lang: "pt-BR"
};
pptx.defineLayout({ name: "A3_WIDE", width: 13.333, height: 7.5 });
pptx.layout = "A3_WIDE";

const C = {
  forest: "0B4F3D",
  green: "14755B",
  leaf: "2FA27B",
  mint: "DDF3E9",
  pale: "F2F8F5",
  cream: "FBFCFA",
  ink: "17312B",
  muted: "66756F",
  line: "D6E3DD",
  amber: "D58A2A",
  red: "B6433B",
  white: "FFFFFF"
};

const S = pptx.ShapeType;
const shadow = { type: "outer", color: "52756A", opacity: 0.15, blur: 2, angle: 45, distance: 1 };

function asset(name) {
  return resolve(here, "assets", basename(name));
}

function addBase(slide, item) {
  slide.background = { color: C.cream };
  slide.addShape(S.rect, { x: 0, y: 0, w: 0.16, h: 7.5, line: { color: C.forest, transparency: 100 }, fill: { color: C.forest } });
  slide.addText(`PARTE ${String(item.part).padStart(2, "0")} / 06`, {
    x: 0.55, y: 0.32, w: 2.0, h: 0.24, fontFace: "Aptos", fontSize: 9.5,
    bold: true, color: C.leaf, charSpacing: 1.6, margin: 0
  });
  slide.addText(item.title, {
    x: 0.55, y: 0.63, w: 7.8, h: 0.5, fontFace: "Aptos Display", fontSize: 25,
    bold: true, color: C.ink, margin: 0, breakLine: false
  });
  slide.addText(item.presenter.toUpperCase(), {
    x: 10.4, y: 0.39, w: 2.35, h: 0.22, fontFace: "Aptos", fontSize: 8.5,
    bold: true, color: C.muted, align: "right", charSpacing: 1.1, margin: 0
  });
  slide.addShape(S.line, { x: 0.55, y: 6.98, w: 12.2, h: 0, line: { color: C.line, pt: 0.8 } });
  slide.addText("A3 • CADERNETA DIGITAL MONGODB", {
    x: 0.55, y: 7.11, w: 4.2, h: 0.16, fontFace: "Aptos", fontSize: 7.5,
    color: C.muted, charSpacing: 1, margin: 0
  });
  slide.addText(String(item.part).padStart(2, "0"), {
    x: 12.2, y: 7.07, w: 0.55, h: 0.2, fontFace: "Aptos", fontSize: 8,
    bold: true, color: C.green, align: "right", margin: 0
  });
  slide.addNotes(`ROTEIRO — 45 A 60 SEGUNDOS\n\n${item.notes}\n\nSE TRAVAR, DIGA:\n${item.emergency}\n\nTRANSIÇÃO:\n${item.transition}`);
}

function addHeadline(slide, item, x, y, w, size = 27) {
  slide.addText(item.headline, {
    x, y, w, h: 1.15, fontFace: "Aptos Display", fontSize: size, bold: true,
    color: C.forest, breakLine: false, margin: 0, valign: "mid", fit: "shrink"
  });
}

function addChips(slide, bullets, x, y, maxW = 4.4) {
  let cx = x;
  let cy = y;
  bullets.forEach((bullet, index) => {
    const width = Math.min(maxW, Math.max(1.35, 0.095 * bullet.length + 0.52));
    if (cx + width > x + maxW) {
      cx = x;
      cy += 0.52;
    }
    slide.addShape(S.roundRect, {
      x: cx, y: cy, w: width, h: 0.38, rectRadius: 0.08,
      line: { color: index === 0 ? C.green : C.line, pt: 0.8 },
      fill: { color: index === 0 ? C.mint : C.white }
    });
    slide.addText(bullet, {
      x: cx + 0.1, y: cy + 0.055, w: width - 0.2, h: 0.2, fontFace: "Aptos",
      fontSize: 9, bold: true, color: C.ink, align: "center", margin: 0, fit: "shrink"
    });
    cx += width + 0.12;
  });
}

function addImageFrame(slide, path, x, y, w, h, options = {}) {
  slide.addShape(S.roundRect, {
    x, y, w, h, rectRadius: 0.12, line: { color: options.border || C.line, pt: 1 },
    fill: { color: C.white }, shadow
  });
  slide.addImage({
    path, x: x + 0.07, y: y + 0.07, w: w - 0.14, h: h - 0.14,
    sizing: { type: options.type || "cover", w: w - 0.14, h: h - 0.14 },
    rounding: false, transparency: options.transparency || 0
  });
}

function addSmallLabel(slide, text, x, y, w, dark = false) {
  slide.addShape(S.roundRect, {
    x, y, w, h: 0.3, rectRadius: 0.06, line: { color: dark ? C.forest : C.line, transparency: dark ? 100 : 0 },
    fill: { color: dark ? C.forest : C.white, transparency: dark ? 0 : 6 }
  });
  slide.addText(text, { x: x + 0.08, y: y + 0.07, w: w - 0.16, h: 0.13, fontSize: 7.5, bold: true, color: dark ? C.white : C.green, align: "center", margin: 0, fit: "shrink" });
}

function slideOne(item) {
  const slide = pptx.addSlide();
  addBase(slide, item);
  addHeadline(slide, item, 0.68, 1.54, 4.25, 31);
  slide.addText("CADERNETA DIGITAL DA CRIANÇA", {
    x: 0.7, y: 1.27, w: 3.8, h: 0.22, fontSize: 9, bold: true,
    color: C.leaf, charSpacing: 1.5, margin: 0
  });
  addChips(slide, item.bullets, 0.7, 3.22, 4.05);
  slide.addShape(S.roundRect, { x: 0.7, y: 4.55, w: 3.95, h: 1.05, rectRadius: 0.1, line: { color: C.mint, transparency: 100 }, fill: { color: C.pale } });
  slide.addText("PROBLEMA", { x: 0.93, y: 4.79, w: 0.9, h: 0.16, fontSize: 8, bold: true, color: C.red, charSpacing: 1, margin: 0 });
  slide.addText("Papel disperso. Informação difícil de acompanhar.", { x: 0.93, y: 5.04, w: 3.2, h: 0.28, fontSize: 13, bold: true, color: C.ink, margin: 0, fit: "shrink" });
  addImageFrame(slide, asset(item.sourceImages[0]), 5.35, 1.33, 7.38, 5.18);
  addSmallLabel(slide, "PAINEL OPERACIONAL", 10.45, 1.58, 1.85, true);
}

function slideTwo(item) {
  const slide = pptx.addSlide();
  addBase(slide, item);
  addHeadline(slide, item, 0.7, 1.28, 5.6, 25);
  addChips(slide, item.bullets, 0.7, 2.32, 5.15);

  const cards = [
    { x: 0.9, label: "ORIGEM", sub: "registros oficiais", color: C.pale },
    { x: 3.85, label: "FASTAPI", sub: "valida e normaliza", color: C.mint },
    { x: 6.8, label: "MONGODB", sub: "projeções e histórico", color: "CDEBDE" },
    { x: 9.75, label: "NEXT.JS", sub: "interface segura", color: C.pale }
  ];
  cards.forEach((card, index) => {
    if (index < cards.length - 1) slide.addShape(S.line, { x: card.x + 2.15, y: 4.36, w: 0.8, h: 0, line: { color: C.leaf, pt: 2, endArrowType: "triangle" } });
    slide.addShape(S.roundRect, { x: card.x, y: 3.5, w: 2.15, h: 1.7, rectRadius: 0.12, line: { color: index === 2 ? C.green : C.line, pt: index === 2 ? 1.5 : 1 }, fill: { color: card.color }, shadow: index === 2 ? shadow : undefined });
    slide.addShape(S.ellipse, { x: card.x + 0.77, y: 3.76, w: 0.6, h: 0.6, line: { color: C.green, transparency: 100 }, fill: { color: index === 2 ? C.forest : C.green } });
    slide.addText(String(index + 1), { x: card.x + 0.77, y: 3.92, w: 0.6, h: 0.16, fontSize: 10, bold: true, color: C.white, align: "center", margin: 0 });
    slide.addText(card.label, { x: card.x + 0.2, y: 4.52, w: 1.75, h: 0.2, fontSize: 10, bold: true, color: C.forest, align: "center", charSpacing: 0.6, margin: 0 });
    slide.addText(card.sub, { x: card.x + 0.15, y: 4.8, w: 1.85, h: 0.17, fontSize: 8, color: C.muted, align: "center", margin: 0, fit: "shrink" });
  });
  slide.addShape(S.roundRect, { x: 4.55, y: 5.72, w: 4.25, h: 0.62, rectRadius: 0.08, line: { color: C.forest, transparency: 100 }, fill: { color: C.forest } });
  slide.addText("BASE EXCLUSIVA  •  caderneta_digital", { x: 4.8, y: 5.92, w: 3.75, h: 0.18, fontSize: 10, bold: true, color: C.white, align: "center", margin: 0 });
}

function slideThree(item) {
  const slide = pptx.addSlide();
  addBase(slide, item);
  addHeadline(slide, item, 0.7, 1.28, 5.4, 24);
  addChips(slide, item.bullets, 0.7, 2.28, 5.1);

  addImageFrame(slide, asset(item.sourceImages[0]), 0.72, 3.25, 3.55, 2.9, { type: "cover", transparency: 8 });
  addSmallLabel(slide, "ORIGEM RELACIONAL PRESERVADA", 1.08, 5.55, 2.82, true);

  slide.addShape(S.ellipse, { x: 6.25, y: 3.42, w: 2.1, h: 2.1, line: { color: C.green, pt: 1.5 }, fill: { color: C.forest }, shadow });
  slide.addText("caderneta_\ndigital", { x: 6.54, y: 4.05, w: 1.52, h: 0.58, fontSize: 18, bold: true, color: C.white, align: "center", valign: "mid", margin: 0.02, breakLine: false });

  const nodes = [
    [4.85, 2.98, "eventos"], [8.55, 2.98, "recebimentos"],
    [4.72, 4.08, "crianças"], [8.68, 4.08, "monitoramentos"],
    [5.05, 5.4, "resumos"], [8.35, 5.4, "auditoria"],
    [6.22, 2.48, "usuários"], [7.28, 5.93, "regras"]
  ];
  nodes.forEach(([x, y, label]) => {
    slide.addShape(S.roundRect, { x, y, w: 1.55, h: 0.55, rectRadius: 0.08, line: { color: C.line, pt: 0.8 }, fill: { color: C.white }, shadow: { ...shadow, opacity: 0.08 } });
    slide.addText(label, { x: x + 0.08, y: y + 0.17, w: 1.39, h: 0.16, fontSize: 8.5, bold: true, color: C.green, align: "center", margin: 0, fit: "shrink" });
  });
  slide.addText("event_id  •  child_external_id  •  source_system", { x: 5.1, y: 6.48, w: 4.9, h: 0.18, fontSize: 8, color: C.muted, align: "center", charSpacing: 0.6, margin: 0 });
}

function slideFour(item) {
  const slide = pptx.addSlide();
  addBase(slide, item);
  addHeadline(slide, item, 0.7, 1.28, 5.1, 25);
  addChips(slide, item.bullets, 0.7, 2.28, 4.6);
  const controls = [
    ["01", "INTEGRAÇÃO", "X-API-Key"],
    ["02", "USUÁRIOS", "sessão HttpOnly"],
    ["03", "CONTROLE", "perfis + auditoria"]
  ];
  controls.forEach((row, index) => {
    const y = 3.18 + index * 0.98;
    slide.addShape(S.roundRect, { x: 0.72, y, w: 4.25, h: 0.76, rectRadius: 0.08, line: { color: index === 1 ? C.green : C.line, pt: 1 }, fill: { color: index === 1 ? C.mint : C.white } });
    slide.addText(row[0], { x: 0.94, y: y + 0.22, w: 0.4, h: 0.18, fontSize: 9, bold: true, color: C.leaf, margin: 0 });
    slide.addText(row[1], { x: 1.42, y: y + 0.18, w: 1.3, h: 0.22, fontSize: 10, bold: true, color: C.forest, margin: 0 });
    slide.addText(row[2], { x: 2.75, y: y + 0.18, w: 1.85, h: 0.22, fontSize: 10, color: C.ink, align: "right", margin: 0, fit: "shrink" });
  });
  addImageFrame(slide, asset(item.sourceImages[0]), 5.48, 1.42, 7.18, 5.18, { type: "cover" });
  addSmallLabel(slide, "TRIAGENS • AÇÕES AUDITÁVEIS", 9.55, 1.72, 2.5, true);
}

function slideFive(item) {
  const slide = pptx.addSlide();
  addBase(slide, item);
  addHeadline(slide, item, 0.7, 1.25, 6.2, 25);
  addChips(slide, item.bullets, 7.45, 1.48, 4.8);

  const images = item.sourceImages.map(asset);
  addImageFrame(slide, images[0], 0.7, 2.38, 5.4, 3.95, { type: "cover" });
  addSmallLabel(slide, "01  PAINEL", 0.98, 2.66, 1.35, true);
  addImageFrame(slide, images[3], 6.28, 2.38, 3.02, 1.86, { type: "cover" });
  addSmallLabel(slide, "02  TRIAGENS", 6.52, 2.64, 1.45, true);
  addImageFrame(slide, images[1], 9.48, 2.38, 3.18, 1.86, { type: "cover" });
  addSmallLabel(slide, "03  CONSULTA", 9.72, 2.64, 1.5, true);
  addImageFrame(slide, images[2], 6.28, 4.47, 6.38, 1.86, { type: "cover" });
  addSmallLabel(slide, "04  RELATÓRIOS", 6.52, 4.73, 1.65, true);
}

function slideSix(item) {
  const slide = pptx.addSlide();
  addBase(slide, item);
  addHeadline(slide, item, 0.7, 1.25, 6.2, 25);
  addChips(slide, item.bullets, 0.7, 2.26, 5.4);
  const metrics = [
    ["14", "testes da API"],
    ["OK", "TypeScript"],
    ["OK", "build Next.js"]
  ];
  metrics.forEach((metric, index) => {
    const x = 0.72 + index * 2.02;
    slide.addShape(S.roundRect, { x, y: 3.18, w: 1.82, h: 1.55, rectRadius: 0.12, line: { color: index === 0 ? C.green : C.line, pt: 1 }, fill: { color: index === 0 ? C.mint : C.white }, shadow: index === 0 ? shadow : undefined });
    slide.addText(metric[0], { x: x + 0.15, y: 3.48, w: 1.52, h: 0.48, fontSize: 27, bold: true, color: C.forest, align: "center", margin: 0 });
    slide.addText(metric[1], { x: x + 0.15, y: 4.14, w: 1.52, h: 0.19, fontSize: 8.5, bold: true, color: C.muted, align: "center", margin: 0, fit: "shrink" });
  });
  slide.addShape(S.roundRect, { x: 0.72, y: 5.1, w: 5.85, h: 0.84, rectRadius: 0.1, line: { color: C.forest, transparency: 100 }, fill: { color: C.forest } });
  slide.addText("Dados sintéticos. Outros bancos preservados.", { x: 1.02, y: 5.39, w: 5.25, h: 0.2, fontSize: 12, bold: true, color: C.white, align: "center", margin: 0 });
  addImageFrame(slide, asset(item.sourceImages[0]), 7.06, 1.36, 5.58, 4.98, { type: "cover", transparency: 2 });
  slide.addShape(S.ellipse, { x: 10.85, y: 5.26, w: 1.1, h: 1.1, line: { color: C.white, pt: 2 }, fill: { color: C.green }, shadow });
  slide.addText("✓", { x: 10.85, y: 5.47, w: 1.1, h: 0.48, fontSize: 27, bold: true, color: C.white, align: "center", margin: 0 });
}

const builders = [slideOne, slideTwo, slideThree, slideFour, slideFive, slideSix];
content.slides.forEach((item, index) => builders[index](item));

await pptx.writeFile({ fileName: output, compression: true });
console.log(`generated=${output}`);

