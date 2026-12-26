import { box, decoration, dot, drawing, fixed, pair, panel, path, repeat } from './html.mjs';

const bars = n => repeat(n, i=>`<i style="width:${[98,90,100,78,94,100,70,91,99,83,59][i%11]}%"></i>`);
const steps = (en,zh) => en.split(' · ').map((part,i)=>pair(part,zh[i])).join('');

function gauge(f) {
  const dial = drawing(300,166,
    path('M25 146 A125 125 0 0 1 275 146','stroke="#ae4e2d" stroke-width="13"')+
    path('M25 146 A125 125 0 0 1 61.6 57.6','stroke="#fffaf7" stroke-width="13"')+
    path('M50 146h10M150 46v10M221 75l-7 7M250 146h-10','stroke-width="2.5"')+
    path('M150 146L81 77','stroke-width="7"')+dot(150,146,14)+dot(150,146,5,'white'));
  return box('cover-dial',dial+steps(f.en(0),['低','中','高','很高','最高']))+
    f.label(1,'cover-caption')+f.label(2,'cover-small');
}
function timeline(f) {
  return box('cover-history',f.en(0).split(' → ').map((s,i)=>
    pair(s,['创建 PR','CI 失败','评审意见','合并冲突','合并'][i])).join(''));
}
function testSymbols() {
  return box('cover-exams',[
    [path('M9 30H80','stroke-width="3"')+dot(9,30,7)+dot(44,30,7)+dot(80,30,7),'E2E','端到端'],
    [path('M78 8V52','stroke-width="4"')+[[11,12],[19,40],[29,22],[43,41],[54,9],[61,23],[68,39]].map(([x,y])=>dot(x,y,3)).join(''),'Property','属性'],
    [path('M8 17h74M8 24Q54 24 68 47H82','stroke-width="3" stroke-dasharray="1 7"')+path('M8 17h74','stroke-width="3"')+dot(82,47,6),'Differential','差分']
  ].map(([art,en,zh])=>box('exam',drawing(92,60,art)+pair(en,zh))).join(''));
}
function mountain() {
  return drawing(460,330,
    path('M0 330 138 139 182 165 258 8 344 157 388 128 460 268V330Z','fill="#141413" stroke="none"')+
    path('M216 96 258 8 306 97 280 84 257 109 239 85Z','fill="#faf8f1" stroke="none"')+
    path('M136 307Q155 279 202 251C235 231 201 195 239 163S274 128 256 98Q233 65 260 24','stroke="#d97855" stroke-width="3.5" stroke-dasharray="1 9"'),'mountain');
}
function spiral() {
  const points=Array.from({length:360},(_,i)=>{
    const t=i/359, a=-Math.PI/2+9*Math.PI*t, r=100-91*t;
    return (i?'L':'M')+(115+r*Math.cos(a)).toFixed(1)+' '+(115+r*Math.sin(a)).toFixed(1);
  });
  return drawing(230,230,path(points.join(''))+dot(115,15,4)+dot(115,124,5,'#fffdf8'),'spiral');
}
function cloud(f) {
  return box('cover-cloud',drawing(378,216,
    path('M58 190Q64 95 190 95T336 185','stroke="#de8059" stroke-dasharray="2 6" stroke-width="2"')+
    path('M140 114a32 32 0 1 1 14-60 42 42 0 0 1 81 3 29 29 0 1 1 8 57Z','fill="#faf9f4" stroke="none"')+
    path('M154 95h86','stroke="#ddd4c8" stroke-width="8"')+path('M154 95h49','stroke="#de8059" stroke-width="8"')+
    path('M7 199H126v-8H7ZM0 201H133v7H0Z','stroke="#a7a69c" fill="#494844"')+
    '<rect x="309" y="142" width="50" height="74" rx="7" fill="#22211f"/>'+
    path('M320 169h27','stroke="#585653" stroke-width="5"')+path('M320 169h17','stroke="#de8059" stroke-width="5"'))+
    fixed(f.en(1).split(' · ')[0],'cloud-cmd'))+
    pair('Close the laptop and the task keeps going','合上笔记本，任务也会继续跑。','cover-caption');
}

export const covers = {
  'opus-5-6': f=>['rust',pair('Getting the most out of [[Opus 5.6]]',f.block.caption),gauge(f)],
  'agent-testing': f=>['coal',f.label(0,'', '[[Testing]] for coding agents'),
    box('cover-stairs',steps(f.en(1),['TLA+','属性测试','端到端测试','集成测试','单元测试','类型、静态检查与构建']))],
  'building-apps': f=>['rust snow',f.label(0),mountain()],
  'good-writing': f=>['coal',f.label(0,'','[[Good writing,]] with or without an agent'),
    decoration('cover-pages',repeat(8,()=>box('paper-page',bars(4))))+f.label(1,'cover-caption')],
  ambition: f=>['coal',pair("Your [[Ambition]] is your Agent's Bottleneck",f.block.caption),
    box('cover-mults',f.en(0).split(' · ').map(s=>pair(s,s.replace('x',' 倍'))).join(''))+f.label(1,'cover-caption')],
  shipping: f=>['ivory',pair('A practical guide to [[shipping]] with Claude Code',f.block.caption),timeline(f)],
  verification: f=>['coal', f.label(0,'','How the Claude Code team thinks about [[verification]]'),
    pair(f.en(1).split(' · ')[0],'值得投入的三类测试','cover-caption')+testSymbols()],
  'managing-agents': f=>['ivory',f.label(0,'','Your [[coding agents]] made you a manager'),
    box('cover-org',pair(f.en(1).split(' → ')[0],'你')+box('org-team',repeat(4,()=>pair('agent','智能体'))))],
  overprompting: f=>['ivory over',f.label(0),decoration('cover-lines',bars(11))+f.label(1,'prompt-goal')],
  mods: f=>['ivory mods',pair('Getting started with','快速入门','cover-intro')+fixed('Claude Code Mods'),
    box('mods-demo',box('mods-upper',decoration('cover-lines',bars(5))+pair(f.en(0).split(' · ')[0],'窗格'))+
      pair('band','横栏')+fixed('> ▌','mods-command')+pair('status','状态栏'))],
  'code-review': f=>['rust review',pair(f.en(0).split(' Code Review')[0],'Claude Code 团队如何做','cover-intro')+
    pair('Code Review','代码评审'),spiral()],
  'bigger-work': f=>['coal', f.label(0,'','How to hand Claude Code [[bigger work]]'), cloud(f)]
};

export function cover(f, slug) {
  const [theme,title,art]=covers[slug](f);
  return panel('ink-cover '+theme,box('cover-title',title)+box('cover-visual',art));
}

export function pangram(f) {
  const scores=f.en(1).split(' · ').map(s=>s.match(/^(.+) (\d+%)$/));
  const report={
    'Human-Written':'most of this text was written by a human.',
    'Fully Human-Written':'this text was written by a human.',
    'Mostly Human-Written':'this text was written with some AI assistance.'
  };
  return panel('pangram', f.label(0,'pan-title')+
    decoration('pan-bar',scores.map(([,name,value])=>`<i style="width:${value}"></i>`).join(''))+
    box('pan-scores',scores.map(([,name,value],i)=>box('pan-stat',pair(name,['AI 写作','AI 辅助','人类写作'][i])+fixed(value))).join(''))+
    f.label(2,'pan-comment','Analysis by [[Pangram]] suggests that '+report[f.en(0)]));
}
