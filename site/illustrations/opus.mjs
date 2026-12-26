import assert from 'node:assert/strict';
import { box, decoration, fixed, pair, panel, repeat } from './html.mjs';
import { table } from './tables.mjs';

function chart(f,body,explanation) {
  const n=f.block.rows.length-1;
  return panel('opus-chart',box('opus-frame',body+box('opus-key',fixed(f.en(n).split(' · ')[0])+f.label(n,'',explanation))));
}
function chess(f) {
  const row=(i,w,d,l)=>[fixed(f.en(i)),fixed(w),fixed(d),fixed(l)];
  const labels=['Opus 5.6 的对手','胜','和','负'];
  return chart(f,table([f.en(0).split(' · ').map((s,i)=>pair(s,labels[i])),
    row(1,'98','2','0'),row(2,'93','6','1')],'chess',f.block.caption),
    'Opus 5.6 played 100 games against each model. Each model built five engines at medium effort, and then standard chess match software played them against each other. Demo by Eugene Yan.');
}
function photos(f) {
  const plots=[1,2].map(i=>{
    const [name,score]=f.en(i).split(' · ');
    assert(/^\d+(?:\.\d+)?%$/.test(score) && parseFloat(score)<=100, f.block.file+' 正确率需要是 0% 到 100% 的百分数');
    return box('accuracy-row',fixed(name)+box('accuracy-bar',
      `<i aria-hidden="true" style="width:${score}"></i>`+fixed(score)));
  }).join('');
  return chart(f,box('accuracy',plots+box('accuracy-axis',f.en(0).split(' · ').map(s=>fixed(s)).join(''))),
    'The average percentage of photos identified correctly, from an 870-photo test set, over ten runs each. Both models were given the same prompt, a two-hour time limit, and high effort in Claude Code. Demo by Eugene Yan.');
}
function links(f) {
  return chart(f,box('thousand',repeat(2,i=>{
    const [name,time]=f.en(i).split(' · ');
    const n=i?5:2;
    return box('link-plot',fixed(name,'link-model')+decoration('link-squares')+fixed(time,'link-time')+
      box('link-runs',decoration('run-dots',repeat(5,j=>`<i class="${j<n?'hit':''}"></i>`))+
      pair(n+' of 5 runs found the biggest slowdown','5 次中有 '+n+' 次找到了最大的性能瓶颈。')));
  })),f.en(2).split(' · ')[1].slice(0,-1)+', converted at real speed with the code each model left behind in most of its runs. Version 3.11.4 takes about 4 seconds. The maintainers have since fixed this slowdown, and the fix is waiting for a release.');
}

export const opus={'opus-5-6/02':chess,'opus-5-6/03':photos,'opus-5-6/04':links};
