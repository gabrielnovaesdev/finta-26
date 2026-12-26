// Run with node tests/fatia-partida.cjs. The whole rule suite of match.cjs, played with the slice body.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const source=['wardrobe.js','storage.js','progress.js','sound.js','audio.js','kit.js','athlete.js','arena.js','powers.js','ai.js','camera.js','show.js','pause.js','rivals.js','career.js','cup.js','training.js','hub.js','app.js'].map(read).join('\n');
let suite=read('tests/match.cjs').replace(/\r\n/g,'\n');
suite=suite.slice(suite.indexOf('function suite(){'));
// Two literals of the published body appear in the suite: ball at rest and jump speed.
for(const [from,to,times] of [['524','(PITCH_GROUND_Y-BODY.ball)',10],['6.8*','BODY.jump*',1]]){
    assert.equal(suite.split(from).length-1,times,'match.cjs changed around '+from);
    suite=suite.split(from).join(to);
}
const lines=[];
const node={animate(){},addEventListener(){},style:{},getContext(){},classList:{remove(){},add(){}},play(){return Promise.resolve()}};
const context={
    window:node,document:{getElementById:id=>id.startsWith('power-')?null:node,querySelectorAll:()=>[],addEventListener(){}},
    location:{search:'?fatia=1'},URLSearchParams,
    localStorage:{getItem:()=>null,setItem(){}},reducedMotion:{matches:false},performance,
    console:{log:(...a)=>{lines.push(a.join(' '));console.log(...a)}},assert,clearInterval(){},setTimeout(){},clearTimeout(){}
};
vm.runInNewContext(source+"\nassert.equal(BODY.height,92);assert.equal(soccerState.ball.radius,13);\n("+suite+')()',context);
// Balance: saves per level stay within five of the published game and keep their order.
const published={easy:19,normal:30,hard:37,pro:41};
const now=JSON.parse(lines.find(l=>l.includes('saves on target')).match(/\{.*\}/)[0]);
for(const level in published)assert(Math.abs(now[level]-published[level])<=5,level+' '+JSON.stringify(now));
assert(now.easy<now.normal&&now.normal<now.hard&&now.hard<=now.pro,JSON.stringify(now));
console.log('PASS slice balance against the published game');
