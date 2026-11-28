# PowerPoint da A3 — MongoDB

Para abrir direto o slide de cada integrante: [LINKS.md](LINKS.md).

O arquivo final terá seis páginas, uma para cada integrante. O texto visível é curto; a fala completa está nas notas do apresentador.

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

