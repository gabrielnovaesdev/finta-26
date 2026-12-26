// Run with node tests/fatia-rivais.cjs. Each named rival has a strength and a weakness that show in play.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=['wardrobe.js','storage.js','progress.js','sound.js','audio.js','kit.js','athlete.js','arena.js','powers.js','ai.js','camera.js','show.js','pause.js','rivals.js','career.js','cup.js','training.js','hub.js','app.js'].map(file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')).join('\n');
const node={animate(){},addEventListener(){},style:{},getContext(){},classList:{remove(){},add(){}},play(){return Promise.resolve()}};
const context={
    window:node,document:{getElementById:id=>id.startsWith('power-')?null:node,querySelectorAll:()=>[],addEventListener(){}},
    location:{search:'?fatia=1'},URLSearchParams,localStorage:{getItem:()=>null,setItem(){}},reducedMotion:{matches:false},performance,
    console,assert,clearInterval(){},setTimeout(){},clearTimeout(){}
};
vm.createContext(context);vm.runInContext(source,context);
const slice=fn=>vm.runInContext('('+fn+')()',context);

// FAROL has a readable profile: weaker than the same level against high balls, at least as good on the ground.
slice(()=>{
    AudioSynth.playKick=AudioSynth.playGoalSFX=()=>{};
    const s=soccerState,b=s.bot,ball=s.ball,farol=Rivals.choose('normal');
    assert.equal(farol.id,'farol');assert.equal(Rivals.choose('pro').id,'eclipse');
    function saves(level,rival,shots){
        let stopped=0,total=0;
        for(const [k,shot] of shots.entries()){
            const play=keeper=>{
                s.active=true;s.timer=90;s.playerScore=s.botScore=0;isGoalScored=isGameCountdown=false;
                Powers.reset(true);resetPositions();clearGameInput();s.difficulty=level;s.rival=rival;seedBot(k+1);
                Powers.state.next=1e9;BotAI.mind.enabled=keeper;b.x=keeper?760+k%6*25:0;Object.assign(ball,shot);
                for(let j=0;j<170&&!isGoalScored;j++)updatePhysics();
                const goal=s.playerScore;isGoalScored=false;return goal;
            };
            if(!play(false))continue;
            total++;if(!play(true))stopped++;
        }
        return {total,rate:stopped/total};
    }
    const high=[],low=[];
    for(let k=0;k<54;k++){
        high.push({x:430+k%10*22,y:330+k%7*12,vx:8+k%9*.45,vy:-4.5-k%5*.6});
        low.push({x:430+k%10*22,y:500+k%3*8,vx:9+k%9*.7,vy:-.4-k%4*.5});
    }
    const out={};
    for(const level of ['easy','normal','hard']){
        const h=[saves(level,null,high),saves(level,farol,high)],l=[saves(level,null,low),saves(level,farol,low)];
        out[level]={alto:[+h[0].rate.toFixed(2),+h[1].rate.toFixed(2)],baixo:[+l[0].rate.toFixed(2),+l[1].rate.toFixed(2)],n:[h[0].total,l[0].total]};
    }
    s.rival=null;
    console.log('FAROL [nivel puro, FAROL]',JSON.stringify(out));
    for(const level in out){
        assert(out[level].n[0]>=15&&out[level].n[1]>=15,'few shots '+level);
        assert(out[level].alto[1]<=out[level].alto[0],'high '+level);
        assert(out[level].baixo[1]>=out[level].baixo[0]-.05,'low '+level);
    }
    assert(out.normal.alto[1]<out.normal.alto[0]&&out.hard.alto[1]<out.hard.alto[0]-.1,'weakness must be visible');
});
console.log('PASS FAROL loses to high balls and holds the ground');

// BIGORNA plays higher up the pitch and kicks more, and takes longer to get back behind the ball.
slice(()=>{
    AudioSynth.playKick=AudioSynth.playGoalSFX=()=>{};
    const s=soccerState,b=s.bot,ball=s.ball,rival=Rivals.LADDER[1],out={};
    function start(level,named,seed){
        currentMapIndex=0;s.active=true;s.timer=90;isGoalScored=isGameCountdown=false;s.playerScore=s.botScore=0;
        Powers.reset(true);Powers.state.next=1e9;resetPositions();clearGameInput();s.difficulty=level;s.rival=named?rival:null;seedBot(seed);BotAI.mind.enabled=true;
    }
    for(const level of ['normal','hard']){
        const back=[0,0],high=[0,0];
        for(const named of [0,1])for(let seed=1;seed<=12;seed++){
            // Ball behind it, rolling to its goal: ticks until it is goal-side again.
            start(level,named,seed);b.x=560;Object.assign(ball,{x:930,y:527,vx:0,vy:0});
            let t=0;while(t<240&&b.x+b.width/2<ball.x){Object.assign(ball,{x:930,y:527,vx:0,vy:0});updatePhysics();t++}
            back[named]+=t/12;
            // Ball kept by the player far away: where it waits.
            start(level,named,seed);
            for(let i=0;i<200;i++){Object.assign(ball,{x:150,y:300,vx:0,vy:0});s.player.x=90;updatePhysics()}
            high[named]+=(b.x+b.width/2)/12;
        }
        out[level]={volta:back.map(Math.round),espera:high.map(Math.round)};
        assert(back[1]>back[0]*1.15,'slow return '+JSON.stringify(out));
        assert(high[1]<high[0]-60,'waits higher '+JSON.stringify(out));
    }
    s.rival=null;console.log('BIGORNA [nivel puro, BIGORNA]',JSON.stringify(out));
});
console.log('PASS BIGORNA presses and returns late');

// MARÉ rules the air and jumps at a feint: a kick near it that never touches the ball.
slice(()=>{
    const s=soccerState,p=s.player,b=s.bot,ball=s.ball,rival=Rivals.LADDER[2],out={};
    for(const level of ['easy','normal','hard']){
        const bites=[0,0];
        for(const named of [0,1])for(let seed=1;seed<=20;seed++){
            currentMapIndex=0;s.active=true;s.timer=90;isGoalScored=isGameCountdown=false;Powers.reset(true);Powers.state.next=1e9;resetPositions();clearGameInput();
            s.difficulty=level;s.rival=named?rival:null;seedBot(seed);BotAI.mind.enabled=true;
            p.x=520;b.x=690;p.facing=-1;const hold=()=>{Object.assign(ball,{x:600,y:527,vx:0,vy:0});p.x=520;p.facing=-1;b.x=Math.max(b.x,690)};
            for(let i=0;i<20+seed;i++){hold();updatePhysics()}
            if(!b.isGrounded){while(!b.isGrounded){hold();updatePhysics()}}
            triggerKick('player');let jumped=false;
            for(let i=0;i<30;i++){hold();updatePhysics();if(!b.isGrounded)jumped=true}
            if(jumped)bites[named]++;
        }
        out[level]=bites;
        assert(bites[1]>=14,'bites '+level+' '+JSON.stringify(out));
        assert(bites[1]>=bites[0]+4,'more than the level '+JSON.stringify(out));
    }
    s.rival=null;console.log('MARE finta em 20 [nivel puro, MARE]',JSON.stringify(out));
});
console.log('PASS MARE bites on the feint');
