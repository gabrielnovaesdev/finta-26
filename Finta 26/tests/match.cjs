// Run with node tests/match.cjs. No dependencies or changes to user saves.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=['wardrobe.js','progress.js','sound.js','kit.js','powers.js','ai.js','app.js'].map(file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')).join('\n');
const node={animate(){},addEventListener(){},style:{},getContext(){},classList:{remove(){},add(){}},play(){return Promise.resolve()}};
const context={
    window:node,document:{getElementById:id=>id.startsWith('power-')?null:node,querySelectorAll:()=>[],addEventListener(){}},
    localStorage:{getItem:()=>null,setItem(){}},reducedMotion:{matches:false},performance,
    console,assert,clearInterval(){},setTimeout(){},clearTimeout(){}
};
vm.runInNewContext(source+'\n('+suite.toString()+')()',context);
function suite(){
    AudioSynth.playKick=AudioSynth.playGoalSFX=()=>{};
    AudioSynth.init=()=>{throw Error('silent')};
    Math.random=()=>.99;
    const s=soccerState,a=s.player,b=s.bot,ball=s.ball,P=Powers,m=P.state;
    function fresh(){
        currentMapIndex=0;BotAI.mind.enabled=false;
        s.active=true;s.timer=90;s.playerScore=s.botScore=0;
        isGoalScored=isGameCountdown=false;
        P.reset(true);resetPositions();clearGameInput();
        Object.assign(ball,{x:242,y:524,vx:0,vy:0});
    }
    function step(n,fn=updatePhysics){for(let j=0;j<n;j++)fn()}
    function target(type,x=478){m.item={type,x,y:397,r:24,ready:0,end:500}}
    function win(type){
        fresh();target(type);triggerKick('player');
        step(3);assert.equal(m.stats.player[0],0);
        step(1);assert(a.hit&&a.isKicking&&m.credit);
        step(29);assert.equal(m.stats.player[0],1);assert(!a.isKicking);
        assert.equal(m.buffs.player?.type,type);
        assert.equal(m.stats.player[2],1);assert(!m.item)
    }
    for(const type of Object.keys(P.catalog)){
        win(type);
        if(type==='giant'||type==='fort'){
            const side=type==='giant'?'bot':'player';
            ball.x=side==='bot'?1020:100;
            step(60,P.tick);assert.equal(m.bars[side],175);
            ball.x=550;step(26,P.tick);
            assert.equal(m.bars[side],type==='giant'?230:130);
            step(400,P.tick);assert.equal(m.bars[side],175)
        }else if(type==='jump'){
            jump('player');assert(Math.abs(a.vy+6.8*Math.sqrt(1.35))<.001)
        }else if(type==='wall'){
            step(60,P.tick);
            for(let j=0;j<2;j++){
                Object.assign(ball,{x:145,y:500,vx:-9});P.arena(ball);assert(ball.vx>0)
            }
            assert(!m.buffs.player)
        }else{
            if(type==='elastic')assert.equal(P.bounce(.6),.96);
            Object.assign(ball,{vx:10,vy:-8});P.shoot('player',ball);
            assert.equal(m.flight.type,type);
            if(type==='elastic')assert.equal(P.bounce(.6),.96);
            if(type==='fire'){
                m.buffs.bot={type:'wall',hits:2,start:-60,end:999};
                Object.assign(ball,{x:975,y:500});P.arena(ball);
                assert(!m.buffs.bot&&ball.vx>10)
            }
            if(type==='moon'||type==='drop'){
                const ref={...ball};P.freeStep(ref,null,18);P.freeStep(ball,m.flight,18);
                assert(type==='moon'?ball.vy<ref.vy:ball.vy>ref.vy)
            }
            P.contact('bot');assert(!m.flight);
            if(type==='elastic')assert(!m.buffs.player);
        }
        console.log('PASS',type)
    }
    fresh();target('jump',642);Object.assign(ball,{x:878,y:524});
    triggerKick('bot');step(34);assert.equal(m.buffs.bot?.type,'jump');
    assert.equal(m.stats.player[2],0);
    for(const kind of ['self','opponent','ground','post','platform','dual','away','neutral']){
        fresh();target('fire');triggerKick('player');step(4);
        assert(m.credit);
        if(kind==='self'||kind==='opponent'){
            const char=kind==='self'?a:b;ball.x=char.x+47;ball.y=char.y+11;
            resolvePlayerBallCollision(char);
        }else if(kind==='ground'){
            Object.assign(ball,{x:470,y:524,vy:1});step(4);
        }else if(kind==='post'){
            Object.assign(ball,{x:76,y:365});P.arena(ball);
        }else if(kind==='platform'){
            currentMapIndex=1;Object.assign(ball,{x:200,y:321,vy:3});resolveBallPlatformCollision(ball);
        }else if(kind==='dual'){
            step(2,P.tick);ball.vx=-10;P.shoot('bot',ball);
        }else if(kind==='away'){
            ball.vx=-10;P.shoot('player',ball)
        }else{fresh();target('fire')}
        step(4,P.tick);Object.assign(ball,{x:478,y:397});P.collect(450,397,ball);
        assert(m.item&&!m.credit&&!m.buffs.player&&!m.buffs.bot,kind);
    }
    fresh();target('moon');m.item.end=6;triggerKick('player');step(35);assert.equal(m.buffs.player?.type,'moon');
    fresh();s.timer=10;step(750,P.tick);assert(!m.item);
    fresh();step(480,P.tick);assert.equal(m.item.ready,540);
    fresh();target('jump');m.item.end=400;step(400,P.tick);assert(!m.item);
    win('giant');step(60,P.tick);
    target('fort',642);Object.assign(ball,{x:878,y:524,vx:-10,vy:-8});
    P.shoot('bot',ball);
    for(let j=0;j<32;j++){
        const {x,y}=ball;P.tick();P.freeStep(ball,null,j);P.collect(x,y,ball);
    }
    step(30,P.tick);
    assert.equal(m.stats.bot[2],1);
    assert(!m.buffs.bot&&!m.buffs.player);assert.equal(m.bars.bot,175);
    fresh();a.isGrounded=false;a.y=PITCH_GROUND_Y-a.height-23;a.vy=4;bufferJump();step(7);assert(a.vy<0);
    fresh();a.isGrounded=false;a.y=300;a.grace=6;step(5);bufferJump();step(1);assert(a.vy<0);
    fresh();a.isGrounded=false;a.y=300;a.grace=6;step(6);bufferJump();step(1);assert(a.vy>0);
    for(const [f,expect] of [[3,false],[4,true],[7,true],[8,false]]){
        fresh();a.frame=f;a.isKicking=true;Object.assign(ball,Kit.foot(a,f));
        assert.equal(kickContact(a,ball),expect)
    }
    fresh();a.isGrounded=false;a.y=400;a.vy=-1;keys.KeyD=true;step(1);assert.equal(a.vx,4.6*.85);
    fresh();bufferJump();step(1);assert(a.vy<0);
    fresh();triggerKick('player');step(12);assert.equal(m.stats.player[0],1);
    function trace(rate){
        fresh();lastFrameTime=0;physicsRemainder=0;
        for(let i=0;i<rate/2;i++){
            keys.KeyD=i<rate/3;if(i===rate/6)bufferJump();if(i===rate/4)triggerKick('player');
            advancePhysics((i+1)*1000/rate)
        }
        return [a.x,a.y,a.frame,ball.x,ball.y,m.tick];
    }
    assert.deepEqual(trace(60),trace(144));
    console.log('PASS direct-only, bot, contested, timeout, controls, 60/144 Hz');

    // ---- Tactical bot: every level, seeded and replayable ----
    const levels=['easy','normal','hard','pro'];
    function arena(level,seed,ballState,setup){
        fresh();BotAI.mind.enabled=true;s.difficulty=level;seedBot(seed);
        m.next=1e9;m.item=null;
        Object.assign(ball,{vx:0,vy:0},ballState);
        if(setup)setup();
    }
    function play(n,watch){
        for(let j=0;j<n&&!isGoalScored;j++){updatePhysics();if(watch)watch(j)}
        const own=s.playerScore;isGoalScored=false;return own;
    }
    // Same seed, same match: AI decisions are deterministic.
    for(const level of levels){
        const run=()=>{arena(level,7,{x:560,y:200,vx:-3,vy:2});play(900);return [b.x,b.y,ball.x,ball.y,s.playerScore,s.botScore,m.stats.bot[0]]};
        assert.deepEqual(run(),run(),level);
    }
    console.log('PASS bot deterministic per seed');
    // Ball resting behind the bot next to its own goal: never an own goal.
    for(const level of levels)for(let seed=1;seed<=6;seed++){
        arena(level,seed,{x:960+seed*6,y:524},()=>{b.x=780+seed*8});
        assert.equal(play(420),0,'own goal '+level+' '+seed);
    }
    console.log('PASS no own goals');
    // Separate on-target shots from rebounds using the same physics without a keeper.
    const stopped={easy:0,normal:0,hard:0,pro:0};
    let onTarget=0;
    for(let k=1;k<=48;k++){
        const shot={x:470+k%9*22,y:345+k%7*22,vx:7+(k%11)*.6,vy:-1-(k%6)*.75};
        arena('easy',k,shot,()=>{b.x=0;BotAI.mind.enabled=false});
        const goal=play(150);
        onTarget+=goal;
        for(const level of levels){
            arena(level,k,shot,()=>{b.x=630+(k%8)*30});
            if(!goal)assert.equal(play(300),0,'rebound into own goal '+level+' '+k);
            else if(!play(150))stopped[level]++;
        }
    }
    assert(onTarget>0&&onTarget<48);
    assert(stopped.pro>stopped.easy);
    console.log('PASS rebounds and saves on target',onTarget,JSON.stringify(stopped));
    // Shots at the bot goal: the professional saves more than the easy level.
    const saves={};
    for(const level of levels){
        saves[level]=0;
        for(let seed=1;seed<=12;seed++){
            arena(level,seed,{x:520+seed*12,y:300+seed*8,vx:7+seed*.35,vy:-2-seed*.2});
            if(play(240)===0)saves[level]++;
        }
    }
    assert(saves.pro>=saves.easy+3&&saves.pro>=9,'saves '+JSON.stringify(saves));
    assert(saves.hard>=saves.easy,'saves '+JSON.stringify(saves));
    console.log('PASS defends goal',JSON.stringify(saves));
    // Loose ball at midfield: higher levels reach it and shoot toward the rival goal sooner.
    const first={};
    for(const level of levels){
        let total=0;
        for(let seed=1;seed<=5;seed++){
            arena(level,seed,{x:600,y:524});let t=-1;
            play(420,j=>{if(t<0&&m.stats.bot[0]>0){t=j;assert(ball.vx<0,'kick toward rival goal')}});
            assert(t>=0,'bot never kicked '+level);total+=t;
        }
        first[level]=total/5;
    }
    assert(first.pro<first.easy,'reaction '+JSON.stringify(first));
    console.log('PASS attacks',JSON.stringify(first));
    // High ball dropping in front of the bot: hard and pro jump for it.
    for(const level of ['hard','pro']){
        arena(level,3,{x:640,y:200,vx:3.2,vy:-1});let jumped=false;
        play(120,()=>{if(!b.isGrounded&&b.vy<0)jumped=true});
        assert(jumped,'header '+level);
    }
    console.log('PASS jumps for high balls');
    // Rival dribbling toward the bot goal: the bot stands goal-side of the ball.
    for(const level of ['normal','hard','pro']){
        arena(level,5,{x:560,y:524},()=>{a.x=460});
        let goalSide=0;
        play(150,j=>{ball.x=560+j;ball.vx=1;a.x=ball.x-90;if(j>60&&b.x+b.width/2>ball.x)goalSide++});
        assert(goalSide>80,'block '+level+' '+goalSide);
    }
    console.log('PASS blocks dribble');
    // Easy perceives late: after a sudden change it reacts later than pro.
    const react={};
    for(const level of levels){
        let sum=0;
        for(let seed=1;seed<=18;seed++){
            // Same geometry for every level. Vary the phase of the decision cycle.
            arena(level,seed,{x:360,y:524},()=>{b.x=710});
            play(25+seed,()=>{b.x=710;Object.assign(ball,{x:360,y:524,vx:0,vy:0})});
            assert(b.vx<=0);
            Object.assign(ball,{x:900,y:524,vx:0,vy:0});
            let t=-1;play(60,j=>{if(t<0&&b.vx>0)t=j});
            assert(t>=0);
            sum+=t;
        }
        react[level]=Math.round(sum/18*10)/10;
    }
    assert(react.pro<react.hard&&react.hard<react.normal&&react.normal<react.easy,'react '+JSON.stringify(react));
    console.log('PASS reaction by level',JSON.stringify(react));

    // ---- Career: XP, streaks and unlocks ----
    Progress.reset();
    assert(Progress.unlocked('clothes',DEUS.clothes)===false&&Progress.unlocked('clothes',1));
    let r=Progress.finish({result:'win',goals:5,powers:1,difficulty:'normal'});
    assert.equal(r.gain,Math.round((100+75+10)*1.3));
    r=Progress.finish({result:'win',goals:3,powers:0,difficulty:'easy'});
    assert.equal(r.gain,100+45+25);assert.equal(r.streak,2);
    r=Progress.finish({result:'loss',goals:0,powers:0,difficulty:'easy'});
    assert.equal(r.streak,0);assert.equal(r.gain,20);
    r=Progress.finish({result:'win',goals:5,powers:0,difficulty:'pro'});
    assert(r.opened.includes('DEUS')&&Progress.unlocked('hat',DEUS.hat));
    Progress.reset();
    let total=0;for(let l=1;l<10;l++)total+=Progress.need(l);
    assert.equal(Progress.level(total).level,10);assert(Progress.level(total-1).level===9);
    console.log('PASS career xp, streaks and DEUS unlock');
}


