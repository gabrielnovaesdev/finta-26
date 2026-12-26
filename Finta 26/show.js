// Presentation of the slice during and after a match: score bar in the kit colours, name marks, goal frames, the
// goal call, the last seconds and the result. It reads the match and never changes it.
const Show = (() => {
    const at = id => document.getElementById(id);
    // Shirt colours are the identity of each side. A dark shirt answers with its trim, so it still reads on ink.
    const light = hex => { const n = parseInt(hex.slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; };
    function colours(look) {
        const kit = Kit.palette[look?.clothes] || Kit.palette[0], all = kit.filter(x => /^#[0-9a-f]{6}$/i.test(x));
        const main = all.find(x => light(x) > .24) || '#e9f0fa';
        return { main, trim: all.find(x => x !== main && light(x) > .24) || '#e9f0fa' };
    }
    const kits = { player: { main: '#f4d74a', trim: '#ffffff' }, bot: { main: '#ff8291', trim: '#ffffff' } };
    let confetti = ['#f4d74a', '#ffffff', '#f4d74a', '#cfe0ff'];

    function start() {
        for (const side of ['player', 'bot']) kits[side] = colours(soccerState[side].look);
        const stage = document.querySelector?.('.game-container');
        stage?.style.setProperty('--me', kits.player.main);
        stage?.style.setProperty('--foe', kits.bot.main);
        stage?.style.setProperty('--place', Arena.accent(maps[currentMapIndex].bgStyle));
        at('game-timer').classList.remove('last');
        for (const side of ['player', 'bot']) count(side, 0);
        at('game-goal-banner').textContent = 'GOL';
        const foe = at('game-bot-name');
        foe.textContent = soccerState.botName.toUpperCase();
        foe.setAttribute?.('data-level', BOT_LEVELS[soccerState.difficulty].label.toLowerCase());
    }
    // Five marks under each score, one lit per goal: the match ends when a side lights them all.
    const count = (side, goals) => at('game-' + side + '-score').style.setProperty?.('--goals', goals);
    // The last five seconds are heard and seen.
    function clock(left) {
        const last = left > 0 && left <= 5;
        at('game-timer').classList[last ? 'add' : 'remove']('last');
        if (last) AudioSynth.play('tick');
    }
    function goal(scorer) {
        const { main, trim } = kits[scorer];
        count(scorer, soccerState[scorer + 'Score'] + 1);
        confetti = [main, trim, main, '#f3f6fa'];
        const banner = at('game-goal-banner'), who = scorer === 'player' ? soccerState.playerName : soccerState.botName;
        banner.style.setProperty?.('--team', main);
        banner.replaceChildren?.(Rivals.el('b', '', 'GOL'), Rivals.el('span', '', who.toUpperCase()));
    }

    // Name over the head: small capitals and a mark in the shirt colour. No box, so the ball is never covered.
    function tag(c, char, name) {
        const mine = char === soccerState.player, x = Math.max(40, Math.min(GAME_WIDTH - 40, char.x + char.width / 2)), y = Math.max(20, char.y - 15);
        c.save();
        c.font = '800 12px Outfit, "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
        c.lineJoin = 'round'; c.lineWidth = 3.5; c.strokeStyle = '#070c18e6'; c.fillStyle = '#f3f6fa';
        c.strokeText(name.toUpperCase(), x, y - 8, 150); c.fillText(name.toUpperCase(), x, y - 8, 150);
        c.beginPath(); c.moveTo(x - 5.5, y - 3); c.lineTo(x + 5.5, y - 3); c.lineTo(x, y + 3.5); c.closePath();
        c.lineWidth = 2.5; c.stroke(); c.fillStyle = kits[mine ? 'player' : 'bot'].main; c.fill();
        c.restore();
    }

    // Goal seen from the side, drawn for the left; the caller mirrors it. White steel, a net with depth and tape in
    // the colour of the side. A power that moves the bar repaints the frame in the colour of who holds it.
    function frame(c, y, h, col, power) {
        const back = y + Math.min(26, h * .16);
        const net = new Path2D(`M70 ${y}L0 ${back}V540H70Z`);
        c.fillStyle = '#060d1c9e'; c.fill(net);
        c.save(); c.clip(net);
        c.strokeStyle = '#dbe8fa3d'; c.lineWidth = 1; c.beginPath();
        for (let x = 4; x < 70; x += 9.5) { c.moveTo(x, y); c.lineTo(x - 3, 540); }
        for (let k = 0; k <= h + 30; k += 9.5) { c.moveTo(70, y + k); c.lineTo(0, back + k * (540 - back) / h); }
        c.stroke();
        const deep = c.createLinearGradient(0, 0, 70, 0); deep.addColorStop(0, '#04081499'); deep.addColorStop(1, '#04081400');
        c.fillStyle = deep; c.fillRect(0, y, 70, h);
        c.restore();
        c.lineJoin = 'round'; c.lineCap = 'butt';
        const post = () => { c.beginPath(); c.moveTo(0, y); c.lineTo(70, y); c.lineTo(70, 540); c.stroke(); };
        c.strokeStyle = '#070c18'; c.lineWidth = 10; post();
        c.strokeStyle = power ? power.col : '#dfe8f3'; c.lineWidth = 6.5; post();
        c.strokeStyle = '#ffffffb0'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, y - 1.8); c.lineTo(68, y - 1.8); c.moveTo(71.6, y + 2); c.lineTo(71.6, 540); c.stroke();
        c.fillStyle = col;
        for (const [px, py, w, k] of [[66.8, y + 14, 6.4, 13], [66.8, 517, 6.4, 13], [8, y - 3.2, 13, 6.4]]) c.fillRect(px, py, w, k);
        if (power?.soon) { c.strokeStyle = power.col; c.lineWidth = 3; c.setLineDash([7, 6]); const next = power.giant ? 310 : 410; c.beginPath(); c.moveTo(0, next); c.lineTo(70, next); c.stroke(); c.setLineDash([]); }
    }

    // After the whistle: who won stands on the left, large; the numbers and the next step stay on the right.
    function result() {
        AudioSynth.play('end');
        const { playerScore: a, botScore: b, player, bot, timer } = soccerState, box = at('game-result-screen'), podium = at('podium');
        // A match cut short by the fifth goal says so.
        at('result-title').setAttribute?.('data-why', Math.max(a, b) < GOALS_TO_WIN ? '' : 'No ' + GOALS_TO_WIN + 'º gol' + (timer > 0 ? ', com ' + timer + ' s no relógio' : ''));
        at('result-desc').setAttribute?.('data-me', soccerState.playerName.toUpperCase());
        at('result-desc').setAttribute?.('data-foe', soccerState.botName.toUpperCase());
        box.style.setProperty?.('--team', a === b ? '#dfe8f3' : kits[a > b ? 'player' : 'bot'].main);
        // The rival looks to the left. It is mirrored while drawing, so the shirt number stays readable.
        const pose = side => {
            const e = document.createElement('canvas'), c = e.getContext('2d');
            e.width = e.height = 768; c.scale(3, 3);
            if (side === bot) { c.translate(256, 0); c.scale(-1, 1); }
            Kit.paint(c, side.look, 'quarter', a === b ? { run: .3, gait: .86 } : { cheer: 1 });
            return e;
        };
        const cast = a === b ? [player, bot] : [a > b ? player : bot];
        podium.replaceChildren(...cast.map(pose));
    }
    return { start, clock, goal, tag, frame, result, colours, get confetti() { return confetti; } };
})();
