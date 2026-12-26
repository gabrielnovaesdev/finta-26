// Copa Eclipse: five teams, everyone meets once, three points per win. Only the player's results are stored.
// The other scores come from the seed of the cup, and the table and objectives are worked out from both.
const Cup = (() => {
    const KEY = 'finta26-copa', COPY = 'finta26-copa-copia', VERSION = 1, TIME = 60;
    const LEVELS = ['easy', 'normal', 'hard'];
    const NEXT = { easy: 'normal', normal: 'hard', hard: 'pro' };
    const TEAMS = ['voce', 'farol', 'bigorna', 'mare', 'eclipse'];
    const POWER = { farol: 1, bigorna: 1.15, mare: 1.25, eclipse: 1.7 };
    // The player's rival in each round and the other games of it. The player rests once, inside round two.
    const ROUNDS = [
        { rival: 'farol', others: [['bigorna', 'mare']] },
        { rival: 'bigorna', others: [['farol', 'eclipse'], ['farol', 'bigorna'], ['mare', 'eclipse']] },
        { rival: 'mare', others: [['bigorna', 'eclipse']] },
        { rival: 'eclipse', others: [['farol', 'mare']] }
    ];
    const over = cup => cup.games.length === ROUNDS.length;
    const lost = g => g[0] < g[1];
    const goals = cup => cup.games.reduce((n, g) => n + g[0], 0);
    // Each objective pays once, in the round that completes it. XP counts before the level multiplier, like a contract.
    const OBJECTIVES = [
        { id: 'goleador', nome: 'Goleador', goal: 'Marque 10 gols na copa', xp: 80, done: cup => goals(cup) >= 10, failed: over, count: cup => Math.min(10, goals(cup)) + '/10' },
        { id: 'invicto', nome: 'Invicto', goal: 'Termine sem derrota', xp: 80, done: cup => over(cup) && !cup.games.some(lost), failed: cup => cup.games.some(lost), count: cup => cup.games.length + '/' + ROUNDS.length },
        { id: 'eclipse', nome: 'Fim do Eclipse', goal: 'Vença o ECLIPSE', xp: 80, done: cup => over(cup) && cup.games[3][0] > cup.games[3][1], failed: over, count: () => '' },
        { id: 'campeao', nome: 'Campeão', goal: 'Termine em primeiro', xp: 200, done: cup => over(cup) && place(cup) === 1, failed: over, count: () => '' }
    ];

    // ---- Storage. Anything unreadable is kept in a copy and never breaks the game.
    let unsaved = null, notice = '';
    const blank = () => ({ v: VERSION, titles: { easy: 0, normal: 0, hard: 0 }, cup: null });
    const whole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
    const goodTitles = t => !!t && LEVELS.every(l => whole(t[l], 1e6));
    const goodCup = cup => !!cup && whole(cup.seed, 0xffffffff) && LEVELS.includes(cup.level)
        && Array.isArray(cup.games) && cup.games.length <= ROUNDS.length
        && cup.games.every(g => Array.isArray(g) && g.length === 2 && whole(g[0], 5) && whole(g[1], 5) && g[0] + g[1] < 10)
        && Array.isArray(cup.paid) && cup.paid.every(id => OBJECTIVES.some(o => o.id === id));

    function read() {
        if (unsaved) return unsaved;
        let raw = null, saved = null;
        try { raw = localStorage.getItem(KEY); } catch {}
        if (raw === null) return blank();
        try { saved = JSON.parse(raw); } catch {}
        if (saved?.v === VERSION && goodTitles(saved.titles) && (saved.cup === null || goodCup(saved.cup))) return saved;
        const rest = blank();
        if (goodTitles(saved?.titles)) rest.titles = saved.titles;
        try { localStorage.setItem(COPY, raw); } catch { return rest; }
        write(rest);
        notice = 'A copa salva estava ilegível. Guardei uma cópia neste navegador e os títulos que deu para ler.';
        return rest;
    }
    function write(state) {
        try { localStorage.setItem(KEY, JSON.stringify(state)); unsaved = null; notice = ''; }
        catch { unsaved = state; notice = 'O navegador não deixou gravar. A copa vale só até você fechar esta página.'; }
    }

    // ---- Table
    function dice(seed) {
        let a = seed >>> 0;
        return () => {
            a = a + 0x6d2b79f5 | 0;
            let t = Math.imul(a ^ a >>> 15, 1 | a);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    // Five chances for each side, and the match also ends at five goals.
    function score(seed, a, b) {
        const next = dice(seed + TEAMS.indexOf(a) * 7919 + TEAMS.indexOf(b) * 104729), out = [0, 0];
        const chance = [.3 * POWER[a] / POWER[b], .3 * POWER[b] / POWER[a]];
        for (let i = 0; i < 5; i++) for (const side of [0, 1]) if (next() < chance[side]) out[side]++;
        if (out[0] + out[1] === 10) out[POWER[a] < POWER[b] ? 0 : 1]--;
        return out;
    }
    // Points, goal difference, goals scored, then a draw of lots fixed by the seed.
    function table(cup) {
        const rows = TEAMS.map((id, i) => ({ id, games: 0, points: 0, scored: 0, conceded: 0, lot: cup.games.length ? dice(cup.seed ^ i + 1)() : i }));
        const row = id => rows[TEAMS.indexOf(id)];
        const add = (a, b, [x, y]) => {
            for (const [r, f, c] of [[row(a), x, y], [row(b), y, x]]) {
                r.games++; r.scored += f; r.conceded += c;
                r.points += f > c ? 3 : f === c ? 1 : 0;
            }
        };
        cup.games.forEach((game, i) => {
            add('voce', ROUNDS[i].rival, game);
            for (const [a, b] of ROUNDS[i].others) add(a, b, score(cup.seed, a, b));
        });
        return rows.sort((a, b) => b.points - a.points || (b.scored - b.conceded) - (a.scored - a.conceded) || b.scored - a.scored || a.lot - b.lot);
    }
    const place = cup => table(cup).findIndex(r => r.id === 'voce') + 1;

    // ---- Playing
    let queued = false, report = null;
    const rivalOf = round => Rivals.LADDER.find(r => r.id === ROUNDS[round].rival);
    // ECLIPSE plays one level above the cup. On DIFÍCIL that is PROFISSIONAL, which still is the only key to DEUS.
    const levelOf = (cup, round = cup.games.length) => ROUNDS[round].rival === 'eclipse' ? NEXT[cup.level] : cup.level;

    function create(level, seed = Math.floor(Math.random() * 0x100000000)) {
        const state = read();
        if (!LEVELS.includes(level) || state.cup && !over(state.cup)) return state.cup;
        state.cup = { seed, level, games: [], paid: [] };
        write(state);
        return state.cup;
    }
    function leave() { const state = read(); state.cup = null; write(state); }
    function queue() { const cup = read().cup; queued = !!cup && !over(cup); return queued; }
    // The next match of the running cup, or null.
    function next() {
        const { cup } = read();
        if (!cup || over(cup)) return null;
        const round = cup.games.length;
        return { seed: cup.seed, round, rival: rivalOf(round), level: levelOf(cup), time: TIME, note: 'Copa Eclipse, rodada ' + (round + 1) + ' de ' + ROUNDS.length };
    }
    // The match about to start, when it was asked from the cup.
    function take() { const cup = queued ? next() : null; queued = false; return cup; }
    // Stores the final score once and returns the XP of the objectives it completed. The round is checked against
    // what is stored now, so another tab or a repeated call can neither add a game nor pay twice.
    function settle(match) {
        const ticket = soccerState.cup, state = read(), cup = state.cup;
        report = { won: [], stale: !cup || cup.seed !== ticket.seed || cup.games.length !== ticket.round };
        if (report.stale) return 0;
        cup.games.push([match.goals, match.conceded]);
        report.won = OBJECTIVES.filter(o => !cup.paid.includes(o.id) && o.done(cup));
        cup.paid.push(...report.won.map(o => o.id));
        if (over(cup) && place(cup) === 1) state.titles[cup.level]++;
        write(state);
        report.cup = cup;
        // A win here also counts on the ladder, one step at a time.
        const step = Rivals.LADDER.indexOf(ticket.rival);
        if (match.result === 'win' && step < Rivals.TOP && step <= Progress.rung()) Progress.climb(step + 1);
        return report.won.reduce((xp, o) => xp + o.xp, 0);
    }

    // ---- Screens
    const { el } = Rivals;
    const points = n => n + (n === 1 ? ' ponto' : ' pontos');
    const name = id => id === 'voce' ? (avatarState.nome || 'HERO').toUpperCase() : Rivals.LADDER.find(r => r.id === id).nome;
    const outcome = g => g[0] > g[1] ? 'vitória' : lost(g) ? 'derrota' : 'empate';
    let modal, host;

    // Under the reward: where the player stands and what comes next.
    function result() {
        Rivals.hide();
        document.getElementById('rival-next')?.remove();
        document.getElementById('cup-paid')?.remove();
        document.getElementById('btn-game-restart').textContent = 'VER TABELA';
        const line = el('div', 'rival-next'), reward = document.getElementById('reward'), { cup, won, stale } = report;
        line.id = 'rival-next';
        if (stale) line.append(el('small', '', 'Copa Eclipse'), el('strong', '', 'Rodada já registrada'), el('span', '', 'em outra aba'));
        else {
            const at = place(cup), mine = table(cup)[at - 1];
            line.append(el('small', '', over(cup) ? 'Copa Eclipse, classificação final' : soccerState.cup.note),
                el('strong', '', over(cup) && at === 1 ? 'Campeão' : at + 'º lugar'),
                el('span', '', points(mine.points) + (over(cup) ? '' : ', próximo: ' + rivalOf(cup.games.length).nome)));
        }
        if (notice) line.append(el('small', 'cup-notice', notice));
        reward.after(line);
        if (!won.length) return;
        const paid = el('div', 'contract-paid ok');
        paid.id = 'cup-paid';
        paid.append(el('strong', '', won.length > 1 ? 'Objetivos cumpridos' : 'Objetivo cumprido'), el('span', '', won.map(o => o.nome).join(', ')));
        reward.after(paid);
    }

    function button(cls, text, run) {
        const b = el('button', cls, text);
        b.type = 'button';
        b.addEventListener('click', () => { AudioSynth.play('tap'); run(b); });
        return b;
    }
    let level = 'normal';
    function drawStart(titles) {
        const list = el('div', 'contracts');
        for (const l of LEVELS) {
            const b = button('contract', '', () => { level = l; draw(); host.querySelector('[aria-pressed=true]').focus(); });
            b.append(el('strong', '', BOT_LEVELS[l].label), el('small', '', 'ECLIPSE no ' + BOT_LEVELS[NEXT[l]].label));
            b.setAttribute('aria-pressed', String(l === level));
            list.append(b);
        }
        const won = LEVELS.filter(l => titles[l]).map(l => BOT_LEVELS[l].label + ' ' + titles[l]).join(', ');
        host.append(el('div', 'cup-lead', 'Um jogo de 60 segundos contra cada rival, ou até alguém fazer 5 gols. Vitória vale 3 pontos, empate vale 1.'), list,
            button('btn btn-primary btn-neon-blue cup-go', 'COMEÇAR A COPA', () => { create(level); draw(); host.querySelector('.cup-go').focus(); }), objectives({ games: [], paid: [], seed: 0 }));
        if (won) host.append(el('div', 'cup-lead', 'Seus títulos: ' + won));
    }
    function objectives(cup) {
        const list = el('ul', 'cup-goals');
        for (const o of OBJECTIVES) {
            const done = cup.paid.includes(o.id), item = el('li', done ? 'done' : o.failed(cup) ? 'failed' : '');
            item.append(el('strong', '', o.nome), el('small', '', o.goal), el('b', '', done ? 'Cumprido' : o.failed(cup) ? 'Não deu' : [o.count(cup), '+' + o.xp + ' XP'].filter(Boolean).join(', ')));
            list.append(item);
        }
        return list;
    }
    function standings(cup) {
        const t = el('table', 'cup-table'), head = el('tr'), body = el('tbody'), top = el('thead');
        for (const [text, full] of [['', 'Posição'], ['Time', 'Time'], ['J', 'Jogos'], ['SG', 'Saldo de gols'], ['Pts', 'Pontos']]) {
            const th = el('th', '', text); th.scope = 'col'; th.setAttribute('aria-label', full); head.append(th);
        }
        top.append(head);
        table(cup).forEach((r, i) => {
            const tr = el('tr', r.id === 'voce' ? 'me' : ''), diff = r.scored - r.conceded;
            for (const text of [cup.games.length ? String(i + 1) : '–', name(r.id), String(r.games), (diff > 0 ? '+' : '') + diff, String(r.points)]) tr.append(el('td', '', text));
            body.append(tr);
        });
        t.append(top, body);
        return t;
    }
    function drawCup(cup) {
        const now = cup.games.length, fixtures = el('ol', 'ladder'), next = el('div', 'cup-next'), text = el('div'), columns = el('div', 'cup-columns');
        ROUNDS.forEach((r, i) => {
            const g = cup.games[i], cell = el('li', 'rung' + (i === now ? ' now' : '') + (g ? ' ' + { vitória: 'won', empate: 'tied', derrota: 'lost' }[outcome(g)] : ''));
            cell.append(el('strong', '', rivalOf(i).nome), el('small', '', g ? g[0] + ' × ' + g[1] + ', ' + outcome(g) : i === now ? 'Agora' : 'Rodada ' + (i + 1)));
            fixtures.append(cell);
        });
        if (over(cup)) {
            const at = place(cup);
            text.append(el('strong', '', at === 1 ? 'Campeão da Copa Eclipse' : at + 'º lugar'), el('div', 'traits', points(table(cup)[at - 1].points) + ' no ' + BOT_LEVELS[cup.level].label));
            next.append(text, button('btn btn-primary btn-neon-blue cup-go', 'NOVA COPA', () => { leave(); draw(); host.querySelector('.cup-go').focus(); }));
        } else {
            const rival = rivalOf(now);
            text.append(el('small', '', rival.city + ', nível ' + BOT_LEVELS[levelOf(cup)].label), el('strong', '', rival.nome), Rivals.profile(rival));
            next.append(text, button('btn btn-primary btn-neon-blue cup-go', 'JOGAR RODADA ' + (now + 1), play));
        }
        columns.append(standings(cup), objectives(cup));
        host.append(fixtures, next, columns);
        if (over(cup)) return;
        let sure = false;
        host.append(button('cup-leave', 'Desistir desta copa', b => {
            if (sure) { leave(); draw(); host.querySelector('.cup-go').focus(); return; }
            sure = true; b.textContent = 'Toque de novo para apagar esta copa';
        }));
    }
    function draw() {
        const state = read();
        host.replaceChildren();
        if (notice) host.append(el('div', 'cup-notice', notice));
        if (state.cup) drawCup(state.cup); else drawStart(state.titles);
    }
    function play() {
        if (!queue()) return draw();
        modal.classList.remove('active');
        modal.onSelectCallback(levelOf(read().cup));
    }
    function tab(id) {
        modal.dataset.tab = id;
        modal.querySelector('h3').textContent = id === 'copa' ? 'Copa Eclipse' : 'Escada do Eclipse';
        for (const b of modal.querySelectorAll('[role=tab]')) {
            const on = b.id === 'tab-' + id;
            b.setAttribute('aria-selected', String(on));
            b.tabIndex = on ? 0 : -1;
        }
    }
    // From the result screen: the table, with the next round one press away.
    function open() {
        promptDifficulty(level => { soccerState.difficulty = level; startHeadSoccerGame(); });
        tab('copa');
        host.querySelector('.cup-go').focus({ preventScroll: true });
    }
    function setup() {
        modal = document.getElementById('difficulty-modal');
        const body = modal.querySelector('.modal-body'), tabs = el('div', 'tabs');
        host = el('div'); host.id = 'cup'; host.setAttribute('role', 'tabpanel'); host.setAttribute('aria-labelledby', 'tab-copa');
        tabs.setAttribute('role', 'tablist');
        for (const [id, text] of [['desafio', 'Carreira'], ['copa', 'Copa']]) {
            const b = button('', text, () => tab(id));
            b.id = 'tab-' + id; b.setAttribute('role', 'tab');
            tabs.append(b);
        }
        tabs.addEventListener('keydown', e => {
            if (e.code !== 'ArrowLeft' && e.code !== 'ArrowRight') return;
            const id = modal.dataset.tab === 'copa' ? 'desafio' : 'copa';
            tab(id); document.getElementById('tab-' + id).focus();
        });
        body.prepend(tabs, host);
        const cup = read().cup;
        tab(cup && !over(cup) ? 'copa' : 'desafio');
        draw();
        new MutationObserver(() => { if (modal.classList.contains('active')) draw(); }).observe(modal, { attributes: true, attributeFilter: ['class'] });
        // Another tab changed the career or the cup: use what it stored before writing again.
        window.addEventListener('storage', e => {
            if (e.key === null || e.key === 'finta26-progress') Progress.reload();
            if (e.key === null || e.key === KEY) draw();
        });
    }
    if (SLICE && typeof document.querySelector === 'function') window.addEventListener('DOMContentLoaded', setup);
    return { KEY, COPY, TEAMS, ROUNDS, OBJECTIVES, read, create, leave, queue, next, take, settle, tab: id => tab(id), table, place, score, levelOf, over, result, open, get notice() { return notice; }, get report() { return report; } };
})();
