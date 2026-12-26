import { arrow, box, decoration, drawing, fixed, pair, panel, path, repeat } from './html.mjs';

const card=body=>box('play-card',body);
const title=(name,f)=>pair(name,f.block.caption,'play-title');
const sub=(name,zh)=>pair(name,zh,'play-sub');
const row=(f,i,zh)=>pair(f.en(i),zh,'play-step');
const footer=(f,i)=>f.label(i,'play-footer');
const cells=n=>decoration('play-cells','<i></i>'.repeat(n));

function runs(f) {
  const one=row(f,0,'1. 给 Claude 一个入口')+
    card(pair('Seeded randomness','可指定种子的随机数')+cells(6)+
      pair('A clock it can step','可逐步推进的时钟')+decoration('play-clock','<i></i>')+
      pair('An autopilot','自动滑行程序')+
      drawing(260,42,path('M1 30 C27 0 55 49 86 23S134 1 159 27S219 22 259 12','stroke-width="3"')));
  const two=row(f,1,'2. 玩遍每种组合')+card(sub('3 modes, played 3 ways each','3 种模式，各试 3 种玩法')+
    box('play-matrix',repeat(4,i=>box('play-rider',pair('Rider '+(i+1),'角色 '+(i+1))+cells(9))))+
    pair('36 runs in about 10 seconds','约 10 秒滑完 36 趟','session-strong'));
  const wins=(name,zh,n,cls)=>box('play-wins '+cls,pair(name,zh)+box('play-rider',cells(4)+
    pair(n+' of 4','4 趟赢了 '+n+' 趟')));
  const three=row(f,2,'3. 看谁赢下竞速')+card(wins('Autopilot','自动滑行',4,'auto-win')+
    wins('Only the up arrow','只按上方向键',2,'key-win')+wins('No keys at all','不按任何键',0,'no-win')+
    pair('One key is winning races','原来按一个键就能赢','session-strong'));
  return panel('play coal',title('Claude can test the game because the game lets it play',f)+
    box('play-triptych play-runs',box('play-column',one)+arrow()+box('play-column',two)+arrow()+box('play-column',three))+
    box('play-loop',decoration('play-return')+f.label(3))+footer(f,4));
}

function subagents(f) {
  const bars=(n,cls='')=>decoration('play-bars '+cls,repeat(n,i=>`<i style="width:${[100,76,92,65,96,72,85][i]}%"></i>`));
  const conversation=sub('Conversation','对话');
  const one=row(f,0,'支线任务，告诉它全部情况')+card(conversation+
    box('play-share',bars(7)+arrow()+bars(5,'play-blue')))+
    fixed('/subtask','play-lead play-code')+sub('It picks up where you are','从你当前的进度接着做');
  const two=row(f,1,'评审，几乎什么也不说')+card(conversation+
    box('play-share play-review',bars(7)+decoration('play-cut')+pair('The app to break','需要设法弄出错的应用','play-blue')))+
    pair('A fresh subagent','全新的子智能体','play-lead')+sub('It can’t take your word for it','它没法照单全收你的说法');
  const three=row(f,2,'大范围排查，每个智能体只分一块')+card(sub('Nine zones, one agent each','九个区域，每区一个智能体')+
    box('play-zones',repeat(9,()=>bars(1,'play-blue'))))+
    pair('“Use a workflow”','“用工作流来做”','play-lead')+sub('Other agents check each finding','由其他智能体核实每个发现');
  return panel('play coal',title('How much each subagent needs to know depends on its job',f)+
    box('play-triptych play-subtasks',[one,two,three].map(col=>box('play-column',col)).join(''))+footer(f,3));
}

function score(f) {
  const start=pair('Start','出发','play-start');
  const finish=pair('Finish line','冲过终点','play-finish');
  const expected=row(f,0,'预期流程')+box('play-track',start+
    box('play-phase play-blue',finish+pair('Three-second celebration','庆祝三秒')+pair('Save','保存','play-save'))+
    pair('496,682 points','496,682 分','play-total play-green'));
  const failed=row(f,1,'Claude 的发现')+box('play-track broken',decoration('play-start')+
    box('play-phase play-blue',finish+pair('Pause, Restart','暂停并重新开始','play-pause'))+
    pair('Never runs','永不执行','play-empty')+pair('Best score: 0','最好成绩为 0','play-total play-red'))+
    box('play-loop',decoration('play-return')+f.label(2,'','A new run starts before the save','还没存档，新一趟就开始了。'));
  return panel('play coal',title('Restart during the celebration and the score is never saved',f)+
    box('play-race',expected)+box('play-race',failed)+footer(f,3));
}

function risks(f) {
  const head=f.en(0).split(' → ').map((s,i)=>sub(s,['改动','Claude 对所有改动进行检查','合并前'][i])).join('');
  const body=repeat(3,i=>{
    const [change,impact]=f.en(i+1).split(' · ');
    const person=decoration('play-person','<i></i>');
    const check=decoration('play-pass','✓');
    const changeCard=box('play-card play-'+['green','amber','red'][i],pair(change,['菜单错别字','新的刻滑方式','新的存档格式'][i],'session-strong')+
      sub(impact,['容易撤销','会改变游戏手感','有可能清掉所有人的滑雪板'][i]));
    const verify=box('play-card play-check',check+pair('Tests, /verify and /code-review','测试、/verify 和 /code-review'));
    const before=box('play-card play-check'+(i?' play-blue':''),(i?person:check)+box('play-human',
      pair(['Nobody has to look','You ride it','You read the code'][i],['无需人工查看','你亲自滑一趟','你读代码'][i],'session-strong')+
      sub(['Merge on green','Does it still feel fast?','Old saves still load?'][i],['检查通过即可合并','速度感还在吗？','旧存档还能加载吗？'][i])));
    return box('play-risk',changeCard+arrow()+verify+arrow()+before);
  });
  return panel('play coal',title('The riskier the change, the more it needs a person',f)+
    box('play-risk play-header',head)+body+footer(f,4));
}

export const playtest={
  'building-apps/06':runs,
  'building-apps/08':subagents,
  'building-apps/10':score,
  'building-apps/16':risks
};
