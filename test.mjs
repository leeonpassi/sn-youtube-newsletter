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
