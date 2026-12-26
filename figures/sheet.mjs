// Typeset a standalone page from a figure's bilingual rows. Coordinates are in design pixels.
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import assert from 'node:assert/strict';

const families = new Set(GlobalFonts.families.map(f => f.family));
function choose(...names) {
  const available = names.find(name => families.has(name));
  if (!available) throw new Error('未找到可用字体，请安装 ' + names.join(' 或 '));
  return '"' + available + '"';
}
const han = choose('Hiragino Sans GB', 'Noto Sans CJK SC', 'Noto Sans SC', 'Microsoft YaHei', 'Source Han Sans SC');
const sans = choose('Arial', 'Liberation Sans', 'DejaVu Sans');
const mono = choose('Menlo', 'Consolas', 'DejaVu Sans Mono', 'Liberation Mono');
const serif = choose('Georgia', 'Times New Roman', 'Liberation Serif', 'DejaVu Serif');
const fallback = [han, '"Arial Unicode MS"', '"Zapf Dingbats"', '"Apple Symbols"', '"Segoe UI Symbol"', '"DejaVu Sans"'].join(',');
const measure = createCanvas(1,1).getContext('2d');
const face = (size, weight = 400, family = 'sans') =>
  weight + ' ' + size + 'px ' + ({sans, serif, mono})[family] + ',' + fallback;

export const paper = {bg:'#f7f6f0',ink:'#1d201e',muted:'#545750',rule:'#d6d6ca',fill:'#ffffff',
  accent:'#a73d1a',highlight:'#ef845d',tint:'#f9e4d6'};
export const night = {bg:'#171817',ink:'#f8f8f3',muted:'#c2c2bb',rule:'#454644',fill:'#242524',
  accent:'#ffa780',highlight:'#e58057',tint:'#3c2e28'};

function wrap(value, width) {
  const lines = [];
  const fits = s => measure.measureText(s).width <= width - 1;
  for (const paragraph of value.split('\n')) {
    // Keep short identifiers, decimals, units and closing punctuation on their line.
    const words = paragraph.match(/[（「《【“『(]*(?:(?:~?\/\.?|--?|\.)?[a-zA-Z0-9_$@]+(?:[./:'’_-][a-zA-Z0-9_$@]+)*%?(?:\s?(?:KB|MB|GB|毫秒|秒|分钟|小时))?|\s+|.)[。.，、；：!?！？）,”〕」』》】)\]]*/gu) || [];
    const start=lines.length;
    let line = '';
    for (let part of words) {
      if (!fits(line + part)) {
        if (line.trim()) lines.push(line.trimEnd());
        line = '';
        part = part.trimStart();
      }
      if (!fits(part)) {
        for (const ch of part) {
          if (!fits(line + ch)) { lines.push(line); line = ''; }
          line += ch;
        }
      } else line += part;
    }
    if (lines.length>start && /^\p{Script=Han}{1,2}[！，。？]?$/u.test(line)) {
      const tail=lines.at(-1).match(/\p{Script=Han}{2,3}$/u)?.[0];
      if (tail && fits(tail+line)) {
        lines[lines.length-1]=lines.at(-1).slice(0,-tail.length);
        line=tail+line;
      }
    }
    if (line.trim() || !paragraph) lines.push(line.trimEnd());
  }
  return lines;
}

export class Sheet {
  constructor(block, original, theme = paper, width = 1200) {
    this.b = block;
    this.image = original;
    this.c = theme;
    this.width = width;
    this.ops = [];
    this.labels = [];
    this.seen = new Set();
    this.bounds = [];
  }
  // Rows are numbered from 1 in the same order as the reader's transcript.
  row(n) {
    const row = this.b.rows[n-1];
    assert(row, this.b.file + ' 无图译行 ' + n);
    this.seen.add(n);
    return row;
  }
  rect(x,y,w,h,color,r=0) {
    this.ops.push(ctx=>{
      ctx.fillStyle=color;
      if (!r) ctx.fillRect(x,y,w,h);
      else { ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fill(); }
    });
  }
  path(points,color,stroke=0,dash=[]) {
    this.ops.push(ctx=>{
      ctx.beginPath();
      for (const [i,[x,y]] of points.entries()) i ? ctx.lineTo(x,y) : ctx.moveTo(x,y);
      if (stroke) {
        ctx.lineWidth=stroke; ctx.strokeStyle=color; ctx.setLineDash(dash);
        ctx.stroke(); ctx.setLineDash([]);
      } else { ctx.fillStyle=color; ctx.closePath(); ctx.fill(); }
    });
  }
  line(x,y,x2,y2,color=this.c.rule,width=1.5,dash=[]) {
    this.path([[x,y],[x2,y2]],color,width,dash);
  }
  dot(x,y,r,color) {
    this.ops.push(ctx=>{
      ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fillStyle=color; ctx.fill();
    });
  }
  // Place a source region without stretching it. Bounds are in the source's native coordinates.
  source(x,y,width,crop=[0,0,this.image.width,this.image.height]) {
    const [l,t,r,b] = crop;
    assert(l>=0 && t>=0 && r<=this.image.width && b<=this.image.height && r>l && b>t,
      this.b.file+' 原图区域越界 '+crop);
    const height=(b-t)*width/(r-l);
    this.bounds.push([x,y,x+width,y+height]);
    this.ops.push(ctx=>ctx.drawImage(this.image,l,t,r-l,b-t,x,y,width,height));
    return y+height;
  }
  text(str,x,y,w,size,options={}) {
    assert(str && w>0,this.b.file+' 缺少内容或可排版的宽度');
    const {color=this.c.ink, weight, family, align='left', line=1.38, measureOnly=false} = options;
    const font=face(size,weight,family);
    measure.font=font;
    const lines=wrap(str.replaceAll('🔴','●'),w);
    const step=Math.ceil(size*line);
    for (const [i,label] of lines.entries()) {
      if (!label || measureOnly) continue;
      const tw=measure.measureText(label).width;
      const left=align==='center'?x+(w-tw)/2:align==='right'?x+w-tw:x;
      const top=y+i*step+(step-size)/2;
      this.labels.push({label,x:left,y:top,r:left+tw,b:top+size});
      this.bounds.push([left,top,left+tw,top+size]);
      this.ops.push(ctx=>{
        ctx.font=font;
        ctx.fillStyle=color;
        ctx.fillText(label,left,top+size*.83);
        if(str.includes('🔴') && label.includes('●')) {
          ctx.fillStyle='#db4135';
          ctx.fillText('●',left+ctx.measureText(label.slice(0,label.indexOf('●'))).width,top+size*.83);
        }
      });
    }
    return y+lines.length*step;
  }
  pair(n,x,y,w,style={}) {
    const [en,zh]=Array.isArray(n)?n:this.row(n);
    const {english=21,chinese=27,gap=4,color=this.c.ink,muted=this.c.muted,
      family='sans',weight=400,align,measureOnly}=style;
    const bottom=this.text(en,x,y,w,english,{color:muted,family,weight,align,measureOnly,line:1.26});
    return this.text(zh,x,bottom+gap,w,chinese,{color,align,measureOnly,line:1.43});
  }
  // Paint the frame after laying out all text, so a long command cannot truncate the page.
  render(height, pixelWidth=1600) {
    const prefix=this.b.file+' ';
    for (let i=1;i<=this.b.rows.length;i++) assert(this.seen.has(i),prefix+'图译漏行 '+i);
    for (const [x,y,r,b] of this.bounds) {
      assert(x>=-0.5 && y>=-0.5 && r<=this.width+0.5 && b<=height+.5, prefix+'越界 '+[x,y,r,b]+' / '+height);
    }
    for (const [i,a] of this.labels.entries()) {
      for (let j=i+1;j<this.labels.length;j++) {
        const b=this.labels[j];
        if (a.x<b.r-1 && b.x<a.r-1 && a.y<b.b-1 && b.y<a.b-1) {
          throw new Error(prefix+'文字相交 '+a.label+' / '+b.label);
        }
      }
    }
    const scale=pixelWidth/this.width;
    const canvas=createCanvas(pixelWidth,Math.ceil(height*scale));
    const ctx=canvas.getContext('2d');
    ctx.fillStyle=this.c.bg; ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.scale(scale,scale);
    ctx.imageSmoothingEnabled=true; ctx.imageSmoothingQuality='high';
    for (const paint of this.ops) paint(ctx);
    return canvas;
  }
}
