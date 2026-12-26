// Pause of the slice. The loop and every match timer stop together and go on from the same instant, so a pause
// neither spends nor gains clock, countdown or goal break.
const Pause = (() => {
    const RETURN = 700; // ms to put the thumbs back before live play goes on
    const RULE = 'Quem fizer 5 gols vence na hora. No fim do tempo, vence quem estiver na frente.';
    const timers = new Set();
    let state = 'off', since = 0, returning, screen; // off, on (menu open) or back (about to go on)

    function arm(t) {
        t.due = performance.now() + t.left;
        t.id = setTimeout(fire, t.left, t);
    }
    function fire(t) {
        if (t.every) {
            // A late tick does not push the next one, and missed ticks are skipped.
            t.left = t.every - (performance.now() - t.due) % t.every;
            arm(t);
        } else timers.delete(t);
        t.run();
    }
    function add(run, ms, every) {
        const t = { run, every, left: ms };
        timers.add(t);
        if (state === 'off') arm(t);
        return t;
    }
    const every = (run, ms) => add(run, ms, ms);
    const after = (run, ms) => add(run, ms, 0);
    function clear(t) {
        if (!t) return;
        clearTimeout(t.id);
        timers.delete(t);
    }

    const live = () => !isGameCountdown && !isGoalScored;
    const sign = on => document.getElementById('game-countdown').classList[on ? 'add' : 'remove']('active');

    function open() {
        if (!soccerState.active || state === 'on') return;
        if (state === 'back') { clearTimeout(returning); sign(false); }
        else {
            since = performance.now();
            for (const t of timers) { clearTimeout(t.id); t.left = Math.max(0, t.due - since); }
            holdMatch();
        }
        state = 'on';
        AudioSynth.play('tap');
        Sound.excite(.05);
        show();
    }
    function close() {
        if (state !== 'on') return;
        state = 'back';
        hide();
        if (!live()) return go();
        document.getElementById('game-countdown').innerText = 'GO!';
        sign(true);
        returning = setTimeout(go, RETURN);
    }
    function go() {
        if (live()) sign(false);
        state = 'off';
        timers.forEach(arm);
        resumeMatch(performance.now() - since);
    }
    // The match is over or was left: nothing may fire later.
    function reset() {
        clearTimeout(returning);
        timers.forEach(clear);
        state = 'off';
        hide();
    }
    const toggle = () => state === 'on' ? close() : open();

    // True when the game must ignore the key. Movement held during the pause counts again when play goes on.
    function key(e) {
        if (e.code === 'Escape' || e.code === 'KeyP' && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            if (!e.repeat) toggle();
            return true;
        }
        if (state === 'off') return false;
        const arrow = e.code.startsWith('Arrow');
        if (state === 'on' && (e.code === 'Tab' || arrow)) {
            // A volume slider keeps its own arrows.
            if (arrow && document.activeElement?.type === 'range') return true;
            const list = [...screen.querySelectorAll('button,input')], step = e.shiftKey || e.code === 'ArrowLeft' || e.code === 'ArrowUp' ? -1 : 1;
            e.preventDefault();
            list[(list.indexOf(document.activeElement) + step + list.length) % list.length].focus();
            return true;
        }
        if (state === 'back' && (arrow || e.code === 'Space')) e.preventDefault();
        if (['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'].includes(e.code)) keys[e.code] = true;
        return true;
    }

    function show() {
        if (!screen) return;
        const { rival, training } = soccerState, about = screen.querySelector('.pause-rival');
        if (training) about.replaceChildren(Rivals.el('strong', '', 'Treino'), Rivals.el('span', '', Training.about));
        else about.replaceChildren(Rivals.el('strong', '', rival.nome), Rivals.profile(rival));
        screen.querySelector('.pause-note').textContent = training ? 'O treino não muda XP, escada nem copa.' : soccerState.cup ? 'Se sair, esta rodada da copa recomeça do 0 × 0.' : 'Se sair, esta partida não conta.';
        screen.hidden = false;
        screen.querySelector('button').focus({ preventScroll: true });
    }
    // Focus goes to the pitch: Space must kick, not press the pause button again.
    function hide() {
        if (!screen || screen.hidden) return;
        screen.hidden = true;
        gameCanvas.focus({ preventScroll: true });
    }
    // A tap is read from the touch itself: with another finger on the controls the browser sends no click.
    function press(button, event, run) {
        button.addEventListener(event, e => { e.preventDefault(); run(); });
        button.addEventListener('click', run);
    }
    function setup() {
        const { el } = Rivals;
        const button = el('button', 'btn btn-secondary');
        button.id = 'btn-pause'; button.type = 'button';
        button.append(el('i'), el('span', '', 'PAUSAR'));
        button.setAttribute('aria-label', 'Pausar a partida');
        button.setAttribute('aria-keyshortcuts', 'Escape P');
        document.getElementById('btn-game-exit-to-creator').after(button);
        press(button, 'touchstart', toggle);

        screen = el('div');
        screen.id = 'pause-screen'; screen.hidden = true;
        screen.setAttribute('role', 'dialog'); screen.setAttribute('aria-modal', 'true'); screen.setAttribute('aria-labelledby', 'pause-title');
        const title = el('h2', '', 'Pausa'), actions = el('div', 'result-actions');
        title.id = 'pause-title';
        const go = el('button', 'btn btn-primary btn-neon-blue', 'CONTINUAR'), leave = el('button', 'btn btn-secondary', 'SAIR');
        go.type = leave.type = 'button';
        press(go, 'touchend', close);
        press(leave, 'touchend', () => document.getElementById('btn-game-exit-to-creator').click());
        actions.append(go, leave);
        screen.append(title, el('div', 'pause-rival'), actions, el('div', 'pause-note'), Sound.panel(),
            el('div', 'pause-keys', 'A e D ou setas movem. W pula. Espaço chuta. Esc ou P pausa.'));
        actions.after(el('div', 'pause-rule', RULE));
        document.querySelector('.canvas-wrapper').append(screen);
        gameCanvas.tabIndex = -1;
        window.addEventListener('blur', open);
        document.addEventListener('visibilitychange', () => { if (document.hidden) open(); });
    }
    if (SLICE && typeof document.querySelector === 'function') window.addEventListener('DOMContentLoaded', setup);
    return { get frozen() { return state !== 'off'; }, get state() { return state; }, RULE, every, after, clear, open, close, toggle, reset, key };
})();
