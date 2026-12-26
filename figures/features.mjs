import { night, paper } from './sheet.mjs';
import assert from 'node:assert/strict';

export function pyramid(p) {
  p.c=night;
  const {ink,muted,highlight}=p.c;
  p.text('Testing for coding agents',52,26,900,39,{family:'serif'});
  p.text(p.b.caption,52,85,990,44,{weight:700});
  p.rect(54,165,86,4,highlight);
  const details=[
    'Checks every possible order of steps in a system’s design',
    'Checks that a rule holds for many generated inputs',
    'Tests a complete user workflow in the running app',
    'Checks that separate parts work correctly together',
    'Tests isolated parts with known inputs and outputs',
    'Catches errors without running the code'
  ];
  const center=300, top=210, stride=125;
  for(let i=0;i<6;i++){
    const [label,zh]=p.row(i+1);
    const y=top+i*stride, a=i*45, b=a+45;
    const active=i===2;
    const shape=[[center-a,y],[center+a,y],[center+b,y+stride],[center-b,y+stride],[center-a,y]];
    p.path(shape,active?highlight:'#212221');
    p.path(shape,'#696965',1.5);
    const short=label==='Property-based';
    const area=Math.max(74,2*a+32);
    p.text(short?'Property-\nbased':label,center-area/2,
      y+([78,37,45,45,45,45][i]),area, i===1?21:23,
      {align:'center',family:'serif',color:active?'#121410':ink,line:1.17});
    p.line(center+a+36,y+60,596,y+60,active?highlight:'#777973',1.4,[4,7]);
    p.dot(599,y+60,4,active?highlight:'#888a82');
    const t=p.text(details[i],620,y+2,538,20,{color:active?'#ffbb96':muted,line:1.2});
    p.text(zh,620,t+5,538,24,{color:ink,line:1.32});
  }
  p.text('Addy Osmani',900,963,250,18,{align:'right',color:muted});
  return 1010;
}

// Match the three work areas and the feedback loop in the original diagram.
export function workflow(p) {
  p.c=paper;
  const {ink,rule,accent}=p.c;
  const col=356, start=42;
  const xs=[start,422,802];
  const [title,translation]=p.row(1);
  const [category,author,heading]=title.split(' · ');
  p.text(category.toUpperCase(),42,22,470,18,{family:'mono',color:accent});
  p.text(author.toUpperCase(),790,22,368,18,{align:'right',family:'mono'});
  p.text(heading,40,48,1100,43,{family:'serif'});
  const zhTitle=translation.replace(/^我的工作方式。Addy Osmani 介绍自己/,'我').replace(/。$/,'');
  p.text(zhTitle,42,112,1116,39,{weight:700});
  const top=195;
  [2,7,12].forEach((r,i)=>{
    let [en,zh]=p.row(r);
    if(r===12){en=en.split(' · ')[0]; zh=zh.split('。')[0];}
    const x=xs[i];
    p.rect(x,top+7,18,18,i===1?'#da744a':ink,i===1?4:10);
    p.text(en,x+28,top,col-25,21,{family:'serif'});
    p.text(zh.replace(/。$/,''),x+28,top+34,col-25,25,{weight:700});
  });
  const y=288;
  // The transcript groups the third and fourth tasks in one row, while the
  // original diagram gives each of its five trials a separate status.
  const [pairEN,pairZH]=p.row(10);
  const taskNames=pairEN.split(' · ');
  const results=pairZH.split('。').filter(Boolean);
  assert(taskNames.length===2 && results.length===2,p.b.file+' 第 10 组应包含两项任务');
  const splitTasks=taskNames.map((name,i)=>[name,results[i]+'。']);
  const sections=[[3,4,5,6],[8,9,...splitTasks,11],[13,14,15,16]];
  const heights=sections.map((rows,i)=>{
    const w=col-(i===1?68:42);
    return rows.map(n=>p.pair(n,0,0,w,{english:19,chinese:23,measureOnly:true}));
  });
  const extras=[0,0,194];
  const h=Math.max(...heights.map((v,i)=>v.reduce((a,b)=>a+b,0)+extras[i]+(i===1?240:161)));
  for(let i=0;i<3;i++){
    const x=xs[i];
    p.rect(x,y,col,h,i===1?'#f3cbb5':'#fff',15);
    const pad=i===1?34:21;
    let cy=y+20;
    if(i===2) {
      const [en,zh]=p.row(12);
      const bottom=p.text(en.split(' · ').slice(1).join(' · '),x+pad,cy,col-pad*2,18,{color:'#575852'});
      p.rect(x+pad,bottom+9,295,12,'#c2c2b8',4);
      p.rect(x+pad,bottom+30,115,12,'#da784f',4);
      p.line(x+pad+142,bottom+5,x+pad+142,bottom+49,ink,1.6,[4,3]);
      cy=p.text(zh.slice(zh.indexOf('。')+1),x+pad,bottom+55,col-pad*2,23)+12;
      p.line(x+pad,cy,x+col-pad,cy,rule);
      cy+=14;
    }
    const hs=heights[i];
    const gap=(y+h-20-cy-hs.reduce((a,b)=>a+b,0))/(hs.length-1);
    const first=cy+14;
    sections[i].forEach((n,j)=>{
      if(i===1){
        if(j===hs.length-1) p.line(x+11,first,x+11,cy+14,'#b64d26',1.6);
        p.rect(x+21,cy-11,col-30,hs[j]+24,'#fff',9);
        p.line(x+10,cy+14,x+21,cy+14,'#a53e1a',1.8);
        p.dot(x+11,cy+14,4,'#b64d26');
      }else if(j>0)p.line(x+pad,cy-gap/2,x+col-pad,cy-gap/2,rule);
      cy=p.pair(n,x+pad,cy,col-2*pad,{english:19,chinese:23,muted:i===1?'#9a401e':'#535650'})+gap;
    });
  }
  for(const x of [398,778]){
    p.line(x+1,y+h/2,x+21,y+h/2,ink,2);
    p.path([[x+14,y+h/2-6],[x+21,y+h/2],[x+14,y+h/2+6]],ink,2);
  }
  const foot=y+h+40;
  for(const [x,direction] of [[220,-1],[980,1]]){
    const tip=direction===1?foot-5:foot-35;
    p.line(x,foot-36,x,foot-4,ink,2);
    p.path([[x-6,tip-direction*7],[x,tip],[x+6,tip-direction*7]],ink,2);
  }
  const dims=[230,268,260,245];
  const style={english:18,chinese:22,muted:'#e8d9c9',color:'#fff'};
  const height=Math.max(...dims.map((w,i)=>p.pair(17+i,0,0,w,{...style,measureOnly:true})))+42;
  p.rect(42,foot,1116,height,'#242521',14);
  let x=62;
  dims.forEach((w,i)=>{
    if(i)p.line(x-12,foot+20,x-12,foot+height-20,'#595a56');
    p.pair(i+17,x,foot+19,w,style);
    x+=w+24;
  });
  return p.pair(21,44,foot+height+22,1110,{english:18,chinese:21})+30;
}

export function locationMenu(p) {
  p.c={...paper,bg:'#fff'};
  // Keep the original controls, menu icons and keyboard affordances in their own column.
  const bottom=p.source(0,0,672,[0,0,672,424]);
  p.line(699,58,699,381,'#dfdfdc');
  p.text('选择运行位置',736,60,410,35,{weight:700});
  [1,2,3].forEach((n,i)=>{
    p.text(p.row(n)[1],736,205+i*56,451,26,{color:i===0?'#1b5aab':'#1d201e'});
  });
  return bottom;
}

// The modal obscures the failure rate. Keep the fragment and its ellipses
// separate from what the confirmation dialog actually says.
export function cloudDialog(p) {
  p.c={...night,bg:'#0d0d0d'};
  let y=p.source(0,0,1200,[0,0,1200,74]);
  y=p.text(p.row(1)[1],42,y+14,1116,26,{color:p.c.muted});
  y=p.source(0,y,1200,[0,74,1200,190]);
  y=p.text(p.row(2)[1],45,y+8,1110,27,{align:'right'})+34;
  y=p.pair(3,46,y,1108,{english:22,chinese:24,color:p.c.muted,muted:'#b0b2b1'})+36;
  const style={english:24,chinese:27,muted:'#d0d1d0'};
  const copy=(top,measureOnly)=>{
    let end=p.pair(4,141,top,918,{english:28,chinese:32,weight:700,muted:'#fff',measureOnly});
    for(const n of [5,6,7])end=p.pair(n,141,end+26,918,{...style,measureOnly});
    return end;
  };
  const bottom=copy(y+38,true);
  p.rect(98,y,1004,bottom-y+178,'#30302f',28);
  copy(y+38,false);
  const [en,zh]=p.row(8);
  const buttons=en.split(' / '), labels=zh.replace(/。$/,'').split('／');
  assert.equal(buttons.length,2);
  assert.equal(labels.length,2);
  for(const i of [0,1]){
    const x=i===0?556:740,w=i===0?166:320;
    const color=i===0?'#fff':'#181919';
    p.rect(x,bottom+42,w,92,i===0?'#505150':'#f4f4f1',16);
    p.pair([buttons[i],labels[i]],x+5,bottom+53,w-10,{align:'center',english:22,chinese:24,muted:color,color});
  }
  y=p.source(0,bottom+179,1200,[0,770,1200,p.image.height]);
  return p.text(p.row(9)[1],44,y+10,1112,24,{color:p.c.muted})+25;
}
