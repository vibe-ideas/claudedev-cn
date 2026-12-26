import { artwork, box, decoration, fixed, pair, panel, repeat } from './html.mjs';
import { compose, message, status } from './sessions.mjs';

const muted=(en,zh)=>pair(en,zh,'session-muted');
const tabs=(items,translations,cls='')=>items.split(' · ').map((s,i)=>pair(s,translations[i],cls)).join('');
const options=['Camera options','Carving feel','iOS touch','Rival pace','Ghost rider','Aurora'];
const cn=['镜头选项','刻滑手感','iOS 触控','对手速度','幽灵滑手','极光'];
const entry=(id,active)=>pair(options[id],cn[id],id===active?'snow-active':'');
function nav(ids,active,pinned=false) {
  const shortcuts=tabs('New · Search · Projects　Beta · Your library · Plugins · More',
    ['新建','搜索','项目　测试版','你的文库','插件','更多']);
  const pin=pinned?muted('Pinned','已固定')+fixed('Shred The Halls',active===null?'snow-active':''):'';
  return box('snow-nav',box('snow-shortcuts',shortcuts)+pin+muted('shred-the-halls')+
    box('snow-recent',ids.map(i=>entry(i,active)).join(''))+fixed('Sam · Max','snow-profile'));
}
const bar=content=>box('snow-bar',content+decoration('snow-tools','•••　 ＋　 ◫'));
const tail=(items=['shred-the-halls','Local','Fable 5.2 High'])=>box('session-tail',compose()+status(items));
const pane=(title,body,footer='')=>box('snow-pane',bar(title)+box('snow-body',body)+footer);
const desktop=(body,cls='')=>panel('session snow '+cls,body);

// Use the game still for scenery. The entire HUD is selectable: the score bar
// replaces the top strip and the opaque speed dial and trick replace those in
// the photo. Keep these labels together in document order for copying.
function preview(f,night) {
  const [score,presents,place,time,speed]=f.en(night?5:6).split(' · ');
  const scenery=night?artwork(f.block,722,128,476,653):artwork(f.block,578,135,620,646);
  const numbers=box('snow-score',box('snow-points',fixed(score,'race-number')+pair(presents,'17 件礼物'))+
    box('snow-place',pair(place.toUpperCase(),'第 2 名','race-number')+fixed(time))+decoration('race-pause','Ⅱ'));
  const hud=box('snow-scene',scenery+(!night?pair('CLAWDCOPTER','Clawdcopter 旋转','snow-trick'):'')+
    box('snow-speed',fixed(speed.split(' ')[0],'race-number')+pair('mph','英里/时')));
  return box('snow-preview'+(night?' snow-night':''),bar(fixed('Shred The Halls'))+
    box('snow-url',decoration('snow-refresh','‹　›　⟳')+fixed('localhost:5173'))+numbers+hud);
}

function start(f) {
  const prompt=f.label(0,'',`${f.en(0)} where I can ride as Clawd. Start on a sunny summit and finish in a village under the northern lights. Carving should feel fast and big jumps should feel huge. It has to work on my phone. Play it yourself, then cut me a trailer.

Keep in mind that I need this to have an incredibly high bar for detail and quality. I want the sound effects and the music to be amazing.`);
  const build=message(prompt)+pair(f.en(1),'先从山地和刻滑手感开始。')+
    muted('Created 3 files  +182','创建 3 个文件，新增 182 行。')+
    pair(f.en(2)+' Next: four riders, three modes, and rivals to race.','雪地的手感对了。接下来是四个角色、三种模式和可以比赛的对手。')+
    muted('Created 4 files, ran 2 commands  +232','创建 4 个文件，运行 2 条命令，新增 232 行。')+
    pair(f.en(3).replace(/\.$/,", so I’m starting the trailer."),'整整三公里都顺利滑完了，开始做预告片。')+
    muted('Rendering the 17-shot trailer　View live output','正在渲染 17 个镜头，可查看实时输出。')+
    f.label(4,'',f.en(4)+' When the boost ring turns gold, hold Shift in the air for the Clawdcopter.');
  const files=box('snow-files',box('snow-file-title',pair(f.en(5).split(' · ')[0],'创建 7 个文件')+muted('Undo','撤销'))+
    ['course.js','land.js','gfx.js'].map((file,i)=>box('file-change',fixed(file)+fixed(['+36','+62','+84'][i],'delta'))).join('')+
    muted('Show 4 more','还有 4 个文件')+pair('View changes  +414','查看改动，新增 414 行。'));
  return desktop(pane(pair('Christmas snowboarding game','圣诞单板滑雪游戏'),build,
    box('snow-running',muted('1 background command running','后台还有 1 条命令在运行。'))+
    tail(['shred-the-halls','Local','main','Fable 5.2 High']))+
    box('snow-live',preview(f,false)+files),'snow-start');
}

function threads(f) {
  const jobs=['Fix avalanche stutter on phones','Brighten the aurora','Add a ghost rider','Try to break the pause menu'];
  const names=['修复手机雪崩卡顿','调亮极光','增加幽灵滑手','尝试让暂停菜单出错'];
  const first=pair('did a few runs. the avalanche stutters on phones, the aurora could be brighter, and i want to race my own ghost. also try to break the pause menu',
    f.zh(0).split('“')[1].replace('”',''));
  const tasks=muted(f.en(0).split(' · ')[1],'今天下午 2:57')+message(first)+
    pair(f.en(1)+' I’ll let you know when something’s ready or when I need you.',f.zh(1).split('任务分别')[0])+
    box('snow-jobs',repeat(4,i=>muted(jobs[i],names[i])))+
    message(pair('village fireworks drop frames too','村里的烟花也会掉帧。'))+
    muted(jobs[0],names[0])+pair('Both use the particle system. I passed it to the thread that’s already profiling.',f.zh(2).split('“')[2].replace('”',''));
  const rows=(i,en,zh,time='',cls='')=>box('snow-job '+cls,box('snow-file-title',pair(jobs[i],names[i])+
    (time?muted(time+'m',time+' 分钟'):''))+muted(en,zh));
  const details=muted('Search threads','搜索线程')+muted(f.en(3),'待评审 · 1')+
    rows(1,'Before and after frames attached','附有改动前后的画面。','4','done')+fixed('#14','snow-pr')+
    muted(f.en(4),'等你回复 · 1')+
    rows(2,'Fastest run, or highest score? I’d pick fastest','选最快的一趟，还是分数最高的一趟？我会选最快的。','','wait')+
    muted(f.en(5),'进行中 · 2')+rows(3,'Pause mid-backflip, then switch tabs','在后空翻途中暂停，再切换标签页。','6')+
    rows(0,'Riding on autopilot with CPU throttling','限制 CPU 性能并自动滑行。','2');
  const bottom=box('session-tail',box('session-input',decoration('app-add','＋')+
    pair('Ask Claude a question or start a task…','向 Claude 提问或开始任务…'))+status(['Fable 5.2']));
  return desktop(nav([0,1,2,3],null,true)+pane(fixed('Shred The Halls'),tasks,bottom)+
    pane(tabs(f.en(6).split(' · ').slice(1).join(' · '),['线程','上下文']),details),'snow-threads');
}

function jumps(f) {
  return panel('snow-jumps',repeat(3,i=>{
    const [point,info]=f.zh(i).split('。');
    const desc='Start '+(i===0?'Holly':'Clawd')+' at '+['1,070','1,925','2,530'][i]+' m';
    return box('snow-shot',artwork(f.block,[34,418,803][i],32,363,272)+
      box('snow-caption',pair(f.en(i),point,'session-strong')+pair(desc,info)));
  }));
}

function cameras(f) {
  const views=repeat(3,i=>{
    const [title,desc]=f.zh(i+1).split('。');
    return box('snow-shot',artwork(f.block,[302,585,868][i],156,270,202)+
      box('snow-caption',pair(f.en(i+1),title,'session-strong')+
        muted(['Fast, and you can still pick a line.','Easy to spot presents. Tiny Clawd.','Feels fastest. Mostly hat.'][i],desc+'。')));
  });
  const controls=f.en(4).split(' · ').map((label,i)=>i===3?pair(label,'复制为提示词','snow-copy'):
    box('snow-slider',box('snow-file-title',pair(label,['距离','高度','基础视场角'][i])+
      fixed(['3.4 m','1.6 m','56°'][i]))+decoration('snow-range'))).join('');
  const content=bar(entry(0)+muted('Show session','显示会话')+muted('Share','分享'))+
    box('snow-studio',pair('Which camera feels right?','选哪种镜头手感才对？','snow-heading')+
      f.label(0,'session-muted')+box('snow-views',views)+box('snow-sliders',controls));
  return desktop(nav([0,1,2,3],0,true)+box('snow-cameras',content),'snow-editor');
}

function transfer(f) {
  const menu=f.en(1)+' · '+f.en(2);
  const keys=['›','P','U','R','›','F','','Auto ›','›','A','Backspace'];
  const names=['打开方式','固定','标为未读','重命名','移到分区','从这里分叉','分享','权限模式','更多','归档','删除'];
  const primary=menu.split(' · ').map((s,i)=>box('snow-menu-item'+(i===8?' snow-active':''),
    pair(s,names[i])+(keys[i]?fixed(keys[i],'menu-key'):''))).join('');
  const secondary=['Copy session ID','Send feedback','Transcript view','Output style','Continue in cloud','Keep awake for this session']
    .map((s,i)=>pair(s,['复制会话 ID','发送反馈','对话记录视图','输出风格','在云端继续','为本次会话保持唤醒'][i],
      i===4?'snow-active':'')).join('');
  const menus=box('snow-menus',box('snow-menu',primary)+box('snow-menu',secondary));
  const body=menus+message(pair(f.en(3),'这手感对了。还剩什么？'))+
    muted('Ran 3 commands, captured page','已运行 3 条命令，并捕获页面。')+
    pair('The new edge grip is committed and pushed, and the reasoning is in NOTES.md.','新版板刃抓地力已提交并推送，原因写在 NOTES.md 里。')+
    pair('What’s left is re-rendering the trailer with the new physics: 17 shots, 1,400 frames. That doesn’t need your machine.',
      f.zh(4).split('。').slice(1).join('。').replace('”',''));
  const ids=f.en(0).split(' · ').map(s=>options.indexOf(s));
  return desktop(nav(ids,1)+pane(entry(1),body,tail(['shred-the-halls','main','Fable 5.2 High']))+
    preview(f,true),'snow-transfer');
}

function settings(f) {
  const menu=tabs('Search · Account · Appearance · Your Claude · Capabilities · Notifications · Privacy · Wellbeing · Connectors · Plugins',
    ['搜索','账户','外观','你的 Claude','功能','通知','隐私','身心健康','连接器','插件'])+
    pair('Code','编程','snow-active')+pair('Desktop app','桌面应用');
  const descriptions=[
    'While Claude is open, sessions you start from your phone or claude.ai run on this computer. They can read and edit files and run commands in the folders below, following your approval settings. This computer’s name and each folder’s name, path, Git branch, and repository URL are sent to Anthropic so your devices can list them.',
    'Your phone and claude.ai get a “No folder” choice for this computer. A session started that way begins in a new empty folder. It can run commands, use files elsewhere on this computer, and move to another folder, following your approval settings.',
    'With this on, sessions running in the cloud can read and edit files and run commands on this computer, including outside the folders below. In auto mode, they don’t ask each time. With this off, Remote Control doesn’t share the folders below with them.',
    'Claude lists the folders you use Claude Code in most, and updates the list as that changes. Pin a folder to always list it; remove one to never list it.',
    'Stop your computer from sleeping while a Code session runs. Closing the lid still puts it to sleep.',
    '',
    'Stops this computer from sleeping on its own. It can’t be reached while asleep.'
  ];
  const toggles=repeat(7,i=>{
    const parts=f.en(i).split(' · ');
    const [name,...rest]=f.zh(i).replace('休眠。Claude','Claude').split('。');
    const heading=pair(parts[i===4?1:0],name.replace(/（(?:仅本地，)?[开关]）$/,''))+
      (i===4?muted('Local only','仅本地'):'');
    const on=i===0||i>=4;
    const control=i===3?pair(parts[1],'添加文件夹','snow-folder'):
      pair(on?'On':'Off',on?'开':'关','snow-switch'+(on?' snow-on':''));
    const description=i===3?muted(descriptions[i],rest.slice(0,2).join('。')+'。')+pair(parts[2],'显示文件夹','session-command'):
      descriptions[i]?muted(descriptions[i],rest.join('。')):'';
    return (i===4?pair(parts[0],'休眠','snow-sleep'):'')+
      box('snow-pref'+([1,2,5].includes(i)?' snow-child':''),box('snow-field',heading+description)+control);
  });
  const title=box('snow-file-title',muted('New session','新会话')+muted('What’s new','新功能'));
  return desktop(title+box('snow-dialog',bar(pair('Settings','设置'))+
    box('snow-pref-grid',box('snow-nav',menu)+box('snow-toggle-list',toggles))),'snow-settings');
}

function split(f) {
  const start=muted('Started in shred-the-halls · Save as environment','在 shred-the-halls 中启动 · 另存为环境');
  const aurora=start+message(pair(f.en(0).split(' · ')[1]+' Brighten it, but keep the stars.','从山顶看极光太暗了。把它调亮，但要保留星星。'))+
    muted('Compared the sky from the summit','对比山顶天空')+
    pair('The aurora is twice as bright from the summit, and you can still see the stars through it.','现在从山顶看，极光亮度翻了一倍，仍能透过它看到星星。')+
    message(pair('Which of my sessions need me, and are the ghost rider and rival pace changes about to conflict?',f.zh(1).split('”')[0].slice(1)))+
    muted('Ran a command, loaded tools, listed 4 sessions','运行了一条命令，加载工具，列出 4 个会话。')+
    f.label(2,'',f.en(2)+' It’s asking where steering should start on a phone: where your thumb lands, or a fixed pad on the left.')+
    f.label(3,'','And yes, Ghost rider and Rival pace will conflict. They both change line 22 of src/sim.js, where the game works out a rider’s speed. Ghost rider is finished, so merge it first and I’ll tell Rival pace to rebase.');
  const choice=(key,en,zh,line,tip)=>box('snow-choice',fixed(key)+box('snow-option',pair(en,zh)+muted(line,tip))+decoration('snow-next','→'));
  const ask=f.en(5).split(' · ');
  const touch=start+message(pair('Steering drifts when I ride with my thumb on iPhone. Find out why and fix it.',f.zh(4).split('“')[1].split('”')[0]))+
    muted('Read main.js (18–25)','读取 main.js 第 18–25 行')+
    pair('The drift comes from measuring your thumb against a fixed spot on the screen.','漂移是因为用屏幕上固定的一点来衡量拇指位置。')+
    pair(ask[0],'需要你决定','snow-ask')+box('snow-picker',pair(ask[1],'转向从哪里开始？')+
      choice('A','Where your thumb lands　Recommended','拇指落点（推荐）','No drift, and it works in either hand.','不会漂移，两只手都适用。')+
      choice('B','A fixed pad on the left','左侧固定控制区','Always in the same place, but it covers some snow.','位置不变，但会挡住一部分雪地。')+
      muted('Something else','其他方案'));
  return desktop(nav([5,1,2,4,3],2)+pane(entry(5),aurora,tail())+pane(entry(2),touch,tail()),'snow-split');
}

export const snow={
  'building-apps/02':start,
  'building-apps/03':threads,
  'building-apps/04':jumps,
  'building-apps/07':cameras,
  'building-apps/11':transfer,
  'building-apps/13':settings,
  'building-apps/15':split
};
