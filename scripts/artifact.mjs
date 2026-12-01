// Turns dist/index.html into a page fragment for hosting inside a frame that supplies its own document skeleton.
import fs from 'fs';
const [src = 'dist/index.html', out = 'dist/artifact.html'] = process.argv.slice(2);
const html = fs.readFileSync(src, 'utf8');
const head = html.slice(html.indexOf('<head>') + 6, html.indexOf('</head>'));
const body = html.slice(html.indexOf('<body>') + 6, html.lastIndexOf('</body>'));
const keep = head.replace(/<meta charset[^>]*>/i, '').replace(/<meta name="viewport"[^>]*>/i, '');
fs.writeFileSync(out, keep.trim() + '\n' + body.trim() + '\n');
console.log(out, (fs.statSync(out).size / 1024 / 1024).toFixed(2), 'MB');
