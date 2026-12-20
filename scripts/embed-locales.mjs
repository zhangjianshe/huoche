import fs from 'node:fs';
import localizationSource from './localization-source.cjs';
const file=new URL('../public/index.html',import.meta.url),data=JSON.parse(fs.readFileSync(new URL('../resources/locales.json',import.meta.url),'utf8')),text=fs.readFileSync(file,'utf8');
const source=localizationSource(text),phrases=[...new Set(source.match(/[\u3400-\u9fff]+/g)||[])],keys=phrases;
const coverage=Object.fromEntries(Object.entries(data).map(([code,pack])=>{const missing=keys.filter(key=>typeof pack[key]!=='string'||!pack[key].trim()),untranslated=['ja','zh-TW'].includes(code)?[]:keys.filter(key=>/[\u3400-\u9fff]/.test(pack[key]||''));return [code,{covered:keys.length-missing.length-untranslated.length,total:keys.length,complete:missing.length===0&&untranslated.length===0,missing,untranslated}];}));
const runtimeStatus=Object.fromEntries(Object.entries(coverage).map(([code,{covered,total,complete}])=>[code,{covered,total,complete}]));
fs.writeFileSync(new URL('../resources/locale-status.json',import.meta.url),JSON.stringify({selectableLanguages:50,availableLanguages:1+Object.values(coverage).filter(s=>s.covered/s.total>=.98).length,completeLanguages:1+Object.values(coverage).filter(s=>s.complete).length,note:'Availability and complete source-key coverage are tracked separately. Machine translations still require terminology review.',coverage},null,2)+'\n');
fs.writeFileSync(file,text.replace(/\/\* LOCALE_DATA_START \*\/[\s\S]*?\/\* LOCALE_DATA_END \*\//,'/* LOCALE_DATA_START */\nconst LOCALE_DATA='+JSON.stringify(data)+';\nconst LOCALE_PACK_STATUS='+JSON.stringify(runtimeStatus)+';\n/* LOCALE_DATA_END */'));
console.log('Embedded offline locale resources; run the release script to refresh the content hash.');
