import { createCanvas } from '@napi-rs/canvas';
import assert from 'node:assert/strict';
import { cream, white } from './panels.mjs';

// Column edges follow the source table. Keep the original English glyphs and code
// in each cell, remove unused space, then size the row for its tallest bilingual cell.
function cellReader(p) {
  const {width,height}=p.image;
  const ctx=createCanvas(width,height).getContext('2d');
  ctx.drawImage(p.image,0,0);
  const pixels=ctx.getImageData(0,0,width,height).data;
  return (left,top,right,bottom)=>{
    let l=right, t=bottom, r=left, b=top;
    for(let y=top+3;y<bottom-2;y++) for(let x=left+3;x<right-2;x++) {
      const pos=(y*width+x)*4;
      if(pixels[pos+3]<160 || pixels[pos+1]>181) continue;
      l=Math.min(l,x); r=Math.max(r,x); t=Math.min(t,y); b=Math.max(b,y);
    }
    if (r<l) return null;
    return [l-2,t-2,r+3,b+3];
  };
}

function table(p,xs,ys,rows,{theme=white,title,columns=xs}={}) {
  assert.equal(ys.length,rows.length+1);
  p.c=theme;
  const read=cellReader(p);
  const compact=xs.length>4;
  const labelSize=compact?23:25;
  const pad=compact?12:16;
  const rule=theme===white?'#cac6bb':'#d8d1c6';
  let y=29;
  if(title) {
    y=p.source(0,0,1200,[0,0,1200,130]);
    y=p.text(title,64,y-5,1072,34,{weight:700})+21;
  }
  for(const [i,labels] of rows.entries()){
    assert.equal(labels.length,xs.length-1,p.b.file+' 表格列数有变');
    const top=y;
    const cells=labels.map((label,j)=>{
      const x=columns[j]+pad;
      const w=columns[j+1]-columns[j]-pad*2;
      const region=read(xs[j],ys[i],xs[j+1],ys[i+1]);
      if (!region) {
        assert(!label,p.b.file+' 找不到英文单元格 '+[i,j]);
        return top;
      }
      const [l,,r]=region;
      const after=p.source(x,top+18,Math.min(w,r-l),region);
      // A command or pathname can stand on its own.
      return label ? p.text(label,x,after+10,w,labelSize,
        {weight:i===0?700:400,color:i===0?theme.accent:'#74341e',line:1.41}) : after;
    });
    y=Math.max(...cells)+20;
    p.line(columns[0],top,columns.at(-1),top,i===1?'#403e36':rule,i===1?2.6:1.4);
    if(theme===white)for(const edge of columns)p.line(edge,top,edge,y,rule);
  }
  p.line(columns[0],y,columns.at(-1),y,rule);
  return y+32;
}

const text=(p,i)=>p.row(i)[1].replace(/。$/,'');
const headings=p=>text(p,1).split('、');
const parts=(p,i,pattern)=>{
  const match=p.row(i)[1].match(pattern);
  assert(match,p.b.file+' 第 '+i+' 组译文无法对齐单元格');
  return match.slice(1);
};

export function safeguards(p) {
  return table(p,[25,600,1176],[17,77,166,256,346,436],[
    text(p,1).split('与'),...[2,3,4,5].map(i=>parts(p,i,/^(.+?)。(.+)$/u))
  ]);
}

export function multipliers(p) {
  return table(p,[34,257,480,703,927,1150],[24,142,320,530,799,1130],[
    headings(p),...[2,3,4,5].map(i=>parts(p,i,/^(\d+ 倍)。(.+。)要变的是(.+)，瓶颈(.+?)。(“.+”)$/u))
  ],{columns:[23,194,477,697,934,1177]});
}

export function constraints(p) {
  return table(p,[34,412,791,1170],[38,96,246,427,546],[
    headings(p),...[2,3,4].map(i=>parts(p,i,/^(.+?)。(“.+”)(.+)$/u))
  ]);
}

export function riskGrid(p) {
  const pairs=[1,2,3,4].map(i=>parts(p,i,/^(.+?)、(.+?)。(.+)$/u));
  return table(p,[32,412,793,1173],[30,95,339,490],[
    ['',pairs[0][1],pairs[1][1]],
    [pairs[0][0],pairs[0][2],pairs[1][2]],
    [pairs[2][0],pairs[2][2],pairs[3][2]]
  ],{columns:[32,224,700,1173]});
}

export function bottlenecks(p) {
  const cells=['把相关改动','让决策靠近','带着这些部门','明确各自','把省下来的'].map((key,i)=>{
    const [name,details]=parts(p,i+2,/^(.+?)。(.+)$/u);
    const cut=details.indexOf(key);
    assert(cut>0,p.b.file+' 无法定位第三列 '+key);
    return [name,details.slice(0,cut),details.slice(cut)];
  });
  return table(p,[56,425,794,1164],[40,97,242,389,535,682,798],[headings(p),...cells]);
}

export function levels(p) {
  const rows=[2,4,6,8].map(n=>[...parts(p,n,/^(\d+ 倍)的前提。(.+)$/u),p.row(n+1)[1]]);
  return table(p,[23,408,792,1177],[26,85,175,421,668,914],[headings(p),...rows],
    {columns:[26,228,706,1175]});
}

export function commands(p) {
  const rows=[2,3,4].map(n=>{
    const [request,where]=parts(p,n,/^(.+?)。运行 [^，]+，(.+)$/u);
    return [request,'',where];
  });
  const [request,where]=parts(p,5,/^通过 Claude Ship (.+?)。(.+)$/u);
  return table(p,[48,579,776,1151],[139,195,275,389,469,617],
    [headings(p),...rows,[request,'',where]],{theme:cream,title:'什么时候用哪条命令？'});
}

export function places(p) {
  const rows=[2,3,4,5].map(n=>{
    const [rule,readers]=parts(p,n,/^(.+?)，?写进 [^。]+。(.+)$/u);
    return [rule,'',readers];
  });
  return table(p,[48,327,798,1152],[139,195,344,493,607,752],[headings(p),...rows],
    {theme:cream,title:'这条规则应该写在哪里？'});
}

export function verdicts(p) {
  return table(p,[48,292,626,1152],[139,195,310,424,538,650],
    [headings(p),...[2,3,4,5].map(i=>parts(p,i,/^([^，]+)，(.+?)。(.+)$/u))],
    {theme:cream,title:'观察到评审结果后，该怎么做？'});
}

export function approvals(p) {
  return table(p,[10,151,746,1189],[4,70,229,387,505],
    [text(p,1).split(' / '),...[2,3,4].map(i=>text(p,i).split('。'))],{theme:{...cream,bg:'#f0efeb'}});
}
