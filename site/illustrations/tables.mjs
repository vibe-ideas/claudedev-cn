import assert from 'node:assert/strict';
import { box, decoration, escape, fixed, pair, panel } from './html.mjs';

// Each header and data cell remains a native table cell, even on a narrow
// screen. A wide table scrolls within the figure instead of shrinking the type.
export function table(rows, cls='', name='') {
  const [header,...body]=rows;
  const line=(cells,head=false)=>{
    assert.equal(cells.length,header.length,name+' 表格列数有变');
    return '<tr>'+cells.map((cell,i)=>{
      const tag=head||!i?'th':'td';
      const scope=head?' scope="col"':!i?' scope="row"':'';
      return `<${tag}${scope}>${cell}</${tag}>`;
    }).join('')+'</tr>';
  };
  return `<div class="ink-table ${cls}" tabindex="0" role="region" aria-label="${escape(name||'表格')}"><table><thead>${line(header,true)}</thead><tbody>${body.map(r=>line(r)).join('')}</tbody></table></div>`;
}

function cells(en,zh) {
  assert.equal(en.length,zh.length,en.join(' | '));
  return en.map((s,i)=>s ? pair(s,zh[i]) : '');
}
const clean = s=>s.replace(/。$/,'');
const columns = (f, sep='、', enSep=' · ') => cells(f.en(0).split(enSep),clean(f.zh(0)).split(sep));
function parts(f,i,pattern) {
  const match=f.zh(i).match(pattern);
  assert(match,f.block.file+' 第 '+(i+1)+' 组译文无法对齐单元格');
  return match.slice(1);
}
function grid(f,rows,theme='ruled',title='') {
  return panel('ink-grid '+theme,title+table(rows,'cols-'+rows[0].length,f.block.caption));
}

function safeguards(f) {
  const details=['Tests, evals, type systems, visual diffs, performance budgets',
    'Preview environments, feature flags, staged rollouts, a kill switch',
    'Telemetry you trust, a short feedback loop to real users',
    'What "good" means, agreed before anything is built (the part teams usually skip)'];
  return grid(f,[columns(f,'与'),...details.map((body,i)=>
    cells([f.en(i+1),body],parts(f,i+1,/^(.+?)。(.+)$/)))]);
}

function multipliers(f) {
  const lines=[
    ['The same thing, faster. The agent does the work you would have done.','Your tools','From typing to reviewing','“What can I delegate?”'],
    ['Things differently. Several streams in parallel, no waiting on handoffs.','Your process','From reviewing to coordinating','“What am I waiting on?”'],
    ['Different things. The next ten features instead of the next three; a quarter’s roadmap in weeks.','Your verification','From coordinating to checking','“What would we build if building cost a tenth?”'],
    ['Different questions. Twenty experiments instead of one argument; the product you weren’t sure about; the next product.','Your decisions','From checking to judgment and taste','“What would we try if trying were nearly free?”']
  ];
  return grid(f,[columns(f),...lines.map((line,i)=>cells([f.en(i+1).split(' · ')[0],...line],
    parts(f,i+1,/^(\d+ 倍)。(.+。)要变的是(.+)，瓶颈(.+?)。(“.+”)$/u)))],'ruled levels');
}

function constraints(f) {
  const lines=[
    ['"Legal has to review it." "The migration takes 40 hours to run." "Enterprise customers need two weeks’ notice."','This is your actual plan. Start these today, in parallel, before anything is built.'],
    ['"We always do a design review first." "QA needs a week." "That’s a sprint’s worth of work." "The agent said it would take a week."','Question each one. Many were sized for human-speed work and quietly disappear.'],
    ['"We wouldn’t know if it worked." "Nobody could review that much in a day."','Invest here. This is the real ceiling on how fast you can go.']
  ];
  return grid(f,[columns(f),...lines.map((line,i)=>
    cells([f.en(i+1),...line],parts(f,i+1,/^(.+?)。(“.+”)(.+)$/u)))]);
}

function risk(f) {
  const r=[0,1,2,3].map(i=>parts(f,i,/^(.+?)、(.+?)。(.+)$/));
  return grid(f,[
    ['',pair('Easy to verify',r[0][1]),pair('Hard to verify',r[1][1])],
    cells(['Low risk','Batch it. Papercuts, copy edits, accessibility issues, minor performance improvements. Build with agents, gate with automated checks, ship behind flags. No meetings.','Ship small to a subset of users, watch, keep or roll back.'],[r[0][0],r[0][2],r[1][2]]),
    cells(['High risk','Build with agents, then review the evidence (tests, shadow runs, metrics) yourself.','Real product work: pricing, core UX, anything people trust you with. Spend your human time here.'],[r[2][0],r[2][2],r[3][2]])
  ],'ruled levels');
}

function bottlenecks(f) {
  const lines=[
    ['People can only take in so much. Ten times the features isn’t worth ten times as much, and is often worth less.','Ship in coherent releases, not a constant stream. Use agents to polish and prune, not just produce.','把相关改动'],
    ['If your org decides quarterly, building faster just means more finished work waiting for approval.','Move decisions closer to the work. Agree cut-off criteria in advance and let experiments decide.','让决策靠近'],
    ['Engineering at 10x with support, docs, sales and legal at 1x just moves the bottleneck down the line.','Bring those functions along. Agents can draft docs, support macros and enablement with the feature.','带着这些部门'],
    ['Twenty parallel streams on the same surface will step on each other.','Be explicit about ownership and interfaces. Run integration checks constantly, not at the end.','明确各自'],
    ['Knowing what not to build doesn’t get easier. It gets more valuable.','Spend the time you save on the decisions only people can make.','把省下来的']
  ];
  return grid(f,[columns(f),...lines.map(([issue,action,start],i)=>{
    const [name,details]=parts(f,i+1,/^(.+?)。(.+)$/);
    const split=details.indexOf(start);
    assert(split>0,start);
    return cells([f.en(i+1),issue,action],[name,details.slice(0,split),details.slice(split)]);
  })]);
}
function levels(f) {
  const lines=[
    ['You write well-defined tasks, test locally and review diffs.','You trust the agent’s diffs for well-defined, simple tasks.'],
    ['CI on every agent branch, a preview environment per change, small PRs, several parallel environments, and review based on evidence (test output, screenshots, data).','You can comfortably build three to five things at once and almost nothing gets reverted later.'],
    ['Automated evaluation and guardrails (evals, visual regression, performance budgets, contract tests), feature flags and staged rollouts, and written success criteria for product quality.','Most changes merge without anyone reviewing line by line, and your revert rate doesn’t climb.'],
    ['An experimentation process (flags, cohorts, trusted metrics, thresholds and kill dates set in advance), weekly rather than quarterly decisions, and features killed as a matter of routine.','Experiments hit their preset thresholds and nobody argues about the results.']
  ];
  return grid(f,[columns(f),...lines.map((line,i)=>{
    const n=2*i+1;
    return cells([f.en(n).split(' · ')[0],...line],[...parts(f,n,/^(\d+ 倍)的前提。(.+)$/),f.zh(n+1)]);
  })],'ruled levels');
}
function commands(f) {
  const rows=['/code-review','/ship','/steward','Claude Ship'].map((cmd,i)=>{
    const [request,where]=parts(f,i+1,i===3?/^通过 Claude Ship (.+?)。(.+)$/:/^(.+?)。运行 [^，]+，(.+)$/);
    return [pair(f.en(i+1),request),fixed(cmd,i<3?'token':''),pair(i===3?'Anthropic’s cloud by default, set up by your team':'Your session',where)];
  });
  return grid(f,[columns(f),...rows],'manual',pair('Which command, when?','什么时候用哪条命令？','grid-title'));
}
function places(f) {
  const paths=['CLAUDE.md','REVIEW.md','.claude/skills/verify/SKILL.md','.claude/skills/steward/SKILL.md'];
  const consumers=['Claude Code, local /code-review, Code Review and PR Steward','Code Review and PR Steward, not local /code-review','Claude Code when it verifies a change','/ship, /steward and PR Steward'];
  const rows=paths.map((file,i)=>{
    const [rule,who]=parts(f,i+1,/^(.+?)，?写进 [^。]+。(.+)$/);
    return [pair(f.en(i+1),rule),fixed(file,'token'),pair(consumers[i],who)];
  });
  return grid(f,[columns(f),...rows],'manual paths',pair('Where do I put this?','这条规则应该写在哪里？','grid-title'));
}
function verdicts(f) {
  const actions=['Keep the rule','Add a path rule that needs a person, or fix REVIEW.md if review should have caught it',
    'Consider narrowing the rule once you’ve seen enough examples','Keep the rule'];
  return grid(f,[columns(f),...actions.map((a,i)=>cells([...f.en(i+1).split(' · '),a],parts(f,i+1,/^([^，]+)，(.+?)。(.+)$/)))],
    'manual verdicts',pair('What to do with an observed verdict','观察到评审结果后，该怎么做？','grid-title'));
}
function approvals(f) {
  const lines=[
    ['Docs, copy, internal-only features, additive changes behind a flag','None required once automated review and security checks are green'],
    ['Ordinary product changes, and changes to sensitive areas such as caching, the auto-updater, or system prompts','One person'],
    ['The highest-risk code, plus a small set of paths that always need two people','Two people']
  ];
  return grid(f,[columns(f,' / ',' / '),...lines.map((line,i)=>cells([f.en(i+1),...line],clean(f.zh(i+1)).split('。')))],'sand levels');
}
function weather(f) {
  const icons=['☀︎','☁︎','☂︎','ϟ','ϟ'];
  return grid(f,[cells(['Used','Forecast'],['已用比例','天气预报']),...icons.map((icon,i)=>{
    const [pct,state]=cells(f.en(i).split(' · '),clean(f.zh(i)).split('，'));
    return [pct,box('weather-icon',decoration('glyph',icon)+state)];
  })],'sand weather');
}
function scores(f) {
  return grid(f,[cells(f.en(0).split(' · '),['Claude 的玩法','竞速获胜数','逃过雪崩','自由式最高分']),
    ...[1,2,3].map(i=>{
      const [play,win,escapeCount,score]=parts(f,i,/^(.+?)。竞速 (\d)\/4，逃脱 (\d)\/4，自由式 ([\d,]+) 分。$/);
      return [pair(f.en(i),play),...[win,escapeCount].map(n=>pair(n+' of 4',n+'/4')),fixed(score)];
    })],'coal ice');
}
function remote(f) {
  return grid(f,[cells(f.en(0).split(' · '),['要做的事','终端操作','桌面端操作']),
    [pair(f.en(1),'把任务交给云端'),pair('Push, then','先推送，再运行')+fixed('claude --cloud "render the trailer"','token'),
      pair('Continue in cloud in the session’s ··· menu','打开会话的「…」菜单，选择「在云端继续」。')],
    [pair(f.en(2),'通过手机启动本地任务'),fixed('claude remote-control --spawn worktree','token'),
      pair('Turn on Let your phone and claude.ai start sessions here','开启「允许手机和 claude.ai 在这里启动会话」。')+
      f.label(3,'grid-note','It’s in Settings, then Code. On Team and Enterprise, the organization needs Projects and an Owner must turn on Remote Control first.','在「设置 → Code」中开启。'+f.zh(3))],
    [pair(f.en(4),'保持上盖打开，让本地任务持续运行'),pair('Prefix the command with caffeinate -i on macOS','macOS 下，在命令前加 caffeinate -i。'),
      pair('Nothing to turn on: Keep computer awake while Claude works is on by default','无需额外操作，默认开启「Claude 工作时保持电脑唤醒」。')]
  ],'coal ice remote');
}
function modelChoice(f) {
  const models=['Opus 5.6','Opus 5.6','Opus 5.6 at medium','Opus 5.6, or Sonnet 5.6','Fable 5.2','Run both'];
  const why=[
    'This is its clearest lead over Opus 5.5, and it held up against Fable 5.2',
    'It found new approaches without being asked, like the chess engine’s neural network',
    'Cap the testing in your CLAUDE.md if you’re waiting for it',
    'Try low effort, since you’re doing the checking',
    'Still the one we’d choose to lead other agents',
    'Compare the time and cost on your own tasks before switching'
  ];
  const rows=models.map((model,i)=>{
    const [what,first,reason]=parts(f,i+1,/^([^。]+)，(?:先试 |先用 |选 )?([^，。]+)。(.+)$/);
    return [pair(f.en(i+1),what),pair(model,first),pair(why[i],reason)];
  });
  return grid(f,[columns(f),...rows],'sand models');
}
export const grids={
  'opus-5-6/05':modelChoice, 'building-apps/05':scores, 'building-apps/12':remote,
  'ambition/05':safeguards,'ambition/07':multipliers,'ambition/08':constraints,
  'ambition/11':risk,'ambition/14':bottlenecks,'ambition/16':levels,
  'shipping/08':commands,'shipping/11':places,'shipping/13':verdicts,
  'mods/03':weather,'code-review/04':approvals
};
