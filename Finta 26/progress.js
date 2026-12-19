// Career progression: XP, levels, win streaks and wardrobe unlocks.
// Stored apart from the character save so old profiles keep working.
const Progress = (() => {
    const KEY = 'finta26-progress';
    const MULT = { easy: 1, normal: 1.3, hard: 1.7, pro: 2.2 };
    // Player level that opens each grade. DEUS (7) opens only by beating PROFISSIONAL.
    const OPEN = [1, 1, 1, 2, 4, 7, 10];
    const blank = { xp: 0, matches: 0, wins: 0, streak: 0, best: 0, proWins: 0 };
    let data = load();

    function load() {
        try { return { ...blank, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
        catch { return { ...blank }; }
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
    function unlocked(id, n) { return !n || open(grade(id, n)); }
    function requirement(id, n) {
        const tier = grade(id, n);
        return tier === 7 ? 'Vença o PROFISSIONAL' : 'Nível ' + OPEN[tier];
    }

    // Reward a finished match and report what changed for the result screen.
    function finish({ result, goals, powers, difficulty }) {
        const before = { ...data }, lvl = level().level;
        let gain = { win: 100, tie: 40, loss: 20 }[result] + goals * 15 + powers * 10;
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

    function reset() { data = { ...blank }; save(); }
    return { get data() { return data; }, level, unlocked, requirement, finish, reset, need };
})();
