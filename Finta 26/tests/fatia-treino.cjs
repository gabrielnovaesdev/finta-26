// Run with node tests/fatia-treino.cjs. Training played by keys on the match physics, and fast balls against the frame.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const source=['wardrobe.js','storage.js','progress.js','sound.js','audio.js','kit.js','athlete.js','arena.js','powers.js','ai.js','camera.js','show.js','pause.js','rivals.js','career.js','cup.js','training.js','hub.js','app.js'].map(read).join('\n');
function world(){
    const store=new Map(),due=[];
    const node=()=>({animate(){},addEventListener(){},focus(){},append(){},replaceChildren(){},setAttribute(){},style:{setProperty(){}},dataset:{},getContext(){},classList:{remove(){},add(){}},play(){return Promise.resolve()}});
    const context={
        window:node(),location:{search:'?fatia=1'},URLSearchParams,assert,console,due,store,performance,
        document:{getElementById:id=>id.startsWith('power-')?null:node(),querySelectorAll:()=>[],addEventListener(){},createElement:node,querySelector:node},
        localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},
        reducedMotion:{matches:true},clearInterval(){},clearTimeout(){},setTimeout(){},requestAnimationFrame(){return 1},cancelAnimationFrame(){}
    };
    context.window.scrollTo=()=>{};
    // Page wiring stays out: no querySelector while the files load.
    const {querySelector}=context.document;delete context.document.querySelector;
    vm.createContext(context);
    vm.runInContext(source+`
;AudioSynth.play=AudioSynth.playKick=AudioSynth.playGoalSFX=()=>{};
Timers.after=(run,ms)=>{const t={run,ms};due.push(t);return t};Timers.clear=t=>{const i=due.indexOf(t);if(i>=0)due.splice(i,1)};
drawSoccerScene=()=>{};gameCanvas={focus(){},addEventListener(){}};
const {ball:B,player:P,bot:R}=soccerState,mid=()=>P.x+P.width/2;
const flush=()=>{for(const t of due.splice(0))t.run()};`,context);
    context.document.querySelector=querySelector;
    return code=>vm.runInContext('(()=>{'+code+'})()',context);
}
const test=(name,run)=>{run();console.log('PASS '+name)};

// A plain player: walks, jumps and kicks with the same calls the keyboard makes.
const PLAYER=`
const log=[];
function walk(x,slack=4){keys={};const d=x-mid();if(Math.abs(d)>slack)keys[d>0?'KeyD':'KeyA']=true}
function play(task,limit,act){let n=0;while(Training.task===task&&soccerState.active&&n++<limit){act(n);updatePhysics();if(due.length&&n%60===0)flush()}keys={};return n}
function dribble(mark,dir){let hop=0;return()=>{
    const ahead=(B.x-mid())*dir,left=(mark-B.x)*dir;
    if(ahead<8){ // wrong side: go round it over the top
        walk(B.x-dir*60);
        if(P.isGrounded&&ahead>-70)bufferJump();
        return}
    if(left>150||(left>50&&Math.abs(B.vx)<1.2))walk(mid()+dir*40);
    else if(left<-50)walk(B.x+dir*60);
    else keys={}}}
`;
test('the five tasks are finished with key presses on the match physics',()=>{
    const out=world()(PLAYER+`
        Training.open();
        assert.equal(soccerState.training,true);assert.equal(BotAI.mind.enabled,false);
        log.push(play(0,1500,dribble(640,1)));assert.equal(Training.task,1,'mark on the right');
        log.push(play(1,3000,dribble(340,-1)));assert.equal(Training.task,2,'over the ball and back');
        log.push(play(2,2500,()=>walk(867)));assert.equal(Training.task,3,'header goal');
        let shot=false;
        log.push(play(3,2500,()=>{keys={};const gap=B.x-mid();if(gap>45)keys.KeyD=true;else if(gap>0&&!P.isKicking)triggerKick('player')}));assert.equal(Training.task,4,'symbol');
        assert(soccerState.active);
        log.push(play(4,2500,()=>{keys={};const gap=B.x-mid();if(gap>45)keys.KeyD=true;else if(gap>0&&!P.isKicking)triggerKick('player')}));
        return JSON.stringify({log,active:soccerState.active,training:soccerState.training,done:Training.done(),bot:BotAI.mind.enabled});`);
    const r=JSON.parse(out);
    assert.deepEqual({...r,log:0},{log:0,active:false,training:false,done:true,bot:true});
    const total=r.log.reduce((a,b)=>a+b)/60;
    assert(total<75,'a short flow, '+total.toFixed(1)+' s');
    console.log('     '+r.log.map(n=>(n/60).toFixed(1)+' s').join(', ')+' in '+total.toFixed(1)+' s');
});
test('only the asked action counts: header by foot, own goal and shot without the power are refused',()=>{
    world()(`
        Training.open();const T=Training;
        const at=n=>{while(T.task<n){soccerState.ball.vx=0;const t=T.TASKS[T.task];if(t.spot){Powers.state.buffs.player={type:'fire',target:'player',start:0,end:1e9,hits:2};T.step()}else if(t.goal){T.touch('head');T.goal('player')}else{Object.assign(B,{x:t.mark,y:PITCH_GROUND_Y-13,vx:0,vy:0});for(let i=0;i<30&&!due.length;i++)T.step()}flush()}};
        at(2);T.touch('head');T.touch('kick');T.goal('player');flush();assert.equal(T.task,2,'kicked after the header');
        T.goal('bot');flush();assert.equal(T.task,2,'own goal');
        keys={KeyD:true};T.touch('head');T.goal('player');flush();assert.equal(T.task,3);assert.equal(keys.KeyD,true,'a held key survives the next task');
        T.goal('player');flush();assert.equal(T.task,3,'a long shot is not the symbol');
        assert.equal(Powers.state.item.type,'fire','the symbol is back');
        at(4);T.touch('kick');Powers.state.flight=null;T.goal('player');flush();assert.equal(T.task,4,'goal without the power');
        assert.equal(Powers.state.buffs.player.type,'fire','the power is given again');
        assert.equal(isGoalScored,false);`);
});
test('training leaves progress, ladder, cup, score and the next match as they were',()=>{
    world()(`
        Progress.finish({result:'win',goals:2,conceded:1,powers:1,difficulty:'normal',bonus:0});
        const before=JSON.stringify([...store]),wins=JSON.stringify(sessionWins);
        Training.open();for(let i=0;i<600;i++){keys={KeyD:true};if(i%50===0)triggerKick('player');updatePhysics();if(i%100===0)flush()}
        assert.equal(soccerState.playerScore+soccerState.botScore,0);
        Training.stop();cancelRoundTimers();
        assert.equal(JSON.stringify([...store]),before);assert.equal(JSON.stringify(sessionWins),wins);
        assert.equal(due.length,0,'no timer left');assert.equal(soccerState.training,false);assert.equal(BotAI.mind.enabled,true);
        assert(Number.isFinite(Powers.state.next),'powers appear again');`);
});
test('a fast ball never crosses a platform, the bar or the post',()=>{
    const crossed=world()(`
        const r=B.radius,out={platform:0,bar:0,post:0};let n=0;
        const go=()=>{B.elasticity=.84;Powers.travel(B,null,0,resolveBallPlatformCollision)};
        soccerState.training=false;Powers.reset(true);
        for(const [map,p] of [[1,maps[1].platforms[0]],[2,maps[2].platforms[1]]]){currentMapIndex=map;
            for(const side of [1,-1])for(let s=8;s<=22;s+=2)for(let a=-45;a<=45;a+=9)for(let off=0;off<22;off+=2){
                const vx=Math.sin(a*Math.PI/180)*s,vy=side*Math.cos(a*Math.PI/180)*s;
                Object.assign(B,{x:p.x+p.width/2-vx*2,y:(side>0?p.y-r-1:p.y+p.height+r+1)-side*off-vy,vx,vy});n++;
                for(let k=0;k<5;k++)go();
                if((side>0?B.y>p.y+p.height:B.y<p.y)&&B.x>p.x&&B.x<p.x+p.width)out.platform++}}
        currentMapIndex=0;
        for(const height of [130,175,230])for(const goal of [0,1]){Powers.state.bars.player=Powers.state.bars.bot=height;const top=PITCH_GROUND_Y-height,X=x=>goal?GAME_WIDTH-x:x;
            for(const side of [1,-1])for(let s=8;s<=22;s+=2)for(let off=0;off<22;off+=2){
                Object.assign(B,{x:X(38),y:top-side*(r+4+off)-side*s,vx:0,vy:side*s});n++;
                for(let k=0;k<4;k++){go();if(side>0?B.y>top+r+2:B.y<top-r-2){out.bar++;break}}}
            for(let s=8;s<=22;s+=2)for(let off=0;off<22;off+=2)for(const h of [-6,0,6]){
                Object.assign(B,{x:X(GOAL_WIDTH+r+5+off+s),y:top+h,vx:goal?s:-s,vy:0});n++;
                for(let k=0;k<4;k++)go();
                if(X(B.x)<GOAL_WIDTH)out.post++}}
        out.n=n;return JSON.stringify(out);`);
    const {n,...rest}=JSON.parse(crossed);
    assert.deepEqual(rest,{platform:0,bar:0,post:0});
    console.log('     '+n+' shots from 8 to 22 px per step');
});
test('a fast shot under the bar is one goal, and a ball from above or behind is none',()=>{
    world()(`
        soccerState.training=false;soccerState.active=true;isGameCountdown=false;BotAI.mind.enabled=false;currentMapIndex=0;
        let goals=0;Timers.after=()=>null;
        const shot=(x,y,vx,vy)=>{Powers.reset(true);resetPositions();P.x=400;R.x=300;isGoalScored=false;soccerState.playerScore=soccerState.botScore=0;Object.assign(B,{x,y,vx,vy});for(let k=0;k<40;k++)updatePhysics();return soccerState.playerScore};
        for(let s=14;s<=22;s+=2)for(let off=0;off<22;off+=3)for(const y of [400,440,480,520])assert.equal(shot(1000-off,y,s,0),1,[s,off,y].join());
        for(let s=10;s<=22;s+=2)for(let off=0;off<22;off+=3)assert.equal(shot(1085,340-off-s,0,s),0,'through the net roof '+s);`);
});
test('a header under a platform cannot push the ball through it',()=>{
    world()(`
        soccerState.training=false;soccerState.active=true;isGameCountdown=false;BotAI.mind.enabled=false;currentMapIndex=1;
        const p=maps[1].platforms[0];let near=0;
        for(const power of [null,'jump'])for(let dx=-24;dx<=24;dx+=4)for(let wait=0;wait<50;wait+=5){
            Powers.reset(true);resetPositions();R.x=900;P.x=p.x+80-P.width/2;isGoalScored=false;
            if(power)Powers.state.buffs.player={type:'jump',target:'player',start:0,end:1e9,hits:2};
            Object.assign(B,{x:p.x+80+dx,y:p.y+p.height+B.radius+1,vx:0,vy:0});
            for(let k=0;k<110;k++){if(k===wait)bufferJump();Powers.state.next=1e9;updatePhysics();
                if(B.x>p.x+4&&B.x<p.x+p.width-4)assert(B.y>p.y+p.height/2,[power,dx,wait,k,B.y].join());
                if(P.y<p.y+p.height+30)near++}}
        assert(near>100,'the head reached the platform');`);
});
