// Hub of the slice: the menu is the poster of the next match. Your athlete faces the next rival inside the real
// arena, one press plays it, and the four places of the game sit below with their current state.
const Hub = (() => {
    const LEVEL = 'finta26-nivel';
    const { el } = Rivals;
    let root, canvas, menu, parts = {}, frameId, last = 0, scene = null;

    // ---- What comes next: the running cup first, then the ladder.
    function level() {
        let l = null;
        try { l = localStorage.getItem(LEVEL); } catch {}
        return ['easy', 'normal', 'hard'].includes(l) ? l : 'normal';
    }
    function next() {
        const cup = Cup.next();
        if (cup) return { cup: true, rival: cup.rival, level: cup.level, when: cup.note };
        const rung = Progress.rung(), step = Math.min(rung, Rivals.TOP);
        return { cup: false, rival: Rivals.LADDER[step], level: step === Rivals.TOP ? 'pro' : level(),
            when: rung > Rivals.TOP ? 'Escada completa, revanche no topo' : 'Escada do Eclipse, degrau ' + (step + 1) + ' de ' + Rivals.LADDER.length };
    }
    function saved() {
        try { const look = JSON.parse(localStorage.getItem(SAVE_KEY)); return look && typeof look === 'object' ? fitLook(look) : null; } catch { return null; }
    }
    // The stored athlete goes on the pitch, never a fitting that was left open in the wardrobe.
    function wear() {
        const look = saved();
        if (look) avatarState = Progress.wearable({ ...avatarState, ...look });
        deusTrial = false;
        return !!look;
    }
    function play() {
        const n = next();
        wear();
        AudioSynth.play('save');
        if (n.cup) Cup.queue(); else Rivals.pick(n.rival);
        soccerState.difficulty = n.level;
        startHeadSoccerGame();
    }
    function setup(tab) {
        wear();
        promptDifficulty(level => { soccerState.difficulty = level; startHeadSoccerGame(); });
        Cup.tab(tab);
    }
    function wardrobe() {
        AudioSynth.play('tap');
        isEditMode = wear();
        if (!isEditMode) resetAvatarState();
        openCreator();
    }

    // ---- Poster
    function pieces() {
        let open = 0, total = 0;
        for (const { id, count } of CATEGORIES) for (let n = 1; n <= count; n++) { total++; if (Progress.unlocked(id, n)) open++; }
        return open + ' de ' + total + ' peças abertas';
    }
    function pips(states) {
        const row = el('span', 'pips');
        row.setAttribute('aria-hidden', 'true');
        for (const s of states) row.append(el('i', s));
        return row;
    }
    function refresh() {
        const n = next(), look = saved(), who = Progress.wearable(look ? { ...avatarState, ...look } : avatarState), foe = Rivals.dress(n.rival, who);
        const theme = maps[n.rival.arena].bgStyle, lvl = Progress.level(), rung = Progress.rung(), { cup, titles } = Cup.read();
        scene = { me: who, foe, theme, solar: n.rival.id === 'eclipse' };
        root.style.setProperty('--place', Arena.accent(theme));
        root.style.setProperty('--me', Show.colours(who).main);

        const name = (who.nome || 'HERO').toUpperCase();
        parts.name.textContent = name; parts.name.style.setProperty('--n', Math.max(5, name.length));
        parts.foe.textContent = n.rival.nome; parts.foe.style.setProperty('--n', Math.max(5, n.rival.nome.length));
        parts.traits.replaceChildren(...Rivals.profile(n.rival).childNodes);
        parts.when.textContent = n.when;
        parts.terms.textContent = n.rival.city + ', nível ' + BOT_LEVELS[n.level].label.toLowerCase() + ', até ' + GOALS_TO_WIN + ' gols';
        parts.go.textContent = look ? 'JOGAR' : 'CRIAR CRAQUE';
        parts.go.onclick = look ? play : wardrobe;
        parts.other.textContent = !look ? 'Jogar agora com HERO' : n.cup ? 'Ver tabela' : n.level === 'pro' ? 'Ver a escada' : 'Trocar nível';
        parts.other.onclick = !look ? play : () => setup(n.cup ? 'copa' : 'desafio');
        parts.drill.textContent = Training.done() ? 'Repetir treino' : 'Treino rápido';
        parts.keys.hidden = Progress.data.matches > 0;

        parts.profile.querySelector('strong').textContent = name;
        parts.profile.querySelector('span').textContent = 'Nível ' + lvl.level;
        parts.profile.querySelector('i').style.setProperty('--fill', (100 * lvl.into / lvl.next).toFixed(1) + '%');
        parts.profile.setAttribute('aria-label', look ? 'Jogador salvo: ' + name + ', nível ' + lvl.level : 'Criar jogador');

        const fill = (tile, text, extra) => { const [, line] = tile.children; line.replaceChildren(text); tile.querySelector('.pips')?.remove(); if (extra) tile.append(extra); };
        fill(parts.career, rung > Rivals.TOP ? 'Todos vencidos' : 'Próximo: ' + Rivals.LADDER[Math.min(rung, Rivals.TOP)].nome, pips(Rivals.LADDER.map((_, i) => i < rung ? 'won' : i === rung ? 'now' : '')));
        const won = titles.easy + titles.normal + titles.hard;
        fill(parts.cup, !cup ? won ? won + (won === 1 ? ' título' : ' títulos') : 'Quatro rivais, uma tabela' : Cup.over(cup) ? 'Terminou em ' + Cup.place(cup) + 'º' : 'Rodada ' + (cup.games.length + 1) + ' de ' + Cup.ROUNDS.length + (cup.games.length ? ', ' + Cup.place(cup) + 'º lugar' : ''),
            cup && pips(Cup.ROUNDS.map((_, i) => { const g = cup.games[i]; return !g ? i === cup.games.length ? 'now' : '' : g[0] > g[1] ? 'won' : g[0] === g[1] ? 'tied' : 'lost'; })));
        fill(parts.wardrobe, pieces());
        fill(parts.solar, Progress.open(7) ? 'Coleção liberada' : 'Vença ECLIPSE no Profissional');
        parts.note.hidden = !Store.memory;
        cancelAnimationFrame(frameId);
        last = 0;
        frameId = requestAnimationFrame(draw);
    }

    // The arena covers the screen with its touchline on the same height as the athletes' feet.
    function draw(now) {
        if (!menu.classList.contains('active') || !canvas.clientHeight || !scene) return;
        if (!reducedMotion.matches) frameId = requestAnimationFrame(draw);
        if (now - last < 31) return;
        last = now;
        const W = canvas.clientWidth, H = canvas.clientHeight, d = Math.min(2, devicePixelRatio || 1), still = reducedMotion.matches, t = still ? 0 : now;
        if (canvas.width !== Math.round(W * d) || canvas.height !== Math.round(H * d)) { canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); }
        const c = canvas.getContext('2d'), tall = H > W, ground = H * (tall ? .5 : .715), body = tall ? Math.min(W * .74, H * .34) : Math.min(H * .585, W * .36);
        root.style.setProperty('--ground', ground.toFixed(0) + 'px');
        c.setTransform(d, 0, 0, d, 0, 0);
        const s = Math.max(W / 1120, ground / 540), left = (W - 1120 * s) / 2;
        c.save(); c.translate(left, ground - 540 * s); c.scale(s, s); Arena.draw(c, scene.theme, t); c.restore();
        const floor = ground + 88 * s;
        if (floor < H) { c.fillStyle = '#070c16'; c.fillRect(0, floor, W, H - floor); }
        // Ink from the top and the bottom for the bars, and a calm centre for the words.
        const veil = c.createLinearGradient(0, 0, 0, H);
        for (const [o, a] of [[0, 'cc'], [.16, '40'], [.42, '14'], [ground / H, '2b'], [Math.min(.99, ground / H + .13), 'f2'], [1, 'ff']]) veil.addColorStop(o, '#070c16' + a);
        c.fillStyle = veil; c.fillRect(0, 0, W, H);
        if (!tall) { const calm = c.createRadialGradient(W / 2, H * .44, 0, W / 2, H * .44, W * .3); calm.addColorStop(0, '#070c16cc'); calm.addColorStop(.55, '#070c1680'); calm.addColorStop(1, '#070c1600'); c.fillStyle = calm; c.fillRect(0, 0, W, H); }

        const k = body / 214, feet = ground + body * .085, side = tall ? .27 : .225;
        if (scene.solar) eclipse(c, W * (1 - side), feet - body * .54, Math.min(body * .44, W * (tall ? .3 : .19)), t);
        for (const [look, x, dir, phase] of [[scene.me, W * side, 1, 0], [scene.foe, W * (1 - side), -1, 1.7]]) {
            const shade = c.createRadialGradient(0, 0, 0, 0, 0, 1); shade.addColorStop(0, '#02060dcc'); shade.addColorStop(1, '#02060d00');
            c.save(); c.translate(x, feet); c.scale(body * .3, body * .045); c.fillStyle = shade; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
            c.save(); c.translate(x, feet); c.scale(dir * k, k); c.translate(-128, -251);
            Kit.paint(c, look, 'quarter', { run: .3, gait: phase ? .82 : .86, bob: still ? 0 : Math.sin(t * .0021 + phase) * 1.3, blink: !still && (t + phase * 900) % 4100 < 130 });
            c.restore();
        }
        // The match ball stands between the names, where a poster has its ×.
        const mark = parts.ball.getBoundingClientRect(), box = canvas.getBoundingClientRect(), r = mark.height / 2;
        if (r) { c.save(); c.translate(mark.left - box.left + r, mark.top - box.top + r + (still ? 0 : Math.sin(t * .0016) * r * .06)); drawLitBall(c, r * .94, t * .00022, scene.solar); c.restore(); }
    }
    // Only the last rival brings the eclipse to the sky.
    function eclipse(c, x, y, r, t) {
        c.save(); c.translate(x, y);
        const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.7);
        for (const [o, col] of [[0, '#04070fd9'], [.55, '#04070fd9'], [.575, '#ffdd89'], [.592, '#fff3c2'], [.62, '#f2a14688'], [.75, '#f2c55c22'], [1, '#f2c55c00']]) g.addColorStop(o, col);
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.7, 0, 7); c.fill();
        c.rotate(t * .00004); c.fillStyle = '#ffdf9a99';
        for (let i = 0; i < 48; i++) { c.rotate(Math.PI / 24); c.fillRect(r * 1.09, -.7, i % 4 ? 5 : 13, 1.4); }
        c.restore();
    }

    // ---- Structure, built once
    function button(cls, run, ...kids) { const b = el('button', cls); b.type = 'button'; b.append(...kids); if (run) b.addEventListener('click', run); return b; }
    function tile(id, name, run) { const b = button('hub-tile', run, el('strong', '', name), el('small')); b.id = 'hub-' + id; return b; }
    function build() {
        menu = document.getElementById('screen-menu');
        root = el('div'); root.id = 'hub';
        canvas = el('canvas'); canvas.setAttribute('aria-hidden', 'true');
        const brand = el('div', 'hub-brand'), logo = el('img'); logo.src = 'assets/logo/finta.svg'; logo.alt = '';
        brand.append(logo, el('h1', '', 'FINTA 26'));
        const xp = el('i');
        parts.profile = button('hub-profile', () => { if (saved()) { AudioSynth.play('tap'); openSaveGallery(); } else wardrobe(); }, el('strong'), el('span'), xp);
        const sheet = el('div', 'hub-sound'); sheet.id = 'hub-sound'; sheet.hidden = true; sheet.append(Sound.panel());
        const sound = button('hub-tool', () => { AudioSynth.play('tap'); show(sheet.hidden); }, 'Som');
        const show = on => { sheet.hidden = !on; sound.setAttribute('aria-expanded', String(on)); };
        sound.id = 'hub-som'; sound.setAttribute('aria-controls', 'hub-sound'); show(false);
        document.addEventListener('pointerdown', e => { if (!sheet.hidden && !sheet.contains(e.target) && e.target !== sound) show(false); });
        root.addEventListener('keydown', e => { if (e.code === 'Escape' && !sheet.hidden) { show(false); sound.focus(); } });
        const top = el('header', 'hub-top'); top.append(brand, parts.profile, sound, sheet);
        parts.note = el('div', 'hub-note', Store.notice); parts.note.setAttribute('role', 'status');

        const mine = el('div', 'hub-side mine'), foe = el('div', 'hub-side foe'), mid = el('div', 'hub-mid');
        parts.name = el('strong'); parts.foe = el('strong'); parts.traits = el('span', 'traits');
        mine.append(parts.name); foe.append(parts.foe, parts.traits);
        parts.when = el('div', 'hub-when'); parts.terms = el('div', 'hub-terms');
        parts.go = button('hub-go'); parts.other = button('hub-link');
        parts.drill = button('hub-link', () => { wear(); Training.open(); }); parts.drill.id = 'hub-treino';
        const links = el('div', 'hub-links'); links.append(parts.other, parts.drill);
        parts.keys = el('div', 'hub-keys', 'A e D movem, W pula, Espaço chuta');
        parts.ball = el('span', 'hub-ball'); parts.ball.setAttribute('aria-hidden', 'true');
        mid.append(parts.when, parts.ball, parts.go, parts.terms, links, parts.keys);

        const nav = el('nav', 'hub-nav'); nav.setAttribute('aria-label', 'Principal');
        parts.career = tile('carreira', 'Carreira', () => setup('desafio'));
        parts.cup = tile('copa', 'Copa Eclipse', () => setup('copa'));
        parts.wardrobe = tile('vestiario', 'Vestiário', wardrobe);
        parts.solar = tile('deus', 'Coleção DEUS', () => document.getElementById('solar-info').click());
        nav.append(parts.career, parts.cup, parts.wardrobe, parts.solar);
        root.append(canvas, top, parts.note, mine, foe, mid, nav);
        menu.append(root);

        for (const l of ['easy', 'normal', 'hard']) document.getElementById('btn-diff-' + l).addEventListener('click', () => { try { localStorage.setItem(LEVEL, l); } catch {} });
        document.getElementById('btn-game-exit-to-creator').textContent = '◀ SAIR';
        const wake = () => { if (menu.classList.contains('active')) refresh(); };
        new MutationObserver(wake).observe(menu, { attributes: true, attributeFilter: ['class'] });
        window.addEventListener('resize', wake);
        reducedMotion.addEventListener('change', wake);
        window.addEventListener('storage', wake);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
        wake();
    }
    if (SLICE && typeof document.querySelector === 'function') {
        // One condensed sport face for every title. Phones have no Impact, so without it they fall to a wide sans.
        const face = document.createElement('link');
        face.rel = 'stylesheet'; face.href = 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,800;1,800&display=swap';
        document.head?.append(face);
        window.addEventListener('DOMContentLoaded', build);
    }
    return { next, play, setup, saved, level, refresh };
})();
