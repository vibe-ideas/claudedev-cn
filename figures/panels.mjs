import assert from 'node:assert/strict';
import { paper, night } from './sheet.mjs';

export const cream={...paper,bg:'#faf9f5'};
export const sand={...paper,bg:'#f1ede2'};
export const white={...paper,bg:'#fff'};
export const carbon={...night,bg:'#141412'};
export const rust={...paper,bg:'#d97757',ink:'#161512',muted:'#332016',accent:'#491e13'};

// Reuse the cover artwork and keep its two text areas independent.
export const cover = (theme,titleRow,rightRows=[],top=370,split=592) => p => {
  p.c=theme;
  p.source(0,0,1200);
  const title = titleRow ? p.row(titleRow)[1] : p.b.caption;
  const end=p.text(title.replace(/。$/,''),72,top,split-80,33,{weight:700,line:1.27});
  let y=rightRows.length?493:0;
  for(const n of rightRows) y=p.text(p.row(n)[1],split+35,y,1100-split,24,{line:1.4})+9;
  return Math.max(480, end+30, y+17);
};

export function testCover(p) {
  p.c=carbon;
  p.source(0,0,548,[0,0,548,480]);
  p.text(p.row(1)[1].replace(/。$/,''),71,349,488,33,{weight:700});
  const levels=p.row(2)[0].split(' · ');
  const zh=['模型检验','基于属性的测试','端到端测试','集成测试','单元测试','类型检查、静态检查和构建'];
  levels.forEach((name,i)=>{
    const x=721-27*i,y=24+76*i,w=1140-x;
    p.rect(x,y,w,66,i===2?'#df805a':'#252524',8);
    const color=i===2?'#181511':'#f3f2ec';
    p.text(name,x+19,y+5,w-32,19,{family:'mono',color,line:1.2});
    p.text(zh[i],x+19,y+29,w-32,22,{color,line:1.24});
  });
  return 504;
}

export function testPanel(p) {
  p.c=carbon;
  const {accent,muted}=p.c;
  // The right-hand demo and the highlighted layer belong to the corresponding English slide.
  p.source(0,0,1200,[0,0,1200,632]);
  const y=p.text(p.b.caption,67,561,488,32,{weight:700,color:accent,line:1.28});
  const bottom=p.text(p.row(1)[1],67,y+12,475,27,{line:1.47});
  let right=647;
  for(let n=2;n<=p.b.rows.length;n++) {
    right=p.text(p.row(n)[1],596,right,549,25,{line:1.44})+8;
  }
  const h=Math.max(right,bottom)+40;
  p.text('@addyosmani',876,h-36,276,17,{color:muted,align:'right'});
  return h;
}

export function pangram(p) {
  p.c=white;
  const [title,zh]=p.row(1);
  const [legend,description]=p.row(2);
  const counts=Array.from(legend.matchAll(/(\d+)%/g),m=>Number(m[1]));
  assert(counts.length===3 && counts.reduce((a,b)=>a+b)===100, p.b.file+' 比例错误');
  const t=p.text(title,44,31,580,38,{weight:700});
  p.text(zh.replace(/。$/,''),635,35,521,31,{align:'right',weight:700});
  const w=1112, colors=['#696b6b','#a4aaa7','#00bb78'];
  const barY=t+28;
  let x=44;
  counts.forEach((n,i)=>{
    if(!n)return;
    const len=w*n/100;
    p.rect(x,barY,len,21,colors[i],Math.min(9,len/2));
    x+=len;
  });
  const zhParts=description.replace(/。$/,'').split('，');
  const enParts=legend.split(' · ');
  assert(zhParts.length===3 && enParts.length===3,legend);
  counts.forEach((n,i)=>{
    const left=[44,379,809][i];
    p.dot(left+10,barY+67,10,colors[i]);
    p.text(enParts[i],left+34,barY+47,305,25,{weight:700});
    p.text(zhParts[i],left+34,barY+83,305,25,{color:'#474946'});
  });
  p.line(44,barY+143,1156,barY+143);
  const [en,cn]=p.row(3);
  const original=en.length>30 ? en : title.includes('Mostly')
    ? 'Analysis by Pangram suggests that this text was written with some AI assistance.'
    : 'Analysis by Pangram suggests that '+(title.startsWith('Fully')?'this text was':'most of this text was')+' written by a human.';
  const last=p.text(original,44,barY+164,1112,24,{color:'#5e615b'});
  return p.text(cn,44,last+5,1112,27)+35;
}

// Keep table cells and figures in the original order. A rule separates row groups, not languages.
export const bands = (cuts,theme=cream,options={}) => p => {
  p.c=theme;
  const {left=0,right=p.image.width,top=0,pad=0,compact=false}=options;
  let from=top,y=pad,next=1;
  const labelSize=compact?24:27;
  for(const spec of cuts) {
    const [bottom,count=1,cols=1]=Array.isArray(spec)?spec:[spec];
    const stop=bottom||p.image.height;
    if(stop>from)y=p.source(pad,y,1200-2*pad,[left,from,right,stop]);
    from=stop;
    if(!count)continue;
    const inset=pad+38, gap=28;
    const w=(1200-2*inset-gap*(cols-1))/cols;
    const start=y;
    const rows=[];
    for(let j=0;j<count;j++) {
      const [en,zh]=p.row(next++);
      rows.push({en,zh});
    }
    const tint=theme===night?'#282927':theme===sand?'#e9e2d3':'#f1f0e9';
    const op=p.ops.length;
    y+=15;
    for(let j=0;j<count;j+=cols) {
      const tops=[];
      for(let k=0;k<Math.min(cols,count-j);k++){
        const {en,zh}=rows[j+k];
        const x=inset+k*(w+gap);
        let topY=y;
        if(options.keys && en!==zh)topY=p.text(en,x,topY,w,21,{color:theme.accent,line:1.32})+3;
        tops.push(p.text(zh,x,topY,w,labelSize,{line:1.45}));
      }
      y=Math.max(...tops)+10;
    }
    y+=7;
    p.rect(pad,start,1200-pad*2,y-start,tint);
    p.ops.splice(op,0,p.ops.pop());
    if(from<p.image.height) p.line(pad,y,1200-pad,y,theme.rule);
  }
  if(from<p.image.height)y=p.source(pad,y,1200-2*pad,[left,from,right,p.image.height]);
  return y+pad;
};
