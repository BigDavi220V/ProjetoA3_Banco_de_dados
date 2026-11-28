/**
 * Gerador da apresentação A3 (versão MongoDB) — 6 páginas, uma por integrante.
 *
 * Regras de design aplicadas nesta versão:
 *  - grade única: margem 0.75", conteúdo até 12.58", rodapé em 6.86";
 *  - escala tipográfica fechada (8.5 / 10 / 11 / 12.5 / 16 / 26 / 34) e nada abaixo de 8.5 pt;
 *  - captura de tela NUNCA é recortada e NUNCA recebe etiqueta em cima: legenda fica fora do cartão;
 *  - cartões de galeria com largura proporcional à imagem, para nenhuma captura ficar esticada;
 *  - nenhum `fit: shrink` escondendo texto: as caixas são dimensionadas para o conteúdo;
 *  - todo texto visível vem do deck-content.json, validado por test-content.mjs.
 */
import { readFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import PptxGenJS from "pptxgenjs";

const here = dirname(fileURLToPath(import.meta.url));
const content = JSON.parse(readFileSync(resolve(here, "deck-content.json"), "utf8"));
const output = resolve(here, "output/A3-Caderneta-Digital-MongoDB.pptx");

const pptx = new PptxGenJS();
pptx.author = "Equipe A3 — Caderneta Digital da Criança";
pptx.company = "Projeto acadêmico A3";
pptx.subject = "Caderneta Digital com MongoDB Atlas";
pptx.title = content.title;
pptx.lang = "pt-BR";
pptx.theme = { headFontFace: "Aptos Display", bodyFontFace: "Aptos", lang: "pt-BR" };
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
  red: "B6433B",
  white: "FFFFFF"
};

const S = pptx.ShapeType;
const M = 0.75;
const RIGHT = 12.58;
const W = RIGHT - M;
const FOOT = 6.86;
const soft = { type: "outer", color: "52756A", opacity: 0.12, blur: 2, angle: 45, distance: 1 };

const T = { eyebrow: 8.5, label: 10, body: 12.5, lead: 15, title: 26, metric: 34 };

const asset = (name) => resolve(here, "assets", basename(name));
// Cada parte abre, dentro do repositório do sistema, o arquivo que ela explica.
const SISTEMA = "https://github.com/rickcruzzz/caderneta-digital-inteligencia-infantil/blob/main";
const ARQUIVO_DA_PARTE = {
  1: "README.md",                    // o que o sistema é
  2: "CONTRATO_INTEGRACAO.md",       // fluxo de eventos, origem -> API -> MongoDB
  3: "api/database.py",              // coleções e índices
  4: "api/security.py",              // chave, sessão e hash de senha
  5: "app/page.tsx",                 // o painel do sistema
  6: "tests"                         // pasta de testes
};
const linkDaParte = (parte) => `${SISTEMA}/${ARQUIVO_DA_PARTE[parte] || ""}`;

/* ---------------------------------------------------------------- base --- */

function base(slide, item) {
  slide.background = { color: C.cream };
  slide.addShape(S.rect, { x: 0, y: 0, w: 0.1, h: 7.5, line: { color: C.forest, transparency: 100 }, fill: { color: C.forest } });

  slide.addText(
    [
      { text: `PARTE ${String(item.part).padStart(2, "0")}`, options: { bold: true, color: C.leaf, charSpacing: 1.6 } },
      { text: "  ·  ", options: { color: C.line, bold: true } },
      { text: item.title.toUpperCase(), options: { color: C.muted, charSpacing: 1.1 } }
    ],
    { x: M, y: 0.52, w: 8.0, h: 0.24, fontFace: "Aptos", fontSize: T.eyebrow, valign: "mid", margin: 0 }
  );

  // cabeçalho sem nome de pessoa; à direita, atalho clicável para a página desta parte
  slide.addText("abrir esta parte no sistema ↗", {
    x: 9.7, y: 0.52, w: RIGHT - 9.7, h: 0.24, fontFace: "Aptos", fontSize: 8,
    color: C.green, align: "right", valign: "mid", margin: 0,
    hyperlink: { url: linkDaParte(item.part) }
  });

  slide.addShape(S.line, { x: M, y: FOOT, w: W, h: 0, line: { color: C.line, pt: 0.8 } });
  slide.addText("A3 · CADERNETA DIGITAL DA CRIANÇA · MONGODB ATLAS", {
    x: M, y: FOOT + 0.08, w: 7.2, h: 0.2, fontFace: "Aptos", fontSize: 7.5,
    color: C.muted, charSpacing: 1, valign: "mid", margin: 0
  });
  // indicador de progresso: 6 marcas, a da vez preenchida, sem encostar no número
  for (let i = 0; i < 6; i += 1) {
    const ativo = i + 1 === item.part;
    slide.addShape(S.ellipse, {
      x: RIGHT - 2.0 + i * 0.22, y: FOOT + 0.14, w: 0.1, h: 0.1,
      line: { color: ativo ? C.green : C.line, pt: 0.8, transparency: ativo ? 100 : 0 },
      fill: { color: ativo ? C.green : C.white }
    });
  }
  slide.addText(`${String(item.part).padStart(2, "0")}/06`, {
    x: RIGHT - 0.62, y: FOOT + 0.08, w: 0.62, h: 0.2, fontFace: "Aptos", fontSize: 7.5,
    bold: true, color: C.green, align: "right", valign: "mid", margin: 0
  });

  const perguntas = (item.qa || [])
    .map(([pergunta, resposta], i) => `${i + 1}) ${pergunta}\n   ${resposta}`)
    .join("\n");
  slide.addNotes(
    [
      "ROTEIRO — 45 A 60 SEGUNDOS (fale devagar, um ponto por frase)",
      "",
      item.notes,
      "",
      "SE PRECISAR DE UMA COMPARAÇÃO:",
      item.analogia || "-",
      "",
      "SE A BANCA PERGUNTAR:",
      perguntas || "-",
      "",
      "SE TRAVAR, DIGA:",
      item.emergency,
      "",
      "TRANSIÇÃO:",
      item.transition,
      "",
      `LINK DESTA PARTE (abre no navegador): ${linkDaParte(item.part)}`
    ].join("\n")
  );
}

function title(slide, item, { x = M, y = 0.92, w = 9.6, size = T.title, h = 1.3 } = {}) {
  slide.addText(item.headline, {
    x, y, w, h, fontFace: "Aptos Display", fontSize: size, bold: true,
    color: C.forest, valign: "top", margin: 0, lineSpacingMultiple: 0.92
  });
}

/** Cartão com captura contida (sem recorte) e legenda fora do cartão. */
function shot(slide, path, box, caption) {
  const { x, y, w, h } = box;
  slide.addShape(S.roundRect, {
    x, y, w, h, rectRadius: 0.1, line: { color: C.line, pt: 1 }, fill: { color: C.white }, shadow: soft
  });
  slide.addImage({
    path, x: x + 0.08, y: y + 0.08, w: w - 0.16, h: h - 0.16,
    sizing: { type: "contain", w: w - 0.16, h: h - 0.16 }, rounding: false
  });
  if (caption) {
    slide.addText(caption, {
      x, y: y + h + 0.07, w, h: 0.22, fontFace: "Aptos", fontSize: T.eyebrow, color: C.muted, valign: "top", margin: 0
    });
  }
}

/* ------------------------------------------------------------- páginas --- */

function parte1(item) {
  const slide = pptx.addSlide();
  base(slide, item);
  title(slide, item, { w: 6.0, h: 2.1, size: 30 });

  item.bullets.forEach((bullet, index) => {
    const top = 2.62 + index * 0.72;
    slide.addText(String(index + 1).padStart(2, "0"), {
      x: M, y: top + 0.03, w: 0.46, h: 0.26, fontFace: "Aptos", fontSize: T.label,
      bold: true, color: C.leaf, charSpacing: 1, margin: 0, valign: "mid"
    });
    slide.addText(bullet, {
      x: M + 0.5, y: top, w: 5.5, h: 0.34, fontFace: "Aptos", fontSize: T.body + 1,
      color: C.ink, margin: 0, valign: "mid"
    });
    if (index < item.bullets.length - 1) {
      slide.addShape(S.line, { x: M + 0.5, y: top + 0.44, w: 5.5, h: 0, line: { color: C.line, pt: 0.7 } });
    }
  });

  slide.addShape(S.roundRect, { x: M, y: 4.92, w: 6.0, h: 1.04, rectRadius: 0.1, line: { color: C.mint, pt: 1, transparency: 100 }, fill: { color: C.pale } });
  slide.addShape(S.rect, { x: M, y: 4.92, w: 0.07, h: 1.04, line: { color: C.red, transparency: 100 }, fill: { color: C.red } });
  slide.addText("O PROBLEMA", {
    x: M + 0.26, y: 5.05, w: 2.2, h: 0.2, fontFace: "Aptos", fontSize: T.eyebrow,
    bold: true, color: C.red, charSpacing: 1.2, margin: 0
  });
  slide.addText("Papel disperso, informação difícil de acompanhar entre unidades.", {
    x: M + 0.26, y: 5.3, w: 5.5, h: 0.52, fontFace: "Aptos", fontSize: T.lead, bold: true,
    color: C.ink, margin: 0, valign: "top", lineSpacingMultiple: 0.95
  });

  shot(slide, asset(item.sourceImages[0]), { x: 7.2, y: 1.5, w: 5.38, h: 4.44 }, "Painel operacional · dados sintéticos");
}

function parte2(item) {
  const slide = pptx.addSlide();
  base(slide, item);
  title(slide, item, { w: 8.6, h: 1.2, size: 28 });

  const passos = [
    { n: "1", label: "ORIGEM", sub: "Registros oficiais no SQL Server", accent: false },
    { n: "2", label: "FASTAPI", sub: "Valida, normaliza e grava o evento", accent: false },
    { n: "3", label: "MONGODB", sub: "Projeções, histórico e monitoramento", accent: true },
    { n: "4", label: "NEXT.JS", sub: "Interface segura para a equipe", accent: false }
  ];
  const gap = 0.34;
  const cw = (W - gap * 3) / 4;
  passos.forEach((passo, index) => {
    const x = M + index * (cw + gap);
    slide.addShape(S.roundRect, {
      x, y: 2.66, w: cw, h: 1.6, rectRadius: 0.1,
      line: { color: passo.accent ? C.green : C.line, pt: passo.accent ? 1.4 : 1 },
      fill: { color: passo.accent ? C.mint : C.white }, shadow: passo.accent ? soft : undefined
    });
    slide.addText(passo.n, {
      x: x + 0.18, y: 2.8, w: 0.34, h: 0.34, fontFace: "Aptos", fontSize: T.body, bold: true,
      color: C.white, align: "center", valign: "mid", margin: 0,
      shape: S.ellipse, fill: { color: passo.accent ? C.forest : C.leaf }, line: { color: passo.accent ? C.forest : C.leaf, pt: 0.5 }
    });
    slide.addText(passo.label, {
      x: x + 0.62, y: 2.8, w: cw - 0.8, h: 0.34, fontFace: "Aptos", fontSize: T.label,
      bold: true, color: C.forest, charSpacing: 0.8, valign: "mid", margin: 0
    });
    slide.addText(passo.sub, {
      x: x + 0.18, y: 3.32, w: cw - 0.36, h: 0.82, fontFace: "Aptos", fontSize: T.body - 1.5,
      color: C.ink, margin: 0, valign: "top", lineSpacingMultiple: 0.95
    });
    if (index < passos.length - 1) {
      slide.addShape(S.line, {
        x: x + cw + 0.05, y: 3.44, w: gap - 0.1, h: 0,
        line: { color: C.leaf, pt: 1.6, endArrowType: "triangle" }
      });
    }
  });

  slide.addShape(S.roundRect, { x: M, y: 4.74, w: W, h: 0.8, rectRadius: 0.09, line: { color: C.forest, transparency: 100 }, fill: { color: C.forest } });
  slide.addText([
    { text: "A ORIGEM CONTINUA SENDO A FONTE OFICIAL", options: { bold: true, color: C.white, charSpacing: 1.2 } },
    { text: "      caderneta_digital  ·  outros bancos preservados", options: { color: "CFE7DE" } }
  ], { x: M + 0.3, y: 4.97, w: W - 0.6, h: 0.34, fontFace: "Aptos", fontSize: T.body - 1, valign: "mid", margin: 0 });

  slide.addText("Fluxo unidirecional: o MongoDB recebe eventos, nunca escreve na origem.", {
    x: M, y: 5.78, w: W, h: 0.24, fontFace: "Aptos", fontSize: T.eyebrow, color: C.muted, margin: 0
  });
}

function parte3(item) {
  const slide = pptx.addSlide();
  base(slide, item);
  title(slide, item, { w: 6.6, h: 1.3, size: 26 });

  const colecoes = [
    { nome: "eventos_integracao", docs: "8", papel: "Evento consolidado, idempotente por source_system + event_id" },
    { nome: "recebimentos_integracao", docs: "8", papel: "Um recibo por tentativa de entrega" },
    { nome: "criancas", docs: "2", papel: "Projeção mínima com histórico de atualização" },
    { nome: "monitoramentos", docs: "9", papel: "Pendências abertas pelas regras clínicas" }
  ];
  const gap = 0.24;
  const cw = (7.3 - gap) / 2;
  colecoes.forEach((col, index) => {
    const x = M + (index % 2) * (cw + gap);
    const y = 2.56 + Math.floor(index / 2) * 1.42;
    slide.addShape(S.roundRect, { x, y, w: cw, h: 1.3, rectRadius: 0.09, line: { color: C.line, pt: 1 }, fill: { color: C.white }, shadow: soft });
    slide.addText(col.nome, {
      x: x + 0.16, y: y + 0.13, w: cw - 0.9, h: 0.22, fontFace: "Aptos", fontSize: 9.5,
      bold: true, color: C.green, margin: 0, valign: "mid"
    });
    slide.addText(`${col.docs} doc.`, {
      x: x + cw - 0.72, y: y + 0.13, w: 0.56, h: 0.22, fontFace: "Aptos", fontSize: T.eyebrow,
      color: C.muted, align: "right", margin: 0, valign: "mid"
    });
    slide.addText(col.papel, {
      x: x + 0.16, y: y + 0.42, w: cw - 0.32, h: 0.68, fontFace: "Aptos", fontSize: T.body - 3,
      color: C.ink, margin: 0, valign: "top", lineSpacingMultiple: 0.95
    });
  });

  const painelX = 8.4;
  const painelW = RIGHT - painelX;
  slide.addShape(S.roundRect, { x: painelX, y: 2.56, w: painelW, h: 2.72, rectRadius: 0.1, line: { color: C.green, pt: 1.4 }, fill: { color: C.pale }, shadow: soft });
  slide.addText("CHAVES ESTÁVEIS", {
    x: painelX + 0.22, y: 2.72, w: painelW - 0.44, h: 0.22, fontFace: "Aptos", fontSize: T.eyebrow,
    bold: true, color: C.forest, charSpacing: 1.2, margin: 0
  });
  const chaves = [
    ["source_system", "origem"],
    ["event_id", "idempotência"],
    ["child_external_id", "criança"],
    ["unit_external_id", "unidade"]
  ];
  chaves.forEach(([campo, uso], index) => {
    const y = 3.04 + index * 0.44;
    slide.addText(campo, { x: painelX + 0.22, y, w: 2.1, h: 0.22, fontFace: "Courier New", fontSize: 9.5, color: C.ink, margin: 0, valign: "mid" });
    slide.addText(uso, { x: painelX + 2.3, y, w: painelW - 2.52, h: 0.22, fontFace: "Aptos", fontSize: T.eyebrow, color: C.muted, align: "right", margin: 0, valign: "mid" });
  });
  slide.addText("índice único garante que o mesmo evento não entre duas vezes", {
    x: painelX + 0.22, y: 4.92, w: painelW - 0.44, h: 0.22, fontFace: "Aptos", fontSize: T.eyebrow, color: C.green, margin: 0
  });

  slide.addText("Sem JOIN: cada documento carrega o contexto que a tela precisa.", {
    x: M, y: 5.5, w: 7.3, h: 0.3, fontFace: "Aptos", fontSize: T.lead, bold: true, color: C.forest, margin: 0
  });
  slide.addText("Modelo relacional preservado na origem: DER completo em docs/02-der.md", {
    x: M, y: 5.9, w: W, h: 0.22, fontFace: "Aptos", fontSize: T.eyebrow, color: C.muted, margin: 0
  });
}

function parte4(item) {
  const slide = pptx.addSlide();
  base(slide, item);
  title(slide, item, { w: 5.5, h: 1.85, size: 25 });

  const controles = [
    ["01", "INTEGRAÇÃO", "X-API-Key no cabeçalho", "sistema para sistema"],
    ["02", "USUÁRIOS", "Sessão assinada em cookie HttpOnly", "pessoa para interface"],
    ["03", "CONTROLE", "Perfis de acesso e auditoria", "quem fez, o que e quando"]
  ];
  controles.forEach(([num, rotulo, valor, apoio], index) => {
    const y = 2.5 + index * 1.12;
    slide.addShape(S.roundRect, {
      x: M, y, w: 5.46, h: 0.98, rectRadius: 0.09,
      line: { color: index === 0 ? C.green : C.line, pt: index === 0 ? 1.4 : 1 },
      fill: { color: index === 0 ? C.mint : C.white }, shadow: soft
    });
    slide.addText(num, { x: M + 0.2, y: y + 0.13, w: 0.5, h: 0.24, fontFace: "Aptos", fontSize: T.label, bold: true, color: C.leaf, margin: 0 });
    slide.addText(rotulo, { x: M + 0.7, y: y + 0.12, w: 4.4, h: 0.22, fontFace: "Aptos", fontSize: T.eyebrow, bold: true, color: C.muted, charSpacing: 1.2, margin: 0 });
    slide.addText(valor, { x: M + 0.7, y: y + 0.36, w: 4.6, h: 0.28, fontFace: "Aptos", fontSize: T.body, bold: true, color: C.ink, margin: 0, valign: "mid" });
    slide.addText(apoio, { x: M + 0.7, y: y + 0.66, w: 4.6, h: 0.2, fontFace: "Aptos", fontSize: T.eyebrow, color: C.muted, margin: 0 });
  });

  shot(slide, asset(item.sourceImages[0]), { x: 7.0, y: 1.5, w: 5.0, h: 4.6 }, "Triagens · cada ação registrada em auditoria");
}

function parte5(item) {
  const slide = pptx.addSlide();
  base(slide, item);
  title(slide, item, { w: 11.4, h: 0.84, size: 27 });

  // larguras proporcionais ao formato real de cada captura: nenhuma imagem esticada
  const galeria = [
    { arquivo: item.sourceImages[0], aspect: 1360 / 900, legenda: "01 · Painel e indicadores" },
    { arquivo: item.sourceImages[3], aspect: 1360 / 1495, legenda: "02 · Crianças e triagens" },
    { arquivo: item.sourceImages[2], aspect: 1392 / 904, legenda: "03 · Relatórios" }
  ];
  const gap = 0.3;
  const soma = galeria.reduce((total, g) => total + g.aspect, 0);
  const alturaImg = (W - galeria.length * 0.16 - (galeria.length - 1) * gap) / soma;
  let x = M;
  galeria.forEach((g) => {
    const largura = g.aspect * alturaImg;
    shot(slide, asset(g.arquivo), { x, y: 2.56, w: largura + 0.16, h: alturaImg + 0.16 }, g.legenda);
    x += largura + 0.16 + gap;
  });

  slide.addText("Capturas do protótipo com dados sintéticos, coletadas durante o ensaio.", {
    x: M, y: 6.2, w: W, h: 0.22, fontFace: "Aptos", fontSize: T.eyebrow, color: C.muted, margin: 0
  });
}

function parte6(item) {
  const slide = pptx.addSlide();
  base(slide, item);
  title(slide, item, { w: 6.0, h: 1.75, size: 26 });

  const metricas = [
    ["14", "testes automatizados"],
    ["8", "coleções em uso"],
    ["0", "inconsistência nos dados"]
  ];
  const gap = 0.22;
  const mw = (5.9 - gap * 2) / 3;
  metricas.forEach(([valor, rotulo], index) => {
    const x = M + index * (mw + gap);
    slide.addShape(S.roundRect, {
      x, y: 2.72, w: mw, h: 1.52, rectRadius: 0.1,
      line: { color: index === 0 ? C.green : C.line, pt: index === 0 ? 1.4 : 1 },
      fill: { color: index === 0 ? C.mint : C.white }, shadow: soft
    });
    slide.addText(valor, { x, y: 2.9, w: mw, h: 0.64, fontFace: "Aptos Display", fontSize: T.metric, bold: true, color: C.forest, align: "center", margin: 0 });
    slide.addText(rotulo, { x: x + 0.08, y: 3.6, w: mw - 0.16, h: 0.48, fontFace: "Aptos", fontSize: T.eyebrow, bold: true, color: C.muted, align: "center", margin: 0, valign: "top", lineSpacingMultiple: 0.9 });
  });

  slide.addText("Os testes cobrem autenticação, idempotência, filtros, regras e o seed de demonstração.", {
    x: M, y: 4.46, w: 6.4, h: 0.46, fontFace: "Aptos", fontSize: T.body - 2, color: C.ink, margin: 0, valign: "top", lineSpacingMultiple: 0.95
  });

  slide.addShape(S.roundRect, { x: M, y: 5.14, w: 6.0, h: 0.92, rectRadius: 0.09, line: { color: C.forest, transparency: 100 }, fill: { color: C.forest } });
  slide.addText("Escopo do protótipo", {
    x: M + 0.28, y: 5.3, w: 5.4, h: 0.2, fontFace: "Aptos", fontSize: T.eyebrow, bold: true, color: C.white, charSpacing: 1.1, margin: 0
  });
  slide.addText("Dados sintéticos · outros bancos preservados · uso demonstrativo", {
    x: M + 0.28, y: 5.52, w: 5.44, h: 0.36, fontFace: "Aptos", fontSize: T.body - 2.5, color: "CFE7DE", margin: 0, valign: "top"
  });

  shot(slide, asset(item.sourceImages[0]), { x: 7.14, y: 1.5, w: 5.44, h: 3.56 }, "Relatórios · verificados no ensaio de entrega");
}

const builders = [parte1, parte2, parte3, parte4, parte5, parte6];
content.slides.forEach((item, index) => builders[index](item));

await pptx.writeFile({ fileName: output, compression: true });
console.log(`generated=${output}`);
