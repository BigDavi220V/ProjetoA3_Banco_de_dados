const { cpSync, mkdirSync } = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
mkdirSync(path.join(root, 'public'), { recursive: true });
cpSync(path.join(root, 'frontend'), path.join(root, 'public'), { recursive: true });
console.log('Frontend preparado em public/ para a Vercel.');
