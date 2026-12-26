import { paper } from './sheet.mjs';

// Original sidebar and main panel share an English heading. A section can have
// two or more tiles. Align each caption with its own tile even in a 2×2 layout.
// Coordinates are source pixels. Groups of numbers index the bilingual transcript.
const plans={
  3: {
    left:[[335,[2,3]],[498,[4]]],
    intro:5,right:[[343,[6],[7]],[498,[8],[9,10]]],footer:[11],loop:12
  },
  5: {
    left:[[250,[3]],[301,[4]],[360,[5]],[498,[6]]], lead:2,
    intro:7,right:[[498,[8,9,10]]],footer:[11]
  },
  7: {
    left:[[289,[2,3]],[369,[4]],[438,[5]],[498,[6]]],
    right:[[415,[7,8]],[498,[9,10]]],footer:[11,12]
  },
  9: {
    left:[[322,[2,3]],[498,[4]]],
    intro:5,right:[[389,[6,7,8]],[498,[9],[10],[11],[12]]],footer:[13]
  },
  11: {
    left:[[498,[2]]],
    intro:3,right:[[275,[4]],[314,[5]],[354,[6]],[403,[7]],[498,[8]]],footer:[9]
  },
  13: {
    left:[[368,[2,3]],[498,[4]]],
    intro:5,right:[[349,[6,7]],[498,[8,9,10]]],footer:[11]
  },
  15: {
    left:[[498,[2,3,4]]],
    intro:5,right:[[324,[6]],[381,[7]],[498,[8],[9],[10]]],footer:[11,12,13]
  },
  17: {
    left:[[454,[2,3,4]],[498,[5]]],
    intro:6,right:[[272,[7]],[331,[8]],[391,[9]],[498,[10],[11]]],footer:[12,13,14]
  },
  19: {
    left:[[286,[2]],[393,[3]],[498,[4]]],
    intro:5,right:[[436,[6]],[498,[7],[8]]],footer:[9,10,11]
  },
  21: {
    left:[[320,[2,3]],[498,[4,5]]],
    intro:6,right:[[292,[7]],[342,[8]],[498,[9],[10],[11],[12]]],footer:[13,14,15]
  },
  25: {
    left:[[422,[2,3,4,5]],[498,[6]]],
    intro:7,right:[[343,[8],[9]],[498,[10,11],[12,13]]],footer:[14,15,16]
  }
};

function labels(p,ns,x,y,w,size,options={}) {
  for(const [i,n] of ns.entries()){
    if(i)y+=10;
    y=p.text(p.row(n)[1],x,y,w,size,{line:1.42,...options});
  }
  return y;
}

function stack(p,rows,x,right,y,lead) {
  const w=right-x;
  let from=182;
  if(lead)y=labels(p,[lead],x,y,w,25,{weight:700})+16;
  for(const [bottom,...tiles] of rows){
    const count=tiles.length;
    if(from>182){
      p.line(x,y,right,y);
      y+=17;
    }
    y=p.source(x,y,w,[x,from,right,bottom])+12;
    const h=tiles.map((ns,i)=>{
      const gap=count>1?10:0;
      const left=x+w*i/count+gap;
      const width=w/count-gap*2;
      return labels(p,ns,left,y,width,count>2?21:24);
    });
    const end=Math.max(...h);
    for(let i=1;i<count;i++)p.line(x+w*i/count,y,x+w*i/count,end);
    y=end+19;
    from=bottom;
  }
  return y;
}

export function board(p) {
  p.c={...paper,bg:'#f7f5ef'};
  const id=Number(p.b.file.match(/figure-(\d+)/)[1]);
  const {left,right,lead,intro,footer,loop}=plans[id];
  const {ink,accent}=p.c;
  p.source(0,0,1200,[0,0,1200,131]);
  let y=p.text(p.row(1)[1],79,137,1055,33,{weight:700,line:1.31})+19;
  y=p.source(0,y,1200,[0,131,1200,182])+7;
  const a=stack(p,left,79,378,y,lead);
  const b=stack(p,right,422,1121,y,intro);
  const midpoint=Math.round((y+Math.min(a,b))/2);
  p.line(400,y,400,midpoint-22);
  p.line(400,midpoint+22,400,Math.max(a,b)-18);
  p.line(385,midpoint,415,midpoint,ink,2);
  p.path([[407,midpoint-7],[415,midpoint],[407,midpoint+7]],ink,2);
  y=Math.max(a,b);
  if(loop)y=labels(p,[loop],79,y,1042,24,{align:'center',color:accent})+8;
  y=p.source(0,y,1200,[0,498,1200,602]);
  const w=(1040-30*(footer.length-1))/footer.length;
  y=Math.max(...footer.map((n,i)=>labels(p,[n],80+i*(w+30),y+8,w,24)))+19;
  p.line(80,y,1120,y);
  y=p.source(0,y+6,1200,[0,602,1200,675]);
  return p.text(p.row(p.b.rows.length)[1],79,y-9,1042,22,{color:'#52534e',line:1.44})+31;
}
