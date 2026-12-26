import { cream, sand, white } from './panels.mjs';
import { paper } from './sheet.mjs';

// Place bilingual labels in the open areas of each diagram. The underlying axes, sketches,
// and data points stay on one original image, so their positions never depend on font metrics.
function annotate(p,theme) {
  p.c=theme;
  const end=p.source(0,0,1200);
  let y=end;
  const mark=(text,x,top,w,size=26,highlight=false,align='left')=>
    p.text(text,x,top,w,size,{color:highlight?theme.accent:theme.ink,weight:700,align,line:1.28});
  const foot=(n,options={})=>{
    const {cols=1,highlight=false,keys=false}=options;
    const rows=Array.isArray(n)?n:[n];
    const w=(1104-34*(cols-1))/cols;
    for(let i=0;i<rows.length;i+=cols){
      const starts=[];
      for(let j=0;j<Math.min(cols,rows.length-i);j++){
        const index=rows[i+j], x=48+j*(w+34);
        const [en,zh]=p.row(index);
        const top=keys?p.text(en,x,y+16,w,21,{color:theme.accent,weight:700})+5:y+12;
        starts.push(p.text(zh,x,top,w,26,{line:1.44,color:highlight?theme.accent:theme.ink}));
      }
      y=Math.max(...starts)+8;
    }
  };
  return {mark,foot,height:()=>y+(y===end?0:25)};
}

export function scatter(p) {
  const {mark,foot,height}=annotate(p,white);
  mark(p.row(6)[1].split('，')[0],946,407,156,21,true,'right');
  mark('年份',664,598,91,20);
  mark(p.row(3)[1].replace('语言。',''),148,225,107,17);
  p.line(45,641,1155,641);
  foot([1,2],{cols:2});
  // All language names appear in the plot. The legend keeps small overlapping labels readable.
  let y=height()-6;
  y=p.text(p.row(4)[1].split('（')[0],48,y,1104,22,{weight:700})+7;
  for(const n of [4,5]){
    const [list]=p.row(n);
    y=p.text(list,48,y,1104,21,{color:'#54595a'})+8;
  }
  return y+20;
}

export function planets(p) {
  const {mark,height}=annotate(p,white);
  mark(p.row(1)[1],270,49,660,26,false,'center');
  mark(p.row(2)[1],52,380,560,23,false,'center');
  mark(p.row(3)[1],546,380,529,23,false,'center');
  mark(p.row(4)[1],204,616,792,32,false,'center');
  return height();
}

export function trees(p) {
  const {mark}=annotate(p,white);
  const centers=[111,301,567,943];
  centers.forEach((x,i)=>{
    const [name,when]=p.row(i+1)[1].split('，');
    mark(name,x-92,469,184,27,false,'center');
    p.text(when,x-99,508,198,22,{align:'center',color:'#555952'});
  });
  return 566;
}

export function factory(p) {
  const {mark,foot,height}=annotate(p,sand);
  mark('蒸汽机（已拆除）',38,133,231,22);
  mark('电动机',276,610,133,25,true);
  mark(p.row(2)[1],851,612,339,23);
  p.row(1);
  foot(3);
  return height();
}
export function ambition(p) {
  const {mark,foot,height}=annotate(p,sand);
  mark('擅长做小事',128,54,361,25,false,'center');
  mark('交给超级智能的任务',664,44,409,25,true,'center');
  for(const x of [310,861]) {
    ['业务','产品','功能'].forEach((s,i)=>mark(s,x+70,[219,344,449][i],75,21));
    mark('小任务',x<600?92:991,542,86,21,false,'center');
  }
  mark('交付的任务',490,564,191,21,true,'center');
  foot([1,2],{cols:2}); foot(3); foot(4,{highlight:true});
  return height();
}
export function printing(p) {
  const {mark,foot,height}=annotate(p,sand);
  mark('印刷机',360,555,145,24);
  mark('已印刷',747,532,120,23);
  mark('已验证',1080,532,111,23,true);
  p.row(1);
  foot(2);
  return height();
}
export function ladder(p) {
  const {mark,foot,height}=annotate(p,sand);
  mark('最先遇到的瓶颈',861,61,309,24);
  for(const [i,y] of [134,280,423,532].entries()){
    mark(p.row(i+2)[1].split('，')[1].replace('。',''),948,y,206,37,i===1);
  }
  foot(1);
  return height();
}
export function tower(p) {
  const {mark,foot,height}=annotate(p,sand);
  mark('每周建好几层',817,277,343,28);
  mark('钢材按时送达',137,483,324,27,true);
  p.row(1); foot(2);
  return height();
}
export function matrix(p) {
  const {mark,foot,height}=annotate(p,sand);
  mark('容易验证',410,32,214,28,false,'center');
  mark('难以验证',789,32,224,28,false,'center');
  mark('低风险',105,267,160); mark('高风险',105,522,160);
  mark('成批处理',402,266,222,24,true,'center');
  mark('小范围发布，观察效果',769,259,302,23,false,'center');
  mark('审查证据',411,526,213,24,false,'center');
  mark('亲自处理',789,522,222,24,true,'center');
  p.row(1);foot([2,3],{cols:2});
  return height();
}
export function funnel(p) {
  const {mark,foot,height}=annotate(p,sand);
  const captions=['做出 10 个方案','团队自用后剩 5 个','选 2–3 个小范围试用','最终 1 个进入 A/B 测试'];
  captions.forEach((text,i)=>mark(text,101,[142,276,402,534][i],448,26,i===3));
  p.row(1); p.row(2); foot(3);
  return height();
}
export function team(p) {
  const {mark,foot,height}=annotate(p,sand);
  mark('新团队会做什么？',343,46,514,31,false,'center');
  mark('走出去',938,274,153,26);mark('再走回来',981,440,185,25,true);
  p.row(1);foot(2);
  return height();
}
export function stock(p) {
  const {mark,foot,height}=annotate(p,sand);
  mark('库存',1050,280,100,27,true);
  mark(p.row(1)[1].replace('，','，\n'),873,420,296,28);
  foot(2);
  return height();
}
export function checks(p) {
  const {mark,foot,height}=annotate(p,sand);
  mark('回滚率',193,128,240);
  mark('跳过检查',725,50,305,26,true);
  mark('建立检查',949,424,216);
  foot(1);foot([2,3],{cols:2});foot(4,{highlight:true});
  return height();
}
export function layers(p) {
  const {mark,foot,height}=annotate(p,white);
  mark('六层检查与回滚机制',530,43,620,33);
  mark('问题进入',235,138,196,24);
  const names=[2,3].flatMap(n=>p.row(n)[1].replace(/。$/,'').split(' → '));
  names.push(p.row(4)[1].split('，')[0]);
  names.forEach((text,i)=>mark(text,905,[228,316,404,492,579,666,739][i],282,25,i===6));
  foot([1,4],{cols:2});
  return height();
}
export function parallel(p) {
  const {mark,foot,height}=annotate(p,{...paper,bg:'#eacbb7'});
  const [done,pr,help]=p.row(3)[1].replace(/。$/,'').split(' / ');
  mark(done,1046,207,141,23);mark(pr,1046,357,150,23);mark(help,1043,507,151,22);
  foot([1,2],{cols:2});
  return height();
}
const buff={...paper,bg:'#eacbb7'};
export function promptLoop(p) {
  const {mark,foot,height}=annotate(p,buff);
  mark('你的提示词',51,87,230,24);
  mark('无需全程盯着',493,57,321,25,false,'center');
  mark('执行任务',332,181,166,23,false,'center');
  mark('运行检查',821,174,146,23,false,'center');
  mark('汇报结果',976,103,204,24,false,'center');
  mark('未达标，继续尝试',493,466,346,25,false,'center');
  foot([1,2,3,4],{cols:2});
  return height();
}
export function reduce(p) {
  const {mark,foot,height}=annotate(p,buff);
  mark('删除超过 80%',378,173,266,25);
  mark('保留',458,464,129,24);
  mark('试试自己的指令',805,72,330,23);
  foot([1,2],{cols:2});foot(3,{keys:true});
  return height();
}
export function hooks(p) {
  const {mark,foot,height}=annotate(p,white);
  mark('钩子串联成链',371,28,466,32);
  for(const [x,t] of [[160,'工具调用'],[422,'你的钩子'],[752,'其他插件'],[1070,'运行工具']]){
    mark(t,x-96,139,192,23,false,'center');
  }
  foot(1); foot(2);
  foot([3,4,5],{cols:3});
  return height();
}
export function incident(p) {
  const {mark,foot,height}=annotate(p,white);
  mark('用真实事故做评测',487,29,640,30);
  for(const [i,title] of ['事故或回退','专家确认案例','纳入评测集','修改评审者','每日评测','分数提高了吗？'].entries()){
    mark(title,[70,450,833][i%3],i<3?223:407,257,23,i===4);
  }
  foot(1);foot(2);foot([3,4],{cols:2});
  return height();
}

// Keep the dotted PR path and its checkpoints together. The only extra space is
// between two lanes, where the dotted line continues without crossing a label.
export function delivery(p) {
  p.c=cream;
  const {accent,ink}=cream;
  const [review,findings]=p.row(1)[1].split('。');
  const changes=p.row(2)[1].split('）').at(-1).replace(/。$/,'').split('，');
  const [approval,merge]=p.row(3)[1].split('）').at(-1).replace(/。$/,'').split('，');
  p.source(0,0,1200,[0,0,1200,350]);
  p.text(review,154,151,300,26,{weight:700});
  findings.split('，').forEach((s,i)=>{
    p.text(s,385+192*i,22,190,21,{align:'center',weight:700,color:i===2?ink:accent});
  });
  p.text('修复（测试版）',154,318,310,25,{weight:700});
  for(const [i,label] of changes.entries()) {
    p.text(label,476+i*192,345,196,22,{align:'center',color:accent});
  }
  p.line(912,350,912,398,'#898981',6,[6,6]);
  const end=p.source(0,398,1200,[0,350,1200,p.image.height]);
  p.text('审批（测试版）',154,530,320,25,{weight:700});
  p.text(approval,563,508,329,24,{align:'center'});
  p.text(merge,984,535,205,22,{weight:700,align:'center'});
  return p.text(p.row(4)[1],44,end-24,1108,26)+35;
}

export function responsibilities(p) {
  const {mark,height}=annotate(p,cream);
  const headings=p.row(1)[1].replace(/^从左到右依次是/,'').replace(/。$/,'').split('、');
  mark('各自负责什么',60,22,292,26);
  headings.forEach((h,i)=>mark(h,[386,644,897][i],22,227,26));
  for(const [i,y] of [193,292,391].entries()){
    const [when,action]=p.row(i+2)[1].replace(/。$/,'').split('，');
    p.text(when,61,y,282,24,{weight:700});
    const x=[459,657,644][i];
    const top=[148,246,393][i];
    p.text(action,x,top,[134,192,204][i],i===2?20:22,{color:i===1?'#fff':cream.accent,line:1.2});
  }
  p.text(p.row(5)[1],897,308,226,21,{line:1.4});
  return height();
}

export function context(p) {
  p.c={...paper,bg:'#f1eee7'};
  // The three captions follow the codebase, the prompt and the two possible outcomes.
  p.source(0,0,1200,[0,0,1200,534]);
  p.text(p.row(1)[1].replace('，','，\n'),678,55,469,31,{weight:700});
  const a=p.text(p.row(2)[1],65,548,275,24);
  const b=p.text(p.row(3)[1],367,548,268,24);
  const c=p.text(p.row(4)[1],685,548,453,24,{color:p.c.accent});
  const d=p.text(p.row(5)[1],685,c+17,453,24);
  const y=Math.max(a,b,d)+20;
  p.line(352,550,352,y-25);
  p.line(660,550,660,y-25);
  const footer=p.source(0,y,1200,[0,534,1200,626]);
  const left=p.text(p.row(6)[1],64,footer+9,516,25);
  const right=p.text(p.row(7)[1],614,footer+9,521,25,{weight:700});
  return Math.max(left,right)+38;
}
