// Named rivals of the slice. A style only bends the level the player chose, so Hard stays harder than
// Normal. Every rival runs, jumps and kicks by the player's rules: styles change choices, not physics.
const Rivals = (() => {
    const LADDER = [
        { id: 'farol', nome: 'FAROL', arena: 0, city: 'Luzes da Cidade', strength: 'Fecha o chão', weakness: 'Quase não cabeceia', tip: 'Jogue por cima dele',
          style: level => ({ block: Math.max(level.block, .8), header: level.header * .55 }), alt: 4,
          look: { body: 0, skin: 5, hair: 4, hairColor: '#161d27', gaze: 7, eyes: 0, mouth: 4, hat: 1, clothes: 6, shorts: 1, shoes: 6 } },
        { id: 'bigorna', nome: 'BIGORNA', arena: 1, city: 'Porto Rubro', strength: 'Ataca sem parar', weakness: 'Volta devagar', tip: 'Roube a bola e puxe o contra-ataque',
          style: level => ({ hold: .44, block: level.block * .4, timing: Math.min(1, level.timing + .06), pace: { recover: .72, defend: .78, shadow: .82, evade: .8 } }), alt: 9,
          look: { body: 0, skin: 4, hair: 0, hairColor: '#161d27', gaze: 3, eyes: 0, mouth: 5, hat: 0, clothes: 11, shorts: 10, shoes: 11 } },
        { id: 'mare', nome: 'MARÉ', arena: 2, city: 'Costa Solar', strength: 'Domina a bola alta', weakness: 'Cai na finta', tip: 'Chute no vazio e passe por baixo',
          style: level => ({ header: Math.min(1, level.header + .3), horizon: level.horizon + 14, bite: .9, pace: { attack: .8 } }), alt: 2,
          look: { body: 0, skin: 6, hair: 9, hairColor: '#e6cf94', gaze: 1, eyes: 0, mouth: 2, hat: 0, clothes: 7, shorts: 2, shoes: 12 } },
        { id: 'eclipse', nome: 'ECLIPSE', arena: 0, city: 'Luzes da Cidade', strength: 'Sem ponto fraco', weakness: '', tip: 'Vença para liberar DEUS', style: () => ({}), alt: 3,
          look: { body: 0, skin: 6, eyes: 0, mouth: 4, ...DEUS, hairColor: '#fff4c4' } }
    ];
    const TOP = LADDER.length - 1;
    let card, timer, picked = null;

    const isOpen = step => step === TOP || step <= Progress.rung();
    // The next rival to beat, or the last regular one once all three have fallen.
    const current = () => LADDER[Math.min(Progress.rung(), TOP - 1)];
    function pick(rival) { if (isOpen(LADDER.indexOf(rival))) picked = rival; return picked; }
    // PROFISSIONAL keeps its published meaning: the DEUS rival, unbent, still opens the collection.
    function choose(difficulty) {
        if (difficulty === 'pro') return LADDER[TOP];
        return picked && picked !== LADDER[TOP] ? picked : current();
    }
    const shirt = id => { const n = parseInt((Kit.palette[id] || Kit.palette[0])[0].slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
    function dress(rival, player) {
        const look = { nome: rival.nome, ...rival.look };
        // ECLIPSE keeps the DEUS kit unless the player wears it too.
        if (rival === LADDER[TOP]) { if (look.clothes === player.clothes) look.clothes = rival.alt; return look; }
        // Two shirts of close colours are one shirt from afar: take the first of the list that stands apart.
        const apart = id => { const [a, b] = [player.clothes, id].map(k => shirt(k)); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 130; };
        look.clothes = [look.clothes, rival.alt, 3, 7, 1, 6].find(apart) ?? rival.alt;
        return look;
    }
    function el(tag, cls, text) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text) e.textContent = text;
        return e;
    }
    // Head and chest, close enough to recognise the rival.
    function portrait(look) {
        const e = document.createElement('canvas'), c = e.getContext('2d');
        e.width = e.height = 224; c.scale(2.35, 2.35); c.translate(-80, -20);
        Kit.paint(c, look, 'quarter', {});
        return e;
    }
    function profile(rival) {
        const read = el('div', 'traits');
        read.append(el('b', '', rival.strength));
        if (rival.weakness) read.append(' · ', el('i', '', rival.weakness));
        return read;
    }
    // Entry card under the countdown. It leaves the ball and both athletes visible.
    function intro(rival, note) {
        hide();
        document.getElementById('btn-game-restart').textContent = 'REVANCHE';
        card = el('div', 'rival-card');
        const text = el('div');
        text.append(el('small', '', note || rival.city), el('strong', '', rival.nome), profile(rival), el('em', '', 'Quem fizer ' + GOALS_TO_WIN + ' gols vence na hora'));
        card.append(portrait(soccerState.bot.look), text);
        document.querySelector('.canvas-wrapper').append(card);
        timer = Pause.after(hide, 3000);
    }
    function hide() { Pause.clear(timer); card?.remove(); card = null; }

    // Result line: a win climbs the ladder, anything else explains how to beat this rival.
    function result(outcome, rival) {
        hide();
        document.getElementById('rival-next')?.remove();
        document.getElementById('cup-paid')?.remove();
        const step = LADDER.indexOf(rival), next = LADDER[step + 1], line = el('div', 'rival-next'), again = document.getElementById('btn-game-restart');
        line.id = 'rival-next';
        again.textContent = 'REVANCHE';
        if (outcome === 'win') {
            Progress.climb(step + 1);
            if (next) {
                line.append(el('small', '', 'Próximo rival'), el('strong', '', next.nome), el('span', '', next.city));
                again.textContent = 'ENFRENTAR ' + next.nome;
                if (step + 1 === TOP) soccerState.difficulty = 'pro'; else picked = next;
            } else line.append(el('small', '', 'Escada do Eclipse'), el('strong', '', 'Você está no topo'));
        } else line.append(el('small', '', rival.nome + ' segue no caminho'), el('strong', '', rival.tip));
        document.getElementById('reward').after(line);
    }
    return { LADDER, TOP, isOpen, current, pick, choose, dress, portrait, profile, el, intro, hide, result };
})();
