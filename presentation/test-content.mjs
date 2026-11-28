import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const here = dirname(fileURLToPath(import.meta.url));
const contentPath = resolve(here, "deck-content.json");
const forbidden = /presenton|pptxgenjs|canva|gamma|lorem|texto genérico|inteligência artificial/iu;

function words(value) {
  return String(value || "").trim().split(/\s+/u).filter(Boolean);
}

function loadDeck() {
  assert.ok(existsSync(contentPath), "deck-content.json precisa existir");
  return JSON.parse(readFileSync(contentPath, "utf8"));
}

test("entrega exatamente seis partes na ordem da enquete", () => {
  const deck = loadDeck();
  assert.equal(deck.slides.length, 6);
  assert.deepEqual(deck.slides.map((slide) => slide.part), [1, 2, 3, 4, 5, 6]);
});

test("cada pessoa recebe tela curta e roteiro oral completo", () => {
  const deck = loadDeck();
  for (const slide of deck.slides) {
    const visible = [slide.headline, ...(slide.bullets || [])].join(" ");
    assert.ok(words(visible).length <= 28, `slide ${slide.part} excede 28 palavras visíveis`);
    assert.ok(words(slide.notes).length >= 80, `slide ${slide.part} tem roteiro curto demais`);
    assert.ok(words(slide.notes).length <= 145, `slide ${slide.part} tem roteiro longo demais`);
    assert.ok(words(slide.emergency).length <= 18, `slide ${slide.part} tem frase de emergência longa`);
    assert.ok(slide.transition.length > 12, `slide ${slide.part} precisa de transição`);
  }
});

test("usa somente ativos reais existentes e remove marcas de template", () => {
  const deck = loadDeck();
  const serialized = JSON.stringify(deck);
  assert.doesNotMatch(serialized, forbidden);
  for (const slide of deck.slides) {
    for (const image of slide.sourceImages || []) {
      assert.ok(existsSync(resolve(here, image)), `ativo ausente: ${image}`);
    }
  }
});

test("cada parte tem comparação e duas perguntas prováveis respondidas", () => {
  const deck = loadDeck();
  for (const slide of deck.slides) {
    assert.ok(String(slide.analogia || "").trim().length > 20, `parte ${slide.part} sem comparação`);
    assert.ok(Array.isArray(slide.qa) && slide.qa.length === 2, `parte ${slide.part} precisa de 2 perguntas`);
    for (const [pergunta, resposta] of slide.qa) {
      assert.ok(pergunta.trim().length > 10, `parte ${slide.part}: pergunta curta`);
      assert.ok(resposta.trim().split(/\s+/u).length >= 8, `parte ${slide.part}: resposta curta`);
    }
  }
});
