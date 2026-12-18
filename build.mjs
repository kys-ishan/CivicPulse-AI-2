// Build the completely portable preview using only Node's standard library.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(fileURLToPath(import.meta.url));
const destination = resolve(root, process.argv[2] || '../CivicPulse-Next.html');
const mime = { '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' };
let doc = readFileSync(resolve(root, 'index.html'), 'utf8');
doc = doc.replace(/<link rel="stylesheet" href="([^"]+)"\s*\/>/g, (_, rel) => {
  const cssPath = resolve(root, rel);
  const css = readFileSync(cssPath, 'utf8').replace(/url\(['"]?((?:\.\.\/|\.\/)[^'")]+)['"]?\)/g, (_, local) => {
    const path = resolve(dirname(cssPath), local);
    return 'url("data:' + (mime[extname(path)] || 'application/octet-stream') + ';base64,' + readFileSync(path).toString('base64') + '")';
  });
  return '<style>\n' + css + '\n</style>';
});
doc = doc.replace(/<script src="([^"]+)"><\/script>/g, (_, rel) =>
  '<script>\n' + readFileSync(resolve(root, rel), 'utf8').replace(/<\/script/gi, '<\\/script') + '\n</script>');
writeFileSync(destination, doc);
console.log('Portable preview built: ' + destination);
