// Run with node tests/fatia-som.cjs. Which sound each event of the match asks for, the saved volume and blocked storage.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const files=['wardrobe.js','storage.js','progress.js','sound.js','audio.js','kit.js','athlete.js','arena.js','powers.js','ai.js','camera.js','show.js','pause.js','rivals.js','career.js','cup.js','training.js','hub.js','app.js'];
const source=files.map(file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')).join('\n');
const ctx=()=>new Proxy({},{get:(o,k)=>k in o?o[k]:k==='getTransform'?()=>({a:1}):()=>({addColorStop(){}}),set:(o,k,v)=>{o[k]=v;return true}});

// storage: a plain object, or 'blocked' (every access throws) or 'full' (reads work, writes throw).
function boot({search='?fatia=1',store={},storage='open'}={}){
    const element=()=>{
        const known={style:{setProperty(){}},dataset:{},value:'60',innerText:'',textContent:'',classList:{add(){},remove(){},toggle(){},contains:()=>false}};
        return new Proxy(known,{get:(o,k)=>k in o?o[k]:k===Symbol.toPrimitive?()=>'':k==='querySelector'?()=>element():k==='querySelectorAll'?()=>[]:k==='getContext'?ctx:()=>{},set:(o,k,v)=>{o[k]=v;return true}});
    };
    const nodes={},get=name=>name.startsWith('power-')?null:nodes[name]??=element();get('map-choice').value='0';
    const real={
        get length(){return Object.keys(store).length},key:i=>Object.keys(store)[i]??null,getItem:k=>store[k]??null,removeItem:k=>{if(storage==='full')return;delete store[k]},
        setItem:(k,v)=>{if(storage==='full')throw Error('QuotaExceededError');store[k]=String(v)}
    };
    const context={
        document:{getElementById:get,querySelector:()=>element(),querySelectorAll:()=>[],createElement:element,addEventListener(){}},addEventListener(){},scrollTo(){},
        location:{search},URLSearchParams,Path2D:class{constructor(){return ctx()}},reducedMotion:{matches:true,addEventListener(){}},performance,console,assert,
        setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},requestAnimationFrame:()=>1,cancelAnimationFrame(){}
    };
    vm.createContext(context);
    context.window=vm.runInContext('globalThis',context);
    // As in a browser: an accessor on the window that may refuse to answer.
    Object.defineProperty(context.window,'localStorage',{configurable:true,get(){if(storage==='blocked')throw Error('SecurityError');return real}});
    vm.runInContext(source+`\ndrawSoccerScene=()=>{};renderCareer=()=>{};showScreen=()=>{};
        const heard=[];const listen=run=>{heard.length=0;const old=[AudioSynth.play,AudioSynth.playKick,AudioSynth.playGoalSFX];
            AudioSynth.play=(id,v)=>heard.push(id);AudioSynth.playKick=()=>heard.push('air');AudioSynth.playGoalSFX=s=>heard.push(s==='bot'?'conceded':'goal');
            run();[AudioSynth.play,AudioSynth.playKick,AudioSynth.playGoalSFX]=old;return heard.join()};
        const fresh=()=>{currentMapIndex=0;BotAI.mind.enabled=false;soccerState.active=true;soccerState.timer=60;soccerState.playerScore=soccerState.botScore=0;isGoalScored=isGameCountdown=false;
            Powers.reset(true);Powers.state.next=1e9;resetPositions();clearGameInput();soccerState.bot.x=880};
        const steps=n=>{for(let i=0;i<n;i++)updatePhysics()};`,context);
    return fn=>vm.runInContext('('+fn+')()',context);
}

const run=boot();
run(()=>{
    const s=soccerState,b=s.ball,p=s.player;
    // Ball dropped on the head, against the chest, on the grass, on the bar and kicked: five different answers.
    fresh();Object.assign(b,{x:p.x+p.width/2+4,y:p.y-60,vx:0,vy:6});
    assert.match(listen(()=>steps(12)),/^header/);
    fresh();Object.assign(b,{x:p.x+p.width/2+90,y:p.y+BODY.torsoTop+30,vx:-9,vy:0});
    assert.match(listen(()=>steps(12)),/^body/);
    fresh();Object.assign(b,{x:560,y:480,vx:0,vy:6});
    assert.equal(listen(()=>steps(10)),'bounce');
    fresh();Object.assign(b,{x:140,y:PITCH_GROUND_Y-175,vx:-9,vy:0});
    assert.match(listen(()=>steps(12)),/^post/);
    fresh();Object.assign(b,{x:30,y:120,vx:-9,vy:0});
    assert.equal(listen(()=>steps(6)),'','the boards behind the goal are silent');
    fresh();p.x=500;p.facing=1;Object.assign(b,{x:p.x+p.width/2+46,y:525,vx:0,vy:0});
    const kick=listen(()=>{triggerKick('player');steps(12)});
    assert.match(kick,/^air,/);assert.match(kick,/hit/);assert(!/header|post/.test(kick),kick);
    // A ball that rests on the bar or on a shoulder does not repeat its sound forever.
    fresh();Object.assign(b,{x:35,y:PITCH_GROUND_Y-175-BODY.ball-4,vx:0,vy:0});
    assert(listen(()=>steps(90)).split(',').filter(x=>x==='post').length<=2,heard.join());
    // Moving decks of the other arenas.
    fresh();currentMapIndex=1;Object.assign(b,{x:230,y:250,vx:0,vy:7});assert.match(listen(()=>steps(14)),/^deck/);
    // Whose goal and whose power.
    fresh();assert.equal(listen(()=>triggerGoal('player')),'goal');fresh();assert.equal(listen(()=>triggerGoal('bot')),'conceded');
    for(const [side,want] of [['player','power'],['bot','stolen']]){
        fresh();Powers.state.tick=700;Powers.state.item={type:'jump',x:560,y:300,r:24,ready:0,end:9e3};
        const dir=side==='player'?1:-1;Object.assign(b,{x:560-dir*120,y:300,vx:dir*12,vy:-1});Powers.shoot(side,b);
        Object.assign(b,{x:566,y:302});Powers.state.tick+=3;assert.equal(listen(()=>Powers.collect(500,290,b)),want);
    }
    // The end: whistle plus the mood of the result.
    for(const [a,z,want] of [[2,1,'win'],[1,1,'draw'],[0,1,'loss']]){
        soccerState.difficulty='normal';startHeadSoccerGame();s.playerScore=a;s.botScore=z;
        const end=listen(endGameMatch);assert(end.includes(want)&&end.includes('end'),end);
    }
    fresh();assert.equal(listen(()=>{for(const t of [6,5,1,0])Show.clock(t)}),'tick,tick');
});
console.log('PASS each event of the match has its own sound');

// Volume, crowd and mute survive the page; bad values are ignored; mute is shared with the published game.
{
    const store={};
    boot({store})(()=>{assert.equal(Sound.prefs.volume,.8);Sound.set({volume:.35});Sound.set({crowd:0});Sound.set({muted:true})});
    boot({store})(()=>{assert.equal(Sound.prefs.volume,.35);assert.equal(Sound.prefs.crowd,0);assert.equal(Sound.prefs.muted,true)});
    assert.equal(store['finta26.sound'],'off');
    boot({store,search:''})(()=>{assert.equal(Store.memory,false);assert.equal(AudioSynth.play.length,1,'published engine')});
    for(const bad of ['{','null','[]','{"volume":7,"crowd":"x"}','{"volume":-1}'])boot({store:{'finta26-som':bad}})(()=>{assert.equal(Sound.prefs.volume,.8);assert.equal(Sound.prefs.crowd,.6);assert.equal(Sound.prefs.muted,false)});
}
console.log('PASS volume is kept');

// Storage refused by the browser: the slice opens, plays, wins, and goes on in memory. The old game is left as it was.
{
    boot({storage:'blocked'})(()=>{
        assert.equal(Store.memory,true);assert.match(Store.notice,/não deixa salvar/);
        localStorage.setItem(SAVE_KEY,JSON.stringify({...avatarState,nome:'LIA'}));assert.equal(Hub.saved().nome,'LIA');
        soccerState.difficulty='normal';startHeadSoccerGame();soccerState.playerScore=3;endGameMatch();
        assert.equal(JSON.parse(localStorage.getItem('finta26-progress')).wins,1);assert.equal(Progress.rung(),1);
        Cup.create('easy',5);assert.equal(Cup.read().cup.seed,5);assert.equal(Cup.notice,'');assert.equal(localStorage.length>=3,true);
        localStorage.removeItem(SAVE_KEY);assert.equal(localStorage.getItem(SAVE_KEY),null);
    });
    assert.throws(()=>boot({storage:'blocked',search:''}),/SecurityError/);
    // No space left: what was saved is still read, and stays untouched.
    const old={'finta26-progress':JSON.stringify({xp:900,matches:4,wins:3,streak:0,best:2,proWins:0,owned:[],rung:2})},before=JSON.stringify(old);
    boot({storage:'full',store:old})(()=>{assert.equal(Store.memory,true);assert.equal(Progress.rung(),2);Progress.climb(3);assert.equal(JSON.parse(localStorage.getItem('finta26-progress')).rung,3)});
    assert.equal(JSON.stringify(old),before);
    const fine={};boot({store:fine})(()=>assert.equal(Store.memory,false));assert(!('finta26.teste' in fine));
}
console.log('PASS blocked and full storage');

// The poster: running cup first, then the ladder, with the last level chosen. Shirts never clash.
{
    const store={'finta26-nivel':'hard'};
    boot({store})(()=>{
        let n=Hub.next();assert.deepEqual([n.cup,n.rival.id,n.level],[false,'farol','hard']);
        Progress.climb(3);n=Hub.next();assert.deepEqual([n.rival.id,n.level],['eclipse','pro']);
        Cup.create('easy',9);n=Hub.next();assert.deepEqual([n.cup,n.rival.id,n.level],[true,'farol','easy']);
        Hub.play();assert.equal(soccerState.cup.round,0);assert.equal(soccerState.difficulty,'easy');assert.equal(soccerState.timer,60);
        soccerState.playerScore=1;endGameMatch();assert.equal(Hub.next().rival.id,'bigorna');
        Cup.leave();Hub.play();assert.equal(soccerState.cup,null);assert.equal(soccerState.difficulty,'pro');
        const rgb=id=>{const n=parseInt(Kit.palette[id][0].slice(1),16);return [n>>16,n>>8&255,n&255]};
        const shirts=CATEGORIES.find(c=>c.id==='clothes').count;
        for(const rival of Rivals.LADDER.slice(0,3))for(let id=0;id<=shirts;id++){
            const a=rgb(id),b=rgb(Rivals.dress(rival,{clothes:id}).clothes);assert(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])>90,rival.id+' x '+id);
        }
    });
    boot({store:{'finta26-nivel':'constructor','finta26.character':'{oi'}})(()=>{assert.equal(Hub.level(),'normal');assert.equal(Hub.saved(),null)});
}
console.log('PASS poster and shirts');
