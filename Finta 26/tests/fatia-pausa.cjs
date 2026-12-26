// Run with node tests/fatia-pausa.cjs. The pause freezes the match on a fake clock and gives nothing away.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const files=['wardrobe.js','storage.js','progress.js','sound.js','audio.js','kit.js','athlete.js','arena.js','powers.js','ai.js','camera.js','show.js','pause.js','rivals.js','career.js','cup.js','training.js','hub.js','app.js'];
const source=files.map(file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')).join('\n');

const ctx=()=>new Proxy({},{get:(o,k)=>k in o?o[k]:k==='getTransform'?()=>({a:1}):()=>({addColorStop(){}}),set:(o,k,v)=>{o[k]=v;return true}});
// A page where every element accepts everything, and a clock moved by hand.
function boot(search='?fatia=1'){
    let now=1003.3,id=0; // off the frame grid, so a second never ties with a frame
    const jobs=new Map(),frames=new Map(),listeners={};
    const element=()=>{
        const known={style:{setProperty(){}},dataset:{},hidden:false,value:'60',innerText:'',textContent:'',classList:{add(){},remove(){},contains:()=>false}};
        return new Proxy(known,{get:(o,k)=>k in o?o[k]:k===Symbol.toPrimitive?()=>'':['querySelector','cloneNode'].includes(k)?()=>element():k==='querySelectorAll'?()=>[]:k==='getContext'?ctx:()=>{},set:(o,k,v)=>{o[k]=v;return true}});
    };
    const nodes={},get=name=>name.startsWith('power-')?null:nodes[name]??=element();
    get('map-choice').value='0';
    const later=(run,ms,a,every)=>{jobs.set(++id,{run,at:now+ms,a,every:every?ms:0});return id};
    const listen=(name,run)=>(listeners[name]??=[]).push(run);
    const context={
        window:{addEventListener:listen,scrollTo(){}},document:{getElementById:get,querySelector:()=>element(),querySelectorAll:()=>[],createElement:element,addEventListener:listen},
        location:{search},URLSearchParams,Path2D:class{constructor(){return ctx()}},localStorage:{getItem:()=>null,setItem(){}},reducedMotion:{matches:true},
        performance:{now:()=>now},console,assert,botSeed:0,
        setTimeout:(run,ms,a)=>later(run,ms,a),setInterval:(run,ms)=>later(run,ms,undefined,true),
        clearTimeout:x=>jobs.delete(x),clearInterval:x=>jobs.delete(x),
        requestAnimationFrame:run=>{frames.set(++id,run);return id},cancelAnimationFrame:x=>frames.delete(x),
        // Frames at 60 Hz, timers at their own instant between them.
        advance(ms){
            const end=now+ms;
            while(now<end){
                const next=Math.min(end,(Math.floor(now*60/1000+1e-6)+1)*1000/60);
                for(;;){
                    const due=[...jobs].filter(([,j])=>j.at<=next).sort((a,b)=>a[1].at-b[1].at||a[0]-b[0])[0];
                    if(!due)break;
                    const [key,j]=due;now=Math.max(now,j.at);
                    if(j.every)j.at+=j.every;else jobs.delete(key);
                    j.run(j.a);
                }
                now=next;
                const run=[...frames.values()];frames.clear();
                for(const f of run)f(now);
            }
        },
        press(code,extra={}){
            const e={code,repeat:false,prevented:false,preventDefault(){this.prevented=true},...extra};
            for(const run of listeners.keydown)run(e);return e.prevented;
        },
        release(code){for(const run of listeners.keyup)run({code})},
        pending:()=>jobs.size,nodes:get
    };
    vm.createContext(context);
    vm.runInContext(source+'\ndrawSoccerScene=()=>{};renderCareer=()=>{};showScreen=()=>{};botSeed=7;seedBot=(f=>()=>f(botSeed))(seedBot);',context);
    return fn=>vm.runInContext('('+fn+')()',context);
}
const start=()=>{soccerState.difficulty='normal';startHeadSoccerGame()};
const shot=()=>JSON.stringify({a:soccerState,p:Powers.state,cd:isGameCountdown,g:isGoalScored,r:physicsRemainder});

// Countdown: the number keeps the part of the second already spent.
let run=boot();run(start);
run(()=>{
    const text=()=>nodes('game-countdown').innerText;
    advance(1400);assert.equal(text(),2);
    press('Escape');assert.equal(Pause.state,'on');
    advance(30000);assert.equal(text(),2);assert.equal(isGameCountdown,true);assert.equal(gameLoopId,null);
    press('Escape');assert.equal(Pause.state,'off','no extra wait during the countdown');
    advance(590);assert.equal(text(),2,'too early');
    advance(20);assert.equal(text(),1,'too late');
    advance(1000);assert.equal(text(),'GO!');advance(1000);assert.equal(isGameCountdown,false);
});
console.log('PASS pause during the countdown');

// Live play: nothing moves, the clock keeps its fraction and the loop does not catch up.
run(`()=>{const shot=${shot};
    advance(2600);assert.equal(soccerState.timer,58);
    press('KeyD');advance(200);
    press('KeyP');const before=shot();
    advance(45000);assert.equal(shot(),before);assert.equal(soccerState.timer,58);
    // No action goes through, by key or by touch.
    press('KeyW');press('Space');bufferJump();triggerKick('player');advance(100);assert.equal(shot(),before);
    press('KeyP');assert.equal(Pause.state,'back');advance(690);assert.equal(shot(),before,'still during the return');
    advance(20);assert.equal(Pause.state,'off');
    const x=soccerState.player.x;advance(100);
    assert(soccerState.player.x>x&&soccerState.player.x-x<45,'held key goes on, without a jump ahead: '+(soccerState.player.x-x));
    // 2.6 s + 0.2 s before, about 0.11 s after: the third second ends in 90 ms.
    assert.equal(soccerState.timer,58);advance(100);assert.equal(soccerState.timer,57);
    release('KeyD');
}`);
console.log('PASS pause during live play');

// Goal break and the last goal: the rest of the break comes after the pause.
run(()=>{
    triggerGoal('player');advance(700);press('Escape');const from=goalStart;
    advance(20000);assert.equal(isGoalScored,true);assert.equal(soccerState.playerScore,1);
    press('Escape');assert.equal(Pause.state,'off');assert.equal(Math.round(goalStart-from),20000,'confetti goes on');
    advance(480);assert.equal(isGoalScored,true);advance(40);assert.equal(isGoalScored,false);assert.equal(isGameCountdown,true);
    advance(1500);assert.equal(isGameCountdown,false);
    soccerState.playerScore=4;triggerGoal('player');advance(300);press('Escape');advance(9000);
    assert.equal(soccerState.active,true);press('Escape');advance(1000);assert.equal(soccerState.active,false,'match ends after the pause');
    const xp=Progress.data.matches;press('Escape');assert.equal(Pause.state,'off','nothing to pause after the end');
    advance(20000);assert.equal(Progress.data.matches,xp,'ends once');assert.equal(pending(),0);
});
console.log('PASS pause during the goal break and at the end');

// The same match with pauses in it is the same match: every step up to the first goal, and the clock within one step.
const trace=(seed,pauses)=>{
    const run=boot();run(`()=>{botSeed=${seed}}`);run(start);
    return run(`()=>{
        const log=[],clock=[],real=updatePhysics;Math.random=()=>.4;let used=0;
        updatePhysics=()=>{real();log.push([soccerState.player.x,soccerState.player.y,soccerState.bot.x,soccerState.bot.y,soccerState.ball.x,soccerState.ball.y].join());clock.push(soccerState.timer)};
        const until=n=>{while(log.length<n&&!isGoalScored)advance(1000/60)};
        const plan=[[0,()=>press('KeyD')],[18,()=>press('KeyW')],[27,()=>press('Space')],[42,()=>release('KeyD')],[50,()=>press('KeyA')],[74,()=>release('KeyA')]];
        until(1);
        for(let i=0;i<24;i++)for(const [at,act] of plan){
            until(1+i*80+at);if(isGoalScored)return {log,clock,used};act();
            // At odd instants, inside a frame, and with a key held.
            if(${pauses}&&(i*6+at)%5===2){used++;advance(5+i%9);press('Escape');advance(1234.5+i*77);press('Escape');while(Pause.frozen)advance(1)}
        }
        return {log,clock,used};
    }`);
};
for(const seed of [7,8,9,10]){
    const plain=trace(seed,false),paused=trace(seed,true),n=Math.min(plain.log.length,paused.log.length);
    assert(Math.abs(plain.log.length-paused.log.length)<=1,plain.log.length+' '+paused.log.length);
    for(let i=0;i<n;i++)assert.equal(paused.log[i],plain.log[i],'seed '+seed+' step '+i);
    for(let i=1;i<n-1;i++)assert(paused.clock[i]<=plain.clock[i-1]&&paused.clock[i]>=plain.clock[i+1],'clock at '+i);
    console.log('seed',seed,'steps',n,'pauses',paused.used);assert(paused.used>0);
}
console.log('PASS a paused match is the same match');

// Leaving from the pause cancels everything; losing the window pauses alone; modifiers and repeats do not toggle.
run=boot();run(start);
run(()=>{
    advance(5000);
    press('Escape');press('Escape',{repeat:true});assert.equal(Pause.state,'on');
    press('KeyP',{ctrlKey:true});assert.equal(Pause.state,'on');
    assert.equal(press('Space'),false,'Space must reach the focused button');
    soccerState.active=false;cancelRoundTimers();
    assert.equal(Pause.state,'off');assert.equal(pending(),0);advance(5000);assert.equal(gameLoopId,null);
    startHeadSoccerGame();advance(4500);assert.equal(isGameCountdown,false);assert.equal(soccerState.timer,60);
    // Pause again while it is about to go on.
    Pause.open();Pause.close();advance(300);Pause.open();advance(3000);assert.equal(Pause.state,'on');assert.equal(soccerState.timer,60);
    Pause.close();advance(720);advance(520);assert.equal(soccerState.timer,59);
});
console.log('PASS leaving, repeats and pausing on the way back');

// The published game has no pause at all.
run=boot('');run(start);
run(()=>{
    assert.equal(SLICE,false);advance(4200);const before=soccerState.timer;
    press('Escape');press('KeyP');assert.equal(Pause.state,'off');advance(3000);assert.equal(soccerState.timer,before-3);
});
console.log('PASS published game ignores the pause keys');
