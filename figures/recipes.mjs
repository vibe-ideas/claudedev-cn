import { night } from './sheet.mjs';
import { cloudDialog, locationMenu, pyramid, workflow } from './features.mjs';
import * as drawing from './diagrams.mjs';
import * as table from './tables.mjs';
import { bands, carbon, cover, cream, pangram, rust, testCover, testPanel, white } from './panels.mjs';
import { board } from './boards.mjs';
import { regions, panes, steps } from './regions.mjs';

// Keys are original filenames. Inserting a new figure never changes another figure's layout.
const layouts=new Map();
function add(slug, entries) {
  for (const [id,layout] of Object.entries(entries)) {
    const name=/^\d+$/.test(id)?'figure-'+id.padStart(2,'0'):id;
    layouts.set('assets/'+slug+'/'+name,layout);
  }
}
export function layoutFor(b) { return layouts.get(b.file.replace(/\.\w+$/,'')); }

// Row boundaries use pixels measured on the original, including the bottom rule.
// [bottom, rowCount, columns] pairs adjacent translations with the same original band.
add('software-singularity',{dots:drawing.scatter,planets:drawing.planets,leverage:drawing.trees});
add('claude-code-today',{
  1:regions(white,[
    [[60,43,1184,318],1,4],
    [[60,318,1184,507],5],[[60,507,1184,664],6,7],
    [[60,664,1184,799],8],[[60,799,1184,899],9],
    [[60,899,1184,1076],10,11],
    [[1184,43,1947,458],12,13],[[1184,458,1947,795],14,15],
    [[1184,795,1947,1184],16,17]
  ],{split:604}),
  2:locationMenu,
  3:bands([204,[516,2],651,719,867,0],white,{compact:true})
});
add('opus-5-6',{
  1:cover(rust,0,[1,2,3],339,561),
  2:bands([94,194,325,0]),
  3:bands([[234,3,3],0]),
  4:bands([[624,2,2],0]),
  5:bands([81,195,351,465,579,735,0])
});
add('agent-testing',{
  1:testCover,2:pyramid,3:testPanel,4:testPanel,5:testPanel,6:testPanel,7:testPanel,8:testPanel,9:pangram
});
add('building-apps',{
  1:cover(rust,1,[],379,592),
  2:regions(night,[
    [[0,0,561,236],1],[[0,236,561,376],2,3],[[0,376,561,491],4,5],
    [[0,491,561,783],6],[[561,0,1199,783],7]
  ]),
  3:regions(night,[
    [[230,0,812,178],1],[[230,178,812,319],2],[[230,319,812,501],3],
    [[812,0,1200,184],4],[[812,184,1200,289],5],[[812,289,1200,453],6],
    [[0,0,230,465],7]
  ],{split:520}),
  4:bands([[0,3,3]],cream,{keys:true}),
  5:bands([154,242,373,0],night),
  6:bands([[476,3,3],530,0],night),
  7:bands([140,[419,3,3],0],night,{left:244}),
  8:bands([[469,3,3],0],night),
  9:bands([59,228,497,547,[668,2],741,0],night,{compact:true}),
  10:bands([242,[467,2],0],night),
  11:regions(night,[
    [[0,0,702,410],1,3],[[0,410,702,633],4,5],
    [[702,0,1199,783],6]
  ]),
  12:bands([108,232,[507,2],0],night),
  13:bands([251,359,457,633,743,791,0],night,{left:276,right:1160}),
  14:bands([109,180,255,[376,2],523,0],night),
  15:regions(night,[
    [[224,0,707,270],1],[[224,270,707,401],2],[[224,401,707,563],3,4],
    [[707,0,1200,268],5],[[707,268,1200,566],6]
  ],{split:553}),
  16:bands([119,227,341,470,0],night),
  17:bands([59,230,375,425,472,547,[0,2]],night),
  18:pangram
});
add('good-writing',{1:cover(carbon,1,[2],389,648),2:pangram});
add('ambition',{
  1:cover(carbon,0,[1,2],380),
  2:drawing.factory,3:drawing.ambition,4:drawing.printing,6:drawing.ladder,
  9:drawing.tower,10:drawing.matrix,12:drawing.funnel,13:drawing.team,
  15:drawing.stock,17:drawing.checks,
  5:table.safeguards,7:table.multipliers,8:table.constraints,
  11:table.riskGrid,14:table.bottlenecks,16:table.levels,
  18:bands([139,[466,4],[0,2]],white),
  19:pangram
});
add('shipping',{
  1:cover(cream,0,[1],373),
  2:drawing.delivery,
  3:bands([119,[409,3,3],0]),
  4:bands([305,[463,2],[685,2],0],cream,{compact:true}),
  5:bands([151,233,415,482,709,0],white),
  6:bands([179,383,648,0],white),
  7:bands([[348,3,3],385,0]),
  8:table.commands,
  9:steps(cream,[[200,1],[380,2],[559,3],[737,4],[918,5],[1096,6],[0,7,8]]),
  10:drawing.responsibilities,
  11:table.places,
  12:bands([252,463,674,872,0]),
  13:table.verdicts,
  14:bands([[289,2],[531,2],[760,2],832,1100,0]),
  15:pangram
});
add('verification',{1:cover(carbon,1,[2],370),2:panes(white,453,3),3:pangram});
add('managing-agents',{1:cover(cream,1,[2],372),2:pangram});
add('overprompting',{
  1:cover(cream,1,[2],457),
  2:drawing.promptLoop,3:drawing.reduce,4:drawing.parallel
});
add('mods',{
  1:cover(cream,0,[1],368),2:drawing.hooks,3:bands([150,222,295,367,0]),
  4:bands([226,375,578,654,0],night),
  5:bands([380,527,641,821,0],night),
  6:bands([291,[420,4,2],497,549,652,0],night,{left:165,right:1035,top:126})
});
add('code-review',{
  1:cover(rust,1,[],384),
  3:drawing.layers,
  2:bands([127,263,396,479,562,655,767,869,919,1006,0],white,{compact:true}),
  4:table.approvals,
  5:drawing.incident,
  6:bands([126,264,408,0]),
  7:drawing.context
});
add('bigger-work',{
  1:cover(carbon,1,[2],383,639),
  2:workflow,
  3:board,5:board,7:board,9:board,11:board,13:board,15:board,
  17:board,19:board,20:cloudDialog,21:board,25:board,
  26:regions(night,[
    [[0,0,601,257],1,2],[[0,257,601,404],3,4],[[0,404,601,561],5,7],
    [[601,0,1200,883],8,10],[[0,744,601,883],11]
  ]),
  4:bands([220,317,370,466,594,0],night),
  6:bands([97,287,383,470,522,[663,3],916,0],night),
  8:bands([97,287,384,475,605,831,0],night),
  10:bands([93,335,518,646,744,843,979,0],night),
  12:bands([98,287,436,490,[640,3],800,0],night),
  14:bands([98,221,317,373,469,[564,2],[870,3],0],night),
  16:bands([98,287,437,523,658,0],night),
  18:bands([98,220,329,456,542,616,[764,2],0],night),
  22:bands([227,[470,2],573,[721,2],812,929,0],night),
  23:bands([[151,2],233,[415,3],482,[709,4],[0,3]],white),
  24:bands([206,304,[508,3],651,0],night),
  27:pangram
});
