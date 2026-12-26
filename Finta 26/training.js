// Training of the slice: five short tasks in three skills, played by the match itself. Same step, same body, same
// ball, same powers, without rival and clock. It never touches XP, the ladder or the cup.
const Training = (() => {
    const DONE = 'finta26-treino', SKILLS = ['Controle', 'Cabeceio', 'Poder'];
    const ITEM = { x: 560, y: 393, r: 24 }, SPOT = 345, HALF = 62;
    // player and ball: where an attempt starts. mark: ground target. serve: the ball waits in the air and drops.
    const TASKS = [
        { skill: 0, say: 'Leve a bola até a marca e pare ali', keys: 'A e D andam.', how: 'A bola rola sozinha: solte antes de chegar.', again: 'Perto da marca, encoste de leve.', player: 200, ball: 300, mark: 640, limit: 1500 },
        { skill: 0, say: 'Pule por cima da bola e traga de volta', keys: 'W pula.', how: 'Para mudar o lado da bola, passe para o outro lado dela.', again: 'Pule por cima e empurre do outro lado.', player: 560, ball: 640, keep: true, mark: 340, limit: 1500 },
        { skill: 1, say: 'Faça um gol de cabeça', how: 'Fique na marca, meio passo atrás da bola. Ela cai quando você chegar.', again: 'Embaixo da bola ela sobe. Meio passo atrás ela vai para o gol.', player: 740, ball: 880, serve: 170, mark: 867, goal: true, limit: 420 },
        { skill: 2, say: 'Chute a bola no símbolo', keys: 'Espaço chuta.', how: 'Chute com a bola em cima da marca.', again: 'Chute sem empurrar a bola para longe da marca.', player: 270, ball: SPOT, spot: true, limit: 600 },
        { skill: 2, say: 'Agora o gol com a bola de fogo', how: 'O próximo chute sai mais forte. No treino o poder espera você.', again: 'Chute de frente para o gol da direita.', player: 610, ball: 720, power: true, goal: true, limit: 600 }
    ];
    let at = 0, age = 0, still = 0, headed = 0, kicked = 0, air = false, busy = false, bar, cue, end, arc = null;

    const task = () => TASKS[at], stage = () => document.querySelector('.game-container');
    function done() { try { return localStorage.getItem(DONE) === '1'; } catch { return false; } }

    // ---- One attempt
    function place(next) {
        const { ball, player } = soccerState, t = task();
        age = still = kicked = headed = 0; busy = false; air = !!t.serve;
        Powers.reset();
        jumpParticles = [];
        if (next && t.keep) return; // goes on from where the last task ended
        resetPositions(); // a key held through the change of task keeps working, like after a goal
        player.x = t.player - player.width / 2;
        Object.assign(ball, { x: t.ball, y: t.serve || PITCH_GROUND_Y - ball.radius, vx: 0, vy: 0 });
        if (t.spot) Powers.state.item = { type: 'fire', ...ITEM, ready: Powers.state.tick, end: Powers.state.tick + 540 };
        if (t.power) give();
    }
    function give() {
        const tick = Powers.state.tick;
        Powers.state.buffs.player = { type: 'fire', target: 'player', start: tick, end: tick + 300, hits: 2 };
    }
    function retry(why) {
        busy = true;
        tell(why || task().again, 'miss');
        goalTimeout = Timers.after(() => { isGoalScored = false; place(); tell(task().say); }, 1100);
    }
    function pass() {
        busy = true;
        AudioSynth.play(at === TASKS.length - 1 ? 'level' : 'save');
        tell(at === TASKS.length - 1 ? 'Treino completo' : 'Boa!', 'pass');
        goalTimeout = Timers.after(() => { isGoalScored = false; if (++at === TASKS.length) finish(); else { place(true); paint(); } }, 1000);
    }

    // ---- Called by the match: once per step, on every touch and when the ball enters a goal
    function step() {
        const { ball, player, bot } = soccerState, t = task(), P = Powers.state;
        // Nobody else is on the pitch: the unseen rival stands on the target, so the camera never leaves it out.
        bot.x = (t.goal ? GAME_WIDTH - GOAL_WIDTH / 2 : t.spot ? ITEM.x : t.mark) - bot.width / 2;
        P.next = Infinity;
        if (P.item) P.item.end = P.tick + 540;
        if (busy) return;
        age++;
        if (air) {
            Object.assign(ball, { x: t.ball, y: t.serve, vx: 0, vy: 0 });
            if (age > 30 && Math.abs(player.x + player.width / 2 - t.mark) < 60) { air = false; age = 0; }
            return;
        }
        if (P.buffs.player && t.power) P.buffs.player.end = P.tick + 300;
        const low = ball.y > PITCH_GROUND_Y - ball.radius - 12, slow = Math.abs(ball.vx) < 1.2;
        if (t.mark !== undefined && !t.goal) {
            still = low && slow && Math.abs(ball.x - t.mark) < HALF ? still + 1 : Math.max(0, still - 2);
            if (still >= 24) return pass();
            if (age > t.limit) retry();
            return;
        }
        if (t.spot && P.buffs.player) return pass();
        const spent = kicked && age - kicked > 110, rests = low && Math.abs(ball.vy) < 1 && slow && age > 120;
        if (t.spot ? spent || Math.abs(ball.x - SPOT) > 60 && !kicked : t.power ? spent && slow : rests || age > t.limit) retry();
    }
    function touch(kind) {
        if (kind === 'head') headed = age || 1;
        if (kind === 'kick') { kicked = age || 1; headed = 0; }
    }
    function goal(scorer) {
        if (busy) return;
        const t = task(), hot = Powers.state.flight?.side === 'player';
        const good = scorer === 'player' && t.goal && (t.power ? hot : headed && age - headed < 110);
        if (scorer === 'player') { AudioSynth.playGoalSFX('player'); goalStart = performance.now(); isGoalScored = true; }
        if (good) {
            soccerState.player.celebrateTimer = 60;
            Show.goal('player');
            pass();
        } else retry(scorer === 'bot' ? 'Seu gol é o da esquerda. Ataque o da direita.' : t.serve ? 'Esse não foi de cabeça. Tente outra vez.' : t.power ? 'Entrou sem o poder. Chute de novo.' : null);
    }

    // ---- On the pitch, under the athlete
    function draw(c) {
        const t = task(), now = reducedMotion.matches ? 0 : performance.now(), bob = Math.sin(now * .005) * 3;
        if (busy) return;
        c.save();
        c.lineCap = c.lineJoin = 'round';
        const pin = (x, y) => { c.beginPath(); c.moveTo(x - 9, y - 9 + bob); c.lineTo(x, y + bob); c.lineTo(x + 9, y - 9 + bob); c.strokeStyle = '#070c18'; c.lineWidth = 8; c.stroke(); c.strokeStyle = '#69f5da'; c.lineWidth = 4; c.stroke(); };
        const x = t.spot ? SPOT : t.mark, half = t.spot ? 34 : t.goal ? 16 : HALF;
        if (x !== undefined) {
            c.fillStyle = '#69f5da2b'; c.strokeStyle = '#69f5da'; c.lineWidth = 2.5;
            c.beginPath(); c.ellipse(x, PITCH_GROUND_Y + 3, half, 7, 0, 0, 7); c.fill(); c.stroke();
            if (still) { c.fillStyle = '#69f5da'; c.beginPath(); c.ellipse(x, PITCH_GROUND_Y + 3, half * Math.min(1, still / 24), 7, 0, 0, 7); c.fill(); }
            if (t.goal ? air : Math.abs(soccerState.ball.x - x) > half) pin(x, PITCH_GROUND_Y - 22);
        }
        if (t.goal) {
            c.strokeStyle = '#69f5da'; c.lineWidth = 3; c.setLineDash([9, 7]);
            c.strokeRect(GAME_WIDTH - GOAL_WIDTH + 6, PITCH_GROUND_Y - GOAL_HEIGHT + 8, GOAL_WIDTH - 12, GOAL_HEIGHT - 14);
            c.setLineDash([]);
            pin(GAME_WIDTH - GOAL_WIDTH / 2, PITCH_GROUND_Y - GOAL_HEIGHT - 16);
        }
        // The path of a clean kick from the mark, from the match's own ball step.
        if (t.spot && !kicked) {
            arc ||= path();
            c.fillStyle = '#69f5da';
            for (let i = 2; i < arc.length; i += 2) { c.globalAlpha = .35 + .5 * i / arc.length; c.beginPath(); c.arc(arc[i].x, arc[i].y, 2.6, 0, 7); c.fill(); }
        }
        c.restore();
    }
    function path() {
        const b = { ...soccerState.ball, x: SPOT, y: PITCH_GROUND_Y - soccerState.ball.radius, vx: 10.8, vy: -8.6 }, out = [];
        while (b.x < ITEM.x - ITEM.r - b.radius && out.length < 60) { Powers.freeStep(b, null, 0); out.push({ x: b.x, y: b.y }); }
        return out;
    }

    // ---- Words
    function tell(text, tone) {
        if (!cue) return;
        cue.dataset.tone = tone || '';
        const how = Rivals.el('span', '');
        if (!tone) how.append(Rivals.el('b', '', task().keys ? task().keys + ' ' : ''), task().how); // touch screens have buttons
        cue.replaceChildren(Rivals.el('strong', '', text), how);
    }
    function paint() {
        if (!bar) return;
        const skill = task()?.skill ?? SKILLS.length;
        bar.replaceChildren(...SKILLS.map((name, i) => {
            const all = TASKS.filter(k => k.skill === i).length, won = TASKS.filter((k, n) => k.skill === i && n < at).length;
            const box = Rivals.el('span', i < skill ? 'won' : i === skill ? 'now' : '', name);
            if (i === skill) box.setAttribute('aria-current', 'step');
            for (let k = 0; k < all; k++) box.append(Rivals.el('i', k < won ? 'won' : ''));
            return box;
        }));
        if (task()) tell(task().say);
    }

    // ---- Start, end and leaving
    function open() {
        stop();
        const s = soccerState;
        AudioSynth.play('tap');
        showScreen(document.getElementById('screen-game'));
        window.scrollTo(0, 0);
        currentMapIndex = 0;
        Object.assign(s, { training: true, cup: null, rival: null, playerName: avatarState.nome || 'HERO', playerScore: 0, botScore: 0, active: true });
        s.player.look = s.bot.look = Progress.wearable(avatarState);
        document.getElementById('venue').textContent = maps[0].name;
        document.getElementById('game-result-screen').style.display = 'none';
        stage().dataset.training = '';
        if (cue) cue.hidden = false;
        BotAI.mind.enabled = false;
        steamParticles = [];
        Powers.reset(true);
        clearGameInput();
        isGameCountdown = isGoalScored = false;
        Show.start();
        at = 0;
        place(); paint();
        lastFrameTime = null; physicsRemainder = 0;
        gameLoopId ||= requestAnimationFrame(gameLoop);
        gameCanvas.focus({ preventScroll: true });
    }
    // Leaves no trace on the next match. Runs with every match timer reset.
    function stop() {
        if (end) { end.hidden = true; delete stage().dataset.training; }
        if (!soccerState.training) return;
        soccerState.training = false;
        BotAI.mind.enabled = true;
        if (cue) cue.hidden = true;
    }
    function finish() {
        try { localStorage.setItem(DONE, '1'); } catch {}
        soccerState.active = false;
        clearGameInput();
        cancelAnimationFrame(gameLoopId);
        gameLoopId = null;
        cancelRoundTimers();
        drawSoccerScene();
        if (!end) return;
        stage().dataset.training = ''; // the three skills stay above the sheet, all done
        paint();
        end.hidden = false;
        end.querySelector('button').focus({ preventScroll: true });
    }
    function build() {
        const { el } = Rivals;
        bar = el('div', 'training-bar'); bar.setAttribute('aria-label', 'Etapas do treino');
        document.querySelector('.game-hud').after(bar);
        cue = el('div', 'training-cue'); cue.hidden = true; cue.setAttribute('role', 'status');
        end = el('div'); end.id = 'training-end'; end.hidden = true;
        end.setAttribute('role', 'dialog'); end.setAttribute('aria-modal', 'true'); end.setAttribute('aria-labelledby', 'training-title');
        const title = el('h2', '', 'Treino completo'), actions = el('div', 'result-actions');
        title.id = 'training-title';
        const button = (cls, text, run) => { const b = el('button', 'btn ' + cls, text); b.type = 'button'; b.addEventListener('click', run); return b; };
        actions.append(button('btn-primary btn-neon-blue', 'JOGAR', () => { stop(); Hub.play(); }), button('btn-secondary', 'REPETIR', open),
            button('btn-secondary', 'SAIR', () => { stop(); document.getElementById('btn-game-exit').click(); }));
        end.append(title, el('p', '', 'Na partida é a mesma bola, com alguém disputando. Quem fizer 5 gols primeiro vence.'), actions);
        document.querySelector('.canvas-wrapper').append(cue, end);
    }
    if (SLICE && typeof document.querySelector === 'function') window.addEventListener('DOMContentLoaded', build);
    return { TASKS, SKILLS, open, stop, step, touch, goal, draw, done, get task() { return at; }, get about() { return task().say; } };
})();
