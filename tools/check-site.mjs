import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { resolve, dirname, relative } from 'node:path';
const root=resolve('dist');
const walk=d=>readdirSync(d).flatMap(n=>{const p=resolve(d,n);return statSync(p).isDirectory()?walk(p):[p]});
const files=walk(root).filter(p=>p.endsWith('.html'));
const errors=[];
const contact=JSON.parse(readFileSync('contact-data.json','utf8'));
if(contact.telegramUrl!==`https://t.me/${contact.telegramUsername}`)errors.push('Contact source: Telegram URL and username differ');
if(Object.keys(contact).some(key=>/phone|telephone/i.test(key)))errors.push('Contact source: phone fields must not be published');
for(const file of files){
 const html=readFileSync(file,'utf8');
 const page=relative(root,file);
 const hrefs=[...html.matchAll(/\bhref="([^"]+)"/g)].map(match=>match[1]);
 const redirect=/<meta\b[^>]*http-equiv="refresh"/i.test(html);
 if(!redirect&&!hrefs.includes(contact.telegramUrl))errors.push(`${page}: missing Telegram contact from contact-data.json`);
 if(hrefs.some(href=>/^https:\/\/(?:www\.)?t\.me\//i.test(href)&&href!==contact.telegramUrl&&!(page==='projects/hse-coffee.html'&&href==='https://t.me/hse_coffeeee_bot')))errors.push(`${page}: Telegram link differs from contact-data.json`);
 if(/tel:|(?:\+7|8)[\s().-]*\d{3}[\s().-]*\d{3}[\s().-]*\d{2}[\s().-]*\d{2}/i.test(html))errors.push(`${page}: phone number or tel link must not be published`);
 if(/\bsrc="(?:[^"?#]*\/)?(?:sculpture|scroll-motion|showcase)\.js(?:[?#][^"]*)?"/i.test(html))errors.push(`${page}: obsolete motion script reference`);
 if(/[\p{Emoji_Presentation}\uFE0F\u2190-\u21ff\u27f0-\u27ff\u2900-\u297f\u{1f800}-\u{1f8ff}]/u.test(html))errors.push(`${relative(root,file)}: emoji or arrow glyph found`); const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 if(new Set(ids).size!==ids.length)errors.push(`${relative(root,file)}: duplicate IDs`);
 if((html.match(/<h1\b/g)||[]).length!==1)errors.push(`${relative(root,file)}: must have one h1`);
 for(const m of html.matchAll(/\b(?:src|href|poster)="([^"]+)"/g)){
  const u=m[1];if(/^(?:https?:|mailto:|tel:|data:)/.test(u))continue;
  const [pathPart,hash]=u.split('#');const target=pathPart?resolve(dirname(file),decodeURIComponent(pathPart.split('?')[0])):file;
  if(!target.startsWith(root)||!existsSync(target)){errors.push(`${relative(root,file)}: missing ${u}`);continue;}
  if(hash&&target.endsWith('.html')&&!new RegExp(`id=["']${hash}["']`).test(readFileSync(target,'utf8')))errors.push(`${relative(root,file)}: missing fragment ${u}`);
 }
}
const data=JSON.parse(readFileSync('project-data.json','utf8'));const catalog=readFileSync(resolve(root,'work.html'),'utf8');
const homepage=readFileSync(resolve(root,'index.html'),'utf8');
const about=readFileSync(resolve(root,'about.html'),'utf8');
const release = JSON.parse(readFileSync('package.json', 'utf8')).version;
for (const [id, html] of [['index.html', homepage], ['about.html', about]]) {
 for (const resource of [
  `pressroom.css?v=${release}`, `pressroom.js?v=${release}`, 'alloy.js', 'assets/object.webp'
 ]) {
  if (!html.includes(resource)) errors.push(id+' missing '+resource);
 }
 const finishes = [...html.matchAll(/<button\b[^>]*\bdata-finish="([^"]+)"/g)].map(m=>m[1]).sort();
 if (finishes.join(',') !== '0,1,2') errors.push(id+' must have three distinct material buttons');
 if (!/<canvas\b[^>]*class="[^"]*\binstrument\b/.test(html)) errors.push(id+' missing sign canvas');
 if (!html.includes('property="og:image" content="https://valorininfo.online/assets/edition.webp"')) errors.push(id+' missing portfolio share image');
}
for (const resource of ['id="cut"', 'cut.css', 'cut.js']) if(!homepage.includes(resource))errors.push('Homepage missing '+resource);
const catalogSlugs = [...catalog.matchAll(/data-card="([^"]+)"/g)].map(match=>match[1]);
if (catalogSlugs.length!==data.length || new Set(catalogSlugs).size!==data.length || data.some(p=>!catalogSlugs.includes(p.slug))) {
 errors.push('Catalog must link to every case exactly once');
}
for (const project of data) {
 const file = resolve(root, `projects/${project.slug}.html`);
 if (!existsSync(file)) continue;
 const page = readFileSync(file, 'utf8');
 const stepTargets = [...page.matchAll(/data-step="\d+"[^>]+aria-controls="([^"]+)"/g)].map(match=>match[1]);
 const figures = [...page.matchAll(/id="(study-\d+)"[^>]+data-frame="\d+"/g)].map(match=>match[1]);
 if (stepTargets.length!==3 || figures.length!==3 || stepTargets.some((target,i)=>target!==figures[i])) errors.push(`Case ${project.slug}: unmatched scenario step controls`);
 if (project.demo && !page.includes(`href="${project.demo}"`)) errors.push(`Case ${project.slug}: demo link missing`);
}
if (!homepage.includes('href="projects/porsche-911-gt3-rs.html"') || !catalog.includes('href="projects/porsche-911-gt3-rs.html"')) {
 errors.push('The Porsche case must be reachable from the homepage and catalog');
}
const previewCount=files.filter(file=>relative(root,file).startsWith('previews/')).length;
if(files.length!==data.length+5+previewCount)errors.push(`Expected ${data.length+5+previewCount} HTML pages; found ${files.length}`);
for(const project of data)if(!existsSync(resolve(root,`projects/${project.slug}.html`)))errors.push(`Missing case ${project.slug}`);
const sitemap=readFileSync(resolve(root,'sitemap.xml'),'utf8');
for(const f of files){
 const id=relative(root,f);if(id.startsWith('previews/')||id==='projects/pocket-chef.html')continue;
 const html=readFileSync(f,'utf8');
 const contactLink = [...html.matchAll(/<a\b[^>]*>/g)].find(([tag]) => /class="[^"]*\bcontact-link\b/.test(tag));
 if (!contactLink?.[0].includes(`href="${contact.telegramUrl}"`)) errors.push(id+' header must link directly to Telegram');
 if (/тигр|дракон|прыж[ко]|пламя|нажми для огня|треск огня|tiger|wyvern|ambush\.webp|leap\.mp4|data-opening|skip-shot|class="(?:brake|replay)"|(?:saga\.css|(?:eruption|inferno|scoria|kinetics|breath)\.js)/iu.test(html))
  errors.push(id+' contains retired character artwork, intro controls or copy');
 const canonical='https://valorininfo.online/'+(id==='index.html'?'':id);
 if(!sitemap.includes('<loc>'+canonical+'</loc>')||!html.includes('rel="canonical" href="'+canonical+'"'))errors.push(id+' canonical or sitemap entry missing');
 const share=html.match(/property="og:image" content="https:\/\/valorininfo\.online\/(.*?)"/)?.[1];
 if(!share||!existsSync(resolve(root,share)))errors.push(id+' missing preview image');
 if(!html.includes('aperture.js?')||!html.includes('aperture.css?'))errors.push(id+' missing active UI');
 if(id.startsWith('projects/')&&(!html.includes('details.js?')||!html.includes('details.css?'))) errors.push(id+' missing detail controller');
}
const sceneFiles = [
  'three.module.min.js', 'aperture.css', 'aperture.js', 'details.css', 'details.js',
  'pressroom.css', 'pressroom.js', 'alloy.js', 'prints.js', 'dial.js', 'projection.js',
  'cut.js', 'cut.css', 'assets/object.webp', 'assets/edition.webp',
  'assets/onest-cyrillic-wght-normal.woff2', 'assets/onest-latin-wght-normal.woff2',
  'assets/playfair-display-cyrillic-wght-italic.woff2', 'assets/playfair-display-latin-wght-italic.woff2',
  'assets/plates/gt3.mp4', 'assets/v5/rusjet-taxi.mp4',
  'rings.js', 'rs.js', 'rubber.js', 'finish.js', 'meshopt_decoder.module.js',
  'assets/rs.glb', 'assets/meshopt-license.txt', 'assets/occlusion.bin',
];
for(const f of sceneFiles)if(!existsSync(resolve(root,f))||!statSync(resolve(root,f)).size)errors.push(f+' missing or empty');
for(const project of data){
 const plate='assets/plates/'+project.slug+'.webp';
 if(!existsSync(resolve(root,plate))||!homepage.includes('data-plate="'+plate+'"')||!catalog.includes('data-plate="'+plate+'"'))errors.push('Unpaired gallery cover '+project.slug);
}
if(catalogSlugs.length!==17)errors.push('The catalog must contain 17 distinct project covers');
if(errors.length){console.error(errors.join('\n'));process.exit(1)}
console.log(`Checked ${files.length} pages: local links, assets, fragments, headings, IDs, source contact links and motion scripts; ${data.length} catalog entries.`);

