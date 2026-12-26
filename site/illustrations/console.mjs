import { box, code, decoration, fixed, listing, pair, panel, repeat, translation } from './html.mjs';
import { traffic } from './sessions.mjs';

const term=(body,cls='')=>panel('coal tty '+cls,body);
const field=(en,zh)=>pair(en,zh,'tty-prompt');
const muted=(en,zh)=>pair(en,zh,'tty-dim');
const line=(en,zh)=>pair(en,zh,'tty-reply');
const action=(en,zh)=>pair(en,zh,'tty-command');
const footer=(shortcut='esc to interrupt',hint='按 Esc 中断',prompt='')=>
  box('tty-input',prompt?fixed(prompt):decoration('tty-cursor','▊'))+
  (shortcut?muted('manual mode on · '+shortcut+' · ← for agents','手动模式已开启 · '+hint+' · 按左方向键查看智能体'):
    pair('auto mode on (shift+tab to cycle)','自动模式已开启（按 Shift+Tab 切换）','tty-auto'));
const title=(en,zh)=>box('tty-header',traffic()+pair(en,zh));
const parts=(f,i)=>f.en(i).split(' · ');

function check(f) {
  const allowed=muted(parts(f,1)[2],'自动模式已放行');
  const bash=(command,result)=>box('tty-operation',box('tty-bash',fixed('Bash')+code(command))+result+allowed);
  const call=cfg=>`java -cp tla2tools.jar tlc2.TLC ${cfg?'-config Fixed.cfg ':''}Run | grep -E '^(Error|State|Model)'`;
  const write=box('tty-operation',action("Bash(cat > Run.tla <<'EOF'\n    ---- MODULE Run ----…)","写入 Run.tla（后续内容折叠）")+
    muted('(No output)','无输出')+allowed);
  const fail=bash(call(false),pair('Error: '+f.en(2),'错误，不变量 FinishedRunsCount 被违反。')+
    pair('Error: The behavior up to this point is:','错误，当前的行为轨迹如下')+
    pair('State 1: <Initial predicate>','状态 1，初始谓词')+muted('… +4 lines (ctrl+o to expand)','另有 4 行（按 Ctrl+O 展开）'));
  const reproduce=bash('node play.mjs --pause-at-finish',pair('scored 496,682, saved best 0','得到 496,682 分，保存的最好成绩为 0。'));
  const steps=[...f.en(4).split(' → '),...f.en(5).split(' → ')];
  const sequence=steps.map((name,i)=>box('tty-step',fixed(name,'tty-key')+
    pair(['start a run','cross the line, and a 3s celebration starts','the timer stops, with the score still unsaved','the run resets and the score is gone'][i],
    ['开始滑行','冲过终点线，进入 3 秒庆祝时间。','计时器停止，分数尚未保存。','本次滑行重置，分数丢失。'][i]))).join('');
  const verify=bash(call(true),pair(parts(f,7)[1],'模型检查完成，没有发现错误。'));
  return term(field(f.en(0).toLowerCase().replace(/\.$/,''),f.zh(0))+
    muted('Read 2 files (ctrl+o to expand)','读取 2 个文件（按 Ctrl+O 展开）')+write+fail+reproduce+
    line(f.en(3)+':',f.zh(3))+box('tty-sequence',sequence)+
    f.label(6,'',f.en(6)+": scored 496,682, saved best is 0.\nI'll make pause() go straight to the results once you've finished.")+
    verify+line('With that change, a finished run always counts.','改完后，滑到终点的成绩总会算数。')+
    muted('Baked for 7s · done 2:55 PM','用时 7 秒，下午 2:55 完成。')+footer(null));
}

function inbox(f) {
  const greeting=box('tty-welcome',decoration('tty-crab','<i></i><i></i>')+
    box('tty-version',fixed(parts(f,0)[0],'session-strong')+
      muted('New sessions: Opus 5.5 · medium effort · ~/code/shred-the-halls','新会话使用 Opus 5.5 · 中等投入 · ~/code/shred-the-halls')+
      muted('1 awaiting input · 3 working · 2 completed','1 个等待输入 · 3 个工作中 · 2 个已完成')));
  const heading=(n,zh)=>pair(parts(f,n)[0],zh,'session-strong');
  const item=(name,cn,desc,zh,t,cls='')=>box('tty-task '+cls,pair(name,cn)+muted(desc,zh)+muted(t+'m',t+' 分钟'));
  const sections=[
    heading(1,'等待评审')+item(parts(f,1)[1],'极光','Opened PR with before and after frames　#14','已开 PR #14，附改动前后的画面。',3,'tty-review'),
    heading(2,'需要输入')+item(parts(f,2)[1],'幽灵滑手','answer: Fastest run, or highest score? (Time · Score)','回复，选最快的一趟还是分数最高的一趟？（时间 · 分数）',9,'tty-waiting'),
    heading(3,'工作中')+item(parts(f,3)[1],'雪崩卡顿','Profiling snow particles on the GPU','在 GPU 上分析雪粒子的性能。',21)+
      item(parts(f,4)[0].toLowerCase(),'iOS 触控','Testing carve and grab in the simulator','在模拟器中测试刻滑和抓板。',12)+
      item(parts(f,4)[1],'对手速度','Racing a player who only holds the up arrow','和一个只按住上方向键的玩家比赛。',6),
    heading(5,'已完成')+item(parts(f,5)[1],'暂停菜单','2 bugs reproduced, failing tests added','复现了 2 个 bug，补上了能触发失败的测试。',7,'tty-done')
  ];
  return term(greeting+sections.map(s=>box('tty-section',s)).join('')+
    box('tty-input',muted(f.en(6).toLowerCase(),'描述新会话的任务'))+
    muted('enter to open · space to reply · ctrl+x to remove · ? for shortcuts',f.zh(6).split('。')[1]+'。'),'tty-inbox');
}

function race(f) {
  const names=['从头到尾只按住一个键','在雪崩紧跟身后时暂停','全程不碰控制键'];
  const launched=action('3 background agents launched (↓ to manage)','已启动 3 个后台智能体（按下方向键管理）')+
    box('tty-tree',[3,4,2].map(i=>pair(f.en(i),names[i-2],'session-strong')).join(''));
  const results=repeat(3,i=>{
    const t=[27,38,39][i];
    return action(`Agent "${f.en(i+2)}" finished · ${t}s`,`“${names[i]}”已完成，用时 ${t} 秒。`)+
      (i===0?muted('Ran 1 shell command','运行了 1 条 shell 命令。'):'');
  });
  const context=box('tty-weather',pair(parts(f,7)[0],'多云','tty-aqua')+pair(parts(f,7)[1],'上下文已用 27%')+
    muted(parts(f,7)[2])+muted('last turns','最近几轮')+decoration('tty-spark','▁▃▅▆▇█')+muted('▲ +3.1k last turn','上一轮增加 3.1k'));
  return term(field(f.en(0).toLowerCase().replace(/\.$/,''),f.zh(0))+box('tty-launched',launched)+
    line("Three fresh testers are riding now. I'll report what reproduces.",f.zh(1).split('。')[1]+'。'+f.zh(1).split('。')[2]+'。')+
    muted('Waiting for 3 background agents to finish','正在等待 3 个后台智能体完成。')+results+
    f.label(5,'tty-reply',f.en(5)+' All four riders outrun the avalanche by holding the up arrow, with no steering or boost. Is it meant to be that easy?')+
    box('tty-balance',muted(f.en(6),f.zh(6).split('。')[0]+'。')+context)+footer(null));
}

function radius(f) {
  const intro=title('Blast Radius: git reset --hard, 120 columns (band)','Blast Radius · 在 120 列宽的横栏中预览 git reset --hard')+
    field(f.en(0)+' with git reset --hard. Run exactly that command and nothing else.',f.zh(0))+
    box('tty-status',line(f.en(1),'准备丢弃未提交的更改并重置到 HEAD。')+muted('$ git reset --hard'))+
    muted('Hatching… (23s · ↓ 1.0k tokens)','正在处理，耗时 23 秒，1.0k 个 token。');
  const alert=box('tty-alert',fixed('⚠ Blast Radius · git reset --hard','tty-yellow')+
    box('tty-change',muted(parts(f,2)[0],'命令')+fixed('git reset --hard','session-strong'))+
    box('tty-change',muted(parts(f,2)[1],'将会')+pair('discard uncommitted changes in 2 files','丢弃 2 个文件中尚未提交的改动','tty-danger'))+
    pair('A  NOTES.md\n M src/math.js','新增 NOTES.md，修改 src/math.js。','tty-changed')+
    muted(f.en(3)+". Uncommitted changes can't be recovered.",f.zh(3))+
    box('tty-actions',pair(parts(f,4)[0],'1 继续')+pair(parts(f,4)[1],'2 取消')+muted('Claude is waiting on your answer','Claude 在等你答复。')));
  return term(intro+alert+footer(),'tty-mod tty-radius');
}

function replay(f) {
  const old='import { greet, greetAll } from "./greet.js";';
  const next=old.replace('greet,','welcome,');
  const invoke='console.log(greet("Ada"));';
  const multi='console.log(greetAll(["Grace", "Linus"]).join("\\n"));';
  const summary=muted(f.en(0),'增加 1 行，删除 1 行。');
  const first=listing([['del','- '+old],['ins','+ '+next],['ctx',''],['ctx','  '+invoke],['ctx','  '+multi]]);
  const second=listing([['ctx','  '+next],['ctx',''],['del','- '+invoke],['ins','+ '+invoke.replace('greet','welcome')],['ctx','  '+multi]]);
  const readme=listing([['ctx','  # Greeter'],['ctx',''],['del','- Call `greet(name)` to say hello to one person.'],['ins','+ Call `welcome(name)` to say hello to one person.']]);
  const theater=box('tty-replay',box('tty-frame',
    box('tty-change',fixed('▶ Replay Theater','tty-pink')+pair(parts(f,3)[1],'第 2 步，共 5 步','session-strong'))+
    box('tty-steps',repeat(5,i=>fixed(String(i+1),i===1?'tty-active':'')))+fixed('greet.js','tty-aqua')+
    pair('Edit  +1  -1','编辑，新增 1 行，删除 1 行。')+
    listing([['del','-   return names.map((n) => greet(n));'],['ins','+   return names.map((n) => welcome(n));']])+
    box('tty-actions',parts(f,4).map((name,i)=>pair(name,['上一步','下一步','关闭'][i],i===1?'tty-next':'')).join(''))));
  return term(title('Replay Theater — inline at 80 columns, step 2 of 5','Replay Theater · 在 80 列宽的终端中内嵌回放，第 2 步，共 5 步')+
    box('tty-edit',summary+first)+box('tty-edit',action('Update(main.js)','更新 main.js')+summary+second)+
    box('tty-edit',action(parts(f,1)[0],'更新 README.md')+summary+readme+translation(f.zh(1)))+
    line('Renamed greet to welcome in all three files (greet.js, main.js, README.md), keeping greetAll unchanged.',f.zh(2).split('。')[0]+'。')+
    muted('Worked for 15s · done 4:22 PM','用时 15 秒，下午 4:22 完成。')+theater+
    footer('? for shortcuts','按 ? 查看快捷键','run node main.js'),'tty-mod tty-diff');
}

function reminders(f) {
  const commands=[...parts(f,1),...parts(f,2),...parts(f,3),...parts(f,4)];
  const details=[
    ['Due today + overdue','今天到期及已过期的事项'],['Show list (by section)','分区显示清单'],['Full detail view','查看全部详情'],
    ['Next 7 days','未来 7 天'],['Urgent reminders','紧急提醒'],['All lists','全部清单'],['Saved templates','已保存的模板'],
    ['Inspect sections','查看分区'],['Search reminders','搜索提醒'],['Create reminder','新建提醒'],['Complete reminder','标为已完成'],
    ['Flagged reminders','已加旗标的提醒'],['Statistics','统计数据'],['Inspect smart lists','查看智能清单'],
    ['Inspect template','查看模板'],['Manage sections','管理分区']
  ];
  const directory=box('tty-commands',commands.map((name,i)=>box('tty-entry',fixed(name)+muted(...details[i]))).join(''));
  const info=box('tty-info',muted(f.en(5)+' use the signed RemCTL Capability Host.','受保护的命令使用经过签名的 RemCTL Capability Host。')+
    pair('First setup: remctl onboard','首次设置用 remctl onboard。')+
    pair('Diagnose or repair: remctl doctor --for-agent','诊断或修复用 remctl doctor --for-agent。')+
    pair('Reopen FDA guide: remctl permissions full-disk-access','用 remctl permissions full-disk-access 重新打开完全磁盘访问权限指南。')+
    pair('remctl --help for full command reference','用 remctl --help 查看全部命令。'));
  const task=(id,name,zh,time,when,cls='')=>box('tty-reminder '+cls,
    fixed('#'+id,'tty-number')+pair(name,zh)+muted(time,when));
  const list=box('tty-reminders',
    pair(f.en(6),'已逾期（2）','tty-due')+
    task(4726,'App Radar',null,'(overdue 5d)','逾期 5 天')+
    task(4978,'NPC + NPC XL: They Only Made 20 — Post on X','NPC + NPC XL，只做了 20 个，发到 X','(overdue 0d)','逾期 0 天')+
    pair(f.en(7),'今天到期（6）','tty-due')+
    task(4999,'Try selected context in a new conversation','在新对话里试试选中的上下文','(today) #qa #demo','今天 #qa #demo')+
    task(11,'Maestro Snap App – App Store','Maestro Snap App 的 App Store 事项','(today 14:00)','今天 14:00')+
    task(5004,'Refine the reminder inspector','改进提醒事项检查器','(today 14:30) #design #demo','今天 14:30 #design #demo')+
    task(4960,'Write Log','写日志','(today 17:00)','今天 17:00')+
    task(14,'Scongela cibo chicche','给 Chicche 解冻食物','(today 19:00) ↻ daily','今天 19:00，每日重复','daily')+
    task(9,'Toothbrush Chicche','Chicche 的牙刷','(today 22:00) ↻ daily','今天 22:00，每日重复','daily')+
    pair(parts(f,8)[1],'共 8 项','tty-due'));
  return term(box('remctl',title('viticci — RemCTL — zsh -il — 137×48')+
    box('remctl-body',fixed('viticci@M5-Ultra ~ % remctl')+fixed('REMCTL','remctl-logo')+
      f.label(0,'tty-dim',f.en(0).replace(' · ',' — '))+pair('Commands:','命令','tty-due')+
      directory+info+list+fixed('viticci@M5-Ultra ~ % ▊'))),'remctl-window');
}

export const consoles={
  'building-apps/09':check,
  'building-apps/14':inbox,
  'building-apps/17':race,
  'mods/04':radius,
  'mods/05':replay,
  'mods/06':reminders
};
