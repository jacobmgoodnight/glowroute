import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,dirname,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');

async function localImports(file,seen=new Set()){
  if(seen.has(file))return seen;seen.add(file);
  const source=await readFile(file,'utf8');
  for(const m of source.matchAll(/(?:^|\n)\s*import\s[^'"]*?from\s*['"](\.{1,2}\/[^'"]+)['"]/g))
    await localImports(resolve(dirname(file),m[1]),seen);
  return seen;
}
test('every module app.js loads is precached so the installed app works offline',async()=>{
  const sw=await readFile(resolve(root,'sw.js'),'utf8');
  const core=new Set(JSON.parse(sw.match(/const CORE=(\[[^\]]*\])/)[1].replace(/'/g,'"')));
  const modules=[...await localImports(resolve(root,'app.js'))].map(f=>'./'+relative(root,f));
  const missing=modules.filter(m=>!core.has(m));
  assert.deepEqual(missing,[],'Add these to sw.js CORE: '+missing.join(', '));
  assert.ok(modules.includes('./geocoder.mjs'));
});
