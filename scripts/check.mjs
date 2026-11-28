import fs from 'node:fs';
import vm from 'node:vm';
const file=new URL('../public/index.html',import.meta.url),html=fs.readFileSync(file,'utf8');
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
if(!scripts.length)throw Error('No game script found');
scripts.forEach((s,i)=>new vm.Script(s[1],{filename:`index.html script ${i+1}`}));
if(/C:\\Users\\|C:\/Users\//.test(html))throw Error('Machine-specific path found');
if(!html.includes('GENERATED_MUSIC_ONLY'))throw Error('Hosted audio fallback missing');
if(!fs.readFileSync(new URL('../public/.assetsignore',import.meta.url),'utf8').includes('audio/**'))throw Error('Local audio must stay outside deployments');
console.log(`Validated ${scripts.length} inline script(s), portable paths and deployment exclusions.`);

const manifest=JSON.parse(fs.readFileSync(new URL('../public/version.json',import.meta.url),'utf8'));
if(!html.includes("const GAME_RELEASE='"+manifest.version+"'"))throw Error('Release manifest and loaded game version differ');

// contentSha256 canonical validation also catches a stale release manifest.
const crypto=await import('node:crypto');
const actual=crypto.createHash('sha256').update(html.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n')).digest('hex');
if(manifest.contentSha256!==actual)throw Error('Game content hash differs from version.json; run the release script after editing.');
