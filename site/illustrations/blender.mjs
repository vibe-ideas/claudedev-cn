import { artwork, box, code, decoration, dot, drawing, fixed, panel, path, repeat } from './html.mjs';

// The photographs keep the original models, lighting and surface finishes.
// All captions, diagrams, measurements and terminal output are HTML.
const sheet = (cls, body) => panel('db ' + cls, body);
const title = (f, subtitle = false) => box('db-banner',
  f.label(0, 'db-title') + (subtitle ? f.label(1, 'db-subtitle') : ''));
const photo = f => (...args) => artwork(f.block, ...args);

function cover(f) {
  const art = photo(f);
  const axes = box('db-axes', drawing(86,68,path('M40 36V9','stroke="#4182ff"') +
    path('M40 36L74 48','stroke="#ff383b"') + path('M40 36L10 56','stroke="#82ce37"'),'') +
    fixed('Z','db-z') + fixed('Y','db-y') + fixed('X','db-x'));
  const stats = box('db-stats', repeat(3, i => f.label(i+2)));
  const wire = box('db-wire',
    box('db-wire-top', art(1252,0,520,315) + stats + axes) +
    f.label(5,'db-title') +
    box('db-wire-base', art(1252,457,509,543) +
      box('db-exploded', box('db-dims',f.label(6)+f.label(7)) + art(1936,455,411,202,'db-handle') +
        art(1770,658,710,342))));
  return sheet('db-cover db-split', box('db-print',
    box('db-cover-top',title(f,true)+art(733,0,515,246)) + art(0,246,1248,754)) + wire);
}

function connections(f) {
  const art = photo(f);
  const node = i => f.label(i, 'db-node');
  const link = s => decoration('db-link',s);
  const app = box('db-window', f.label(4,'db-menu') + box('db-outline',
    art(92,559,750,420) + box('db-objects',repeat(8, i=>f.label(i+5)))));
  const live = box('db-light db-column',f.label(2,'db-h') + f.label(3) + app +
    box('db-return',link('↕')) + box('db-chain',node(13) + link('↔') + node(14)));
  const terminal = box('db-terminal',code(f.en(17).replace(/^\$ /,'')) +
    f.label(18,'db-output') + art(1850,666,453,305));
  const batch = box('db-dark db-column',f.label(15,'db-h') + f.label(16) + terminal +
    box('db-loop',f.label(19)) + box('db-chain',node(20) + link('→') + node(21) + link('→') + node(22)));
  return sheet('db-connect',title(f,true) + box('db-split',live+batch));
}

function models(f) {
  const art = photo(f);
  const column = (i, image) => {
    const percent = f.en(i+2).match(/[\d.]+%$/)[0];
    return box('db-column ' + (i===1 ? 'db-orange' : 'db-dark'),
      fixed(f.en(i),'db-model') + f.label(i+1,'db-price') +
      '<div class="db-meter" aria-hidden="true"><i style="width:'+percent+'"></i></div>' +
      f.label(i+2,'db-bench') + box('db-jobs',box('db-tasks',repeat(4,j=>f.label(i+3+j))) + image));
  };
  return sheet('db-models',title(f) + box('db-split',column(1,art(650,764,548,494)) +
    column(8,art(1924,739,466,519))) + f.label(15,'db-foot'));
}

// Coordinates of the endpoints on the front elevation. On narrow sheets
// the seven callouts become a numbered key below the same drawing.
function blueprint(f) {
  const points = [[155,40,50],[116,168,203],[130,332,356],
    [628,93,47],[478,137,185],[590,201,323],[433,391,461]];
  const rect = (x,y,w,h,fill='#202023',r=0) =>
    '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>';
  const metal = '#cfcfcf', ivory = '#f2efe6', orange = '#ff5b10';
  const cone = x => '<circle cx="'+x+'" cy="331" r="81" fill="#0c0c0c" stroke="'+metal+'" stroke-width="21"/>';
  const cabinet = rect(116,24,526,32,metal) + rect(116,56,26,92) + rect(616,56,26,92) +
    repeat(5, i=>rect(267+i*46,128,40,20,i===4?orange:ivory,2)) +
    rect(90,148,580,315,orange,14) + rect(110,168,540,275) +
    rect(142,183,476,40,ivory,2) + rect(457,185,5,36,orange) +
    repeat(2, i=>cone(215+i*330) +
      dot(215+i*330,331,33,metal) + dot(347+i*66,267,17,metal)) +
    rect(321,311,118,92,ivory) + rect(338,336,84,34,'#333') +
    rect(142,463,79,26) + rect(539,463,79,26) +
    path('M90 504v18m0-9h228m124 0h228m0-9v18','stroke="'+orange+'" stroke-width="3"');
  const guides = points.map(([x,y,end],i) =>
    path('M'+x+' '+y+' L'+(i<3?1:759)+' '+end,'class="db-leader"') + dot(x,y,8,orange)).join('');
  const pin = (i, style) => '<i class="db-pin" aria-hidden="true" style="'+style+'">'+(i+1)+'</i>';
  const picture = box('db-cabinet',drawing(760,556,
    '<g stroke="white" stroke-width="1.6">'+cabinet+guides+'</g>') +
    points.map(([x,y],i)=>pin(i,'left:'+x/7.6+'%;top:'+y/5.56+'%')).join('') +
    f.label(9,'db-width'));
  const keys = points.map(([, ,end],i)=>
    '<div class="db-key '+(i<3?'db-left':'db-right')+'" style="top:'+end/5.56+'%">'+
    pin(i,'')+f.label(i+2)+'</div>').join('');
  return sheet('db-blueprint db-dark',title(f,true) + box('db-plan',picture+keys));
}

function stages(f) {
  const art = photo(f);
  const passes = repeat(3, i => {
    const n = 2 + i*2;
    const [index, en] = f.en(n).split('\n');
    const [, zh] = f.zh(n).split('\n');
    return box(['db-light','db-dark','db-orange'][i],
      fixed(index,'db-number') + art(800*i+2,522,796,657) +
      box('db-pass',f.label(n,'db-h',en,zh) + f.label(n+1)));
  });
  return sheet('db-stages',title(f,true) + box('db-trio',passes));
}

function gap(f) {
  const art = photo(f);
  return sheet('db-gap',title(f) + box('db-split',
    box('db-dark',art(0,229,1199,882) + box('db-orange',f.label(1)+f.label(2))) +
    box('db-light',art(1202,229,1198,882) + box('db-black',f.label(3)))));
}

function street(f) {
  const art = photo(f);
  const tile = (i, crop) => box('db-tile',art(...crop)+f.label(i));
  const scene = tile(1,[0,204,1589,940]) + box('db-details',
    tile(2,[1603,0,797,325]) + tile(3,[1603,413,797,325]) + tile(4,[1603,825,797,326]));
  return sheet('db-street',title(f) + box('db-montage',scene) +
    box('db-facts',repeat(5,i=>f.label(i+5))));
}

function related(f) {
  return sheet('db-related',box('db-reading',f.label(0) + f.label(1,'db-book') +
    f.label(2,'db-script') + f.label(3)) + box('db-cars',
    f.label(4) + photo(f)(605,60,595,420)));
}

export const blender = {
  'claude-blender/01': cover, 'claude-blender/02': connections,
  'claude-blender/03': models, 'claude-blender/04': blueprint,
  'claude-blender/05': stages, 'claude-blender/06': gap,
  'claude-blender/07': street, 'claude-blender/14': related
};
