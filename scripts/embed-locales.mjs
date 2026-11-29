import fs from 'node:fs';
const file=new URL('../public/index.html',import.meta.url),data=JSON.parse(fs.readFileSync(new URL('../resources/locales.json',import.meta.url),'utf8')),text=fs.readFileSync(file,'utf8');
fs.writeFileSync(file,text.replace(/\/\* LOCALE_DATA_START \*\/[\s\S]*?\/\* LOCALE_DATA_END \*\//,'/* LOCALE_DATA_START */\nconst LOCALE_DATA='+JSON.stringify(data)+';\n/* LOCALE_DATA_END */'));
console.log('Embedded offline locale resources; run the release script to refresh the content hash.');
