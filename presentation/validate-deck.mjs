import { readFileSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import JSZip from "jszip";

const here = dirname(fileURLToPath(import.meta.url));
const file = resolve(here, "output/A3-Caderneta-Digital-MongoDB.pptx");
const zip = await JSZip.loadAsync(readFileSync(file));
const names = Object.keys(zip.files);
const slides = names.filter((name) => /^ppt\/slides\/slide\d+\.xml$/u.test(name));
const notes = names.filter((name) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/u.test(name));
const media = names.filter((name) => /^ppt\/media\//u.test(name));
const forbidden = /presenton|pptxgenjs|canva|gamma|lorem|inteligência artificial/iu;

if (slides.length !== 6) throw new Error(`slide_count=${slides.length}, esperado=6`);
if (notes.length !== 6) throw new Error(`notes_count=${notes.length}, esperado=6`);
if (media.length < 5) throw new Error(`media_count=${media.length}, esperado>=5`);
if (statSync(file).size < 500_000) throw new Error("arquivo PPTX pequeno demais; imagens podem estar ausentes");

let allXml = "";
for (const name of names.filter((entry) => entry.endsWith(".xml"))) {
  allXml += await zip.file(name).async("string");
}
if (forbidden.test(allXml)) throw new Error("marca ou texto genérico encontrado no PPTX");
if ((allXml.match(/SE TRAVAR, DIGA:/gu) || []).length !== 6) throw new Error("notas de emergência incompletas");

console.log(`slides=${slides.length}`);
console.log(`notes=${notes.length}`);
console.log(`media=${media.length}`);
console.log(`bytes=${statSync(file).size}`);
console.log("forbidden_marks=none");

