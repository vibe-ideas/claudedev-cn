import { arrow, box, code, decoration, dot, drawing, fixed, pair, panel, path, repeat, translation } from './html.mjs';

// The eleven boards in “Bigger work” share a problem → work → lesson
// structure. Keep their different figures and reading order inside that frame.
const card=(body,cls='')=>box('board-card '+cls,body);
const dark=body=>card(body,'board-dark');
const stack=body=>box('board-stack',body);
const split=body=>box('board-split',body);
const well=(body,cls='')=>box('board-well '+cls,body);
const tag=(en,zh)=>pair(en,zh,'board-tag');
const title=(en,zh)=>pair(en,zh,'board-sub');
const heading=(en,zh)=>pair(en,zh,'board-heading');
const part=(f,i,n=0)=>f.en(i).split(' · ')[n];
const flow=items=>box('board-flow',items.join(arrow()));
const list=(line,zh,cls='board-check')=>line.split(' / ').map((s,i)=>pair(s,zh[i],cls)).join('');
function strip(en,zh,...items) {
  return box('board-strip',title(en,zh)+items.map(([label,outcome,cn])=>
    pair(label+'\n[['+outcome+']]',cn)).join(''));
}

function board(f,kicker,cn,regions,lesson,cls='') {
  const [category,...rest]=f.en(0).split(' · ');
  const last=f.block.rows.length-1;
  return panel('ink-board '+cls,
    box('board-top',tag(category,kicker)+fixed('Addy Osmani'))+
    pair(rest.at(-1),cn,'board-title')+
    box('board-regions',regions.map(([head,body])=>box('board-column',head+body)).join(arrow()))+
    lesson+f.label(last,'board-footnote'));
}

function workflow(f) {
  const job=card([['目标','低价安卓手机上结账太慢。把耗时降到两秒以内。'],['限制','不要改动支付 API。'],['证据',f.zh(4)]]
    .map(([name,desc],i)=>tag(part(f,i+2),name)+pair(part(f,i+2,1),desc)).join('')+f.label(5,'board-how'));
  const tasks=[
    [f.en(7).split(' ✓')[0],'减小图片体积','✓'],
    [part(f,8).split(' ×')[0]+'\n'+part(f,8,1),'加快地址表单的响应速度。试了三次，回来问我。','× × ×'],
    [part(f,9).split(' ×')[0],'减少首屏加载的代码量','× ✓'],
    [part(f,9,1).split(' ×')[0],'去掉多余请求','× × ✓'],
    [f.en(10).split(' ✓')[0],'让一个全新的 Claude 来找问题','✓']
  ];
  const branches=drawing(50,300,
    path('M18 150C36 150 23 30 50 30M18 150C36 150 29 90 50 90M18 150H50M18 150C36 150 29 210 50 210M18 150C36 150 23 270 50 270','stroke="#c36c48"')+
    '<rect x="0" y="137" width="26" height="26" rx="6" fill="#d97755" stroke="none"/>','board-branches');
  const work=well(branches+tasks.map(([en,zh,result])=>card(pair(en,zh)+fixed(result,'task-outcome'),'board-task')).join(''),'board-tasks');
  const metrics=[part(f,12,1),...f.en(13).split(' · ')];
  const proof=card(tag(part(f,11,1),'操作录像')+
    box('record-bars',pair('Before','之前')+decoration('bar-before')+
      pair('After','之后')+decoration('bar-after')+pair(part(f,11,3),'目标 2 秒','record-target'))+
    tag(part(f,12),'基准测试')+
    metrics.map((s,i)=>{
      const [name,values]=s.split(/ (?=\d[^→]*→)/);
      return box('board-metric',pair(name,['最大内容绘制时间','图片','代码','请求数'][i])+fixed(values));
    }).join('')+
    box('board-verdict',f.en(14).split(' · ').map((en,i)=>pair(en,['✓ 做了哪些检查','◌ 哪些没查','△ 什么最难撤回'][i])).join(''))+
    f.label(15,'board-merge'));
  return board(f,'我的工作方式','我如何与 Claude Code 协作',[
    [f.label(1,'board-heading'),job],[f.label(6,'board-heading'),work],
    [heading(part(f,11),'我来核查证据'),proof]
  ],strip(...f.row(16),...[17,18,19].map(i=>[...f.en(i).split(' → '),f.zh(i)])),'board-three');
}

function tree(question=false) {
  const last=question?'#161614':'#fff';
  const nodes=[[10,60],[58,32],[58,88],[111,12],[111,42],[111,78],[111,108],[165,12],[165,32],[165,53],[165,78],[165,108]];
  return drawing(180,122,
    path('M10 60L58 32 111 12H165M58 32L111 42 165 32M111 42L165 53M58 88L111 108H165','stroke="#b8b4a8"')+
    path('M10 60L58 88 111 78H165','stroke="#171614" stroke-width="3"')+
    nodes.map(([x,y],i)=>dot(x,y,i===10?9:[0,2,5].includes(i)?6:4,i===10?last:[0,2,5].includes(i)?question?'#da7856':'#191918':question?'#ccc9be':'#e58056')).join('')+
    path('M162 75l6 6m-6 0 6-6','stroke-width="2" stroke="'+(question?'white':'#191918')+'"'));
}

function verification(f) {
  const run=dark(tag(part(f,1,1),'启动方法')+fixed(part(f,1,2),'board-mono')+
    f.en(2).split(' / ').map((s,i)=>{
      const [a,b]=s.split(' · ');
      return box('board-kv',pair(a,['启动','登录','检查'][i])+pair(b,['npm run dev','预置的测试账号','买一件商品'][i]));
    }).join(''));
  const featureNames=part(f,3,1).split(' / ');
  const map=card(tag(part(f,3),'功能地图')+['Finds the product','Adds up the total','Takes the payment','Shows the new order']
    .map((s,i)=>box('board-kv',pair(featureNames[i],['搜索','购物车','结账','订单'][i])+pair(s,['查找商品','计算总价','收款','显示新订单'][i]))).join(''));
  const phone=box('tiny-shop',part(f,5,3).split(' → ').map((s,i)=>
    box('checkout-screen',decoration('phone-drawing')+pair(s,['购物车','付款','已支付'][i]))).join(arrow()));
  const dots=decoration('test-seeds',repeat(40,()=>'<i></i>'))+pair(part(f,6,3),'空购物车，优惠券 1 美分');
  const graph=tree()+pair(part(f,7,3),'两个工作进程，一项任务');
  const lean=dark(fixed(part(f,9),'board-theorem'))+pair('✓ '+part(f,9,1),'✓ 对所有输入都成立');
  const tests=well([
    ['从这里开始','用户流程','顾客还能正常买东西吗？',phone],
    ['边界情况','属性测试','购物车总额不能低于零。',dots],
    ['时序问题','TLA+','不论事件顺序如何，都不能重复扣款。',graph],
    ['核心规则','Lean','退款额不得超过原扣款金额。',lean]
  ].map(([a,b,c,d],i)=>card(tag(part(f,5+i),a)+title(part(f,5+i,1),b)+pair(part(f,5+i,2),c)+box('board-diagram',d))).join(''),'board-quad');
  const lesson=strip(part(f,10),'检查失败时，Claude 会拿到什么？',
    ['User flow','A screenshot','用户流程给出截图。'],['Property test','The smallest failing case','属性测试给出最小失败用例。'],
    ['TLA+','The steps that broke it','TLA+ 给出触发问题的步骤。'],['Lean','What it can’t prove','Lean 指出无法证明的部分。']);
  return board(f,'测试与验证',f.zh(0).split('。')[1],[
    [heading(part(f,1),'Claude 一次学会怎么启动'),stack(run+map)],
    [f.label(4,'board-heading'),stack(tests+f.label(11,'board-retry'))]
  ],lesson,'board-test');
}
function crashes(f) {
  const raise=card([2,3,4].map(n=>{
    const [from,to]=f.en(n).split(' → ');
    const [old,next]=f.zh(n).slice(2,-2).split('”到“');
    return box('raise-request',pair(from,old)+pair('↳ '+to,'↳ '+next));
  }).join(''));
  const needs=dark(tag(part(f,5),'让它看到你看到的信息')+list(part(f,5,1),['崩溃报告','每个版本对应的提交','复现崩溃的步骤']));
  const reports=card(tag(part(f,6,1),'12 份崩溃报告')+decoration('issue-pages',repeat(12,()=>'<i></i>')));
  const causes=stack(part(f,7,1).split(' / ').map((s,i)=>card(title(s,'根因 '+(i+1))+
    flow(part(f,7,2).split(' → ').map((v,n)=>pair('✓ '+v,'✓ '+['已复现','已修好','已补测试'][n]))))).join('')+
    card(title(part(f,8,1),'一份仍无法解释')+f.label(9),'board-dashed'));
  const group=well(reports+box('cause-counts',fixed('11')+fixed('1'))+causes,'board-causes');
  return board(f,'把目标提得更高些',f.zh(0).split('。')[1],[
    [f.label(1,'board-heading'),stack(raise+needs)],
    [heading(part(f,6),'Claude 逐一处理整批报告'),group]
  ],strip(part(f,10),'下次就不用你出手',
    ['Claude tells you','What access it was missing','Claude 说清缺少哪些权限。'],
    ['You connect it once','And later jobs can use it','接入一次，后续任务都能用。'],
    ['Put it on a schedule','Claude does this every week','设好定时任务，每周执行。']));
}

function outcomes(f) {
  const skip=card(tag(part(f,1,1),'可以省略的步骤')+list(f.en(2),['先做这个，再把那个存到文件里','启动另一个智能体，回来汇报'],'board-crossed'),'board-dashed');
  const ask=card(tag(part(f,3),'目标')+pair(part(f,3,1),f.zh(3))+tag(part(f,4),'限制')+
    list(part(f,4,1),['输出与现在一致','所有测试仍通过'],'board-limit')+tag(part(f,5),'证据')+pair(part(f,5,1),f.zh(5)));
  const steps=part(f,6,1).split(' → ');
  const chart=box('speed-endpoints',title(steps[0],'3.2 秒')+title(steps[4],'约 40 毫秒'))+
    box('speed-plot',drawing(600,192,path('M0 2H126V46H264V89H402V172H594','stroke="#d97755" stroke-width="3"')+
      path('M0 144H594M594 2V172','stroke-dasharray="4 5"')+dot(594,172,6))+
      steps.slice(1,4).map((s,i)=>pair(s,'瓶颈 '+(i+1),'speed-step')).join('')+pair(f.en(7),'目标 100 毫秒','speed-target'));
  const checks=card(split(box('check-progress',tag(part(f,8),'边做边检查')+list(part(f,8,1),['耗时','输出','测试']))+
    box('other-model',fixed(part(f,9),'board-tag')+pair(part(f,9,1),'让另一个模型判断是否完成。'))));
  return board(f,'结果优先',f.zh(0).split('。')[1],[
    [heading(part(f,1),'说清楚怎样才算做完'),stack(skip+ask)],
    [heading(part(f,6),'Claude 自己找办法'),well(card(chart)+checks)]
  ],strip(part(f,10),'没有数字目标？',['A failing test','Make it pass','让失败的测试通过。'],
    ['A screenshot','Make it look like this','让界面与截图一致。'],['The old version','Do the same thing','让行为与旧版一致。'],
    [part(f,11),part(f,11,1),'发版时，步骤一定要写清楚。']));
}

function interview(f) {
  const gaps=card(tag(part(f,1,1),'你提出的需求')+f.label(2,'board-sub'))+
    card(tag(part(f,3),'你忘了交代的事')+list(part(f,3,1),['只管生成文件吗？','如何确定客户身份？','下载流程怎么走？'],'board-question'),'board-dashed');
  const ask=card(split(box('before-start',tag(part(f,4,1),'第一个问题')+f.label(5,'board-sub')+
    box('answer-options',list(f.en(6),['只管文件','也处理客户身份和下载'],'answer-option')))+
    box('board-diagram',tree(true)+f.label(7))));
  const sequence=[
    ['每次一个','让每个问题都有明确回答。'],['大事优先','先问会改变设计的问题。'],
    ['附上最佳猜测','这样你往往只需点头确认。'],['及时停下','剩下的问题已无关紧要。']
  ];
  const rules=box('board-four',sequence.map(([a,b],i)=>card(title(part(f,i+8),a)+pair(part(f,i+8,1),b))).join(''));
  return board(f,'开工之前',f.zh(0),[
    [heading(part(f,1),'大任务总有没说全的细节'),stack(gaps)],
    [heading(part(f,4),'Claude 先提问，再动手实现'),stack(well(ask+rules)+pair(part(f,11,2),'它会汇总你的决定。','board-retry'))]
  ],strip(part(f,12),'接下来让它去做',['In the cloud','Hand over the summary','把总结交给云端。'],
    ['If plans have to change','Safer option, then note why','如果必须改变计划，选择更稳妥的方案，记下原因。'],
    ['When you’re back','Read implementation-notes.md first','回来先读 implementation-notes.md。']));
}
function challenge(f) {
  const issues=card(tag(part(f,1,1),'server.js 共 10 行')+title(part(f,1,2),'10 个疑点')+
    box('suspicious-lines',[81,60,93,70,90,52,77,89,64,82].map((w,i)=>
      `<div>${fixed(String(i+1))}<i aria-hidden="true" style="width:${w}%"></i></div>`).join('')));
  const descriptions=[['查询不存在的港口','整个服务器崩溃。','成立'],['GET //','整个服务器崩溃。','成立'],
    ['PORT=abc','依然可以启动，不能算启动失败。','已修正'],['PORT=0','Node 随机选择网络端口，并非固定的 4017。','已修正']];
  const result=card(tag(part(f,2,1),'运行服务器，逐项验证')+descriptions.map((fields,i)=>
    box('challenge-row',f.en(i+3).split(' · ').map((s,j)=>pair(s,fields[j])).join(''))).join(''));
  const tally=card(tag(part(f,7),'复核结果')+box('challenge-tally',decoration('square-eight',repeat(8,()=>'<i></i>'))+
    list(part(f,7,1),['8 项成立','1 项基本正确','1 项部分有误'],'challenge-score')));
  return board(f,'听听第二种意见',f.zh(0).split('。')[1],[
    [heading(part(f,1),'第一个 Claude 列出疑点'),stack(issues+pair(part(f,1,3),'它只读了代码。'))],
    [heading(part(f,2),'第二个 Claude 尝试推翻判断'),well(result+tally)]
  ],strip(part(f,8),'什么时候值得？',['Critical code','Because two Claudes cost more','两个 Claude 成本更高，留给关键代码。'],
    ['Writing','Look for unsupported claims','写作时找出缺少依据的说法。'],['Timing bugs','Model in TLA+, then reproduce','时序问题先用 TLA+ 建模，再复现。']));
}

function stop(f) {
  const config=dark(fixed(part(f,1,1),'board-mono')+
    code('{\n  "hooks": { "Stop": [{\n    "hooks": [{\n      "type": "command",\n      "command": "'+f.en(2)+'"\n    }]\n  }] }\n}')+translation(f.zh(2)))+
    card(tag(part(f,3),'配置要点')+list(part(f,3,1),['先确保测试原本能通过。','整套太慢？只跑其中较快的部分。','把配置一起提交到仓库。']));
  const steps=f.en(5).split(' → ');
  const loop=card(tag(part(f,4,1),'如何运作')+flow(steps.map((s,i)=>pair(s,['Claude 工作','“完成了”','npm test','通过','本轮结束'][i],i===3?'board-pass':'board-step')))+f.label(6,'stop-back'));
  const conflict=card(split(box('conflict',tag(part(f,7),'别让提示词和钩子互相冲突')+pair('Your prompt','提示词','board-muted')+
    pair(part(f,7,1),'“暂时只能动那个文件”')+pair(part(f,8),'失败的测试','board-muted')+pair(part(f,8,1),'需要改动另一个文件。'))+
    box('ninth',decoration('stop-nine',repeat(8,()=>'<i>×</i>')+'<i>9</i>')+f.label(9))));
  return board(f,'测试决定何时结束','用 Stop 钩子触发测试',[
    [heading(part(f,1),'加一个钩子'),stack(config)],[heading(part(f,4),f.zh(4)),well(loop+conflict)]
  ],strip(part(f,10),'哪些环境会运行？',['Desktop app and terminal','Yes, once it’s in the repo','桌面应用和终端会运行仓库里的配置。'],
    ['A cloud session','Yes, with that one repo','只用这一个仓库的云端会话会运行。'],['Threads in a Project','No, so rely on your CI','Project 中的线程不会运行，要靠 CI。']));
}

function rules(f) {
  const iterations=card([
    [1,'This week','这周','“Use the new date helper.”','“用新的日期处理函数。”'],
    [2,part(f,2),'下周，在新会话里',part(f,2,1),'“你又用上旧的日期处理函数了。”'],
    [3,part(f,3),'还要再敲一遍吗？',part(f,3,1),'写成规则就不用了。']
  ].map(([num,en,zh,line,cn])=>box('correction',fixed(String(num))+box('said',pair(en,zh,'board-muted')+pair(line,cn)))).join(''));
  const rule=dark(box('suggested-rule',fixed(part(f,4,1),'board-mono')+pair(part(f,4,2),'保存前先给你看。'))+
    code('- '+f.en(5))+translation(f.zh(5)));
  const targets=[['简短的纠正','CLAUDE.md 中的一行','每个新会话都会读到。'],['一整套流程','一个技能','任务需要时才打开。'],['看不到的信息','一个连接器','连接日志、工单或设计文档。']];
  const remedy=box('board-thirds',targets.map(([a,b,c],i)=>card(tag(part(f,i+7),a)+title(part(f,i+7,1),b)+pair(part(f,i+7,2),c))).join(''));
  return board(f,'让纠正长期生效',f.zh(0).split('。')[1],[
    [heading(part(f,1),'同一件事说了两次'),iterations],
    [heading(part(f,4),'Claude 只需写下一次'),well(rule+card(f.label(6))+remedy)]
  ],strip(part(f,10),'清单要精简',[part(f,10,1),part(f,10,2),'争取少于 200 行，文件越长效果越差。'],
    [part(f,11),part(f,11,1),f.zh(11)],[part(f,12),part(f,12,1),f.zh(12)]));
}

function autoMode(f) {
  const config=JSON.stringify({autoMode:{soft_deny:['$defaults',part(f,2,1)],allow:['$defaults',part(f,3,1)]}},null,2);
  const controls=dark(code(config)+translation(f.zh(2)+f.zh(3)))+card(f.label(4));
  const decisions=[
    ['重启开发服务器','直接执行','无需询问。'],['改写潮汐数据归档','默认拦截','除非你明确要求改写。'],['将代码发给外部工具','拦截','即使你提出要求也会拦截。']
  ];
  const rows=box('auto-matrix',list(part(f,5,1),['操作','你的规则','结果'],'board-tag'))+
    decisions.map(([ask,response,why],i)=>{
      const [op,rule,result]=part(f,6+i).split(' → ');
      return card(pair(op,ask)+fixed(rule,'rule-token')+box('rule-effect',title(result,response)+pair(part(f,6+i,1),why)),'auto-matrix');
    }).join('');
  const contrast=split(card(tag(part(f,9),'什么才算明确要求？')+
    list(part(f,9,1),['✗ “清理一下数据目录。”','✓ “改写归档里的 2024 年文件。”'],'rule-ask'))+
    dark(tag(part(f,10),'绝不允许编辑的目录')+fixed(part(f,10,1),'board-mono')+pair(part(f,10,2),'在自动模式判断之前就会拦截。')));
  return board(f,'用日常语言写规则',f.zh(0),[
    [heading(part(f,1),'你写下规则'),stack(controls)],
    [heading(part(f,5),'自动模式检查 Claude 打算做的事'),well(rows+contrast)]
  ],strip(part(f,11),'写在哪里？',[part(f,11,1),part(f,11,2),f.zh(11)],[part(f,12),part(f,12,1),f.zh(12)],[part(f,13),part(f,13,1),f.zh(13)]));
}

function cloud(f) {
  const jobs=card(tag(part(f,1,1),'新任务')+title(part(f,1,2),'直接在云端启动')+pair(part(f,1,3),'在 Cloud 下选择环境。'))+
    card(tag(part(f,2),'已有会话')+title(part(f,2,1),'迁移到云端')+pair(part(f,2,2),'⋯ → 在云端继续'))+
    dark(tag(part(f,3),'在终端启动')+code(part(f,3,1))+translation(f.zh(3)));
  const track=box('board-time',list(part(f,4,1),['你的笔记本','合上电脑','用手机查看','回到电脑前'],'time-point'))+
    decoration('board-devices','<i></i><i></i><i></i><i></i>')+
    f.en(5).split(' / ').map((s,i)=>card(pair(s,['修复不稳定的测试','更新 API 文档','重构日志记录器'][i])+
      decoration('duration','<i></i>'),'board-run')).join('');
  return board(f,'长任务',f.zh(0),[
    [heading(part(f,1),'你交出任务'),stack(jobs)],
    [heading(part(f,4),'合上笔记本，Claude 也能继续工作'),well(track+split(card(f.label(6))+card(f.label(7))))]
  ],strip(part(f,8),'合上电脑前',[part(f,8,1),part(f,8,2),f.zh(8)],[part(f,9),part(f,9,1),f.zh(9)],[part(f,10),part(f,10,1),f.zh(10)]));
}
function weekly(f) {
  const options=card(tag(part(f,1,1),'打开 Scheduled，点击 New task')+
    f.en(2).split(' / ').map((s,i)=>{
      const [a,b]=s.split(' · ');
      return box('board-kv',pair(a,['位置','仓库','时间'][i])+pair(b,['云端','先选一个','每周一上午 9 点'][i]));
    }).join(''));
  const prompt=dark(tag(part(f,3),'简版提示词')+pair(part(f,3,1),f.zh(3).split('。')[1]+'。')+f.label(4));
  const cycle=card(tag(part(f,5,1),'一次执行')+
    flow(f.en(6).split(' → ').map((item,i)=>box('weekly-stage',
      title(item,['定位','修复','验证','草稿 PR'][i])+pair(['Go through recent CI','At the root cause','Before and after','You review it'][i],
        ['查看近期 CI','修复根因','对比前后结果','由你审查'][i]))))+
    box('weekly-streak',pair(f.en(7).split(' / ')[0],'之前 ✗ 失败')+decoration('streak',repeat(20,()=>'<i>✓</i>'))+pair('After ✓ 20 in a row','之后 ✓ 连续通过 20 次')));
  const weeks=box('board-four',[
    ['草稿 PR','你审查并合并。','已合并'],['草稿 PR','关掉也无妨。','未合并'],['没有 PR','告诉你检查过什么。','无需合并'],['质量差的 PR','先手动修改，再更新指令。','争取下周更好']
  ].map(([what,details,result],i)=>card(tag(part(f,8+i),'第 '+(i+1)+' 周')+title(part(f,8+i,1),what)+
    pair(part(f,8+i,2),details)+pair(part(f,8+i,3),result,'weekly-outcome'),'week-card')).join(''));
  return board(f,'每周自动执行','让重复性杂活自动运行',[
    [heading(part(f,1),'只需设置一次'),stack(options+prompt)],
    [heading(part(f,5),'Claude 每周一执行'),well(cycle+weeks)]
  ],strip(part(f,12),'启用之前',[part(f,12,1),part(f,12,2),f.zh(12)],[part(f,13),part(f,13,1),f.zh(13)],[part(f,14),part(f,14,1),f.zh(14)]));
}
function review(f) {
  const questions=dark(tag(part(f,1,1),'读代码之前')+[2,3,4].map(i=>f.label(i,'review-query')).join(''))+card(f.label(5));
  const risk=card(tag(part(f,6,1),'最难撤回的改动')+title(part(f,6,2),'这次没有')+
    pair(part(f,7),'只改了一个文件，尚未提交。')+pair(part(f,7,1)+' · '+part(f,7,2),'出错时风险最高的是去重逻辑。','board-how'));
  const checked=card(tag(part(f,8),'已检查')+title(part(f,8,1),'执行了哪些检查？')+
    list(part(f,8,2),['用一组数据对比，输出一致。','3 项测试全部通过。']));
  const unchecked=card(tag(part(f,9),'未检查')+title(part(f,9,1),'还有什么可能出问题？')+
    box('unchecked-list',list(f.en(10),['另一组数据','其他规模','异常观测站','异常值','内存占用','其他调用方'],'open-issue')));
  const decision=card(tag(part(f,11),'你应该知道的决定')+title(part(f,11,1),'同名合行')+
    flow([box('duplicate-rows',repeat(2,()=>pair('Same name, 9:00','同名，9:00'))),pair('One row','一行','board-merge')])+f.label(12));
  return board(f,'读代码之前',f.zh(0),[
    [heading(part(f,1),'先提问，再读代码'),stack(questions)],
    [heading(part(f,6),'Claude 告诉你重点看哪里'),well(risk+checked+unchecked+decision,'board-quad')]
  ],strip(part(f,13),'然后再读代码',[part(f,13,1),part(f,13,2),'身份验证、计费、删除数据和迁移要逐行检查。'],
    [part(f,14),part(f,14,1),f.zh(14)],[part(f,15),part(f,15,1),f.zh(15)]));
}

export const boards={
  'bigger-work/02':workflow, 'bigger-work/03':verification, 'bigger-work/05':crashes,
  'bigger-work/07':outcomes, 'bigger-work/09':interview, 'bigger-work/11':challenge,
  'bigger-work/13':stop, 'bigger-work/15':rules, 'bigger-work/17':autoMode,
  'bigger-work/19':cloud, 'bigger-work/21':weekly, 'bigger-work/25':review
};
