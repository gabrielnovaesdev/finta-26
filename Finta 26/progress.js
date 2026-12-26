// Career progression: XP, levels, win streaks and wardrobe unlocks.
// Stored apart from the character save so old profiles keep working.
const Progress = (() => {
    const KEY = 'finta26-progress';
    const MULT = { easy: 1, normal: 1.3, hard: 1.7, pro: 2.2 };
    // Player level that opens each grade. DEUS (7) opens only by beating PROFISSIONAL.
    const OPEN = [1, 1, 1, 2, 4, 7, 10];
    const blank = { xp: 0, matches: 0, wins: 0, streak: 0, best: 0, proWins: 0, owned: [] };
    const fresh = (() => { try { return localStorage.getItem(KEY) === null; } catch { return true; } })();
    let data = load();

    function load() {
        let saved = {};
        try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch {}
        return { ...blank, ...saved, owned: [...(saved.owned || [])] };
    }
    function save() {
        try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {}
    }
    function need(level) { return 200 + level * 80; }
    function level(xp = data.xp) {
        let l = 1, rest = xp;
        while (rest >= need(l)) { rest -= need(l); l++; }
        return { level: l, into: rest, next: need(l) };
    }
    function open(tier, state = data) {
        return tier === 7 ? state.proWins > 0 : level(state.xp).level >= OPEN[tier];
    }
    function unlocked(id, n) {
        if (!n) return true;
        const tier = grade(id, n);
        return open(tier) || (tier < 7 && data.owned.includes(id + ':' + n));
    }
    // Pieces worn in a save made before the career existed stay available.
    function adopt(look) {
        if (!fresh || data.adopted || !look) return;
        for (const { id } of CATEGORIES) if (look[id] && grade(id, look[id]) < 7) data.owned.push(id + ':' + look[id]);
        data.adopted = true;
        save();
    }
    // Copy of a look with every locked piece removed: used to save, export and play.
    function wearable(look) {
        const out = { ...look };
        for (const { id } of CATEGORIES) if (!unlocked(id, out[id])) out[id] = 0;
        return out;
    }
    function requirement(id, n) {
        const tier = grade(id, n);
        return tier === 7 ? 'Vença o PROFISSIONAL' : 'Nível ' + OPEN[tier];
    }

    // Reward a finished match and report what changed for the result screen.
    function finish({ result, goals, powers, difficulty, bonus = 0 }) {
        const before = { ...data }, lvl = level().level;
        let gain = { win: 100, tie: 40, loss: 20 }[result] + goals * 15 + powers * 10 + bonus;
        if (result === 'win') {
            data.streak++;
            data.wins++;
            gain += 25 * Math.min(data.streak - 1, 4);
            if (difficulty === 'pro') data.proWins++;
        } else data.streak = 0;
        gain = Math.round(gain * (MULT[difficulty] || 1));
        data.xp += gain;
        data.matches++;
        data.best = Math.max(data.best, data.streak);
        save();
        const opened = [];
        for (let tier = 0; tier < grades.length; tier++)
            if (!open(tier, before) && open(tier)) opened.push(grades[tier]);
        return { gain, streak: data.streak, from: lvl, ...level(), opened };
    }

    // Ladder step reached in the slice. Saves made before it have no rung and start at zero.
    function climb(step) { data.rung = Math.max(data.rung || 0, step); save(); }
    // Beating the DEUS rival opens the whole ladder, also in saves older than it.
    function rung() { return data.proWins > 0 ? 4 : data.rung || 0; }
    // Another tab may have saved since this one opened.
    function reload() { data = load(); }
    function reset() { data = { ...blank, owned: [] }; save(); }
    return { get data() { return data; }, level, unlocked, requirement, finish, climb, rung, reload, reset, need, adopt, wearable, open };
})();
