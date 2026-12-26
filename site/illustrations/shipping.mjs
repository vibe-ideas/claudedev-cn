import { arrow, box, decoration, drawing, fixed, listing, pair, panel, path, repeat, translation } from './html.mjs';

const part=(f,i,n=0)=>f.en(i).split(' · ')[n];
const cap=(n,en,zh)=>box('paper-caption',pair('FIGURE '+n,'图 '+n)+pair(en,zh)+pair('ILLUSTRATION','示意图'));
const fields=(items)=>items.map(([en,zh,result])=>box('paper-field',pair(en,zh,'field-label')+result)).join('');
const fieldName=(f,i)=>pair(f.en(i),f.zh(i).split('。')[0],'paper-title');

function shipMap(f) {
  const icons=[
    path('M2 4H21V19H2ZM18 19L30 30M6 11l3 3 7-7'),
    path('M3 11H29V29H3ZM3 19H29M10 11V6Q10 4 12 4H20Q22 4 22 6V11M9 16v6M23 16v6'),
    path('M3 4H29Q30 23 16 30Q2 24 3 4ZM8 8H24Q24 20 16 25Q8 20 8 8Z')
  ];
  const stages=['评审','修复','批准'].map((s,i)=>box('ship-lane',
    drawing(32,32,icons[i])+box('ship-name',pair(part(f,i),s)+fixed(part(f,i,1))))).join('');
  const loop=drawing(600,254,path('M22 42H96V126H178V42H257V126H339V42H423','stroke="#db7550" stroke-width="4" stroke-dasharray="1 8"')+
    path('M423 42H490V218H581','stroke="#88877d" stroke-width="4" stroke-dasharray="1 8"'),'ship-wires');
  const trail=box('ship-loop',loop+fixed('PR')+pair('2 findings','发现 2 项')+pair('fixes pushed','推送修复')+
    pair('1 finding','剩下 1 项')+pair('fix pushed','推送修复')+pair('no issues','没有问题')+
    pair('approved under team policy','团队策略允许批准')+pair('Ready to merge','可以合并'));
  return panel('paper shipping-loop',box('ship-stages',box('ship-lanes',stages)+trail)+
    f.label(3,'ship-disclaimer','Claude Ship uses AI and may miss bugs, security vulnerabilities, or other issues.'));
}
function afterPR(f) {
  const between=(en,zh)=>box('learned',arrow()+pair(en,zh));
  const items=(name,zh,sub,cn,entries)=>box('post-panel',pair(name,zh,'paper-title')+pair(sub,cn,'post-muted')+
    entries.map(([a,b])=>pair(a,b,'post-entry')).join(''));
  return panel('paper',f.label(0,'post-owner','You　scope, design, the merge bar')+
    box('post-steps',
      items(part(f,1),'你运行的命令',part(f,1,1),'无需管理员权限',[['/code-review'],['/ship'],['/steward']])+
      between('what you learned','你的经验')+
      items('Files you commit','你提交的文件','reviewed in a PR','通过 PR 评审',[['CLAUDE.md'],['REVIEW.md'],['verify skill','验证技能'],['steward skill','维护技能'],['.claude/approvals.yml']])+
      between('rules they read','它们读取的规则')+
      items('Agents your team turns on','团队启用的智能体','Claude Ship',null,[['Code Review','代码评审'],['PR Steward (beta)','PR 管家（测试版）'],['Claude Approvals (beta)','Claude 审批（测试版）']]))+
    cap(1,f.en(4)+'. Run commands, commit files, then turn on agents for your team.',f.zh(4))+
    translation(f.zh(2).split('。')[0]+'。'+f.zh(3).split('。')[0]+'。'));
}
const fileHeader=(name,change)=>box('repo-header',fixed(name)+fixed(change,'repo-stats'));
function retry(f) {
  const diff=listing([
    ['hunk','@@ -38,6 +38,8 @@ export async function fetchWithRetry(url, opts)'],
    ['ctx','  for (let attempt = 0; attempt < opts.maxRetries; attempt++) {'],
    ['del','-   const res = await fetch(url);'],
    ['ins','+   const res = await fetch(url, { signal: opts.signal });'],
    ['ctx','    if (res.status !== 429) return res;'],
    ['ins','+   const wait = Number(res.headers.get("Retry-After")) * 1000;\n+   await sleep(wait);']
  ],'retry-diff',false);
  const comment=box('review-comment',
    pair('claude   bot   2 minutes ago','Claude 机器人，2 分钟前','gh-author')+
    pair('🔴 Retries can go out back to back against a server that is already rate limiting. Retry-After can be an HTTP date, which turns wait into NaN, or be missing, which turns it into 0. Either way sleep(wait) returns at once.',
      '🔴 '+f.zh(1).split('指出，')[1])+
    f.label(2,'','Fix: parse both forms of the header, and fall back to exponential backoff when it has no usable value.')+
    pair(f.en(3),'为什么标记这个问题？','gh-why')+
    box('why-block',pair('Number("Wed, 18 Nov 2026 07:28:00 GMT") is NaN and Number(null) is 0. sleep hands the value to setTimeout, which treats both as no delay, so every attempt up to maxRetries goes out within milliseconds.',f.zh(3).split('？')[1])+
      f.label(4,'','Verification: src/api/sleep.ts:3 calls setTimeout(resolve, ms) with no guard, and no caller of fetchWithRetry adds a delay of its own.'))+
    pair('Finding ID: f-3c91a7e2',f.zh(5).split('。')[0],'gh-muted')+
    box('reply-row',pair('Reply…','回复…')+pair('Resolve conversation','标为已解决')));
  return panel('repo',fileHeader(part(f,0),part(f,0,1))+diff+translation(f.zh(0))+
    box('comments-gutter',comment)+listing([['ctx','  }\n  throw new RetryError(url, opts.maxRetries);']],'retry-diff',false));
}

function approvals(f) {
  const yaml=listing([
    ['yaml',`# .claude/approvals.yml
version: 1
rules:
  - purpose: "Most code: two people, or one when Claude's review passes."
    paths: ["**", "!docs/**"]
    verdict: { claude: comments, seats: 2 }
    override:
      - if: "claude/code_review = pass"
        verdict: { claude: approves, seats: 1 }
`],
    ['focus',`  - purpose: "Docs: Claude approves when its review passes."
    paths: ["docs/**"]
    verdict: { claude: comments, seats: 2 }
    override:
      - if: "claude/code_review = pass"
        verdict: { claude: approves, seats: 0 }`],
    ['yaml',`
  - purpose: "Billing: two people who aren't authors, one from payments."
    paths: ["services/billing/**"]
    nested: inherit
    verdict:
      claude: comments
      seats:
        - { count: 2, from: [humans, "!pr/authors"] }
        - { count: 1, from: [acme/payments, "!pr/authors"] }`]
  ],'approval-file');
  return panel('repo',fileHeader('web-app / .claude / approvals.yml','main')+yaml+
    box('policy-notes',[0,1,2,3].map(i=>f.label(i)).join('')));
}

// This PR appears in two articles. The underlying screenshot is the same,
// but the two sets of translations divide its comments differently.
function pullRequest(f) {
  const long=f.block.rows.length===14;
  const zh=(n,short)=>long?f.zh(n):short;
  const name='Retry rate-limited requests in the API client #481';
  const header=pair(name,'在 API 客户端重试被限流的请求 #481','pr-title')+
    box('pr-branch',pair('Open','待合并','pr-open')+pair('mira-k wants to merge 2 commits into main from retry-on-429',
      zh(1,'mira-k 希望把 retry-on-429 分支上的 2 个提交合进 main。')));
  const tracking=pair('claude bot added the [[claude-pr-steward-watching]] label 9 minutes ago',
    zh(2,f.zh(1)),'pr-event');
  const bot=(time,cn,body)=>box('pr-comment',
    pair('claude   bot   commented '+time,cn,'pr-time')+box('pr-note',body+
      pair('Claude PR steward · Settings',zh(10,'Claude PR 管家 · 设置'),'gh-muted')));
  const first=bot('6 minutes ago','Claude 机器人，6 分钟前',
    pair('Claude Code Review’s 🔴 finding checks out: Retry-After can be a date or be missing, and both end in no delay. I’m fixing the parsing in src/api/retry.ts and the test that still expects no delay.',
      long?f.zh(3)+f.zh(4)+f.zh(5):f.zh(2)));
  const commit=pair('Parse both forms of Retry-After and fall back to backoff　✓ 3f9c2ab',zh(6,f.zh(3)),'pr-event');
  const second=bot('1 minute ago','Claude 机器人，1 分钟前',
    pair('Pushed 3f9c2ab41, which reads Retry-After as seconds or as a date, falls back to exponential backoff when it’s missing, and updates retry.test.ts to expect the delays. To undo it, revert 3f9c2ab41, or remove the claude-pr-steward-watching label to stop me entirely.',
      long?f.zh(7)+f.zh(8)+f.zh(9):f.zh(4)));
  const checks=box('pr-checks',pair('All checks have passed\n1 neutral, 3 successful checks',zh(11,f.zh(5).split('。')[0]+'。'),'check-success')+
    pair('•  Claude Code Review　Code review found no issues',zh(12,'代码评审未发现问题。'))+
    ['build','lint','test'].map((s,i)=>pair('✓  ci / '+s+'　Successful in '+['1m','38s','3m'][i],
      long?f.zh(13).split('。')[i]+'。':['构建成功，用时 1 分钟。','静态检查成功，用时 38 秒。','测试成功，用时 3 分钟。'][i])).join(''));
  // Use the source title on both variants to tie the bilingual rendering to
  // its status line, including the short "Open · mira-k" caption.
  const open=f.en(0).includes('Open');
  if(!open) throw new Error('PR 状态已变化');
  return panel('repo pr-thread',header+box('pr-comments',tracking+first+commit+second+checks));
}

function commandGuide(f) {
  const effects=['Finds bugs before anyone else looks.','Opens, reviews and watches your PR.','Keeps your open PR moving.'];
  return panel('paper',pair('Which command, when?','什么时候该用哪条命令？','paper-heading')+
    box('guide-rail',effects.map((action,i)=>box('guide-stop',
      pair(part(f,i),['推送前','准备开 PR 时','PR 已经打开'][i])+fixed(part(f,i,1),'guide-command')+
      pair(action,f.zh(i).split('，').slice(1).join('，')))).join(''))+
    f.label(3,'guide-keep','Runs in your session. Keep it open.')+
    box('guide-team',box('guide-auto',pair(part(f,4),'自动处理全团队的 PR')+fixed(part(f,4,1),'guide-command')+
      pair('Agents your team turns on.','由团队启用的智能体。'))+['Code Review','PR Steward','Claude Approvals'].map((s,i)=>
      box('team-tool',fixed(s)+pair(i?'beta':'generally available',i?'测试版':'正式开放'))).join('')));
}
function coverage(f) {
  return panel('paper coverage',box('covers-grid',pair('What each one covers',f.block.caption)+
    f.en(0).split(' · ').map((s,i)=>pair(s,['发现问题','解决问题','做决定'][i],'phase-title')).join('')+
    [1,2,3].map(i=>box('command-entry',pair(part(f,i),f.zh(i).split('，')[0])+fixed(part(f,i,1),'guide-command'))+
      pair(['finds','finds and works through','works through'][i-1],f.zh(i).split('，')[1],'phase-'+i)).join('')+
    f.label(4,'phase-owner')));
}

function shipRun(f) {
  const run=[
    ['> /ship\nAbout to commit 3 files to a new branch\n  src/invoice/total.ts\n  src/invoice/total.test.ts\n  docs/invoices.md\nEsc to stop',
      'NO PR YET\nBranch fix-invoice-rounding exists only on mira’s computer.'],
    ['> /ship\n● Committed to fix-invoice-rounding\n● Pushed and opened PR #41 as mira',
      'OPEN　mira wants to merge into main\n○ unit-tests running\n· mira opened this pull request'],
    ['● Reviewing with /code-review\nFinding: a zero-quantity line divides by zero in total.ts\n● Fixed the finding and pushed',
      'OPEN\n· mira pushed “Guard zero-quantity lines”\n○ unit-tests running'],
    ['● Watching PR #41\n× unit-tests failed: stale rounding snapshot\n● Updated the snapshot and pushed\n✓ unit-tests passed',
      'OPEN\n× unit-tests failed\n· mira pushed “Update rounding snapshot”\n✓ unit-tests passed'],
    ['● 2 new comments from jonas\n● Renamed roundUp to roundHalfEven, pushed and replied\nFor you: jonas asks whether totals belong in a shared money module. That’s a design question, so I haven’t changed anything.',
      'jonas　Can this be roundHalfEven? roundUp reads wrong.\nmira　Renamed and pushed.\njonas　Should totals move to a shared money module?\nBROUGHT TO MIRA'],
    ['> Tell jonas the money module can be a follow-up\n● Replied on PR #41\n✓ Checks pass and comments are answered.\n● Still watching. Still needed: 1 approval',
      '✓ unit-tests passed\n✓ 2 comments answered\nChecks pass and comments are answered. Still needed: 1 approval\nWAITING ON A PERSON']
  ];
  const messages=[
    ['> /ship\n即将把 3 个文件提交到新分支\n  src/invoice/total.ts\n  src/invoice/total.test.ts\n  docs/invoices.md\n按 Esc 可中止',
      '还没有 PR\nfix-invoice-rounding 分支只在 mira 的电脑上。'],
    ['> /ship\n● 已提交到 fix-invoice-rounding\n● 已推送，并以 mira 的身份打开 PR #41',
      '开放　mira 希望合入 main\n○ 单元测试运行中\n· mira 打开了这个 PR'],
    ['● 用 /code-review 评审\n发现问题，total.ts 中数量为零的项目会导致除零\n● 已修复并推送',
      '开放\n· mira 推送了“处理数量为零的项目”\n○ 单元测试运行中'],
    ['● 跟进 PR #41\n× 单元测试失败，舍入结果快照已过期\n● 更新快照并推送\n✓ 单元测试通过',
      '开放\n× 单元测试失败\n· mira 推送了“更新舍入快照”\n✓ 单元测试通过'],
    ['● jonas 提了两条意见\n● 已将 roundUp 改名为 roundHalfEven，推送并回复\n需要你决定。jonas 问总额计算该不该放到共用的金额模块里。这是个设计问题，我暂时没有改动。',
      'jonas　能改叫 roundHalfEven 吗？roundUp 看上去不对。\nmira　已改名并推送。\njonas　总额计算该不该放到共用的金额模块里？\n已转交 mira'],
    ['> 告诉 jonas，金额模块可以后续再做\n● 已在 PR #41 回复\n✓ 检查通过，评论均已回复。\n● 继续跟进，还需要 1 次批准',
      '✓ 单元测试通过\n✓ 2 条评论均已回复\n检查通过，评论均已回复。还需要 1 次批准\n等待人工审批']
  ];
  const leftHeader=fixed('~/harbor-web','ship-pane-top');
  const headings=['提交','开启 PR','评审并修复','修复失败的检查','回复一条评论，带回一个设计问题','等待人工审批'];
  const step=run.map(([terminal,pr],i)=>box('ship-step',pair(f.en(i),(i+1)+'/6 · '+headings[i],'paper-title')+
    box('ship-pair',box('ship-pane',leftHeader+pair(terminal,messages[i][0],'terminal-lines'))+
      box('ship-pane',pair(i?'harbor-web / pull requests':'harbor-web',i?'harbor-web / 拉取请求':'harbor-web','ship-pane-top')+
        (i?pair('Fix rounding on invoice totals #41','修正发票总额的舍入问题 #41','pr-subject'):'')+pair(pr,messages[i][1],'pr-lines'))))).join('');
  return panel('paper ship-run',step+f.label(6,'paper-summary','Keep the session open, computer awake, branch checked out. /ship stop ends the watch.')+
    cap(2,'A single run of /ship, with the terminal and the PR. The tool committed, opened, reviewed, fixed a failing check, and replied to a comment, before pausing to wait for a human to respond.',f.zh(7)));
}
function samples(f) {
  const entries=[
    ['CLAUDE.md','Claude Code, local /code-review, Code Review, PR Steward','Database queries are scoped to the caller’s tenant.'],
    ['REVIEW.md','Code Review and PR Steward, not local /code-review','Skip generated files and lockfiles.'],
    ['.claude/skills/verify/SKILL.md','Claude Code when verifying','Start the stack with `npm run dev:stack`.'],
    ['.claude/skills/steward/SKILL.md','/ship, /steward, PR Steward','Regenerate the lockfile with `npm install`. Don’t edit it by hand.']
  ];
  return panel('paper',entries.map(([file,reader,example],i)=>{
    const [,who,cn]=f.zh(i).split('。');
    return box('paper-entry',fieldName(f,i)+fields([
      ['File','文件',fixed(file,'paper-path')],
      ['Read by','读取方',pair(reader,who.split('，').slice(1).join('，'))],
      ['Example line','规则示例',pair(example,cn.slice(4,-1),'paper-example')]
    ]));
  }).join('')+f.label(4,'paper-summary')+
    cap(3,'Where do I put this? A repeated thing, the file to write it down in, who reads it, and an example rule.','反复遇到的事情，应该记在哪个文件里，谁会读取它，规则该怎么写。'));
}
function observed(f) {
  const ex=[
    ['docs/install.md','The first rule’s override. Code Review passed, so one seat plus Claude’s approval replaces two seats.','Approved with nothing to add','Keep the rule.'],
    ['src/billing/proration.ts','The same override. This PR gets the same title until you add the enforce-step path rule.','Asked for changes','Add a path rule that needs a non-author for src/billing/**.'],
    ['REVIEW.md','The second rule. Both rules match, the strictest wins, and this one has no override.','Had real questions','Keep the rule.']
  ];
  const body=ex.map(([file,rule,decision,act],i)=>{
    const row=f.zh(2*i+1).split('。').filter(Boolean);
    return box('paper-entry',fieldName(f,2*i)+pair('·  Changes '+file+'\n✓ Code Review: pass','改动 '+file+'，Code Review 通过。')+
      pair(i===2?'Needs two people':'(observe mode) Would be approved by Claude',i===2?'需要两人把关':'观察模式下，Claude 会批准','observed-result')+
      fields([['Decided by','决定规则',pair(rule,row.slice(0,-2).join('。')+'。')],
        ['Reviewers','评审者',pair(decision,row.at(-2))],['What to do','怎么做',pair(act,row.at(-1))]]));
  }).join('');
  const config=listing([
    ['yaml',`# .claude/approvals.yml
version: 1
mode: observe
rules:
  - purpose: "When Claude's review passes, one is enough and Claude approves."
    paths: ["**"]
    verdict: { claude: comments, seats: 2 }`],
    ['focus',`    override:
      - { if: "claude/code_review = pass", verdict: { claude: approves, seats: 1 } }
  - purpose: "A change to the review rules takes two people."
    paths: ["**/.claude/**", "**/REVIEW.md", "**/CLAUDE.md", "**/CODEOWNERS", ".github/**"]
    nested: inherit
    verdict: { claude: comments, seats: 2 }`]
  ],'approval-file');
  return panel('paper',body+f.label(6,'paper-summary','A PR that changes approvals.yml itself gets a pass/fail check even in observe mode.')+
    box('observe-config',f.label(7)+config)+cap(4,f.en(8)+'. Step through example PRs, guess the verdict, then see which rule decided it and what you’d change.',f.zh(8)));
}
export const shipping={
  'shipping/02':shipMap,'shipping/03':afterPR,'shipping/04':retry,'shipping/05':pullRequest,'shipping/06':approvals,
  'shipping/07':commandGuide,'shipping/09':shipRun,'shipping/10':coverage,'shipping/12':samples,'shipping/14':observed,
  'bigger-work/23':pullRequest
};
