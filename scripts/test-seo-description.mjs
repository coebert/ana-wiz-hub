import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {descriptionTags, metaAttribute, replaceHeadDescription} from './seo-description.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const description='Unique educational description for this regression check, longer than fifty characters &amp; safe.';
const tag='<meta data-rh="true" name="description" content="'+description+'">';
const extras='<meta name="author" content="AnaesthesiaCore"><meta property="og:description" content="og"><meta name="twitter:description" content="twitter"><meta content="name=\'description\' > not a tag">';
const fake='<!-- </title><meta name="description" content="comment"> --><script>var example = \'<meta name="description" content="script">\';</script>';
const body='<body><p>Existing page content</p><meta name="description" content="body example"></body>';
const variants=[
  '<meta name="description" content="original"><meta data-rh="true" name="description" content="fallback">',
  '<meta content="fallback > text" NAME="description" data-rh="true">',
  "<meta name='Description' content='old'>",
  '<meta name=description content=old>',
  '',
  '<meta name="description" content="one"><meta name="description" content="two"><meta name="description" content="three">'
];
for(const contents of variants){
  const input='<html><head>'+fake+'<title>Test lesson | AnaesthesiaCore</title>'+contents+extras+'</head>'+body+'</html>';
  const result=replaceHeadDescription(input,description), head=result.split('</head>')[0];
  assert.deepEqual(descriptionTags(head),[tag]);assert.ok(head.includes(extras));assert.ok(head.includes(fake));
  assert.ok(result.endsWith(body+'</html>'));assert.equal(replaceHeadDescription(result,description),result);
}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'seo-description-test-'));
try{
  fs.mkdirSync(path.join(tmp,'dist'));
  const checker=path.join(root,'scripts/check-seo-meta.mjs');
  const rest='<meta property="og:title" content="Test lesson | AnaesthesiaCore"><meta property="og:description" content="Valid OG"><meta property="og:url" content="https://anaesthesiacore.app/"><meta property="og:type" content="website"><meta name="twitter:card" content="summary"><link rel="canonical" href="https://anaesthesiacore.app/">';
  const doc=desc=>'<html><head><title>Test lesson | AnaesthesiaCore</title>'+desc+rest+'</head></html>';
  const cases=[['',1,/missing <meta name=description>/],[tag,0,null],[tag+tag,1,/duplicate meta description \(2\)/],['<meta name="description" content="">',1,/empty meta description/],["<meta content='"+description+"' name='Description'>",0,null],['<meta name="description" content="short">',1,/description length/]];
  for(const [desc,status,pattern] of cases){
    fs.writeFileSync(path.join(tmp,'dist/index.html'),doc(desc));
    const run=spawnSync(process.execPath,[checker,'--strict'],{cwd:tmp,encoding:'utf8'});
    assert.equal(run.status,status,run.stdout+run.stderr);
    if(pattern)assert.match(run.stdout+run.stderr,pattern);
  }
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
console.log('PASS 6 description/idempotence fixtures and 6 strict checker fixtures.');
