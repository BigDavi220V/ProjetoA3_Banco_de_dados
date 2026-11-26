# Slide A3 MongoDB Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Gerar no repositório geral um PowerPoint profissional de seis páginas, fácil de apresentar e tecnicamente completo nas notas.

**Architecture:** Um JSON controla conteúdo e notas. PptxGenJS gera OOXML editável; testes validam quantidade, concisão, ativos e marcas proibidas. LibreOffice renderiza PDF e PNG para revisão visual.

**Tech Stack:** Node.js, PptxGenJS, JSZip, image-size, LibreOffice Impress.

**Spec:** `docs/superpowers/specs/2026-11-26-slide-a3-mongodb-design.md`

## Global Constraints

- Seis slides, um por pessoa.
- Pouquíssimo texto na tela; explicação completa nas notas.
- Branco e verde, sem marcas externas.
- Somente imagens reais do repositório.
- Nenhuma credencial ou dado real.

## Review Focus

- Texto excessivo ou pequeno.
- Imagens distorcidas ou ilegíveis.
- MongoDB descrito como banco relacional.
- Notas difíceis de ler oralmente.
- PPTX corrompido ou sem notas.

---

### Task 1: Contrato e conteúdo

**Files:** `presentation/package.json`, `presentation/test-content.mjs`, `presentation/deck-content.json`, `presentation/README.md`

- [ ] Criar teste para seis slides, concisão, notas, ativos e marcas proibidas.
- [ ] Confirmar RED com conteúdo ausente.
- [ ] Escrever conteúdo e roteiro dos seis integrantes.
- [ ] Confirmar GREEN e commit.

### Task 2: Gerador e PowerPoint

**Files:** `presentation/generate-deck.mjs`, `presentation/validate-deck.mjs`, `presentation/assets/*`, `presentation/output/*.pptx`

- [ ] Copiar imagens sem alterar as fontes.
- [ ] Implementar tema e seis layouts.
- [ ] Gerar PPTX com notas.
- [ ] Validar OOXML, slides, notas e marcas; commit.

### Task 3: Renderização e entrega

**Files:** `presentation/output/*.pdf`, `presentation/output/preview/*.png`

- [ ] Renderizar no LibreOffice.
- [ ] Inspecionar as seis páginas e corrigir problemas visuais.
- [ ] Revalidar conteúdo e PPTX.
- [ ] Commit, atualizar branch remota e informar o arquivo final.

