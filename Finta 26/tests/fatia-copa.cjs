// Run with node tests/fatia-copa.cjs. The cup: table, win, draw and loss through the real end of match, and storage.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const files=['wardrobe.js','storage.js','progress.js','sound.js','audio.js','kit.js','athlete.js','arena.js','powers.js','ai.js','camera.js','show.js','pause.js','rivals.js','career.js','cup.js','training.js','hub.js','app.js'];
const source=files.map(file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')).join('\n');
const ctx=()=>new Proxy({},{get:(o,k)=>k in o?o[k]:k==='getTransform'?()=>({a:1}):()=>({addColorStop(){}}),set:(o,k,v)=>{o[k]=v;return true}});

// A tab over a shared store. mode.full makes every write fail and mode.blocked every access.
function boot(store={},mode={},search='?fatia=1'){
    const element=()=>{
        const known={style:{setProperty(){}},dataset:{},value:'60',innerText:'',textContent:'',kids:[],classList:{add(){},remove(){},contains:()=>false}};
        const say=x=>typeof x==='string'?x:[x.textContent,...x.kids.map(say)].join(' ');
        known.append=(...k)=>known.kids.push(...k);known.replaceChildren=(...k)=>{known.kids=k};known.say=()=>say(known);
        return new Proxy(known,{get:(o,k)=>k in o?o[k]:k===Symbol.toPrimitive?()=>'':k==='querySelector'?()=>element():k==='querySelectorAll'?()=>[]:k==='getContext'?ctx:()=>{},set:(o,k,v)=>{o[k]=v;return true}});
    };
    const nodes={},get=name=>name.startsWith('power-')?null:nodes[name]??=element();
    get('map-choice').value='0';
    // What the result screen received under the reward.
    const under=[];get('reward').after=x=>under.push(x);
    const guard=run=>(...a)=>{if(mode.blocked)throw Error('blocked');return run(...a)};
    const context={
        window:{addEventListener(){},scrollTo(){}},document:{getElementById:get,querySelector:()=>element(),querySelectorAll:()=>[],createElement:element,addEventListener(){}},
        location:{search},URLSearchParams,Path2D:class{constructor(){return ctx()}},reducedMotion:{matches:true},performance,console,assert,store,mode,
        localStorage:{getItem:guard(k=>k in store?store[k]:null),setItem:guard((k,v)=>{if(mode.full)throw Error('QuotaExceededError');store[k]=String(v)})},
        setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},requestAnimationFrame:()=>1,cancelAnimationFrame(){},
        nodes:get,shown:()=>{const s=under.splice(0).map(x=>x.say());return s.join(' | ')}
    };
    vm.createContext(context);
    vm.runInContext(source+`\ndrawSoccerScene=()=>{};renderCareer=()=>{};showScreen=()=>{};
        // One cup match through the real start and the real end.
        const playCup=(a,b)=>{assert(Cup.queue());startHeadSoccerGame();const t=soccerState.cup;soccerState.playerScore=a;soccerState.botScore=b;endGameMatch();return t};
        const xpOf=run=>{const before=Progress.data.xp;run();return Progress.data.xp-before};`,context);
    return fn=>vm.runInContext('('+fn+')()',context);
}
const saved=store=>JSON.parse(store['finta26-copa']);

// Every pair meets exactly once and every round has the player's match.
boot()(()=>{
    const pairs=Cup.ROUNDS.flatMap(r=>[['voce',r.rival],...r.others]).map(p=>p.sort().join('-'));
    assert.equal(pairs.length,10);assert.equal(new Set(pairs).size,10);
    // Scores of the others: legal, fixed by the seed, and ECLIPSE is the team to beat.
    const points={farol:0,bigorna:0,mare:0,eclipse:0};let drawn=0;
    for(let seed=0;seed<4000;seed++)for(const r of Cup.ROUNDS)for(const [a,b] of r.others){
        const [x,y]=Cup.score(seed,a,b);
        assert(x>=0&&y>=0&&x<=5&&y<=5&&x+y<10);assert.deepEqual(Cup.score(seed,a,b),[x,y]);
        if(x===y)drawn++;points[a]+=x>y?3:x===y?1:0;points[b]+=y>x?3:x===y?1:0;
    }
    for(const k in points)points[k]=+(points[k]/4000).toFixed(2);
    console.log('pontos medios em 3 jogos entre rivais',JSON.stringify(points),'empates',(drawn/24000).toFixed(2));
    assert(points.eclipse>6&&points.eclipse<8.2&&points.farol<points.bigorna&&points.bigorna<points.mare,'spread');
    // Points add up: three per decided match, two per draw.
    for(let seed=0;seed<200;seed++){
        const cup={seed,level:'easy',games:[[2,1],[1,1],[0,3],[4,4]],paid:[]},rows=Cup.table(cup);
        const me=rows.find(r=>r.id==='voce');
        assert.deepEqual([me.games,me.points,me.scored,me.conceded],[4,5,7,9]);
        assert(rows.every(r=>r.games===4));
        assert.equal(rows.reduce((n,r)=>n+r.scored-r.conceded,0),0);
        const total=rows.reduce((n,r)=>n+r.points,0);assert(total>=20&&total<=30);
        for(let i=1;i<5;i++)assert(rows[i-1].points>=rows[i].points);
        assert.equal(JSON.stringify(Cup.table(cup)),JSON.stringify(rows));
    }
    assert(!Cup.table({seed:1,games:[],paid:[]}).some(r=>r.points));
});
console.log('PASS table and scores of the other matches');

// Win, draw and loss: title, points, XP, streak, ladder and what the result screen says.
{
    const store={},run=boot(store);
    run(()=>{
        assert.equal(Cup.take(),null);Cup.create('normal',12345);
        let t,xp;
        xp=xpOf(()=>{t=playCup(3,1)});
        assert.equal(t.rival.id,'farol');assert.equal(soccerState.timer,60);assert.equal(soccerState.difficulty,'normal');assert.equal(soccerState.botName,'FAROL');
        assert.equal(nodes('result-title').innerText,'VITÓRIA!');assert.equal(nodes('btn-game-restart').textContent,'VER TABELA');
        assert.equal(xp,Math.round((100+45)*1.3));assert.equal(Progress.data.streak,1);assert.equal(Progress.rung(),1,'a win counts on the ladder');
        let said=shown();assert.match(said,/rodada 1 de 4/);assert.match(said,/3 pontos, próximo: BIGORNA/);

        xp=xpOf(()=>{t=playCup(2,2)});
        assert.equal(t.rival.id,'bigorna');assert.equal(nodes('result-title').innerText,'EMPATE!');
        assert.equal(xp,Math.round((40+30)*1.3));assert.equal(Progress.data.streak,0);assert.equal(Progress.rung(),1,'a draw does not climb');
        said=shown();assert.match(said,/4 pontos, próximo: MARÉ/);

        xp=xpOf(()=>{t=playCup(0,5)});
        assert.equal(t.rival.id,'mare');assert.equal(nodes('result-title').innerText,'DERROTA');
        assert.equal(xp,Math.round(20*1.3));assert.equal(Progress.rung(),1);
        said=shown();assert.match(said,/4 pontos, próximo: ECLIPSE/);
        const me=Cup.table(Cup.read().cup).find(r=>r.id==='voce');
        assert.deepEqual([me.games,me.points,me.scored,me.conceded],[3,4,5,8]);

        // ECLIPSE plays one level up. Five more goals complete Goleador and beating it completes Fim do Eclipse.
        xp=xpOf(()=>{t=playCup(5,0)});
        assert.equal(t.rival.id,'eclipse');assert.equal(soccerState.difficulty,'hard');
        const place=Cup.place(Cup.read().cup),extra=80+80+(place===1?200:0);
        assert.equal(xp,Math.round((100+75+extra)*1.7));
        said=shown();assert.match(said,/classificação final/);assert.match(said,/7 pontos/);assert.match(said,/Goleador, Fim do Eclipse/);
        assert(!Cup.read().cup.paid.includes('invicto'));
        assert.equal(Progress.data.proWins,0,'DEUS still needs PROFISSIONAL');assert.equal(Progress.rung(),1,'MARÉ was not beaten');
        assert.equal(Cup.queue(),false,'a finished cup has no next round');assert.equal(Cup.take(),null);
    });
    assert.deepEqual(saved(store).cup.games,[[3,1],[2,2],[0,5],[5,0]]);
}
console.log('PASS win, draw and loss through the real end of match');

// Champion on DIFÍCIL: all objectives, one title, and DEUS because ECLIPSE played on PROFISSIONAL.
{
    const store={},run=boot(store);
    run(()=>{
        Cup.create('hard',99);for(let i=0;i<4;i++)playCup(5,0);
        const {cup,titles}=Cup.read();
        assert.deepEqual([...cup.paid].sort().join(),'campeao,eclipse,goleador,invicto');assert.equal(JSON.stringify(titles),'{"easy":0,"normal":0,"hard":1}');
        assert.equal(Progress.data.proWins,1);assert.equal(Progress.rung(),4);assert.match(shown(),/Campeão/);
        Cup.leave();Cup.create('easy',5);assert.equal(Cup.read().titles.hard,1,'titles outlive the cup');
    });
    // An unbeaten cup without the title: no title is counted.
    const other={};boot(other)(()=>{
        let seed=0;while(Cup.place({seed,level:'easy',games:[[0,0],[0,0],[0,0],[0,0]],paid:[]})===1)seed++;
        Cup.create('easy',seed);for(let i=0;i<4;i++)playCup(0,0);
        assert.equal(Cup.read().cup.paid.join(),'invicto');assert.equal(Cup.read().titles.easy,0);
    });
}
console.log('PASS objectives and titles');

// Reload, leaving a match and repeated calls.
{
    const store={};
    boot(store)(()=>{Cup.create('normal',7);playCup(2,0);});
    const after1=store['finta26-copa'],xp1=JSON.parse(store['finta26-progress']).xp;
    boot(store)(()=>{
        // A new page goes on from round two; a match left halfway changes nothing.
        assert.equal(Cup.read().cup.games.length,1);assert(Cup.queue());startHeadSoccerGame();soccerState.playerScore=4;
        soccerState.active=false;cancelRoundTimers();
    });
    assert.equal(store['finta26-copa'],after1);assert.equal(JSON.parse(store['finta26-progress']).xp,xp1);
    boot(store)(()=>{
        const t=playCup(5,2);assert.equal(t.round,1);
        // The same final whistle twice stores one game and pays the objectives once.
        assert.equal(Cup.settle({result:'win',goals:5,conceded:2}),0);assert.equal(Cup.read().cup.games.length,2);assert.equal(Cup.report.stale,true);
        const xp=xpOf(()=>playCup(3,0));assert.equal(xp,Math.round((100+45+50+80)*1.3),'Goleador at ten goals, third win in a row');
        const next=xpOf(()=>playCup(0,1));assert.equal(next,Math.round(20*1.7),'and never again');
        // A challenge match afterwards does not touch the cup.
        soccerState.difficulty='normal';startHeadSoccerGame();assert.equal(soccerState.cup,null);soccerState.playerScore=1;endGameMatch();
        assert.equal(Cup.read().cup.games.length,4);assert.notEqual(nodes('btn-game-restart').textContent,'VER TABELA');
    });
}
console.log('PASS reload, leaving and paying once');

// Two tabs on the same round: the first result stays and the second is told.
{
    const store={},a=boot(store),b=boot(store);
    a(()=>{Cup.create('normal',3);Cup.queue();startHeadSoccerGame()});
    b(()=>{Cup.queue();startHeadSoccerGame()});
    a(()=>{soccerState.playerScore=1;endGameMatch()});
    b(()=>{Progress.reload();soccerState.botScore=4;endGameMatch();assert.match(shown(),/Rodada já registrada/);assert.equal(Progress.data.matches,2)});
    assert.deepEqual(saved(store).cup.games,[[1,0]]);
    // The other tab gave this cup up and began another: the old match does not enter it.
    a(()=>{Cup.queue();startHeadSoccerGame()});
    b(()=>{Cup.leave();Cup.create('easy',4)});
    a(()=>{soccerState.playerScore=5;endGameMatch();assert.equal(Cup.report.stale,true);assert.equal(Cup.create('hard',8).seed,4,'a running cup is not replaced')});
    assert.deepEqual(saved(store).cup.games,[]);
}
console.log('PASS two tabs');

// Damaged storage never throws, never counts, and is kept in a copy.
{
    const good={v:1,titles:{easy:2,normal:1,hard:0},cup:{seed:5,level:'normal',games:[[1,0]],paid:[]}};
    const change=f=>{const c=structuredClone(good);f(c);return JSON.stringify(c)};
    const bad={
        texto:'{oi',nulo:'null',numero:'7',lista:'[]',vazio:'',versao:change(c=>{c.v=2}),semente:change(c=>{c.cup.seed=-1}),nivel:change(c=>{c.cup.level='constructor'}),
        gols:change(c=>{c.cup.games=[[9,0]]}),texto5:change(c=>{c.cup.games=[['1',0]]}),empate5:change(c=>{c.cup.games=[[5,5]]}),rodadas:change(c=>{c.cup.games=Array(5).fill([1,0])}),
        pago:change(c=>{c.cup.paid=['ouro']}),semLista:change(c=>{delete c.cup.games}),titulos:change(c=>{c.titles.easy='x'}),semCopa:change(c=>{delete c.cup})
    };
    for(const [name,raw] of Object.entries(bad)){
        const store={'finta26-copa':raw};
        boot(store)(()=>{
            assert.equal(Cup.read().cup,null);assert.match(Cup.notice,/ilegível/);assert.equal(Cup.take(),null);
            Cup.create('easy',1);playCup(1,0);assert.equal(Cup.read().cup.games.length,1);
        });
        assert.equal(store['finta26-copa-copia'],raw,name);
        if(!['texto','nulo','numero','lista','vazio','titulos'].includes(name))assert.equal(saved(store).titles.easy,2,name+' keeps the titles');
    }
    // A good save is read as it is, without a copy.
    const store={'finta26-copa':JSON.stringify(good)};
    boot(store)(()=>assert.equal(Cup.read().cup.games.length,1));assert(!('finta26-copa-copia' in store));
}
console.log('PASS damaged storage');

// Full or blocked storage: the cup goes on in memory, says so, and is stored as soon as it can.
{
    const store={},mode={},run=boot(store,mode);mode.full=true;
    run(()=>{Cup.create('normal',21);playCup(2,1);assert.match(shown(),/não deixou gravar/);assert.equal(Cup.read().cup.games.length,1)});
    assert(!('finta26-copa' in store));
    mode.full=false;run(()=>{playCup(1,1);assert.equal(Cup.notice,'')});
    assert.deepEqual(saved(store).cup.games,[[2,1],[1,1]]);
    const shut={},closed=boot({},shut);shut.blocked=true;
    closed(()=>{Cup.create('normal',21);for(let i=0;i<4;i++)playCup(3,0);assert.equal(Cup.read().cup.games.length,4)});
}
console.log('PASS full and blocked storage');

// Old saves keep everything, and the published game neither reads nor writes the cup.
{
    const old={xp:900,matches:12,wins:7,streak:2,best:4,proWins:0,owned:['hat:3']},store={'finta26-progress':JSON.stringify(old)};
    boot(store)(()=>{Cup.create('easy',2);playCup(1,1)});
    const now=JSON.parse(store['finta26-progress']);assert.equal(now.matches,13);assert.equal(now.xp,955);assert.deepEqual(now.owned,old.owned);
    const plain={};boot(plain,{},'')(()=>{soccerState.difficulty='normal';startHeadSoccerGame();soccerState.playerScore=2;endGameMatch();assert.equal(soccerState.cup,null)});
    assert('finta26-progress' in plain&&!Object.keys(plain).some(k=>k.includes('copa')));
}
console.log('PASS old saves and published game');
