import assert from 'node:assert/strict';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

process.env.PORT='0';
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'editor-'));
const cwd=process.cwd();
process.chdir(temp);
const {server}=await import('./server.js');
try {
  if (!server.listening) await once(server,'listening');
  const url='http://127.0.0.1:'+server.address().port+'/api/generate-newsletter';
  const videos=['Welcome and introductions','Automate a ServiceNow change with Flow Designer'].map((title,i)=>({
    id:'demoVideo0'+i,title,description:'Synthetic public example.',viewCount:1,likeCount:0,
    commentCount:0,tags:[],publishedAt:'2026-01-01',duration:'PT1M'
  }));
  const post=body=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  assert.equal((await post({videos,category:'../bad'})).status,400);
  const baseline=await (await post({videos,enhanced:false})).json();
  assert.ok(baseline.success && !baseline.editorial);
  if (!process.env.LIVE_EDITOR) {
    const request=globalThis.fetch;
    globalThis.fetch=(endpoint,options)=>String(endpoint).endsWith('/api/generate')
      ? Response.json({response:'{"picks":[1]}'}) : request(endpoint,options);
  }
  const data=await (await post({videos,ai:true})).json();
  console.log(data.editorial);
  assert.equal(data.editorial.mode,'ranked');
  for (const file of Object.values(data.files)){
    const draft=await fs.readFile(file,'utf8');
    assert.match(draft,/\[Video [12]\]/);
    assert.ok(draft.includes('watch?v='+data.editorial.sources[0]));
  }
} finally {
  server.close();
  process.chdir(cwd);
  await fs.rm(temp,{recursive:true,force:true});
}
