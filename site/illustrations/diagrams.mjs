import { box, decoration, arrow, drawing, fixed, pair, panel, path, repeat } from './html.mjs';

const parts=(f,i)=>f.en(i).split(' · ');
const heading=(en,zh)=>pair(en,zh,'diagram-heading');
const subject=(en,zh)=>pair(en,zh,'diagram-subject');
const micro=(en,zh)=>pair(en,zh,'diagram-micro');
const sub=(en,zh)=>pair(en,zh,'diagram-subtitle');
const figures=(s,list,cls='')=>s.split(' / ').map((name,i)=>pair(name,list[i],cls)).join('');

function checkout(f) {
  const bar=name=>box('failure-bar',decoration('window-dot','<i></i><i></i><i></i>')+fixed(name));
  const unit=micro(parts(f,0)[0],'单元测试失败')+box('crash-window',bar('checkout.test.ts')+
    box('failure-body',fixed('FAIL checkout.test.ts')+pair('Error: Timeout after 30s','错误，30 秒后超时。','failure-timeout')))+f.label(1);
  const trace=box('trace',micro(parts(f,3)[0],'执行轨迹')+parts(f,3)[1].split(' → ').map((s,i)=>
    pair(['✓ ','✓ ','× ','○ '][i]+s,['✓ 注册','✓ 加入购物车','× 结账','○ 查看确认页'][i])).join(''));
  const shop=box('failure-shot',micro(parts(f,4)[0],'截图')+
    box('store-preview',bar('shop.example/checkout')+
      box('cart-steps',figures(parts(f,4)[1],['购物车','支付','完成']))+
      box('cart-steps',pair('1 item','1 件商品')+fixed('$24.00'))+
      pair('Payment form failed to load','支付表单加载失败','cant-pay')+pair('Place order','提交订单','order-disabled')));
  const full=micro(parts(f,2)[0],'端到端测试失败')+box('crash-window',bar(parts(f,2)[1])+
    box('failure-body',box('trace-shot',trace+shop)+box('failed-step',micro(f.en(5),'失败步骤')+
    pair('Checkout: "Place order" stayed disabled because the payment form never loaded.',f.zh(5)))))+f.label(6);
  return panel('compare-tests',box('failure-column',unit)+box('failure-column',full));
}
function prompt(f) {
  const [work,check]=f.en(1).split(' → ');
  const [alone,retry]=f.en(2).split(' / ');
  const [ok,report]=f.en(3).split(' → ');
  return panel('peach prompt-cycle',
    box('initial-request',subject(parts(f,0)[0],'你的提示词')+
      box('pen-block',figures(parts(f,0)[1],['一个明确的目标','如何验证已经完成'],'request-line')))+
    arrow()+box('repeat-work',pair(alone,'无须一直盯着')+
      drawing(330,93,path('M34 87C73 7 238 3 293 81M262 72L294 83 285 56','stroke-width="5"'))+
      box('inner-cycle',pair(work,'Claude 执行','pen-block')+pair(check,'运行检查','pen-block'))+
      drawing(330,102,path('M269 3Q232 80 161 81T73 8M68 32L73 5 96 20','stroke-width="5"'))+
      subject(retry,'尚未达标就继续')+pair('pass/fail, or a number to beat','检查通过或失败，或给出要超越的数值。','goal-type'))+
    box('pass-to',pair(ok,'通过')+arrow())+box('pen-block report',decoration('pen-check','✓')+
      subject(report,'回来汇报')+pair('Ask it to show you the command and its output','要求展示命令及其输出。')));
}
function trim(f) {
  const [removed,kept]=parts(f,0)[1].split(' / ');
  const old=box('system-prompt',subject(parts(f,0)[0],'Claude Code 系统提示词')+
    box('strip-graphic',decoration('struck','<i></i>')+box('how-much',subject(removed,'删掉超过 80%')+
      pair('with no measurable drop in its coding evals','编程评测表现没有可测量的下降。'))+
      decoration('kept-lines')+subject(kept,'保留')));
  const cycle=box('reduce-cycle',subject(f.en(1),'拿自己的指令试试')+
    box('reduce-steps',['1 Remove some','2 See what it misses','3 Add back only those'].map((s,i)=>
      pair(s,['1 删掉一些','2 看看漏了什么','3 只加回相关指令'][i],'pen-block')).join(arrow('down'))+
      drawing(100,310,path('M0 285C113 254 109 16 7 24M24 7L4 23 23 37','stroke-width="6"')))+
    subject('Repeat with each new model','每换一个模型就重复一遍')+f.label(2,'','/doctor prompt-audit flags instructions written for older models'));
  return panel('peach two-ways',old+cycle);
}
function projects(f) {
  const person=()=>box('track-you',drawing(100,90,'<circle cx="50" cy="26" r="20" fill="#fbf9f2" stroke-width="5"/>'+
    path('M14 80Q50 15 86 80','stroke-width="5"'))+subject('You','你'));
  const without=box('tracks',subject(parts(f,0)[0],'不用项目')+
    pair(parts(f,0)[1],'每个会话都由你跟进。')+box('track-branches',person()+
    drawing(160,320,path('M4 160L156 12M4 160L156 109M4 160L156 210M4 160L156 305','stroke-width="4"'))+
    box('track-sessions',repeat(4,()=>fixed('?','pen-window')))));
  const withProject=box('tracks',subject(parts(f,1)[0],'使用项目')+
    pair(parts(f,1)[1],'一场对话替你管理所有线程。')+
    box('track-branches project-branches',person()+arrow()+box('single-chat',decoration('pen-window lines')+
    pair('One long-running chat','一场长期对话'))+
    drawing(64,273,path('M0 136C45 136 10 12 62 12M0 136H62M0 136C45 136 10 261 62 261','stroke-width="4"'))+
    box('track-sessions',figures(f.en(2),['已完成','PR 已就绪','需要你处理'],'pen-window')))+
    pair('Threads run in parallel','多个线程并行运行。'));
  return panel('peach two-ways tracks-panel',without+withProject);
}
function hooks(f) {
  const chain=f.en(1).split(' → ');
  const link=()=>box('hook-next',fixed('next(e)')+arrow()+arrow('backward')+pair('result','结果'));
  const tool=(a,b,c,d)=>box('chain-node',subject(a,b)+pair(c,d));
  return panel('logic hook-chain',heading('Hooks form a chain','钩子串联成链')+
    sub('An event passes through your hook, then other plugins, then Claude Code','事件依次经过你的钩子、其他插件，最后传给 Claude Code。')+
    micro(parts(f,0)[0],'事件')+box('chain-flow',
      tool(parts(f,0)[1],null,'e = { command }')+arrow()+
      tool(chain[0],'你的钩子','($, e, next)')+link()+
      tool(chain[1],'其他插件','same shape','相同结构')+link()+
      tool(chain[2],null,'runs the tool','运行工具'))+
    box('hook-alternatives',f.label(2,'hook-deny',parts(f,2).join(': '))+
      box('hook-choices',f.label(3,'',parts(f,3).join(': '))+f.label(4,'',parts(f,4).join(': ')))));
}
function lifetime(f) {
  const body=[
    ['提交 PR 前','先验证改动','Claude runs the tests, build and linter; a second agent reviews the diff in a fresh context'],
    ['每个 PR','必须通过的 CI','Lint, types, tests across platforms, build and packaging. Red blocks the merge'],
    [null,'Claude 代码评审','Agents hunt for bugs in parallel, verifiers vote on each finding, survivors ranked by severity'],
    [null,'安全评审','A separate pass. Open findings from either review block the merge'],
    [null,'按风险审批','A classifier sets the tier: no person, one, or two. Some paths always need a person'],
    ['合并时','合并队列','Checks run again on the latest main with the change applied'],
    ['合并之后','先用功能开关做内部试用','Anthropic employees run it before it reaches everyone'],
    [null,'逐步发布','The latest channel first; the stable channel trails it'],
    [null,'监控、向前修复或回滚','The author and on-call watch; flags turn off quickly, broken builds get reverted']
  ].map(([stage,label,details],i)=>{
    const p=parts(f,i+1);
    return (stage?micro(p[0],stage):'')+box('life-row '+(i===4?'manual-choice':i===8?'recovery':'auto-check'),
      subject(p.at(-1),label)+pair(details,f.zh(i+1)));
  }).join('');
  return panel('logic',heading(f.en(0),'一项改动的历程')+sub("A typical Claude Code change, from the author’s machine to users",f.zh(0))+
    box('life-timeline',body)+box('life-legend',figures(parts(f,10)[1],['自动处理','按风险决定人工参与程度','恢复措施'],'life-symbol')));
}
function layers(f) {
  const names=[1,2].flatMap(i=>f.en(i).split(' → '));
  const holes=[[0,2],[1],[2],[0],[2],[0]];
  const rows=names.map((en,i)=>{
    const stops=holes[i];
    const floor=decoration('filter-plate',repeat(3,j=>`<i class="${stops.includes(j)?'caught':'hole'}"></i>`));
    return box('layer-row',floor+pair(en,['验证','必须通过的 CI','AI 评审','安全评审','人工审批','合并队列和功能开关'][i]));
  }).join('');
  return panel('logic layer-cake',heading(parts(f,0)[0],'六层检查，多重把关')+
    sub('Six layers of checks, with rollback under them',f.zh(0))+pair(parts(f,0)[1],'问题进入','problems-in')+
    rows+box('layer-row',decoration('safety-net')+pair(f.en(3),'快速回滚','rollback')));
}
function incidents(f) {
  const en=[1,2,3].flatMap(i=>f.en(i).split(' → '));
  const nodes=[
    ['事故或回退','a change that broke something','找到导致故障的改动。'],
    ['专家核实案例','experts confirm the bug','专家确认 bug。'],
    ['纳入评测集','each incident adds a case','每起事故增加一个案例。'],
    ['调整评审者','its prompts, tools or model','修改提示词、工具或模型。'],
    ['每日评测','scored against every case','逐个案例打分。'],
    ['分数提高了吗？','keep it; if not, drop it','提高就保留，否则放弃。']
  ].map(([name,detail,zh],i)=>box('incident-node',subject(en[i],name)+pair(detail,zh)));
  const line=(from)=>box('incident-line',nodes.slice(from,from+3).join(arrow()));
  return panel('logic incidents',heading(f.en(0),'用真实事故评测评审系统')+
    sub('Built from past incidents and reverts, run every day',f.zh(0))+
    line(0)+decoration('to-eval')+line(3)+box('return-loop',pair(en[6],'下一项改动')));
}
function converge(f) {
  const bars=[['65%','78%'],['8.9%','1.5%'],['2.08','1.32']].map(([a,b],i)=>{
    const bar=s=>box('review-bar',`<i aria-hidden="true" style="width:${parseFloat(s)*(i===2?20:.56)}%"></i>`+fixed(s));
    return box('review-stat',subject(f.en(i+1),f.zh(i+1).split('，')[0])+bar(a)+bar(b));
  }).join('');
  return panel('logic',heading(parts(f,0)[0],'让评审收敛')+
    sub('Internal pull requests, before and after the convergence changes','对比改进收敛机制前后的内部 PR。')+
    bars+box('review-key',figures(parts(f,0)[1],['改进前','改进后'])));
}
function context(f) {
  const repo=box('shared-repo',subject(parts(f,1)[0],'代码库')+decoration('settings-grid',repeat(35,()=>'<i></i>'))+
    pair(parts(f,1)[1],'托管设置','slice-name')+pair('the part you want to understand','你想弄懂的部分')+
    pair('Nobody keeps a complete mental model of it in their head','没人能把整个代码库装在脑子里。','repo-dim'));
  const question=box('shared-question',subject(f.en(2),'只问 Claude 那一块')+
    box('speech-bubble',micro('For example','例如')+pair('“How does Claude Code retrieve managed settings?”','“Claude Code 怎样获取托管设置？”')));
  const choices=box('learn-choices',box('learn-choice',subject(f.en(3),'Claude 写一份讲解')+
    pair('Takes minutes and reflects the code as it is today','只需几分钟，依据的是当前代码。'))+
    box('learn-choice',micro(parts(f,4)[0],'有人更进一步')+subject(parts(f,4)[1],'Claude 做个小型交互作品')+
    pair('Visualizes that part of the code and teaches it the way that person likes to learn','把这部分代码可视化，按你喜欢的学习方式讲解。')));
  return panel('logic context-map',micro('Sharing context across the team','在团队里共享背景知识')+
    f.label(0,'diagram-heading')+box('context-flow',repo+question+choices)+
    box('context-contrast',f.label(5,'',f.en(5)+': a one-line copy change teaches you almost nothing.')+
      f.label(6,'',f.en(6)+' teaches you a lot.')));
}

export const diagrams={
  'verification/02':checkout,'overprompting/02':prompt,'overprompting/03':trim,'overprompting/04':projects,
  'mods/02':hooks,'code-review/02':lifetime,'code-review/03':layers,'code-review/05':incidents,
  'code-review/06':converge,'code-review/07':context
};
