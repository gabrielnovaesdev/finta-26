// Career of the slice: the ladder and tonight's contract, both shown before the match.
const Career = (() => {
    const BONUS = 60;
    // Each contract reads only the final summary of the match.
    const CONTRACTS = [
        { id: 'seco', nome: 'Sem poderes', goal: 'Vença sem coletar poderes', done: m => m.result === 'win' && m.powers === 0 },
        { id: 'muralha', nome: 'Muralha', goal: 'Sofra no máximo 1 gol', done: m => m.result !== 'loss' && m.conceded <= 1 },
        { id: 'artilheiro', nome: 'Artilheiro', goal: 'Marque 4 gols', done: m => m.goals >= 4 },
        { id: 'folga', nome: 'Com folga', goal: 'Vença por 2 gols ou mais', done: m => m.goals - m.conceded >= 2 },
        { id: 'colecao', nome: 'Colecionador', goal: 'Colete 2 poderes', done: m => m.powers >= 2 }
    ];
    let signed = null, paid = null;

    // Three offers per night. They change after each match and never by reopening the screen.
    const offers = (night = Progress.data.matches) => [0, 1, 2].map(i => CONTRACTS[(night * 2 + i) % CONTRACTS.length]);
    function sign(id) { signed = CONTRACTS.find(c => c.id === id) || null; return signed; }
    // Extra XP before the difficulty multiplier. A contract lasts one match.
    function settle(match) {
        paid = signed && { nome: signed.nome, goal: signed.goal, ok: signed.done(match) };
        signed = null;
        return paid?.ok ? BONUS : 0;
    }

    const { el } = Rivals;
    function drawLadder(host) {
        host.replaceChildren();
        const chosen = Rivals.choose('normal'), list = el('div', 'ladder');
        Rivals.LADDER.forEach((rival, step) => {
            const b = el('button', 'rung'), beaten = Progress.rung() > step, open = Rivals.isOpen(step), top = step === Rivals.TOP;
            b.type = 'button';
            b.append(el('strong', '', rival.nome), el('small', '', beaten ? 'Vencido' : top ? 'Profissional' : open ? rival.city : 'Vença ' + Rivals.LADDER[step - 1].nome));
            b.disabled = !open || top;
            if (beaten) b.classList.add('beaten');
            if (top) b.classList.add('top');
            b.setAttribute('aria-pressed', String(rival === chosen));
            b.addEventListener('click', () => { AudioSynth.play('tap'); Rivals.pick(rival); drawLadder(host); host.querySelector('[aria-pressed=true]')?.focus(); });
            list.append(b);
        });
        host.append(list, Rivals.profile(chosen));
        document.getElementById('map-choice').value = String(chosen.arena);
    }
    function drawContracts(host) {
        host.replaceChildren(el('small', '', 'Contrato da noite, opcional: +' + BONUS + ' XP'));
        const list = el('div', 'contracts');
        for (const c of offers()) {
            const b = el('button', 'contract');
            b.type = 'button';
            b.append(el('strong', '', c.nome), el('small', '', c.goal));
            b.setAttribute('aria-pressed', String(signed === c));
            b.addEventListener('click', () => { AudioSynth.play('tap'); sign(signed === c ? null : c.id); drawContracts(host); [...host.querySelectorAll('.contract')].find(x => x.firstChild.textContent === c.nome)?.focus(); });
            list.append(b);
        }
        host.append(list);
    }
    function refresh() {
        drawLadder(document.getElementById('ladder'));
        drawContracts(document.getElementById('contracts'));
    }
    // One line on the result screen, only when a contract was signed.
    function report() {
        document.getElementById('contract-paid')?.remove();
        if (!paid || soccerState.cup) return;
        const line = el('div', 'contract-paid' + (paid.ok ? ' ok' : ''));
        line.id = 'contract-paid';
        line.append(el('strong', '', paid.ok ? 'Contrato cumprido' : 'Contrato não cumprido'), el('span', '', paid.goal));
        document.getElementById('reward').after(line);
    }
    function setup() {
        document.documentElement.classList.add('fatia');
        const modal = document.getElementById('difficulty-modal'), options = modal.querySelector('.difficulty-options');
        const arena = document.getElementById('map-choice');
        arena.disabled = true; arena.title = 'Cada rival joga na própria arena';
        document.getElementById('game-time-select').value = '60';
        for (const id of ['ladder', 'contracts']) { const host = el('div'); host.id = id; options.before(host); }
        modal.querySelector('.series').after(el('div', 'win-rule', Pause.RULE));
        refresh();
        new MutationObserver(() => { if (modal.classList.contains('active')) refresh(); }).observe(modal, { attributes: true, attributeFilter: ['class'] });
        new MutationObserver(report).observe(document.getElementById('game-result-screen'), { attributes: true, attributeFilter: ['style'] });
    }
    if (SLICE && typeof document.querySelector === 'function') window.addEventListener('DOMContentLoaded', setup);
    return { CONTRACTS, BONUS, offers, sign, settle, refresh };
})();
