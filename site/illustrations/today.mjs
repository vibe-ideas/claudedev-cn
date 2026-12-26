import { box, code, decoration, drawing, fixed, pair, panel, path, repeat, translation } from './html.mjs';
import { table } from './tables.mjs';
import { traffic } from './sessions.mjs';

function project(f) {
  const changes=[
    "Bugs that customers have: a company's sandbox that stays off, and every site failing behind a company proxy",
    'Repairs of our own changes, before the next public release',
    'Linux filter, in this order, the last also for Macs',
    'Small CLI changes',
    'Desktop and web, also need a Desktop reviewer',
    'Mobile, also need an owner',
    'Cloud and settings server, also need their owners'
  ];
  const rows=changes.map((s,i)=>{
    const [name,refs]=f.zh(4+i).split('对应 ');
    const numbers=refs.match(/\d{7}/g).map(n=>fixed(n,'change-ref')).join(' ');
    return [fixed(String(i+1)),pair(s,name.replace('内容 / 改动。','')),box('change-refs',numbers)];
  });
  const menu=box('today-top',traffic()+decoration('app-navigation','◫　‹ ›')+
    pair(f.en(0).split(' · ')[0],'Claude Code 沙箱项目','session-strong')+decoration('app-more','•••'));
  const messages=pair('↑ 5 new messages','↑ 5 条新消息','today-badge')+
    f.label(1,'',"... by itself. Deny kept it shut, also when two devices pressed at the same moment.")+
    f.label(2,'',`The next part needs one publish: revisi…llow" flag. It's on staging only, for the same empty test organization.`)+
    f.label(3,'session-strong',"The night's work is built and waits for stamps. Most others are off until January 4, but your stamp alone lands the first four rows. This replaces my earlier messages.")+
    table([['',pair('What','内容'),pair('Changes','改动')],...rows],'today-changes','沙箱改动');
  const input=(prompt,zh,model)=>box('today-reply',decoration('app-add','＋')+pair(prompt,zh)+decoration('app-audio','♩　▥'))+model;
  const conversation=box('today-column',menu+box('today-body',messages)+input('Ask Claude','询问 Claude',fixed('Opus 5.6','today-model')));
  const tabs=box('today-top',pair(f.en(11).split(' / ')[0],'任务 9+','today-tab')+pair('Context','上下文')+decoration('app-more','＋'));
  const work=pair('Shorten the cloud’s default site list','缩短云端默认网站列表','today-heading')+
    pair('Waiting on you','等你处理','today-wait')+
    f.label(12,'',"Boris asked for a shorter default site list in cloud sessions, like the Mac sandbox's, with a question for every other site. GitHub opens only for the session's own repositories, and for anthropics in staff's sessions. The plan has the trial and what stays open.",f.zh(12).split('。').slice(1).join('。'))+
    f.label(13,'',"The proxy's part is green and waits for a Cloud maintainer. Claude Code's question about a repository has landed, and its server part follows once the proxy's part is in. Both GitHub halves worked together on a test machine, and everything stays off.")+
    pair('8 steps done','已完成 8 步','today-done')+
    pair(f.en(14).split(' / ')[1],'把精简列表和 GitHub 加入预发布环境的试运行步骤。','today-step')+
    box('today-card',pair("The proxy's part waits for a CCR maintainer; the GitHub halves work together on a test machine",f.zh(14).split('。')[2]+'。')+
      pair('Reply in chat','在聊天中回复','today-button'))+
    pair("Move the server part onto the trunk once the proxy's part has landed",f.zh(15).split('。')[1]+'。','today-step todo');
  const outputs=box('today-outputs',pair(f.en(16).split(' / ')[0],'7 项产出')+
    pair("[ccr] ask a cloud session's owner about GitHub re…",'[ccr] 询问云端会话所有者有关 GitHub 的…')+
    pair('CR 7693271　Open','CR 7693271　开放'));
  const tasks=box('today-column',tabs+box('today-body',work)+outputs+
    input('Reply','回复',pair('Opus 5.6 Medium','Opus 5.6 中等','today-model')));
  return panel('today',box('today-window today-project',conversation+tasks));
}

function location(f) {
  const icon=d=>drawing(24,24,path(d,'stroke-width="1.8"'));
  const cloud=icon('M6 20a5 5 0 0 1 0-10 6 6 0 0 1 12 1 4.5 4.5 0 0 1 0 9Z');
  const computer=icon('M4 15V5q0-1 1-1h14q1 0 1 1v10M1 15h22v2q0 3-3 3H4q-3 0-3-3Z');
  const terminal=icon('M4 2h16q2 0 2 2v16q0 2-2 2H4q-2 0-2-2V4Q2 2 4 2M7 9l3 3-3 3m6 0h4');
  const [runs,place]=f.en(0).split(' · ');
  const [local,open]=f.en(1).split(' · ');
  const label=pair(place,'云端');
  return panel('cloud-menu',box('cloud-toggle',cloud+label+decoration('cloud-caret','⌄'))+
    box('cloud-options',pair(runs,'运行位置','cloud-title')+
      box('cloud-option',cloud+label+decoration('cloud-check','✓'))+
      box('cloud-option',computer+pair(local,'本地')+pair(open,'打开桌面应用','cloud-hint'))+
      box('cloud-option',terminal+f.label(2,'',undefined,'其他机器')+decoration('cloud-caret','›'))));
}

function verify(f) {
  const [name,flag]=f.en(1).split(' · ');
  const source=[
    '---',name,
    f.en(2)+': "Check a change to the Claude Code CLI by running the built CLI and trying to break it. Use before shipping any change to what the CLI does, but not for docs or tests alone."',
    flag,'---','',f.en(3),'',f.en(4),
    f.en(5)+' Run the CLI and try to break your changes: odd or huge input, Escape halfway, the same thing twice, `--resume`, `-p`, the flag off',
    f.en(6)+" If it didn't build or start, give the error."
  ].join('\n');
  return panel('today verify',box('today-window',
    box('today-top',traffic()+fixed('-zsh')+decoration('shell-tab','⌥⌘1'))+
    box('verify-shell',fixed(f.en(0),'verify-command')+code(source)+decoration('verify-prompt','cli $ ▌'))+
    box('verify-notes',repeat(7,i=>translation(f.zh(i))))));
}

export const today={
  'claude-code-today/01':project,
  'claude-code-today/02':location,
  'claude-code-today/03':verify
};
