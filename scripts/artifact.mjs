// Turns dist/index.html into a page fragment for hosting inside a frame that supplies its own document skeleton.
import fs from 'fs';
const html = fs.readFileSync('dist/index.html', 'utf8');
const head = html.slice(html.indexOf('<head>') + 6, html.indexOf('</head>'));
const body = html.slice(html.indexOf('<body>') + 6, html.lastIndexOf('</body>'));
const keep = head.replace(/<meta charset[^>]*>/i, '').replace(/<meta name="viewport"[^>]*>/i, '');
fs.writeFileSync('dist/artifact.html', keep.trim() + '\n' + body.trim() + '\n');
console.log('dist/artifact.html', (fs.statSync('dist/artifact.html').size / 1024 / 1024).toFixed(2), 'MB');
