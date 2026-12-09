// Uso:  node tools/cambiar-dominio.mjs tudominio.com
// Actualiza las direcciones absolutas del sitio y crea el archivo CNAME de GitHub Pages.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dominio = (process.argv[2] || '').replace(/^https?:\/\//, '').replace(/\/+$/, '').toLowerCase();
if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(dominio)) {
  console.error('Escribe el dominio así: node tools/cambiar-dominio.mjs tudominio.com');
  process.exit(1);
}

const cname = path.join(root, 'CNAME');
const anterior = fs.existsSync(cname)
  ? `https://${fs.readFileSync(cname, 'utf8').trim()}/`
  : 'https://yaya2315.github.io/BlackHoleCode/';
const nuevo = `https://${dominio}/`;

for (const archivo of ['index.html', 'privacidad.html', 'en/index.html', 'en/privacy.html', 'sitemap.xml', 'robots.txt']) {
  const ruta = path.join(root, archivo);
  const texto = fs.readFileSync(ruta, 'utf8');
  fs.writeFileSync(ruta, texto.split(anterior).join(nuevo));
  console.log('actualizado', archivo);
}
fs.writeFileSync(cname, dominio + '\n');
console.log(`CNAME creado. Falta apuntar el DNS de ${dominio} a GitHub Pages (ver README.md).`);
