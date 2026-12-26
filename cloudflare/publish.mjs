// Only the static output from prepare.mjs is eligible for deployment.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { strict as assert } from 'node:assert';
import { root } from '../site/collection.mjs';
import { readTarget } from './target.mjs';

assert.equal(process.argv.length,2,'请直接运行 node cloudflare/publish.mjs');
const { accountId, name, hostname } = readTarget({ publishing: true });
const config='.cf/wrangler.json';
const env={...process.env,WRANGLER_SEND_METRICS:'false',CLOUDFLARE_ACCOUNT_ID:accountId};
function run(bin,args,silent=false) {
  const r=spawnSync(bin,args,{cwd:root,encoding:'utf8',env,stdio:silent?'pipe':'inherit'});
  if (r.error) throw r.error;
  if (r.status!==0) throw new Error(bin+' '+args.slice(0,3).join(' ')+' 未完成');
  return r.stdout;
}
run(process.execPath,['build.mjs','--complete']);
run(process.execPath,['cloudflare/prepare.mjs']);
const deployment=JSON.parse(readFileSync(resolve(root,config)));
assert.equal(deployment.name,name);
assert(!deployment.main && !deployment.workers_dev && !deployment.preview_urls);
assert.equal(deployment.assets.directory,'./public');
assert.deepEqual(deployment.routes,[{pattern:hostname,custom_domain:true}]);
const account=JSON.parse(run('wrangler',['whoami','--json'],true));
assert(account.accounts.some(a=>a.id===accountId),'当前 Wrangler 用户无权使用配置中的 Cloudflare 账号');
run('wrangler',['deploy','--config',config,'--message','Bilingual reader with publication date sorting and matching article navigation']);
run(process.execPath,['--use-env-proxy','test/cloudflare.mjs','--online','--fast']);
