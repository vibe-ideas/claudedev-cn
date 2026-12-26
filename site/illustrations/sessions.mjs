import { box, code, decoration, fixed, listing, pair, panel, translation } from './html.mjs';
import { table } from './tables.mjs';

const part=(f,i,n=0)=>f.en(i).split(' · ')[n];
export const traffic=()=>decoration('traffic','<i></i><i></i><i></i>');
export const message=body=>box('session-prompt',body);
export const modal=body=>box('session-modal',body);
export const actions=body=>box('session-actions',body);
export const mockButtons=(labels,translations)=>labels.split(' / ').map((s,i)=>pair(s,translations[i],'demo-btn')).join('');
export function chrome(title, extra='') {
  return box('session-bar',traffic()+decoration('app-navigation','◫　‹　›')+title+
    decoration('app-more','•••')+extra+decoration('app-panes','☷　◫'));
}
export const compose=(tip='Type / for commands')=>box('session-input',decoration('app-add','＋')+
  pair(tip,'输入 / 查看命令')+decoration('app-audio','♩　▥'));
export function status(items) {
  return box('session-status',items.map(s=>pair(s,({Local:'本地',Cloud:'云端','Sonnet 5.5 Medium':'Sonnet 5.5 中等','Fable 5.2 High':'Fable 5.2 高'})[s])).join('')+decoration('model-toggle'));
}
const badge=()=>pair('Illustrative','示意','illustrative');
function session(f,cn,prompt,body,cls='',side='') {
  const [tip,...info]=f.en(f.block.rows.length-1).split(' · ');
  const bar=chrome(pair(part(f,0),cn,'app-heading'),side?'':badge());
  const content=box('session-content',message(prompt)+body)+box('session-tail',compose(tip)+status(info));
  return panel('session '+cls,box('session-window',bar+content)+side);
}

const row=(f,i,cls='')=>f.label(i,'session-line '+cls);
function fileList(files,changes) {
  return box('file-changes',files.map((name,i)=>box('file-change',fixed(name)+
    (changes?fixed(changes,'delta'):decoration('diff-bar file-'+i)))).join(''));
}
function options(f,i) {
  return box('other-answer',pair(part(f,i),'其他')+pair(part(f,i,1),'在这里输入自己的答案','answer-field'))+
    actions(mockButtons(part(f,i,2),['跳过','提交']));
}
function launch(f) {
  return session(f,'启动应用',fixed(part(f,0,2),'session-command'),
    row(f,1,'session-muted')+row(f,2)+row(f,3)+fileList(['SKILL.md'],f.en(4).split(' ')[1]),'compact');
}
function crash(f) {
  return session(f,'崩溃报告',f.label(1),row(f,2,'session-muted')+row(f,3)+row(f,4,'session-strong')+
    [5,6,7].map(n=>row(f,n,'session-bullet')).join('')+pair(part(f,8)+'  +46 −5','改动 3 个文件，新增 46 行，删除 5 行。','session-muted')+
    fileList(part(f,8,1).split(' / ')));
}
function csv(f) {
  const results=table([['',pair('Before','之前'),pair('After','之后')],
    [pair(part(f,4),'20,000 条读数'),fixed('3.2 s'),fixed('40 ms')]],'session-table',f.block.caption);
  return session(f,'加速 CSV 导出',f.label(1),row(f,2,'session-muted')+row(f,3)+results+row(f,5)+fileList(['export.js'],'+19 −14'));
}
function questionnaire(f) {
  return session(f,'客户 CSV 导出',f.label(1),
    pair(part(f,2),'读取了 4 个文件','session-line session-muted')+pair(part(f,2,1),'我已经看过代码了，第一个问题的答案对设计影响最大。','session-line')+
    modal(f.label(3,'session-question')+[4,5].map(i=>box('session-choice',pair(part(f,i),f.zh(i).split('。')[0])+
      pair(part(f,i,1),f.zh(i).split('。').slice(1).join('。'),'session-muted'))).join('')+options(f,6)));
}
function investigate(f) {
  return session(f,'复核 server.js',f.label(1),f.en(2).split(' · ').map((s,i)=>pair(s,
    ['列出 server.js 的全部问题','逐条尝试推翻发现'][i],'session-line session-muted')).join('')+
    row(f,3)+row(f,4,'session-strong')+row(f,5,'session-bullet')+row(f,6,'session-bullet')+row(f,7,'session-strong'));
}
function blocked(f) {
  return session(f,'重命名 minutesUntil',f.label(1),row(f,2,'session-muted')+row(f,3)+
    f.label(4,'session-muted',f.en(4).replace(' · ','\n'))+row(f,5)+row(f,6)+fileList(['tides.js'],'+2 −2')+
    box('session-notice',f.label(7,'',f.en(7).replace(' · ','\n'))+f.label(8)+f.label(9)));
}
function proposedRule(f) {
  return session(f,'日期处理函数规则',f.label(1),pair(part(f,2),'读取了 3 个文件。','session-muted')+
    pair(part(f,2,1),f.zh(2).split('。').slice(1).join('。'),'session-line')+row(f,3,'session-quote')+row(f,4));
}
function cleanup(f) {
  return session(f,'清理旧文件',f.label(1),row(f,2,'session-muted')+
    box('blocked-command',fixed(part(f,3))+fixed('$ '+part(f,3,1),'session-shell')+translation(f.zh(3))+f.label(4,'session-muted'))+
    row(f,5,'session-muted')+row(f,6)+row(f,7));
}
function move(f) {
  return session(f,'修复不稳定的身份验证测试',f.label(1),row(f,2,'session-muted')+
    modal(f.label(3,'session-strong')+f.label(4)+f.label(5)+f.label(6)+actions(mockButtons(f.en(7),['取消','在云端继续']))),'move');
}
function schedule(f) {
  const choices=part(f,4,1).split(' / ').map((s,i)=>pair(s,['定时执行','每周','周一','上午 9 点'][i],'select-illustration')).join('');
  const item=(caption,value)=>box('setting-line',caption+value);
  return panel('session schedule',modal(
    pair(part(f,0),'新建定时任务','session-strong')+pair(part(f,0,1),'名称','setting-name')+pair(part(f,0,2),'修复不稳定的测试','answer-field')+
    f.label(1,'setting-name')+f.label(2,'answer-field setting-instructions')+f.label(3,'schedule-model')+
    item(pair(part(f,4),'触发方式'),box('schedule-options',choices))+f.label(5,'setting-warning')+
    item(pair(part(f,6),'仓库'),fixed(part(f,6,1),'select-illustration'))+
    item(pair(part(f,7),'云端环境'),pair(part(f,7,1),'默认','select-illustration'))+
    pair(part(f,7,2),'在这里设置网络访问、变量和初始化脚本。','session-muted')+
    pair(part(f,8),'高级设置','advanced-settings')+actions(badge()+mockButtons(part(f,8,1),['取消','创建']))));
}
function ship(f) {
  const [no,yes]=f.en(2).split(' / ');
  return session(f,'交付导出性能优化',fixed(part(f,0,2),'session-command'),
    modal(f.label(1,'session-question')+pair(no,'拒绝','session-choice')+
      box('session-choice',pair(yes,'允许')+f.label(3,'session-muted')+f.label(4,'session-muted'))+options(f,5)));
}

// Transcribed from the diff pane. Don't turn adjacent removed and added
// lines into a single runnable snippet. Keep both revisions selectable.
function changes(f) {
  const diff=listing([
    ['ctx','import { formatTime } from "./time.js";\n\nexport function exportCsv(readings) {'],
    ['del',String.raw`  let csv = "time,station,height\n";
  const seen = [];
  for (const r of readings) {
    const key = r.station + formatTime(r.at);
    if (seen.includes(key)) continue;
    seen.push(key);
    csv = csv + toRow(r) + "\n";
  }
  return csv;`],
    ['ins',String.raw`  const rows = ["time,station,height"];
  const seen = new Set();
  for (const r of readings) {
    const time = formatTime(r.at);
    // ${f.en(8)}
    const key = r.station + time;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push(toRow(r, time));
  }
  return rows.join("\n") + "\n";`],
    ['ctx','}\n'],
    ['del','function toRow(r) {\n  return [formatTime(r.at), r.station, r.height].join(",");'],
    ['ins','function toRow(r, time) {\n  return [time, r.station, r.height].join(",");'],
    ['ctx','}']
  ],'diff-listing',false);
  const pane=box('diff-pane',box('session-bar',pair(part(f,7),'改动','app-heading')+decoration('app-panes','＋　↗'))+
    fileList([part(f,7,1)],part(f,7,2))+diff+translation(f.zh(7)+f.zh(8))+f.label(9,'session-muted')+badge());
  return session(f,'加速 CSV 导出',f.label(1),[2,3,4,5,6].map(i=>row(f,i)).join(''),'two-panes',pane);
}

export const sessions={
  'bigger-work/04':launch,'bigger-work/06':crash,'bigger-work/08':csv,
  'bigger-work/10':questionnaire,'bigger-work/12':investigate,'bigger-work/14':blocked,
  'bigger-work/16':proposedRule,'bigger-work/18':cleanup,'bigger-work/20':move,
  'bigger-work/22':schedule,'bigger-work/24':ship,'bigger-work/26':changes
};
