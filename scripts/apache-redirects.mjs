import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import site from '../src/data/site.json' with {type:'json'};
import redirects from '../migration/route-redirects.json' with {type:'json'};
import manifest from '../migration/route-manifest.json' with {type:'json'};

export const origin=site.url;
export const marker='  # BUILD REDIRECTS';
export function apacheRules(includeQueries=true){
  assert.equal(origin,'https://www.roofkingco.com');
  const canonical=new Set(manifest.routes.filter(r=>r.path===r.canonicalPath).map(r=>r.path));
  const rules=[];
  for(const [from,to] of Object.entries(redirects)){
    assert.match(from,/^\/[a-z0-9._-]+(?:\/[a-z0-9._-]+)*\/$/i);
    assert.ok(!from.split('/').some(s=>s==='.'||s==='..'));
    assert.match(to,/^\/[a-z0-9._/-]*(?:#[a-z0-9_-]+)?$/i);
    const target=to.split('#')[0];
    assert.ok(canonical.has(target)&&!redirects[target],'Expected a direct canonical destination for '+from);
    const pattern=from.slice(1,-1).replaceAll('.','\\.');
    if(includeQueries&&to.includes('#')){
      // Place the original query before the fragment.
      const [page,fragment]=to.split('#');
      rules.push('  RewriteCond %{QUERY_STRING} !^$','  RewriteRule ^'+pattern+'/?$ '+origin+page+'?%{QUERY_STRING}#'+fragment+' [R=301,L,NE]');
    }
    rules.push('  RewriteRule ^'+pattern+'/?$ '+origin+to+' [R=301,L,NE]');
  }
  return rules.join('\n');
}
export async function installRedirects(root){
  const file=path.join(root,'.htaccess');
  const source=await fs.readFile(file,'utf8');
  assert.equal(source.split(marker).length,2,'Expected one Apache redirect insertion point');
  await fs.writeFile(file,source.replace(marker,()=>apacheRules()));
}
