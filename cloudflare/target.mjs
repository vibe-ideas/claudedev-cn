import { strict as assert } from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';

// A checkout can build and verify the public reader without deployment credentials.
const local = new URL('./deploy.local.json', import.meta.url);
export function readTarget({ publishing = false } = {}) {
  if (!existsSync(local)) {
    assert(!publishing, '发布前请按 README 创建 cloudflare/deploy.local.json');
    return { name: 'claudedev-cn', hostname: 'yidu.bread333.fun' };
  }
  let config;
  try {
    config = JSON.parse(readFileSync(local, 'utf8'));
  } catch {
    throw new Error('无法读取 cloudflare/deploy.local.json，请检查文件权限与 JSON 格式');
  }
  const { accountId, name, hostname } = config;
  assert(Object.keys(config).sort().join(',') === 'accountId,hostname,name', '部署配置只需 accountId、name 和 hostname');
  assert(typeof accountId === 'string' && /^[a-f0-9]{32}$/.test(accountId), '请填写完整的 Cloudflare Account ID');
  assert(typeof name === 'string' && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(name), '请检查 Worker 名称');
  const label = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
  assert(typeof hostname === 'string' && hostname.length <= 253 && hostname.includes('.') &&
    hostname.split('.').every(part => label.test(part)), '请填写自定义域名，不含协议、端口或路径');
  return { accountId, name, hostname };
}
