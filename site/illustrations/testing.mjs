import { arrow, box, code, decoration, dot, drawing, fixed, pair, panel, path, repeat } from './html.mjs';

const names=['TLA+','property-based','end-to-end','integration','unit','types, lint, build'];
const labels=['TLA+','属性测试','端到端测试','集成测试','单元测试','类型检查、静态检查与构建'];
const definitions=[
  'Checks every possible order of steps in a system’s design',
  'Checks that a rule holds for many generated inputs',
  'Tests a complete user workflow in the running app',
  'Tests that separate parts work correctly together',
  'Tests isolated parts with known inputs and outputs',
  'Catches errors without running the code'
];
const credit = () => fixed('@addyosmani','test-credit');

function pyramid(f) {
  const rows = names.map((name,i)=>{
    const detail=pair(definitions[i],f.zh(i).split('。').filter(Boolean).at(-1)+'。','test-def');
    return `<div class="tier${i===2?' current':''}" style="--n:${i}">${pair(name,labels[i],'test-name')}${detail}</div>`;
  }).join('');
  return panel('coal pyramid',pair('[[Testing]] for coding agents','编程智能体的测试金字塔','pyr-title')+
    box('pyr-rows',rows)+credit());
}

function wedge(level) {
  return drawing(180,135,repeat(6,i=>{
    const x=90-i*15, y=i*22.5;
    return path(`M${x} ${y}H${180-x}l15 22.5H${x-15}Z`,
      `fill="${i===level?'#da7856':'#22211f'}" stroke="#625d58"`);
  }),'mini-pyr');
}

export function states(cls='') {
  const pts=[[18,120],[100,44],[100,196],[178,9],[178,85],[178,155],[178,231],[261,44],[261,120],[261,196]];
  return drawing(280,240,
    path('M18 120L100 44 178 9 261 44 178 85 100 44M18 120L100 196 178 155M100 196L178 231 261 196 178 155','stroke="#85827d"')+
    path('M178 85L261 120 178 155','stroke="#de7950" stroke-dasharray="1 4" stroke-width="2"')+
    pts.map(([x,y],i)=>dot(x,y,i===8?12:8,!i?'#fdfbf5':i===8?'#de7950':'#21201f')).join(''),cls);
}

const examples=[
  f=>box('test-state',states()+pair(f.en(1).split(' → ')[0],'起点')+pair('bad state','错误状态')),
  f=>box('generated-in',f.label(1,'rule-code')+pair('generated inputs','生成的输入','test-hint')+
    decoration('many-dots',repeat(40,()=>'<i></i>'))+
    box('coupon',pair(f.en(2).split(' · ')[1].split(' → ')[0],'没有商品，优惠券 1 美分')+
    pair('total = −1¢','总额为 −1 美分','test-bad'))),
  f=>box('test-shop',decoration('shop-bar','<i></i><i></i><i></i>')+
    box('shop-line',f.en(1).split(' → ').slice(0,3).map((s,i)=>pair(s,['找到商品','加入购物车','付款'][i])).join(arrow()))+
    pair('✓  Order confirmed','✓  订单已确认','test-confirm')),
  f=>box('test-wires',pair('checked here','检查位置','test-bad')+
    box('wire-top',f.en(1).split(' / ').slice(0,2).map((s,i)=>pair(s,['购物车','支付服务'][i])).join(decoration('wire-link')))+
    box('wire-bottom',pair('database','数据库'))),
  f=>box('test-unit',decoration('unit-dummy')+box('unit-flow',f.en(1).split(' → ').map(s=>fixed(s)).join(arrow()))+decoration('unit-dummy')),
  f=>box('test-ts',code('function total(cart) {\n  '+f.en(1)+'\n  return sum\n}')+
    f.label(2,'test-confirm')+pair(f.en(3),'执行了 0 行代码','ran-count'))
];

const conclusions=[
  ['TLA+ explores every path and finds the one that reaches a bad state','TLA+ 遍历所有路径，找出通往错误状态的那一条。'],
  ['The tool reduces a failing input to the simplest case that fails','工具把失败输入缩减到仍能触发错误的最简单情形。'],
  ['The test follows a user from the first click to order confirmation','测试跟着用户，从第一次点击一直到订单确认。'],
  ['The test checks how the cart and payment services exchange data','测试检查购物车和支付服务如何交换数据。'],
  ['The test gives one function a known input and checks its output','测试给一个函数传入已知输入，再检查它的输出。'],
  ['The type checker finds the error before the code runs','类型检查器在代码运行前就发现了错误。']
];
function testExample(f,level) {
  const title=names[level]+([2,3,4].includes(level)?' tests':'');
  return panel('coal test-layer',box('test-text',
    pair('Testing for coding agents','编程智能体测试','test-kicker')+
    pair(title,labels[level],'layer-name')+f.label(0,'layer-brief')+wedge(level))+
    box('test-demo',examples[level](f)+pair(...conclusions[level],'test-conclusion'))+credit());
}

export const tests={'agent-testing/02':pyramid,...Object.fromEntries(names.map((_,i)=>
  ['agent-testing/0'+(8-i),f=>testExample(f,i)]))};
