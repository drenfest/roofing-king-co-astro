import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {load} from 'cheerio';
import site from '../src/data/site.json' with {type:'json'};
import manifest from '../migration/route-manifest.json' with {type:'json'};
import productDetails from '../src/data/product-details.json' with {type:'json'};
import {htmlFiles} from './html-attributes.mjs';

const escapeXml=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
const marketingPaths=new Set(manifest.routes.map(route=>route.path));

/*
 * lastmod is evidence, never a build date. Each URL's lastmod is the commit time of the
 * latest main-branch commit that changed that page's own source: its src/pages entry point,
 * its content record, its entry in a route-keyed data file, its product catalog record or its
 * manifest canonical. Shared layouts, components, styles and media are not page changes.
 * Site-wide changes that materially changed many pages are listed explicitly below by commit.
 * Without full Git history (a shallow or exported checkout) no lastmod is written at all.
 */
export const SITEWIDE_CHANGES=[
 {commit:'ec5c6b4',reason:'Public pages changed from noindex to index, follow (production indexing correction).',applies:()=>true},
 {commit:'e546a43',reason:'Catalog structured data changed from Product to informational catalog markup.',applies:route=>route.startsWith('/products/')},
];
const ROUTE_KEYED=['service-editorial','service-copy','service-heroes','service-pages','service-overrides','product-pillar','product-hub-heroes','product-details','retained-pages','blog-articles','blog-archives','blog-hubs','roofing-heroes','internal-link-plan'];
const SINGLE_ROUTE={'src/data/home.json':'/','src/data/roofing-landing.json':'/roofing/'};
const CATALOGS=['product-catalog','manufacturer-products','product-accessories','ply-gem-products','commercial-products'];
const MANIFEST='migration/route-manifest.json';

const git=(args,options={})=>execFileSync('git',args,{encoding:'utf8',maxBuffer:64*1024*1024,stdio:['ignore','pipe','ignore'],...options});
const jsonAt=(rev,file)=>{try{return JSON.parse(git(['show',`${rev}:${file}`]));}catch{return null;}};
const utc=iso=>new Date(iso).toISOString().replace(/\.\d{3}Z$/,'Z');

/** Routes whose entries differ between two versions of a route-keyed data file. */
function changedRoutes(before,after){
 const routes=new Set();
 const a=before?.pages??before??{},b=after?.pages??after??{};
 if(typeof a!=='object'||typeof b!=='object'||Array.isArray(a)||Array.isArray(b))return routes;
 for(const key of new Set([...Object.keys(a),...Object.keys(b)])){
  if(JSON.stringify(a[key])===JSON.stringify(b[key]))continue;
  if(key.startsWith('/'))routes.add(key);
  for(const value of [a[key],b[key]])if(typeof value?.path==='string'&&value.path.startsWith('/'))routes.add(value.path);
 }
 return routes;
}

function routeForFile(file){
 if(SINGLE_ROUTE[file])return SINGLE_ROUTE[file];
 let m=file.match(/^src\/pages\/(.+?)(?:\/index)?\.astro$/);
 if(m&&!m[1].includes('[')&&!m[1].split('/').some(part=>part.startsWith('_')))return m[1]==='index'?'/':`/${m[1]}/`;
 if(file==='src/content/pages/index.md')return '/';
 m=file.match(/^src\/content\/pages\/(.+)\/index\.md$/);
 return m?`/${m[1]}/`:null;
}

/** Map of route -> UTC lastmod from main-branch history, or null without full history. */
export function pageLastmods(cwd=process.cwd()){
 let shallow;
 try{shallow=git(['rev-parse','--is-shallow-repository'],{cwd}).trim();}catch{return null;}
 if(shallow!=='false')return null;
 const productKeys=new Map(Object.entries(productDetails).filter(([,d])=>d?.key).map(([route,d])=>[d.key,route]));
 const commits=git(['log','--first-parent','--reverse','--format=%H %cI'],{cwd}).trim().split('\n').filter(Boolean).map(line=>{const [sha,at]=line.split(' ');return {sha,at:utc(at)};});
 const last=new Map();
 const touch=(route,at)=>{if(!last.has(route)||last.get(route)<at)last.set(route,at);};
 for(const [index,{sha,at}] of commits.entries()){
  if(index===0)continue;
  const parent=commits[index-1].sha;
  const files=git(['diff','--name-only',parent,sha],{cwd}).split('\n').filter(Boolean);
  for(const file of files){
   const direct=routeForFile(file);
   if(direct){touch(direct,at);continue;}
   const data=file.match(/^src\/data\/([a-z-]+)\.json$/)?.[1];
   if(data&&ROUTE_KEYED.includes(data)){for(const route of changedRoutes(jsonAt(parent,file),jsonAt(sha,file)))touch(route,at);continue;}
   if(data&&CATALOGS.includes(data)){
    const a=jsonAt(parent,file)||{},b=jsonAt(sha,file)||{};
    for(const key of new Set([...Object.keys(a),...Object.keys(b)]))if(productKeys.has(key)&&JSON.stringify(a[key])!==JSON.stringify(b[key]))touch(productKeys.get(key),at);
    continue;}
   if(file===MANIFEST){
    const index=list=>new Map((list?.routes||[]).map(route=>[route.path,JSON.stringify(route)]));
    const a=index(jsonAt(parent,file)),b=index(jsonAt(sha,file));
    for(const route of new Set([...a.keys(),...b.keys()]))if(a.get(route)!==b.get(route))touch(route,at);
   }
  }
 }
 for(const change of SITEWIDE_CHANGES){
  let at;try{at=utc(git(['show','-s','--format=%cI',change.commit],{cwd}).trim());}catch{continue;}
  for(const route of marketingPaths)if(change.applies(route))touch(route,at);
 }
 return last;
}

export async function generateSitemap(root){
 const urls=new Set();
 for(const file of await htmlFiles(root)){
  const $=load(await fs.readFile(file,'utf8'));
  if(/\b(?:noindex|none)\b/i.test($('meta[name=robots]').attr('content')||''))continue;
  if(!$('main').length||$('meta[http-equiv]').toArray().some(el=>/refresh/i.test($(el).attr('http-equiv')||'')))continue;
  const href=$('link[rel=canonical]').attr('href');if(!href)continue;
  const url=new URL(href,site.url);
  const pathname='/'+path.relative(root,file).replaceAll('\\','/').replace(/(?:^|\/)index\.html$/,'/').replace(/^\//,'');
  // Only a page's own canonical URL belongs here, never aliases or review/error files.
  if(!marketingPaths.has(pathname)||url.origin!==site.url||url.pathname!==pathname||url.search||url.hash)continue;
  urls.add(url.href);
 }
 const sorted=[...urls].sort();
 const lastmods=pageLastmods();
 const entry=url=>{const at=lastmods?.get(new URL(url).pathname);return at?`  <url><loc>${escapeXml(url)}</loc><lastmod>${at}</lastmod></url>`:`  <url><loc>${escapeXml(url)}</loc></url>`;};
 const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+sorted.map(entry).join('\n')+'\n</urlset>\n';
 await fs.writeFile(path.join(root,'sitemap.xml'),xml);
 return {urls:sorted,lastmods:lastmods?sorted.filter(url=>lastmods.has(new URL(url).pathname)).length:0};
}

export default function sitemap(){return {name:'canonical-sitemap',hooks:{'astro:build:done':async({dir,logger})=>{
 const {urls,lastmods}=await generateSitemap(fileURLToPath(dir));
 logger.info(`Generated sitemap.xml with ${urls.length} canonical public URLs; ${lastmods?`${lastmods} with lastmod from page change history`:'no lastmod (full Git history unavailable)'}.`);
}}};}
