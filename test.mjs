import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import Config from './src/config.js';
import Filter from './src/services/contentFilter.js';
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'curator-'));
try {
  process.env.YOUTUBE_API_KEY='synthetic-test-value';
  process.env.SERVICENOW_PASSWORD='synthetic-test-value';
  const file=path.join(dir,'settings.json');
  const config=new Config(file);
  await config.save({});
  assert.ok(!(await fs.readFile(file,'utf8')).includes('synthetic-test-value'));
  assert.equal((await config.load()).youtube.apiKey,process.env.YOUTUBE_API_KEY);
  const videos=[{title:'Asset tracking',description:'CMDB'},{title:'Payroll',description:'Benefits'}];
  assert.equal(new Filter().filterByCustomKeywords(videos,['cmdb']).length,1);
} finally { await fs.rm(dir,{recursive:true,force:true}); }

import {edit,normalize} from './src/services/editor.js';
const video = {title:'Create a flow', description:'Private text',id:'abcdef12345',url:'untrusted'};
const body = {videos:[video,video,{...video,id:'abcdef12346',title:'CMDB'}]};
assert.equal(normalize({...body,category:'../out'}),false);
assert.equal(normalize(body),true);
assert.equal(body.videos.length,2);
const result = await edit(body.videos,async items=>{
  assert.deepEqual(Object.keys(items[0]),['index','title']);
  return [1];
});
assert.deepEqual(result.audit.sources,['abcdef12346']);
assert.ok(result.lead.includes('https://www.youtube.com/watch?v=abcdef12346'));
for(const bad of [null,[],[0,0],[9],['1'],[-1],[0.5]]) {
  assert.equal((await edit(body.videos,async()=>bad)).audit.mode,'fallback');
}
assert.equal((await edit(body.videos,async()=>{throw Error('timeout')})).audit.mode,'fallback');
