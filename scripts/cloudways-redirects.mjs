import {apacheRules,origin} from './apache-redirects.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const readJson=async name=>JSON.parse(await fs.readFile(new URL('../'+name,import.meta.url),'utf8'));
const retiredPaths=['/careers/detail/?id=797493938474503497','/careers/detail/?id=797493938481688846','/careers/detail/?id=797493938344767503','/offers/new-year-specials/','/Employment-Form','/v2/track',"/blog/t.roofing-company-new-albany-oh/","/blog/t.new-albany/","/blog/t.roof-replacement-columbus-oh/","/columbus-ppc-company/"];

function evaluate(rules,input,origin){
 const request=new URL(input,origin);
 const matches=rules.flatMap(rule=>{
  const match=request.pathname.match(new RegExp(rule.source));
  return match?[{rule,match}]:[];
 });
 assert.ok(matches.length<=1,'Overlapping Apache redirect rules: '+request.pathname);
 if(!matches.length)return null;
 const {rule,match}=matches[0];
 const target=new URL(rule.destination.replace(/\$(is_args|args|[1-9])/g,(_capture,name)=>name==='is_args'?(request.search?'?':''):name==='args'?request.search.slice(1):match[Number(name)]||''));
 if(rule.keepOriginalQueryString)target.search=request.search;
 return {status:rule.status,url:target.href};
}

// Check the same generated rules that Apache will receive.
export async function assertCloudwaysRedirectRules(){
 const [redirects,manifest]=await Promise.all([readJson('migration/route-redirects.json'),readJson('migration/route-manifest.json')]);
 const rules=apacheRules(false).split('\n').map(line=>{
   const [,pattern,destination]=line.trim().split(' ');
   return {source:'^/'+pattern.slice(1),destination,status:301,keepOriginalQueryString:true};
 });
 const config={canonicalOrigin:origin,rules,allowedSlashNormalizationPaths:['/home.htm','/Home.htm']};
 const built=await fs.readFile('dist/.htaccess','utf8');
 assert.ok(built.includes(apacheRules()),'The complete redirect registry must ship in the Apache build');
 let positiveCases=0;
 const queries=['','?utm_source=legacy-check&campaign=a%2Fb%20c&empty=&x=1&x=2'];
 for(const [alias,destination]of Object.entries(redirects)){
  assert.ok(manifest.routes.some(route=>route.path===destination.split(/[?#]/)[0]&&route.canonicalPath===route.path),'Direct canonical redirect target: '+alias);
  for(const pathname of [alias,alias.slice(0,-1)])for(const origin of [config.canonicalOrigin,'https://roofkingco.com','http://www.roofkingco.com','http://roofkingco.com'])for(const query of queries){
   const expected=new URL(destination,config.canonicalOrigin);expected.search=query;
   assert.deepEqual(evaluate(config.rules,origin+pathname+query,config.canonicalOrigin),{status:301,url:expected.href},'Apache alias target: '+pathname+query);
   positiveCases++;
  }
 }
 const aliases=new Set(Object.keys(redirects).flatMap(alias=>[alias,alias.slice(0,-1)]));
 const slugA='replacing-your-roof-in-columbus-why-hiring-experts-is-the-best-choice',slugB='replace-your-home-siding-in-columbus-with-expert-help';
 const negatives=new Set([...retiredPaths,'/HOME/','/project-gallery/1257952/','/project-gallery/roofing-columbus-oh-village-dr-1257968/','/blog/pX250115000/'+slugA+'/','/blog/p.250115001/'+slugA+'/','/blog/p.250115000/'+slugB+'/']);
 const dublinSlug='roofing-contractors-dublin-oh-what-homeowners-should-know-before-hiring-a';
 for(const candidate of ['/blog/'+dublinSlug+'/','/blog/p.260622001/best-'+dublinSlug+'/','/blog/p.260622000/best-best-'+dublinSlug+'/'])negatives.add(candidate);
 for(const candidate of ["/blog/d.2606/8/739377999/","/blog/d.2607/4/739377999/","/blog/t.gaf-roofing-options/3/gaf-roofing-options-749590999/","/blog/t.gaf-roofing-options/2/gaf-roofing-options-000000000/","/blog/t.roofing-process/2/gaf-roofing-options-749678999/"])negatives.add(candidate);
 for(const route of manifest.routes)if(!aliases.has(route.path))negatives.add(route.path);
 for(const alias of Object.keys(redirects))for(const candidate of ['/x'+alias,alias+'extra/',alias.slice(0,-1)+'-extra/',alias.replaceAll('.','X'),alias.toUpperCase()])if(!aliases.has(candidate))negatives.add(candidate);
 for(const input of negatives){
  assert.equal(evaluate(config.rules,input,config.canonicalOrigin),null,'Unrelated path matched by Cloudways redirect: '+input);
  assert.equal(evaluate(config.rules,input+(input.includes('?')?'&probe=1':'?probe=1'),config.canonicalOrigin),null,'Unrelated query path matched by Cloudways redirect: '+input);
 }
 return {config,redirects,positiveCases,negativeCases:negatives.size*2};
}

export async function checkCloudwaysRedirects(expectedCommit){
 const {config,redirects}=await assertCloudwaysRedirectRules();
 const jobs=Object.entries(redirects).flatMap(([alias,target])=>[alias,alias.slice(0,-1)].flatMap(path=>(target.includes('#')?[true,false]:[true]).map(withQuery=>({path,target,withQuery}))));
 let cursor=0,checked=0;
 await Promise.all(Array.from({length:4},async()=>{
  while(cursor<jobs.length){
   const {path,target,withQuery}=jobs[cursor++];
   const request=new URL(path,config.canonicalOrigin);
   if(withQuery)request.search='?redirect_check='+encodeURIComponent(expectedCommit||'live')+'&campaign=a%2Fb%20c&x=1&x=2';
   let response=await fetch(request,{method:'HEAD',redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(30000)});
   assert.equal(response.status,301,path+' must return a server 301 instead of a meta-refresh fallback');
   let location=response.headers.get('location');assert.ok(location,path+' requires a Location header');
   let resolved=new URL(location,request);
   const normalized=new URL(request);normalized.pathname+='/';
   if(config.allowedSlashNormalizationPaths.includes(path)&&resolved.href===normalized.href){
    // Nginx normalizes these two legacy filename directories before Web Rules.
    // Permit exactly one same-HTTPS-origin/path/query hop, then require the target.
    response=await fetch(normalized,{method:'HEAD',redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(30000)});
    assert.equal(response.status,301,path+' normalization must be followed by its canonical 301');
    location=response.headers.get('location');assert.ok(location,path+' normalization requires a canonical Location');
    resolved=new URL(location,normalized);
   }
   const expected=new URL(target,config.canonicalOrigin);expected.search=request.search;
   assert.equal(resolved.href,expected.href,path+' must reach its exact HTTPS equivalent and retain its query before any fragment, with no unapproved redirect chain');
   checked++;
  }
 }));
 for(const path of [...retiredPaths,'/HOME/','/project-gallery/1257952/']){
  const response=await fetch(new URL(path,config.canonicalOrigin),{method:'HEAD',redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(30000)});
  assert.equal(response.status,404,path+' must remain 404 without an unrelated redirect');
 }
 return checked;
}
