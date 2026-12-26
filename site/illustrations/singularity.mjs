import { artwork, box, fixed, pair, panel, repeat } from './html.mjs';

// The raster is the only surviving source for the sample distribution. Keep
// the dots and leader lines in place. Replace the type at these source bounds
// (left, top, right, bottom on the 4200px chart) with actual HTML labels.
const marks=[
  [490,621,898,694], [534,700,824,789],
  [610,876,901,931], [1010,661,1301,719], [1034,842,1225,909], [1033,735,1276,802],
  [1078,1099,1199,1155], [1063,1025,1203,1080], [1360,699,1528,771], [1491,1051,1535,1105],
  [1557,632,1704,688], [1594,1114,1694,1166], [1681,693,1865,749], [1370,1208,1747,1271],
  [1895,650,2199,707], [1910,830,2078,897], [1940,1088,2059,1143], [1946,1171,2108,1245],
  [2083,749,2269,805], [2216,1136,2318,1194], [2374,850,2483,915], [2408,1257,2592,1332],
  [2653,992,2902,1065], [2652,1095,2796,1171], [3236,1008,3317,1062], [3303,939,3426,992],
  [3526,1312,3855,1397]
];

function scatter(f) {
  const percent=n=>+(n*100/4200).toFixed(4)+'%';
  const em=n=>+(n/60).toFixed(4)+'em';
  const names=[2,3,4,5].flatMap(i=>f.en(i).split(' · '));
  const zh={0:'机器码',1:'汇编语言',26:'用提示词编程'};
  const labels=names.map((name,i)=>{
    const [x,y,x2,y2]=marks[i];
    const pos=`left:${percent(x)};top:${em(y)};width:${percent(x2-x)};height:${em(y2-y)}`;
    return `<div class="scatter-cue${i<2||i===26?' focus':''}" style="${pos}">${pair(name,zh[i])}</div>`;
  }).join('');
  const ticks=['10,000','1,000','100','10'].map((s,i)=>
    `<div class="scatter-tick" style="top:${em(442+483*i)}">${fixed(s)}</div>`).join('');
  const years=repeat(8,i=>`<div class="scatter-year" style="left:${percent(512+454*i)}">${fixed(String(1950+i*10))}</div>`);
  const dots=artwork(f.block,324,0,3792,1965,'dot-field');
  const graph=box('scatter-plot',dots+f.label(1,'scatter-axis',undefined,'每个程序的字符数（对数刻度）')+
    ticks+years+f.label(0,'scatter-caption',undefined,'语言问世年份')+labels);
  return panel('scatter',`<div class="scatter-window" tabindex="0" role="region" aria-label="编程语言散点图，可横向滚动">${graph}</div>`);
}

function planets(f) {
  const planet=(i,amount,caption)=>{
    const [number,legend]=f.en(i).split(' · ');
    return box('planet-label',pair(number,amount,'planet-count')+pair(legend,caption,'planet-label-text'));
  };
  return panel('cosmos',f.label(0,'cosmos-title')+artwork(f.block,0,210,4200,919,'orbits')+
    box('planet-pair',planet(1,'1,200 人','机器码与汇编语言，1955 年')+planet(2,'4,700 万人','高级语言，2025 年'))+
    box('sun',artwork(f.block,0,1370,4200,491,'sunrise')+
      planet(3,'83 亿人','用提示词编程，潜在人数')));
}

function leverage(f) {
  const names=repeat(4,i=>{
    const [label,date]=f.en(i).split(' · ');
    const [title,time]=f.zh(i).split('，');
    return box('tree-legend',pair(label,title,'tree-label')+pair(date,time,'tree-date'));
  });
  return panel('leverage',artwork(f.block,0,0,4200,1421,'trees')+box('tree-captions',names));
}

export const singularity={
  'software-singularity/dots':scatter,
  'software-singularity/planets':planets,
  'software-singularity/leverage':leverage
};
