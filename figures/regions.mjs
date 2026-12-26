const sequence=(start,end)=>Array.from({length:end-start+1},(_,i)=>start+i);
const between=(a,b)=>Array.isArray(a)?a:sequence(a,b);
function captionRows(p,ns,x,y,w,{measureOnly=false}={}) {
  for(const [i,n] of ns.entries()) {
    const [,zh]=p.row(n);
    if(i>0) y+=13;
    y=p.text(zh,x,y,w,25,{line:1.42,measureOnly});
  }
  return y;
}

// Reflow a dense screenshot region by region. Each crop and its translated rows share
// one horizontal lane, with the source on the left and its matching text on the right.
export const regions = (theme,areas,{split=610}={})=>p=>{
  p.c=theme;
  let y=31;
  for(const [index,[box,start,end=start]] of areas.entries()) {
    const [x1,y1,x2,y2]=box;
    const w=Math.min(split,(y2-y1)/(x2-x1)>1.6?335:split);
    const h=(y2-y1)*w/(x2-x1);
    const x=split+53;
    if(index>0) {
      p.line(29,y,1171,y);
      y+=27;
    }
    const rows=between(start,end);
    const textHeight=captionRows(p,rows,x,0,1167-x,{measureOnly:true});
    const height=Math.max(h,textHeight);
    captionRows(p,rows,x,y+(height-textHeight)/2,1167-x);
    p.source(28+(split-w)/2,y+(height-h)/2,w,box);
    y+=height+27;
  }
  return y+4;
};

// Two distinct panes, each with its own reading order. Match the image border and
// align the translations beneath each pane. Keep explanatory caveats in the export.
export const panes = (theme,cut,n)=>p=>{
  p.c=theme;
  let y=p.source(0,0,1200)+25;
  const divider=Math.round(1200*cut/p.image.width);
  const a=captionRows(p,sequence(1,n-1),33,y,divider-60);
  const b=captionRows(p,sequence(n,p.b.rows.length),divider+29,y,1138-divider);
  y=Math.max(a,b);
  p.line(divider,p.image.height*1200/p.image.width+25,divider,y);
  return y+32;
};

export const steps = (theme,breaks) => p=>{
  p.c=theme;
  const w=p.image.width;
  let last=0;
  const areas=breaks.map(([bottom,first,end])=>{
    const box=[0,last,w,bottom||p.image.height];
    last=bottom;
    return [box,first,end??first];
  });
  return regions(theme,areas,{split:610})(p);
};

export function originalNote(p,y) {
  if(!p.b.note)return y;
  p.line(40,y,1160,y);
  return p.text(p.b.note,42,y+15,1116,22,{color:p.c.muted,line:1.5})+24;
}
