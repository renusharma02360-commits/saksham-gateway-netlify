import fs from 'node:fs';
for (const f of fs.readdirSync('netlify/functions').filter(x=>x.endsWith('.mjs'))) { await import('../netlify/functions/'+f); }
console.log('Function modules parsed.');
