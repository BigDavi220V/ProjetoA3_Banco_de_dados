# PowerPoint da A3 — MongoDB

Para abrir direto o slide de cada integrante: [LINKS.md](LINKS.md).

O arquivo final terá seis páginas, uma para cada integrante. O texto visível é curto; a fala completa está nas notas do apresentador.

## Roteiro de bolso (para quem não decorou)

`output/Roteiro-de-Bolso.pdf` tem 7 páginas A4: uma de como apresentar em 5 passos e uma por integrante, com a
fala pronta, a comparação, duas perguntas prováveis com resposta e a frase de emergência. Para regerar:

```bash
node gerar-roteiro.mjs
soffice --headless --convert-to pdf --outdir output output/Roteiro-de-Bolso.pptx
```

## Como apresentar sem decorar

1. Abra o `.pptx` no PowerPoint ou LibreOffice Impress.
2. Ative o **Modo do Apresentador** para ver as notas.
3. Cada pessoa apresenta somente a página com o mesmo número de sua parte.
4. Leia o roteiro das notas em ritmo normal.
5. Se esquecer, leia a linha **Se travar, diga:** e passe para a transição.

## Gerar novamente

```bash
cd presentation
npm ci
npm test
npm run generate
npm run validate
```

O material usa somente imagens existentes em `docs/img/`. Nenhuma credencial ou dado real deve entrar na apresentação.

## Regras de layout (valem para qualquer edição futura)

1. Grade única: margem de 0,75", conteúdo até 12,58", rodapé em 6,86". Nada fora disso.
2. Escala tipográfica fechada: 8,5 / 10 / 11 / 12,5 / 15 / 26 / 34 pt. Nenhum texto abaixo de 8,5 pt.
3. Captura de tela entra **inteira** (`contain`), nunca recortada, e a legenda fica **fora** do cartão.
   Etiqueta sobre a imagem esconde justamente o que ela deveria mostrar.
4. Galeria com largura proporcional ao formato de cada captura: imagem deitada fica mais larga, em pé mais
   estreita, e todas com a mesma altura.
5. Nada de `fit: "shrink"` para esconder excesso de texto: se não cabe, o texto está longo demais.
6. Um acento por página (a caixa verde ou o painel escuro), nunca dois competindo.
