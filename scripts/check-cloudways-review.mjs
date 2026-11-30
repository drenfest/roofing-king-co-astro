// Public deployment checks only. No credentials or Cloudways API tokens.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {load} from 'cheerio';
import {assertContactActions} from './contact-checks.mjs';
import {checkCloudwaysRedirects} from './cloudways-redirects.mjs';
const base='https://roofkingco.com';
const expected=process.env.REVIEW_EXPECTED_COMMIT||process.env.GITHUB_SHA;
const query=expected?`?release=${expected}`:'';
async function get(path){
 const target=new URL(path,base);
 assert.equal(target.origin,base,'Deployment checks must use the approved live application origin');
 if(expected)target.searchParams.set('release',expected);
 const response=await fetch(target,{cache:'no-store',signal:AbortSignal.timeout(30000)});
 assert.equal(response.status,200,path);return response;
}
const release=await(await get('/release.json')).json();
assert.match(release.commit,/^[a-f0-9]{40}$/);
if(expected)assert.equal(release.commit,expected,'Cloudways must serve this exact commit');
const localSitemap=load(await fs.readFile('dist/sitemap.xml','utf8'),{xmlMode:true});
const urls=localSitemap('loc').map((_i,el)=>localSitemap(el).text()).get();
let cursor=0,checked=0;
await Promise.all(Array.from({length:6},async()=>{
 while(cursor<urls.length){
  const canonical=urls[cursor++],path=new URL(canonical).pathname;
  const local=load(await fs.readFile(`dist${path}index.html`,'utf8'));
  const remote=load(await(await get(path)).text());
  assert.equal(remote('link[rel=canonical]').attr('href'),canonical,path);
  assert.equal(remote('main h1').first().text(),local('main h1').first().text(),path+' heading');
  assert.equal(remote('meta[name=robots]').attr('content'),'index, follow',path+' public production indexing');
  assert.deepEqual(JSON.parse(remote('script[data-site-schema]').text()),JSON.parse(local('script[data-site-schema]').text()),path+' current structured data and content');
  const components='[data-landing-build=editorial],[data-component=OfferPage],[data-component=NativeArticle],[data-component=ServicePaths]';
  assert.equal(remote(components).length,local(components).length,path+' current components');
  if(local('[data-contact-actions]').length)assertContactActions(remote,local('[data-contact-actions]').length);
  const careText=$=>$('[data-product-care]').toArray().map(el=>({type:$(el).attr('data-care-type'),text:$(el).text().replace(/\s+/g,' ').trim()}));
  assert.deepEqual(careText(remote),careText(local),path+' material-specific product care');
  assert.equal(remote('#quote-form [data-contact-actions]').length,local('#quote-form [data-contact-actions]').length,path+' direct quote contact options');
  assert.equal(remote('#quote-form form[action]').length,0,path+' no disconnected submission endpoint');
  checked++;
 }
}));
const remoteSitemap=load(await(await get('/sitemap.xml')).text(),{xmlMode:true});assert.deepEqual(remoteSitemap('loc').map((_i,el)=>remoteSitemap(el).text()).get(),urls);
// Production Nginx serves robots.txt directly, bypassing Apache response headers.
// Every canonical HTML page's public indexing metadata is checked above; robots.txt
// controls crawling and its contents remain checked independently below.
const robotsResponse=await get('/robots.txt');
const robots=await robotsResponse.text();assert.match(robots,/^User-agent: \*\nAllow: \/$/m);assert.doesNotMatch(robots,/^Disallow: \/\s*$/m);assert.match(robots,/Sitemap: https:\/\/www\.roofkingco\.com\/sitemap\.xml/);
const home=load(await fs.readFile('dist/index.html','utf8'));
const stylesheet=home('link[rel=stylesheet]').toArray().map(el=>home(el).attr('href')).find(href=>href?.startsWith('/'));
const assets=[stylesheet,home('script[type=module][src]').first().attr('src'),home('header img').first().attr('src')].filter(href=>href?.startsWith('/'));
for(const asset of [...new Set(assets)])await get(asset);
const review=await(await get('/service-page-review.html')).text();assert.doesNotMatch(review,/noindex/i);
const missing=await fetch(base+'/this-page-does-not-exist-review-check/'+query,{signal:AbortSignal.timeout(30000)});assert.equal(missing.status,404);
const redirectsChecked=await checkCloudwaysRedirects(expected);
const hud=await get('/hud/');
assert.match(hud.headers.get('x-robots-tag')||'',/noindex/i,'The authenticated tool must retain its server-side noindex header');
assert.match(hud.headers.get('cache-control')||'',/no-store/,'HUD must bypass public caches');
const login=await hud.text();assert.match(login,/Sign in with Google/);assert.doesNotMatch(login,/private_marker|pageClicks|queryClicks|clientSecret|<\?php/);
const anonymousData=await fetch(base+'/hud/index.php?action=data',{cache:'no-store',signal:AbortSignal.timeout(30000)});
assert.equal(anonymousData.status,401,'Anonymous dashboard data access must be denied');
for(const privatePath of ['/hud/access.php','/hud/assets.json','/hud/data.json','/hud/composer.json','/hud/vendor/autoload.php','/private_html/roof-king-hud/config.json']){
 const denied=await fetch(base+privatePath,{cache:'no-store',signal:AbortSignal.timeout(30000)});
 assert.ok([403,404].includes(denied.status),privatePath+' must not be publicly accessible');
}
console.log(`Live commit ${release.commit}: all ${checked} canonical pages match the verified build; ${redirectsChecked} exact permanent redirects, sitemap, schema, components, assets, HUD protections and 404 behavior passed.`);
