import {apacheRules} from './apache-redirects.mjs';
import fs from 'node:fs/promises';
import * as cheerio from 'cheerio';
import {assertCloudwaysRedirectRules} from './cloudways-redirects.mjs';
await assertCloudwaysRedirectRules();
const {routes}=JSON.parse(await fs.readFile('migration/route-manifest.json','utf8'));
const failures=[];const missingAssets=new Set();const brokenLinks=new Set();
const paths=new Set(routes.map(r=>r.path));
const redirects=JSON.parse(await fs.readFile('migration/route-redirects.json','utf8'));
// Host and directory normalization depend on Apache conditions, unlike exact aliases.
const apache=apacheRules(false);
const permanentRules=apache.split('\n').map(line=>line.trim().match(/^RewriteRule (\S+) (\S+) \[R=301,L,NE\]$/)).filter(Boolean);
for(const [alias,destination]of Object.entries(redirects)){
 const targetPath=destination.split(/[?#]/)[0];
 if(!routes.some(route=>route.path===targetPath&&route.canonicalPath===targetPath)||redirects[targetPath])failures.push('Redirect must have a direct canonical destination '+alias);
 // Apache preserves the incoming query when no replacement query or QSD flag is present.
 if(!permanentRules.some(rule=>new RegExp(rule[1]).test(alias.slice(1))&&new RegExp(rule[1]).test(alias.slice(1,-1))&&rule[2]==='https://www.roofkingco.com'+destination))failures.push('Missing query-preserving permanent redirect '+alias);
 if(alias==='/roof-calculator/')continue;
 let html;try{html=await fs.readFile('dist'+alias+'index.html','utf8');}catch{failures.push('Missing static redirect fallback '+alias);continue;}
 const $=cheerio.load(html);
 if(!$('meta[http-equiv="refresh"]').attr('content')?.endsWith('url='+destination))failures.push('Invalid static redirect fallback '+alias);
}
for(const retired of ['/careers/detail/','/offers/new-year-specials/','/Employment-Form','/v2/track']){
 if(redirects[retired]||redirects[retired+'/']||permanentRules.some(rule=>new RegExp(rule[1]).test(retired.slice(1))))failures.push('Unsupported legacy URL must remain a 404 '+retired);
}
const navigation=JSON.parse(await fs.readFile('src/data/navigation.json','utf8'));
const navigationLinks=[];function collect(items){for(const item of items){navigationLinks.push(item.href);collect(item.children);}}collect(navigation.items);
if(new Set(navigationLinks).size!==navigationLinks.length)failures.push('Duplicate primary menu destinations');
if(JSON.stringify(navigation.items).includes('Our Story'))failures.push('Removed Our Story menu item returned');
for(const route of routes){
 const target='dist'+route.path+'index.html';
 let html;try{html=await fs.readFile(target,'utf8');}catch{failures.push('Missing output '+target);continue;}
 const $=cheerio.load(html);
 if(redirects[route.path]&&route.path!=='/roof-calculator/'){
  const refresh=$('meta[http-equiv="refresh"]').attr('content')||'';
  if(!refresh.includes(redirects[route.path]))failures.push('Invalid client-approved redirect '+route.path);
  continue;
 }
 const header=$('header.rk-native-header');
 if(header.length!==1)failures.push('Missing shared native header '+route.path);
 const headerLinks=new Set(header.find('a[href]').map((i,e)=>$(e).attr('href')).get());
 for(const href of navigationLinks)if(!headerLinks.has(href))failures.push('Missing server-rendered navigation link '+href+' on '+route.path);
 for(const button of header.find('button[aria-controls]').toArray())if(header.find(`[id="${$(button).attr('aria-controls')}"]`).length!==1)failures.push('Invalid navigation toggle target on '+route.path);
 const customerCopy=$('body').clone();customerCopy.find('script,style,template').remove();
 if(/\bscop(?:e|es|ing)\b/i.test(customerCopy.text()))failures.push('Generic scope wording in customer copy '+route.path);
 if($('h1').length!==1)failures.push('Invalid H1 '+route.path);
 if(!$('link[rel="canonical"]').attr('href')?.endsWith(route.canonicalPath))failures.push('Canonical mismatch '+route.path);
 if($('meta[http-equiv="refresh"]').length)failures.push('Unexpected redirect '+route.path);
 for(const e of $('[src],[href]').toArray()){
  const value=$(e).attr('src')||$(e).attr('href');if(!value?.startsWith('/')||value.startsWith('//'))continue;
  const pathname=value.split(/[?#]/)[0];if(!pathname)continue;
  if(/\.[a-z0-9]{2,5}$/i.test(pathname)&&!pathname.endsWith('/')){
   try{await fs.access('dist'+pathname);}catch{missingAssets.add(pathname);}
  }else if(!paths.has(pathname.endsWith('/')?pathname:pathname+'/')&&!pathname.startsWith('/migration-review'))brokenLinks.add(pathname);
 }
}
await fs.writeFile('migration/build-audit.json',JSON.stringify({pathsChecked:routes.length,missingAssets:[...missingAssets],brokenLinks:[...brokenLinks],failures},null,2));
if(failures.length||missingAssets.size||brokenLinks.size)throw Error(JSON.stringify({failures,missingAssets:[...missingAssets],brokenLinks:[...brokenLinks]},null,2));
console.log(`All ${routes.length} static paths, canonical targets, links, and HTML asset references passed.`);
