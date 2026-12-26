import { box, decoration, dot, drawing, fixed, pair, panel, path, repeat } from './html.mjs';

const rust='#c04b22';
const warm='stroke="'+rust+'"';
const linen='fill="#e9e2d3"';
const parts=(f,i)=>f.en(i).split(' · ');
const sketch=(body,en,zh,cls='')=>panel('sketch '+cls,body+pair(en,zh,'sketch-key'));
const cell=(x,y,w,h,fill=linen)=>path(`M${x} ${y}l${w} .4 -.5 ${h} -${w} -.2Z`,fill);

function mill(f) {
  const motor=path('M127 397V148H148V399M111 510V412Q111 392 129 391H209Q232 391 232 412V510Z','stroke="#83796d" stroke-dasharray="5 6"')+
    path('M111 506H220V522H111ZM164 439V497M118 467H210M196 443L246 344M207 451L257 350',warm)+
    dot(164,467,44,'none').replace('fill=',warm+' fill=')+dot(164,467,20,'none').replace('fill=',warm+' fill=');
  const plant=drawing(1040,550,
    path('M85 523V296H991V523H85M246 523V67H993L991 296M229 68L617 21 1008 68M246 296H993M246 102H992M246 330H992')+
    path('M246 296V102H304',warm)+motor+
    repeat(2,j=>repeat(6,i=>{
      const x=325+i*111,y=103+j*227;
      return `<g transform="translate(${x} ${y})">`+
        path('M-12 1L-8 132H8L12 1M-37 194V131H37V194M-34 150H28M-15 191H17M-15 -36V-4M15 -36V-4')+
        dot(0,0,13,'#f1ede2')+dot(0,0,2)+dot(0,128,8,'#f1ede2')+'</g>';
    })));
  const [engine,electric]=parts(f,0);
  return sketch(box('mill',plant+pair(engine,'已拆走的蒸汽机','steam'))+
    box('motor-legend',pair(electric,'电动机','cinnabar')+pair(f.en(1),'原有的传动轴和皮带')),
    'Around 1900: the steam engine came out and a motor went in. The line shaft, belts and floors stayed.',f.zh(2));
}
function bigger(f) {
  const [ask,found]=parts(f,2);
  const job=i=>box('job-layers',pair(f.en(i),i?'交给超级智能的任务版本':'擅长做小事')+
    ['business','product','feature','small task'].map((s,j)=>pair(s,['业务','产品','功能','小任务'][j],'job-tier')).join('')+pair(found,'实际探明的能力'));
  const middle=box('ask-level',drawing(140,245,path('M31 238Q27 73 110 17M83 15L112 14 102 42',warm))+pair(ask,'你交出的任务'));
  return sketch(box('job-comparison',job(0)+middle+job(1)),
    f.en(3)+' for what we can discover about its ability.',f.zh(3));
}
function printing(f) {
  const labels=f.en(0).split(' → ');
  const press=path('M43 396H388V417H43ZM94 396V76H340V396ZM72 76V34H364V76ZM219 76V212M218 136L394 105M142 231H294V210H142ZM119 310H318V289H119ZM94 350H339')+
    dot(398,104,10,'none')+repeat(8,i=>path('M209 '+(92+i*15)+'l21 9'));
  const pile=(x,y,n)=>repeat(n,i=>path(`M${x} ${y-i*17}l184 -6 14 16 -184 6Z`,'fill="#f3efe5"'));
  const art=drawing(1040,430,press+pile(491,378,17)+pile(825,378,3)+
    path('M715 265Q776 221 809 264M794 241L809 264 785 265')+path('M881 283L906 307 943 258',warm+' stroke-width="4"'));
  return sketch(art+box('press-names',labels.map((e,i)=>pair(e,['印刷机','印出来的书','通过验证的书'][i])).join('')),
    f.en(1)+' Validating them took a couple of centuries more.',f.zh(1));
}
function ladder(f) {
  return sketch(box('ladder',pair(f.en(0),'哪一环先撑不住？','breaks')+[1,2,3,4].map(i=>{
    const [a,b]=parts(f,i);
    return box('rung',decoration('rail')+fixed(a)+pair(b,['决策','验证','流程','工具'][i-1]));
  }).join('')),'The bottleneck at each multiplier.',f.block.caption+'。');
}
function empire(f) {
  const [steel,speed]=parts(f,0);
  const art=drawing(1000,550,path('M5 540H993M372 540V222H653V540M432 221V143H597V221M477 143V24H567V143M470 25L567 0V23')+
    repeat(9,i=>path(`M${399+i*28} 222L${400+i*28} 540`))+
    repeat(11,i=>path(`M371 ${251+i*26}l282 -.8`))+
    repeat(7,i=>path(`M${432+i*27} 38v184`))+
    repeat(3,i=>path(`M432 ${142+i*27}h165`))+
    path('M460 77h53M158 466H345M158 473H345M158 480H345',warm)+
    path('M71 515V457H156V518H71M157 487H347V521H157Z')+
    [52,144,231].map(x=>dot(x,527,13,'#f1ede2')).join(''));
  return sketch(box('empire',art+pair(speed,'每周盖好几层','floors')+pair(steel,'钢材按计划送达','steel cinnabar')),
    f.en(1)+' Materials arrived when they were needed.',f.zh(1));
}
function sortRisk(f) {
  const [easy,hard]=parts(f,0),[low,batch,ship]=parts(f,1),[high,verify,person]=parts(f,2);
  const square=(n,content,cls='')=>box('risk-box '+cls,decoration('risk-icons',repeat(n,()=>'<i></i>'))+content);
  const grid=box('risk-matrix',decoration('empty-space')+pair(easy,'容易验证')+pair(hard,'难以验证')+
    pair(low,'低风险')+square(12,pair(batch,'批量处理','cinnabar'),'risk-batch')+square(3,pair(ship,'小范围发布并观察'),'risk-watch')+
    pair(high,'高风险')+square(3,pair(verify,'审查证据'),'risk-check')+square(1,pair(person,'亲自投入时间','cinnabar'),'risk-human'));
  return sketch(grid,'Sort the backlog by risk and by how easy it is to verify.',f.block.caption+'。');
}
function funnel(f) {
  const labels=[...f.en(0).split(' → '),...f.en(1).split(' → ')];
  const layers=[10,5,3,1].map((n,i)=>box('funnel-level',pair(labels[i],['做出 10 个方案','团队自用后剩 5 个','2–3 个小范围试用','1 个进入 A/B 测试'][i])+
    decoration('funnel-cards',repeat(n,()=>'<i></i>')))).join('');
  return sketch(box('funnel',layers),'Most ideas get cut at the top, in dogfooding and five-user tests.',f.zh(2));
}
function walk(f) {
  const [leave,back]=f.en(0).split(' → ');
  return sketch(pair('what would a new team build?','一支新团队会做什么？','new-team')+box('office',
    drawing(1024,421,path('M24 404H994M48 403V331H203V403M36 331H214M95 330V289H167V330M443 403V62H619V403M619 63L670 82 669 387 618 404M258 190H865M843 174L868 190 843 205')+
      cell(619,74,48,317)+dot(651,240,7,'none')+path('M260 190H869M846 174L869 190 846 206')+
      path('M869 190C973 190 973 291 868 291H257M280 276L257 291 280 307',warm))+
    pair(leave,'走出去','leave')+pair(back,'再走回来','back-in cinnabar')),...f.row(1));
}
function inventory(f) {
  const [name,state]=parts(f,0);
  const shelves=path('M13 540H986M70 35V540H727V35M70 197H727M70 365H727');
  const rows=[[105,89,121,95,94,71],[128,94,116,84,161],[85,123,98,98,142]];
  const packages=rows.map((sizes,j)=>{
    let x=89;
    return sizes.map((w,i)=>{
      const h=69+(i*37+j*22)%65,y=197+171*j-h;
      const attr=j===1&&i===2?'fill="#e9d4c6" stroke="#d45d31"':linen;
      const rect=cell(x,y,w,h,attr)+path(`M${x+w/2} ${y}v18`);
      x+=w+10;
      return rect;
    }).join('');
  }).join('');
  return sketch(box('inventory',drawing(1000,570,shelves+packages)+box('inventory-label',pair(name,'库存','cinnabar')+pair(state,'已完成，尚未交付'))),...f.row(1));
}
function reverts(f) {
  const [y,labels]=parts(f,0);
  const positions=[[120,348],[360,342],[600,332],[840,326]];
  const orange=[[360,320],[600,200],[840,45]];
  return sketch(box('reverts',drawing(960,424,
    path('M0 0V420H958M120 348L360 342 600 332 840 326')+path('M120 348L360 320 600 200 840 45',warm+' stroke-dasharray="10 9"')+
    positions.map(([x,y])=>dot(x,y,9,'#f2ede2')).join('')+
    orange.map(([x,y])=>dot(x,y,9,'#f2ede2').replace('fill=',warm+' fill=')).join(''))+
    pair(y,'回滚率','rate-y')+pair(f.en(1),'跳过检查','rate-skip cinnabar')+pair(f.en(2),'建立检查','rate-built'))+
    box('rate-x',labels.split(' / ').map(s=>fixed(s)).join('')),...f.row(3));
}
function prompt(f) {
  const paragraphs=[[0],[1,2,3,4],[5,6]].map(group=>pair(group.map(f.en).join(' '),group.map(f.zh).join(''))).join('');
  return panel('sketch-prompt',box('roadmap-prompt',paragraphs));
}

export const sketches={
  'ambition/02':mill,'ambition/03':bigger,'ambition/04':printing,'ambition/06':ladder,
  'ambition/09':empire,'ambition/10':sortRisk,'ambition/12':funnel,'ambition/13':walk,
  'ambition/15':inventory,'ambition/17':reverts,'ambition/18':prompt
};
