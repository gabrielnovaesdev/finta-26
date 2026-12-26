// Run with node tests/fatia.cjs. Slice foundation: isolation, contact, drawing, camera, career and saves.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const files=['wardrobe.js','storage.js','progress.js','sound.js','audio.js','kit.js','athlete.js','arena.js','powers.js','ai.js','camera.js','show.js','pause.js','rivals.js','career.js','cup.js','training.js','hub.js','app.js'];
const source=files.map(file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')).join('\n');

// Strict drawing surface: any NaN, undefined colour or broken path fails the test.
const finite=(name,args)=>args.forEach(v=>assert(typeof v!=='number'||Number.isFinite(v),name+' got '+args));
const strict=(name,extra={})=>new Proxy(extra,{
    get:(o,k)=>k in o?o[k]:(...a)=>finite(name+'.'+String(k),a),
    set:(o,k,v)=>{assert(v!==undefined&&!Number.isNaN(v)&&!/undefined|NaN/.test(String(v)),name+'.'+String(k)+' = '+v);o[k]=v;return true}
});
class Path2D{constructor(d){if(d!==undefined)assert(!/undefined|NaN|Infinity/.test(d),'path '+d);return strict('path')}}
const gradient=()=>({addColorStop:(o,col)=>assert(o>=0&&o<=1&&/^(#|hsl|rgb)/.test(col),'stop '+o+' '+col)});
let transform=1;
const surface=()=>strict('ctx',{globalAlpha:1,createLinearGradient:(...a)=>(finite('gradient',a),gradient()),
    createRadialGradient:(...a)=>(finite('gradient',a),gradient()),getTransform:()=>({a:transform})});

function boot(search,store={}){
    const node={animate(){},addEventListener(){},style:{},getContext(){},classList:{remove(){},add(){}},play(){return Promise.resolve()}};
    const context={
        window:node,document:{getElementById:id=>id.startsWith('power-')?null:node,querySelectorAll:()=>[],addEventListener(){}},
        location:{search},URLSearchParams,Path2D,surface,mirror:v=>{transform=v},
        localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)}},reducedMotion:{matches:false},performance,
        console,assert,clearInterval(){},setTimeout(){},clearTimeout(){}
    };
    vm.createContext(context);
    vm.runInContext(source,context);
    return fn=>vm.runInContext('('+fn+')()',context);
}

const plain=boot(''),slice=boot('?fatia=1');

// Without the parameter nothing of the slice is active.
for(const search of ['','?fatia=0','?fatia','?outra=1'])boot(search)(()=>{
    assert.equal(SLICE,false);
    assert.equal(BODY.height,80);assert.equal(BODY.scale,.397*80/85);assert.equal(BODY.jump,6.8);assert.equal(BODY.ball,16);
    assert.equal(Kit.classic,undefined);assert.equal(botLevel(),BOT_LEVELS.normal);
});
console.log('PASS published game untouched without ?fatia=1');

// Drawn instep on the physics contact, for every active frame and both directions.
slice(()=>{
    for(const view of ['play','side'])for(let f=3;f<=7;f+=.25)for(const facing of [1,-1])for(const air of [null,-5,3]){
        const char={x:300,y:448,width:89,height:BODY.height,scale:BODY.scale,facing};
        const r=Athlete.rig(view,{frame:f,air,run:.6,gait:.3,bob:2}),[x,y]=r.legs[0].instep,p=Kit.foot(char,f);
        const drawn={x:char.x+char.width/2+facing*(x-128)*char.scale,y:char.y+char.height+(y-251)*char.scale};
        const gap=Math.hypot(drawn.x-p.x,drawn.y-p.y);
        assert(gap<=1.5,view+' frame '+f+' gap '+gap.toFixed(2));
        assert(Math.abs(r.shift)<=10,'hips step '+r.shift.toFixed(1)+' at '+f);
    }
});
console.log('PASS foot meets the physics contact');

// Bones keep their length and the planted foot does not skate.
slice(()=>{
    const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    for(let i=0;i<=60;i++)for(const pose of [{run:1,gait:i/60},{frame:i*17/60},{air:-6+i*.2},{land:i/60},{cheer:1},{sad:1}]){
        const r=Athlete.rig('side',pose);
        for(const leg of r.legs){
            assert(Math.abs(len(leg.hip,leg.knee)-46.5)<.6,'thigh '+JSON.stringify(pose));
            assert(Math.abs(len(leg.knee,leg.ankle)-41.5)<.6,'shin '+JSON.stringify(pose));
            assert(leg.ankle[1]<=251,'foot under the ground');
        }
    }
    const spots=[];
    for(let u=.01;u<Athlete.DUTY*.6;u+=.01){
        const r=Athlete.rig('play',{run:1,gait:u});
        spots.push(u*Athlete.CYCLE+(r.legs[0].ankle[0]-128)*BODY.scale);
    }
    assert(Math.max(...spots)-Math.min(...spots)<1,'skate '+(Math.max(...spots)-Math.min(...spots)));
});
console.log('PASS bones and planted foot');

// Every item of every category draws in every view, moving or not, facing both ways.
slice(()=>{
    const base={skin:3,gaze:0,shorts:0,body:0,hair:4,hairColor:'#ffd700',eyes:0,mouth:1,clothes:1,shoes:1,hat:0};
    let n=0;
    for(const side of [1,-1]){
        mirror(side);
        for(const {id,count} of CATEGORIES)for(let i=0;i<=count;i++)for(const view of ['front','quarter','play','side','back']){
            Kit.paint(surface(),{...base,[id]:i},view);n++;
        }
        for(const look of [base,{...base,...DEUS}])for(const view of ['front','quarter','play','side','back'])
            for(let f=0;f<18;f++)for(const extra of [{},{air:-4},{run:1,gait:f/18},{cheer:1},{sad:1,blink:true}]){Kit.paint(surface(),look,view,{frame:f,...extra});n++}
    }
    console.log('PASS draws every item',n);
});

// Vector hair: three sheets with the same nodes, blended by the turn of the head, and never the old drawing again.
slice(()=>{
    const old=[];const classic=Kit.classic;Kit.classic=(c,s,view,pose,part)=>old.push(part+s.hair);
    for(const view of ['front','quarter','play','side','back'])for(const hair of [1,8,10,11,15,2])Kit.paint(surface(),{skin:3,gaze:0,shorts:0,body:0,hair,hairColor:'#161d27',eyes:0,mouth:1,clothes:1,shoes:1,hat:0},view);
    Kit.classic=classic;
    assert(!old.includes('hair1')&&!old.includes('hair8')&&!old.includes('hair10')&&!old.includes('hair11')&&!old.includes('hair15')&&old.includes('hair2'),old.join());
    const room={1:[-76,80,92,268],8:[-120,108,44,268],10:[-92,104,54,270],11:[-134,130,124,338],15:[-144,142,84,308]};
    for(const [id,piece] of Object.entries(Athlete.VECTOR))for(const [ops,...sheets] of Object.values(piece)){
        const size=[...ops].reduce((n,o)=>n+(o==='Q'?4:o==='Z'?0:2),0);
        assert.equal(sheets.length,3);for(const s of sheets)assert.equal(s.length,size,'nodes');
        // Nothing leaves the frame approved for the piece.
        const [left,right,top,bottom]=room[id];
        for(const s of sheets)for(let i=0;i<size;i+=2)assert(s[i]>=left&&s[i]<=right&&s[i+1]>=top&&s[i+1]<=bottom,[id,s[i],s[i+1]].join());
    }
});
console.log('PASS vector hair blends its three sheets');

// Vector hats: same rules, over every kind of hair, and the other hats keep their drawing.
slice(()=>{
    const old=[];const classic=Kit.classic;Kit.classic=(c,s,view,pose,part)=>old.push(part+s.hat);
    for(const view of ['front','quarter','play','side','back'])for(const hat of [1,2,3,4])for(const hair of [0,1,4,8,10,11,15])Kit.paint(surface(),{skin:3,gaze:0,shorts:0,body:0,hair,hairColor:'#161d27',eyes:0,mouth:1,clothes:1,shoes:1,hat},view);
    Kit.classic=classic;
    for(const hat of [1,2,3])assert(!old.includes('hat'+hat),'old hat '+hat);assert(old.includes('hat4'));
    const room={1:[-132,66,166,244],2:[-72,134,112,216],3:[-74,66,90,202]};
    for(const [id,piece] of Object.entries(Athlete.HATS))for(const [ops,...sheets] of Object.values(piece)){
        const size=[...ops].reduce((n,o)=>n+(o==='Q'?4:o==='Z'?0:2),0),[left,right,top,bottom]=room[id];
        assert.equal(sheets.length,3);
        for(const s of sheets){assert.equal(s.length,size,'nodes');for(let i=0;i<size;i+=2)assert(s[i]>=left&&s[i]<=right&&s[i+1]>=top&&s[i+1]<=bottom,[id,s[i],s[i+1]].join())}
    }
});
console.log('PASS vector hats over every hair');

// Twelve glasses on three frames: names, ranks and saved ids stay, and the families follow the published ones.
slice(()=>{
    const old=[];const classic=Kit.classic;Kit.classic=(c,s,view,pose,part)=>old.push(part+s.eyes);
    for(const view of ['front','quarter','play','side','back'])for(let eyes=1;eyes<=12;eyes++)for(const [hair,hat] of [[0,0],[1,1],[8,0],[11,2],[15,3]])Kit.paint(surface(),{skin:3,gaze:0,shorts:0,body:0,hair,hairColor:'#161d27',eyes,mouth:1,clothes:1,shoes:1,hat},view);
    Kit.classic=classic;assert(!old.some(o=>o.startsWith('eyes')),old.join());
    const {names,count}=CATEGORIES.find(c=>c.id==='eyes');assert.equal(count,12);
    assert.equal(names.join('|'),'Solar|Carbono|Pop|Ácido|Oceano|Fogo|Gelo|Violeta|Polar|Rubi|Prisma|Órbita');
    assert.equal(names.map((_,i)=>grade('eyes',i+1)).join(''),'001112234456');
    for(let eyes=0;eyes<=12;eyes++)assert.equal(fitLook({...avatarState,eyes}).eyes,eyes);
    for(const piece of Object.values(Athlete.GLASSES))for(const [ops,...sheets] of Object.values(piece)){
        const size=[...ops].reduce((n,o)=>n+(o==='Q'?4:o==='Z'?0:2),0);assert.equal(sheets.length,3);
        for(const s of sheets){assert.equal(s.length,size,'nodes');for(let i=0;i<size;i+=2)assert(s[i]>=-84&&s[i]<=66&&s[i+1]>=203&&s[i+1]<=266,[s[i],s[i+1]].join())}
    }
});
console.log('PASS twelve glasses on three frames');

// The fifth goal ends the match at once, for either side, and every text says the same number.
slice(()=>{
    AudioSynth.play=AudioSynth.playKick=AudioSynth.playGoalSFX=()=>{};
    const due=[],after=Timers.after,end=endGameMatch;let ended=0;
    Timers.after=run=>{due.push(run)};endGameMatch=()=>{ended++;soccerState.active=false};
    for(const side of ['player','bot']){
        soccerState.active=true;soccerState.playerScore=soccerState.botScore=0;ended=0;
        for(let g=1;g<=GOALS_TO_WIN;g++){isGoalScored=false;triggerGoal(side);due.splice(0,1)[0]();due.length=0;assert.equal(ended,g===GOALS_TO_WIN?1:0,side+' goal '+g)}
    }
    Timers.after=after;endGameMatch=end;isGoalScored=isGameCountdown=false;
    assert.equal(GOALS_TO_WIN,5);assert(Pause.RULE.includes(GOALS_TO_WIN+' gols'));
});
console.log('PASS five goals end the match');

// Camera: ball and athletes stay in frame, or against the edge of the world.
slice(()=>{
    let seed=99;const rnd=(a,b)=>a+(b-a)*((seed=seed*16807%2147483647)/2147483647);
    const inside=(cam,st)=>{
        const box=Camera.subject(st),right=cam.left+1120/cam.zoom,top=540-540/cam.zoom,e=1e-6;
        assert(cam.zoom>=1&&cam.zoom<=Camera.MAX+e,'zoom '+cam.zoom);
        assert(cam.left>=-e&&right<=1120+e,'world');
        assert(cam.left<=Math.max(0,box.left-24)+e&&right>=Math.min(1120,box.right+24)-e,'side '+JSON.stringify([cam,box]));
        assert(top<=Math.max(0,box.top-24)+e,'top '+JSON.stringify([cam,box]));
    };
    const random=()=>({ball:{x:rnd(13,1107),y:rnd(13,527),radius:13},player:{x:rnd(10,1021),y:rnd(200,448),width:89},bot:{x:rnd(10,1021),y:rnd(200,448),width:89}});
    let cam={zoom:1,left:0};
    for(let i=0;i<2000;i++){const st=random();cam=Camera.step(cam,st,rnd(0,.05));inside(cam,st)}
    // It really closes in when the action is tight.
    const tight={ball:{x:560,y:500,radius:13},player:{x:470,y:448,width:89},bot:{x:590,y:448,width:89}};
    for(let i=0;i<600;i++)cam=Camera.step(cam,tight,1/60);
    assert(cam.zoom>Camera.MAX-.02,'zoom in '+cam.zoom);
});
console.log('PASS camera frames 2000 random states');

// The camera and the athlete drawing never feed back into the match.
slice(()=>{
    AudioSynth.playKick=AudioSynth.playGoalSFX=()=>{};AudioSynth.init=()=>{throw Error('silent')};
    Math.random=()=>.99;
    const s=soccerState,run=draw=>{
        s.active=true;s.timer=90;isGoalScored=isGameCountdown=false;s.difficulty='hard';s.rival=Rivals.choose('hard');
        Powers.reset(true);resetPositions();clearGameInput();seedBot(11);BotAI.mind.enabled=true;Camera.reset();
        s.player.look={...s.player.look,...DEUS,skin:3,body:0,mouth:1,hairColor:'#45ffe1'};s.bot.look=Rivals.dress(s.rival,{clothes:1});
        const log=[];
        for(let i=0;i<500&&!isGoalScored;i++){
            keys.KeyD=i%90<50;keys.KeyA=i%90>=60;if(i%70===20)bufferJump();if(i%45===5)triggerKick('player');
            updatePhysics();
            if(draw){const c=surface();Camera.apply(c,s,i*16,false);Athlete.match(c,s.player);Athlete.match(c,s.bot)}
            log.push([s.ball.x,s.ball.y,s.player.x,s.player.y,s.bot.x,s.bot.y,s.player.frame].join());
        }
        return log.join('|');
    };
    assert.equal(run(false),run(true));
});
console.log('PASS drawing never changes the match');

// Ladder: opens one step at a time, PROFISSIONAL is always the DEUS rival, old champions keep everything open.
slice(()=>{
    const ids=()=>Rivals.LADDER.map((r,i)=>Rivals.isOpen(i)?1:0).join('');
    Progress.reset();assert.equal(ids(),'1001');assert.equal(Rivals.choose('normal').id,'farol');
    Rivals.pick(Rivals.LADDER[2]);assert.equal(Rivals.choose('hard').id,'farol');
    Progress.climb(1);assert.equal(ids(),'1101');assert.equal(Rivals.choose('easy').id,'bigorna');
    Rivals.pick(Rivals.LADDER[0]);assert.equal(Rivals.choose('easy').id,'farol');
    Progress.climb(3);Rivals.pick(Rivals.LADDER[2]);assert.equal(Rivals.choose('hard').id,'mare');
    assert.equal(Rivals.choose('pro').id,'eclipse');
    Progress.reset();Progress.finish({result:'win',goals:1,powers:0,difficulty:'pro'});assert.equal(ids(),'1111');
    for(const r of Rivals.LADDER){
        assert.equal(Object.keys(fitLook({...r.look})).every(k=>r.look[k]===fitLook({...r.look})[k]),true,r.id);
        assert(Rivals.dress(r,{clothes:r.look.clothes}).clothes!==r.look.clothes,'same shirt '+r.id);
        // A style never makes a rival faster than the level allows.
        for(const level of Object.values(BOT_LEVELS)){
            const s=r.style(level);
            assert(!('speed' in s)&&!('reaction' in s)&&!('error' in s));
            assert(Object.values(s.pace||{}).every(v=>v>0&&v<=1));
        }
    }
    Progress.reset();
});
console.log('PASS ladder');

// Contracts: three different offers per night, paid once, and nothing changes without one.
slice(()=>{
    for(let n=0;n<12;n++)assert.equal(new Set(Career.offers(n).map(c=>c.id)).size,3);
    const win={result:'win',goals:3,conceded:1,powers:0,difficulty:'normal'};
    assert.equal(Career.settle(win),0);
    Career.sign('folga');assert.equal(Career.settle(win),Career.BONUS);assert.equal(Career.settle(win),0);
    Career.sign('artilheiro');assert.equal(Career.settle(win),0);
    const pays={seco:[win,{...win,powers:1}],muralha:[win,{...win,conceded:2}],artilheiro:[{...win,goals:4},win],folga:[win,{...win,conceded:2}],colecao:[{...win,powers:2},win]};
    for(const c of Career.CONTRACTS){assert(c.done(pays[c.id][0]),c.id);assert(!c.done(pays[c.id][1]),'not '+c.id)}
    assert(!Career.CONTRACTS[1].done({...win,result:'loss',conceded:1,goals:0}));
    Progress.reset();assert.equal(Progress.finish(win).gain,Math.round((100+45)*1.3));
    Progress.reset();assert.equal(Progress.finish({...win,bonus:60}).gain,Math.round((100+45+60)*1.3));
    Progress.reset();
});
console.log('PASS contracts');

// Old saves and exports survive both modes, and the ladder is an addition.
const old={nome:'ANTIGO',skin:12,gaze:13,shorts:13,body:13,hair:19,hairColor:'#45ffe1',eyes:12,mouth:12,clothes:14,shoes:15,hat:13,createdAt:'2026-05-22',updatedAt:'2026-05-22'};
const career={xp:6000,matches:9,wins:7,streak:2,best:4,proWins:1,owned:['hat:9']};
for(const search of ['','?fatia=1']){
    const store={'finta26.character':JSON.stringify(old),'finta26-progress':JSON.stringify(career)};
    const run=boot(search,store);
    run(`()=>{
        const old=${JSON.stringify(old)};
        assert.equal(JSON.stringify(fitLook({...old})),JSON.stringify(old));
        assert.equal(JSON.stringify(Progress.wearable(old)),JSON.stringify(old));
        assert.equal(Progress.data.xp,6000);assert(Progress.open(7));assert(Progress.unlocked('hat',9));
        Progress.climb(1);Progress.climb(0);assert.equal(Progress.data.rung,1);
    }`);
    assert.equal(store['finta26.character'],JSON.stringify(old));
    assert.deepEqual(JSON.parse(store['finta26-progress']),{...career,rung:1});
}
plain(()=>{assert.equal(CATEGORIES.map(c=>c.count).join(),'13,12,19,13,12,12,13,14,13,15')});
console.log('PASS saves, exports and career');
