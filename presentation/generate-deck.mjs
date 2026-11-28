/**
 * Gerador da apresentação A3 — Caderneta Digital (SQL Server).
 * Seis páginas, uma por parte da enquete oficial:
 *   1 Introdução e objetivo · 2 DER e relacionamentos · 3 Normalização 3FN
 *   4 Arquitetura e SQL Server · 5 Demonstração · 6 Testes e conclusão
 *
 * Regras de design: grade única (margem 0.75", limite 12.58", rodapé 6.86"),
 * escala tipográfica fechada, captura contida com legenda fora do cartão,
 * um acento por página e nenhum `fit: shrink`.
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
pptx.subject = "Projeto Integrador de Banco de Dados — SQL Server";
pptx.title = content.title;
pptx.lang = "pt-BR";
pptx.theme = { headFontFace: "Aptos Display", bodyFontFace: "Aptos", lang: "pt-BR" };
pptx.defineLayout({ name: "A3_WIDE", width: 13.333, height: 7.5 });
pptx.layout = "A3_WIDE";

const C = {
  forest: "0B4F3D", green: "14755B", leaf: "2FA27B", mint: "DDF3E9",
  pale: "F2F8F5", cream: "FBFCFA", ink: "17312B", muted: "66756F",
  line: "D6E3DD", red: "B6433B", amber: "B8791F", white: "FFFFFF"
};

const S = pptx.ShapeType;
const M = 0.75;
const RIGHT = 12.58;
const W = RIGHT - M;
const FOOT = 6.86;
const soft = { type: "outer", color: "52756A", opacity: 0.12, blur: 2, angle: 45, distance: 1 };

const T = { eyebrow: 8.5, label: 10, body: 12.5, lead: 15, title: 26, metric: 32 };

const asset = (name) => resolve(here, "assets", basename(name));

// Cada parte abre o documento do repositório que ela explica.
const DOC_DA_PARTE = {
  1: "https://github.com/BigDavi220V/ProjetoA3_Banco_de_dados/blob/main/README.md",
  2: "https://github.com/BigDavi220V/ProjetoA3_Banco_de_dados/blob/main/docs/02-der.md",
  3: "https://github.com/BigDavi220V/ProjetoA3_Banco_de_dados/blob/main/docs/03-normalizacao-3fn.md",
  4: "https://github.com/BigDavi220V/ProjetoA3_Banco_de_dados/blob/main/docs/01-arquitetura-do-banco.md",
  5: "https://github.com/BigDavi220V/ProjetoA3_Banco_de_dados/tree/main/docs/img",
  6: "https://github.com/BigDavi220V/ProjetoA3_Banco_de_dados/blob/main/docs/10-auditoria-banco-dados.md"
};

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
    { x: M, y: 0.52, w: 8.2, h: 0.24, fontFace: "Aptos", fontSize: T.eyebrow, valign: "mid", margin: 0 }
  );

  slide.addText("abrir este conteúdo ↗", {
    x: 9.7, y: 0.52, w: RIGHT - 9.7, h: 0.24, fontFace: "Aptos", fontSize: 8,
    color: C.green, align: "right", valign: "mid", margin: 0,
    hyperlink: { url: DOC_DA_PARTE[item.part] }
  });

  slide.addShape(S.line, { x: M, y: FOOT, w: W, h: 0, line: { color: C.line, pt: 0.8 } });
  slide.addText("A3 · CADERNETA DIGITAL DA CRIANÇA · SQL SERVER", {
    x: M, y: FOOT + 0.08, w: 7.2, h: 0.2, fontFace: "Aptos", fontSize: 7.5,
    color: C.muted, charSpacing: 1, valign: "mid", margin: 0
  });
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

  const perguntas = (item.qa || []).map(([pergunta, resposta], i) => `${i + 1}) ${pergunta}\n   ${resposta}`).join("\n");
  slide.addNotes([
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
    `LINK DESTA PARTE: ${DOC_DA_PARTE[item.part]}`
  ].join("\n"));
}

function title(slide, item, { x = M, y = 0.92, w = 9.6, size = T.title, h = 1.3 } = {}) {
  slide.addText(item.headline, {
    x, y, w, h, fontFace: "Aptos Display", fontSize: size, bold: true,
    color: C.forest, valign: "top", margin: 0, lineSpacingMultiple: 0.92
  });
}

function shot(slide, path, box, caption) {
  const { x, y, w, h } = box;
  slide.addShape(S.roundRect, { x, y, w, h, rectRadius: 0.1, line: { color: C.line, pt: 1 }, fill: { color: C.white }, shadow: soft });
  slide.addImage({
    path, x: x + 0.08, y: y + 0.08, w: w - 0.16, h: h - 0.16,
    sizing: { type: "contain", w: w - 0.16, h: h - 0.16 }, rounding: false
  });
  if (caption) {
    slide.addText(caption, { x, y: y + h + 0.07, w, h: 0.22, fontFace: "Aptos", fontSize: T.eyebrow, color: C.muted, valign: "top", margin: 0 });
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
    slide.addText(bullet, { x: M + 0.5, y: top, w: 5.5, h: 0.34, fontFace: "Aptos", fontSize: T.body + 1, color: C.ink, margin: 0, valign: "mid" });
    if (index < item.bullets.length - 1) {
      slide.addShape(S.line, { x: M + 0.5, y: top + 0.44, w: 5.5, h: 0, line: { color: C.line, pt: 0.7 } });
    }
  });

  slide.addShape(S.roundRect, { x: M, y: 4.92, w: 6.0, h: 1.04, rectRadius: 0.1, line: { color: C.mint, pt: 1, transparency: 100 }, fill: { color: C.pale } });
  slide.addShape(S.rect, { x: M, y: 4.92, w: 0.07, h: 1.04, line: { color: C.red, transparency: 100 }, fill: { color: C.red } });
  slide.addText("O PROBLEMA", { x: M + 0.26, y: 5.05, w: 2.2, h: 0.2, fontFace: "Aptos", fontSize: T.eyebrow, bold: true, color: C.red, charSpacing: 1.2, margin: 0 });
  slide.addText("Papel disperso, informação difícil de acompanhar entre unidades.", {
    x: M + 0.26, y: 5.3, w: 5.5, h: 0.52, fontFace: "Aptos", fontSize: T.lead, bold: true, color: C.ink, margin: 0, valign: "top", lineSpacingMultiple: 0.95
  });

  shot(slide, asset(item.sourceImages[0]), { x: 7.2, y: 1.5, w: 5.38, h: 4.44 }, "Painel operacional · dados sintéticos");
}

function parte2(item) {
  const slide = pptx.addSlide();
  base(slide, item);
  title(slide, item, { w: 11.2, h: 0.9, size: 27 });

  const entidades = [
    { nome: "GESTANTE", tabela: "cadastro.gestante", papel: "a mãe", guarda: "CPF, CNS, endereço e telefone" },
    { nome: "GESTAÇÃO", tabela: "clinico.gestacao", papel: "cada gravidez", guarda: "DUM, pré-natal e sorologias" },
    { nome: "PARTO", tabela: "clinico.parto", papel: "um por gestação", guarda: "data, tipo, local e acompanhante" },
    { nome: "CRIANÇA", tabela: "cadastro.crianca", papel: "um por bebê, gêmeos inclusive", guarda: "nome, CNS e unidade de referência" },
    { nome: "PRONTUÁRIO", tabela: "clinico.prontuario", papel: "1 por criança", guarda: "número aberto por trigger" }
  ];
  const cardinalidades = ["1:N", "1:1", "1:N", "1:1"];
  const gap = 0.44;
  const cw = (W - gap * 4) / 5;
  entidades.forEach((ent, index) => {
    const x = M + index * (cw + gap);
    slide.addShape(S.roundRect, { x, y: 2.4, w: cw, h: 2.0, rectRadius: 0.1, line: { color: C.line, pt: 1 }, fill: { color: C.white }, shadow: soft });
    slide.addText(ent.nome, { x: x + 0.16, y: 2.54, w: cw - 0.32, h: 0.28, fontFace: "Aptos", fontSize: T.body - 1, bold: true, color: C.forest, charSpacing: 0.6, margin: 0, valign: "mid" });
    slide.addText(ent.tabela, { x: x + 0.16, y: 2.86, w: cw - 0.32, h: 0.22, fontFace: "Courier New", fontSize: 8, color: C.green, margin: 0, valign: "mid" });
    slide.addText(ent.papel, { x: x + 0.16, y: 3.14, w: cw - 0.32, h: 0.56, fontFace: "Aptos", fontSize: 9.5, color: C.ink, margin: 0, valign: "top", lineSpacingMultiple: 0.95 });
    slide.addText("guarda", { x: x + 0.16, y: 3.74, w: cw - 0.32, h: 0.18, fontFace: "Aptos", fontSize: 7.5, bold: true, color: C.muted, charSpacing: 1.2, margin: 0 });
    slide.addText(ent.guarda, { x: x + 0.16, y: 3.92, w: cw - 0.32, h: 0.42, fontFace: "Aptos", fontSize: 9, color: C.muted, margin: 0, valign: "top", lineSpacingMultiple: 0.95 });
    if (index < cardinalidades.length) {
      const ax = x + cw + 0.05;
      slide.addShape(S.line, { x: ax, y: 3.42, w: gap - 0.1, h: 0, line: { color: C.leaf, pt: 1.6, endArrowType: "triangle" } });
      slide.addText(cardinalidades[index], { x: ax - 0.04, y: 3.08, w: gap + 0.08, h: 0.22, fontFace: "Aptos", fontSize: 8.5, bold: true, color: C.green, align: "center", margin: 0 });
    }
  });

  slide.addShape(S.roundRect, { x: M, y: 4.78, w: W, h: 0.92, rectRadius: 0.09, line: { color: C.forest, transparency: 100 }, fill: { color: C.forest } });
  slide.addText("A criança aponta para a gestação, e a gestação para a gestante: nenhum dado da mãe repetido em cada filho.", {
    x: M + 0.3, y: 4.92, w: W - 0.6, h: 0.3, fontFace: "Aptos", fontSize: T.body - 0.5, bold: true, color: C.white, margin: 0, valign: "mid"
  });
  slide.addText("Fonte: docs/02-der.md · as ligações são chaves estrangeiras (49 no total)", {
    x: M + 0.3, y: 5.3, w: W - 0.6, h: 0.24, fontFace: "Aptos", fontSize: T.eyebrow, color: "CFE7DE", margin: 0, valign: "mid"
  });

  slide.addText("Gêmeos: um parto, várias crianças, um prontuário para cada uma.", {
    x: M, y: 5.92, w: W, h: 0.28, fontFace: "Aptos", fontSize: T.lead - 1, bold: true, color: C.forest, margin: 0
  });
}

function parte3(item) {
  const slide = pptx.addSlide();
  base(slide, item);
  title(slide, item, { w: 11.2, h: 0.9, size: 27 });

  const regras = [
    { tag: "1FN", titulo: "Um valor por célula", antes: "Telefones e sorologias em colunas repetidas", depois: "gestante_telefone e sorologia_prenatal, uma linha por dado" },
    { tag: "2FN", titulo: "Depende da chave inteira", antes: "Título preso só ao profissional", depois: "profissional_especialidade com chave composta e atributo próprio" },
    { tag: "3FN", titulo: "Nada calculado guardado", antes: "AIG, PIG e GIG gravados na tabela", depois: "calculados por fn_classificar_peso_ig na leitura" }
  ];
  const gap = 0.3;
  const cw = (W - gap * 2) / 3;
  regras.forEach((regra, index) => {
    const x = M + index * (cw + gap);
    slide.addShape(S.roundRect, { x, y: 2.4, w: cw, h: 3.3, rectRadius: 0.1, line: { color: index === 2 ? C.green : C.line, pt: index === 2 ? 1.4 : 1 }, fill: { color: index === 2 ? C.mint : C.white }, shadow: soft });
    slide.addText(regra.tag, {
      x: x + 0.2, y: 2.56, w: 0.86, h: 0.36, fontFace: "Aptos", fontSize: T.body - 1, bold: true, color: C.white,
      align: "center", valign: "mid", margin: 0, shape: S.roundRect, rectRadius: 0.08,
      fill: { color: index === 2 ? C.forest : C.green }, line: { color: index === 2 ? C.forest : C.green, pt: 0.5 }
    });
    slide.addText(regra.titulo, { x: x + 0.2, y: 3.02, w: cw - 0.4, h: 0.3, fontFace: "Aptos", fontSize: T.body, bold: true, color: C.forest, margin: 0, valign: "top" });
    slide.addText("ANTES", { x: x + 0.2, y: 3.5, w: cw - 0.4, h: 0.2, fontFace: "Aptos", fontSize: 7.5, bold: true, color: C.red, charSpacing: 1.2, margin: 0 });
    slide.addText(regra.antes, { x: x + 0.2, y: 3.7, w: cw - 0.4, h: 0.5, fontFace: "Aptos", fontSize: 9.5, color: C.muted, margin: 0, valign: "top", lineSpacingMultiple: 0.95 });
    slide.addText("DEPOIS", { x: x + 0.2, y: 4.24, w: cw - 0.4, h: 0.2, fontFace: "Aptos", fontSize: 7.5, bold: true, color: C.green, charSpacing: 1.2, margin: 0 });
    slide.addText(regra.depois, { x: x + 0.2, y: 4.44, w: cw - 0.4, h: 1.1, fontFace: "Aptos", fontSize: 9.5, bold: true, color: C.ink, margin: 0, valign: "top", lineSpacingMultiple: 0.95 });
  });

  slide.addText("O resultado: nenhuma coluna repetida, nenhum dado que dá para calcular guardado no banco.", {
    x: M, y: 5.95, w: W, h: 0.3, fontFace: "Aptos", fontSize: T.lead, bold: true, color: C.forest, margin: 0
  });
  slide.addText("Memorial da normalização em docs/03-normalizacao-3fn.md", {
    x: M, y: 6.32, w: W, h: 0.22, fontFace: "Aptos", fontSize: T.eyebrow, color: C.muted, margin: 0
  });
}

function parte4(item) {
  const slide = pptx.addSlide();
  base(slide, item);
  title(slide, item, { w: 6.6, h: 1.3, size: 26 });

  const cartoes = [
    { rotulo: "SQL SERVER", valor: "7 schemas · 33 tabelas", apoio: "domínio, cadastro, clínico, atendimento, segurança, auditoria, relatório" },
    { rotulo: "PROGRAMABILIDADE", valor: "5 views · 5 procedures", apoio: "4 funções e 9 triggers, todos com teste de execução" },
    { rotulo: "REGRAS NO BANCO", valor: "49 FKs · 85 CHECK", apoio: "a tela pede, o banco valida" },
    { rotulo: "SEGURANÇA", valor: "login próprio da aplicação", apoio: "permissão por schema e DENY na auditoria" }
  ];
  const gap = 0.26;
  const cw = (6.5 - gap) / 2;
  cartoes.forEach((cartao, index) => {
    const x = M + (index % 2) * (cw + gap);
    const y = 2.36 + Math.floor(index / 2) * 1.62;
    slide.addShape(S.roundRect, { x, y, w: cw, h: 1.38, rectRadius: 0.09, line: { color: index === 2 ? C.green : C.line, pt: index === 2 ? 1.4 : 1 }, fill: { color: index === 2 ? C.mint : C.white }, shadow: soft });
    slide.addText(cartao.rotulo, { x: x + 0.18, y: y + 0.14, w: cw - 0.36, h: 0.22, fontFace: "Aptos", fontSize: 8, bold: true, color: C.muted, charSpacing: 1.2, margin: 0 });
    slide.addText(cartao.valor, { x: x + 0.18, y: y + 0.38, w: cw - 0.36, h: 0.32, fontFace: "Aptos", fontSize: T.body + 1, bold: true, color: C.forest, margin: 0, valign: "mid" });
    slide.addText(cartao.apoio, { x: x + 0.18, y: y + 0.72, w: cw - 0.36, h: 0.66, fontFace: "Aptos", fontSize: 9, color: C.ink, margin: 0, valign: "top", lineSpacingMultiple: 0.95 });
  });

  shot(slide, asset(item.sourceImages[0]), { x: 7.6, y: 1.5, w: 3.3, h: 4.8 }, "Tela de consulta: cada campo é uma coluna validada");
}

function parte5(item) {
  const slide = pptx.addSlide();
  base(slide, item);
  title(slide, item, { w: 11.4, h: 0.84, size: 27 });

  const galeria = [
    { arquivo: item.sourceImages[0], aspect: 1360 / 900, legenda: "01 · Painel e indicadores" },
    { arquivo: item.sourceImages[3], aspect: 1360 / 1495, legenda: "02 · Cadastro e triagens" },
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
    ["20", "blocos de consulta executados"],
    ["0", "inconsistência nos dados"],
    ["85", "regras CHECK no banco"]
  ];
  const gap = 0.22;
  const mw = (5.9 - gap * 2) / 3;
  metricas.forEach(([valor, rotulo], index) => {
    const x = M + index * (mw + gap);
    slide.addShape(S.roundRect, { x, y: 2.72, w: mw, h: 1.52, rectRadius: 0.1, line: { color: index === 0 ? C.green : C.line, pt: index === 0 ? 1.4 : 1 }, fill: { color: index === 0 ? C.mint : C.white }, shadow: soft });
    slide.addText(valor, { x, y: 2.9, w: mw, h: 0.64, fontFace: "Aptos Display", fontSize: T.metric, bold: true, color: C.forest, align: "center", margin: 0 });
    slide.addText(rotulo, { x: x + 0.08, y: 3.6, w: mw - 0.16, h: 0.48, fontFace: "Aptos", fontSize: T.eyebrow, bold: true, color: C.muted, align: "center", margin: 0, valign: "top", lineSpacingMultiple: 0.9 });
  });

  slide.addText("As consultas cobrem junções, agregação, período, CTE, PIVOT, JSON e uma chamada de procedure.", {
    x: M, y: 4.46, w: 6.4, h: 0.46, fontFace: "Aptos", fontSize: T.body - 2, color: C.ink, margin: 0, valign: "top", lineSpacingMultiple: 0.95
  });

  slide.addShape(S.roundRect, { x: M, y: 5.14, w: 6.0, h: 0.92, rectRadius: 0.09, line: { color: C.forest, transparency: 100 }, fill: { color: C.forest } });
  slide.addText("Escopo do protótipo", { x: M + 0.28, y: 5.3, w: 5.4, h: 0.2, fontFace: "Aptos", fontSize: T.eyebrow, bold: true, color: C.white, charSpacing: 1.1, margin: 0 });
  slide.addText("Dados sintéticos · uso demonstrativo · sem integração oficial com o SUS", {
    x: M + 0.28, y: 5.52, w: 5.44, h: 0.36, fontFace: "Aptos", fontSize: T.body - 2.5, color: "CFE7DE", margin: 0, valign: "top"
  });

  shot(slide, asset(item.sourceImages[0]), { x: 7.14, y: 1.5, w: 5.44, h: 3.56 }, "Relatórios · verificados no ensaio de entrega");
}

const builders = [parte1, parte2, parte3, parte4, parte5, parte6];
content.slides.forEach((item, index) => builders[index](item));

await pptx.writeFile({ fileName: output, compression: true });
console.log(`generated=${output}`);
