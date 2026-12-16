// ViMath static Pages packer; no preprint binaries or upstream executable code.
'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {parseCatalog,validateCatalog}=require('../vimath-parser.js');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(ROOT,'_site');
const sources=['CONTENTS.md','overview.tex','lean/formalization.yaml','history.md'];
const files=['index.html','vimath.css','vimath-parser.js','vimath.js','vimath-editorial.json','LICENSE'];
async function get(url){const r=await fetch(url,{headers:{'User-Agent':'ViMath-catalogue-tracker'},signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(url+' HTTP '+r.status);return r.text();}
async function main(){
  let texts,meta;
  if(process.argv.includes('--snapshot')){
    texts=await Promise.all(sources.map(x=>fs.readFile(path.join(ROOT,x),'utf8')));
    meta=JSON.parse(await fs.readFile(path.join(ROOT,'vimath-source.json'),'utf8'));
  }else{
    const head=JSON.parse(await get('https://api.github.com/repos/openai/math/commits/main'));
    assert.match(head.sha,/^[a-f0-9]{40}$/);
    const base='https://raw.githubusercontent.com/openai/math/'+head.sha+'/';
    texts=await Promise.all(sources.map(x=>get(base+x)));
    meta={source:'openai/math',commit:head.sha,checkedAt:new Date().toISOString(),publishedAt:head.commit?.committer?.date||null};
  }
  const editorial=JSON.parse(await fs.readFile(path.join(ROOT,'vimath-editorial.json'),'utf8'));
  const data=parseCatalog(...texts,editorial);
  validateCatalog(data);
  assert(data.papers.length>=700&&data.families.length>=350,'Catalogue unexpectedly small; review removals and parser before deployment');
  const count=texts[0].match(/\*\*(\d+) manuscripts covering (\d+) result families\.\*\*/);
  if(count){assert.equal(data.papers.length,+count[1],'Manuscript header count differs; inspect catalogue');assert.equal(data.families.length,+count[2],'Family header count differs; inspect catalogue');}
  assert(data.papers.every(p=>p.subject!=='Chưa phân ngành'),'Missing subject: inspect overview.tex');
  const b=data.papers.filter(p=>p.family==='385');
  if(meta.commit==='d8a83e95f2784780115951f4e26343f0de305676'){
    assert.equal(data.papers.length,752);assert.equal(data.families.length,380);assert.equal(new Set(data.papers.map(p=>p.subject)).size,17);
    assert.equal(b.length,4);assert(b.find(p=>p.path.includes('Beals-conjecture-')).abstract.includes('x^i+y^j=z^k'),'Math expressions lost in parser');assert.equal(b.filter(p=>p.formalized).length,1);assert(data.papers.filter(p=>p.vi).length>=46);
    assert(data.papers.some(p=>p.path.includes('CAT(0)')&&p.date));assert(data.papers.some(p=>p.path.includes('Tangent-flow-uniqueness-2026-09-24')&&p.date==='2026-09-24'));
  }
  await fs.rm(OUT,{recursive:true,force:true});await fs.mkdir(path.join(OUT,'lean'),{recursive:true});
  for(const f of files)await fs.copyFile(path.join(ROOT,f),path.join(OUT,f));
  for(let i=0;i<sources.length;i++)await fs.writeFile(path.join(OUT,sources[i]),texts[i]);
  await fs.writeFile(path.join(OUT,'vimath-source.json'),JSON.stringify({...meta,manuscripts:data.papers.length,families:data.families.length,subjects:new Set(data.papers.map(p=>p.subject)).size,biên_tập:data.papers.filter(p=>p.vi).length},null,2));
  await fs.writeFile(path.join(OUT,'.nojekyll'),'');
  console.log(JSON.stringify({commit:meta.commit,papers:data.papers.length,families:data.families.length,subjects:new Set(data.papers.map(p=>p.subject)).size,exactLeanPathMatches:data.papers.filter(p=>p.formalized).length,curated:data.papers.filter(p=>p.vi).length,validation:'PASS'},null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1});
