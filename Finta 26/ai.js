// Tactical rival for the web match. The bot only reads what a human sees on screen:
// positions and velocities with a per-level delay and error. It never reads keys and
// it uses the same speed caps, jump and kick rules as the player.
const BOT_LEVELS = {
    easy:   { label: 'FÁCIL',        speed: 3.3, reaction: 16, replan: 9, horizon: 34, error: 30, timing: .5,  header: .35, block: .25, shot: 3 },
    normal: { label: 'NORMAL',       speed: 3.9, reaction: 10, replan: 5, horizon: 52, error: 16, timing: .72, header: .65, block: .55, shot: 1.25 },
    hard:   { label: 'DIFÍCIL',      speed: 4.3, reaction: 6,  replan: 3, horizon: 72, error: 8,  timing: .9,  header: .85, block: .8,  shot: .35 },
    pro:    { label: 'PROFISSIONAL', speed: 4.6, reaction: 3,  replan: 1, horizon: 90, error: 3,  timing: .97, header: .97, block: .95, shot: .15 }
};

// A named rival bends the chosen level with its own style. Without one the level is untouched.
function botLevel() {
    const base = BOT_LEVELS[soccerState.difficulty] || BOT_LEVELS.normal;
    return soccerState.rival ? { ...base, ...soccerState.rival.style(base) } : base;
}

// Seeded generator so a match, and every test, can be replayed exactly.
let botSeed = 1;
function seedBot(seed) { botSeed = (seed >>> 0) || 1; }
function botRandom() {
    botSeed = (botSeed + 0x6D2B79F5) >>> 0;
    let t = botSeed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const BotAI = (() => {
    const mind = { enabled: true, seen: [], plan: null, wait: 0, cool: 0, hop: 0, mode: 'idle' };

    function reset() {
        Object.assign(mind, { seen: [], plan: null, wait: 0, cool: 0, hop: 0, mode: 'idle' });
    }

    // Ball path with the match integrator, ground and wall bounces, no players.
    function path(start, n) {
        const b = { ...start }, out = [], flight = Powers.state.flight;
        for (let k = 1; k <= n; k++) {
            Powers.travel(b, flight, flight ? Powers.state.tick - flight.start + k : 0);
            if (b.y + b.radius >= PITCH_GROUND_Y) {
                b.y = PITCH_GROUND_Y - b.radius;
                b.vy = Math.abs(b.vy) < .35 ? 0 : -Math.abs(b.vy) * Powers.bounce(BALL_GROUND_BOUNCE);
                b.vx *= .97;
            }
            if (b.y <= b.radius) { b.y = b.radius; b.vy = Math.abs(b.vy) * .8; }
            Powers.frameBounce(b);
            out.push({ x: b.x, y: b.y, vx: b.vx, vy: b.vy });
        }
        return out;
    }

    // What the bot believes is happening now: an old snapshot carried forward.
    function perceive(level) {
        const s = soccerState, ball = s.ball, p = s.player;
        mind.seen.push({ x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy, radius: ball.radius, gravity: ball.gravity,
                         px: p.x + p.width / 2, pvx: p.vx, kicking: p.isKicking && p.frame < 4 });
        if (mind.seen.length > 20) mind.seen.shift();
        const old = mind.seen[Math.max(0, mind.seen.length - 1 - level.reaction)];
        const lag = mind.seen.length - 1 - mind.seen.indexOf(old);
        const now = lag ? path(old, lag)[lag - 1] : old;
        return { ...old, ...now, px: old.px + old.pvx * lag };
    }

    function footReach(bot) {
        return Math.abs(Kit.foot({ x: 0, width: 0, height: 0, facing: 1, scale: bot.scale }, 5).x);
    }

    // Head height after k ticks of a jump started now.
    function jumpHead(bot, k) {
        const v = BODY.jump * (Powers.state.buffs.bot?.type === 'jump' ? Math.sqrt(1.35) : 1);
        return bot.y + BODY.headY - (v * k - .22 * k * (k + 1) / 2);
    }

    // Earliest point on the route the bot can meet, standing or with a timed jump.
    function intercept(bot, route, limit, level, side) {
        const center = bot.x + bot.width / 2;
        const stand = bot.y + BODY.headY, run = level.speed;
        for (let k = 0; k < Math.min(limit, route.length); k++) {
            const q = route[k], x = q.x + side;
            if (q.y >= stand - 24) {
                if (Math.abs(x - center) <= run * (k + 1) + 6) return { k, x, jumpIn: -1, y: q.y };
                continue;
            }
            if (!bot.isGrounded) continue;
            for (let t = 4; t <= Math.min(k + 1, 46); t++) {
                if (Math.abs(q.y - jumpHead(bot, t)) > 18) continue;
                const j0 = k + 1 - t;
                if (Math.abs(q.x + 10 - center) <= run * j0 + run * .85 * t + 8)
                    return { k, x: q.x + 10, jumpIn: j0, y: q.y };
            }
        }
        return null;
    }

    function decide(bot, seen, level) {
        const ownLine = GAME_WIDTH - GOAL_WIDTH, bar = PITCH_GROUND_Y - Powers.state.bars.bot;
        const center = bot.x + bot.width / 2, reach = footReach(bot);
        const route = path(seen, level.horizon);
        const err = (botRandom() - .5) * 2 * level.error;
        const plan = { target: center, kick: true, jumpIn: -1, mode: 'hold' };

        const threat = route.findIndex(q => q.x > ownLine && q.y > bar + seen.radius + 2);
        const behind = seen.x > center + 8;
        const opponentOnBall = Math.abs(seen.px - seen.x) < 95 && seen.y > PITCH_GROUND_Y - 120;

        if (behind && seen.y > bar && seen.vx < -1 && seen.x > GAME_WIDTH * .55 && threat < 0) {
            // Back off until the rebound is low. Cross over it near the jump apex.
            plan.mode = 'evade';
            plan.kick = false;
            plan.target = !bot.isGrounded && bot.vy > -4 ? seen.x + 48 : center - 65;
            const pass = route.findIndex(q => q.x < center + 28);
            if (pass >= 0 && pass < 30 && route[pass].y > PITCH_GROUND_Y - 65) plan.jumpIn = 0;
        } else if (behind && seen.x > ownLine - 190 && threat < 0) {
            // Ball between bot and its goal: get goal-side without touching it.
            plan.mode = 'recover';
            plan.kick = false;
            plan.target = Math.min(ownLine + 10, seen.x + reach + 20);
            if (Math.abs(seen.x - center) < 70 && seen.y > PITCH_GROUND_Y - 60) plan.jumpIn = 0;
        } else if (threat >= 0) {
            // Shot on target: meet it before the line, otherwise keep goal.
            plan.mode = 'defend';
            const hit = intercept(bot, route, threat + 1, level, 24);
            if (hit) { plan.target = hit.x + err * .3; plan.jumpIn = hit.jumpIn; }
            else plan.target = ownLine + 6;
        } else if (opponentOnBall && seen.x > seen.px - 20 && botRandom() < level.block) {
            // Rival dribbling toward us: stand between ball and goal.
            plan.mode = 'block';
            plan.target = Math.min(ownLine - 20, seen.x + 75) + err;
            if (seen.kicking && Math.abs(seen.x - center) < 150) plan.jumpIn = 0;
        } else {
            const hit = intercept(bot, route, route.length, level, reach);
            if (hit) {
                plan.mode = 'attack';
                plan.target = hit.x + err;
                plan.jumpIn = hit.jumpIn;
            } else {
                plan.mode = 'shadow';
                plan.target = Math.max(GAME_WIDTH * (level.hold || .6), Math.min(ownLine - 60, seen.x + 110)) + err;
            }
        }
        plan.target = Math.max(40, Math.min(GAME_WIDTH - 40, plan.target));
        return plan;
    }

    // Kick only facing the rival goal and when the foot window meets the ball.
    function wantsKick(bot, seen, level) {
        if (bot.isKicking || mind.cool > 0 || bot.facing !== -1) return false;
        const route = path(seen, 7);
        for (let d = 3; d <= 6; d++) {
            const foot = Kit.foot({ ...bot, x: bot.x + bot.vx * d }, d + 1), q = route[d - 1];
            if (Math.hypot(q.x - foot.x, q.y - foot.y) <= seen.radius + 10) {
                if (botRandom() < level.timing) return true;
                mind.cool = 10;
                return false;
            }
        }
        return false;
    }

    function think(bot) {
        const level = botLevel();
        bot.vx = 0;
        if (!mind.enabled || isGoalScored) return;
        if (mind.cool > 0) mind.cool--;
        const seen = perceive(level);
        if (!mind.plan || --mind.wait <= 0) {
            mind.plan = decide(bot, seen, level);
            mind.wait = level.replan;
            mind.mode = mind.plan.mode;
        }
        const plan = mind.plan, gap = plan.target - (bot.x + bot.width / 2);
        // A rival that bites rolls once per kick it sees nearby, even one that never touches the ball.
        if (level.bite) {
            if (seen.kicking && !mind.lured && bot.isGrounded && Math.abs(seen.px - bot.x - bot.width / 2) < 260 && botRandom() < level.bite) {
                plan.jumpIn = 0;
                mind.hop = 0;
            }
            mind.lured = seen.kicking;
        }
        if (Math.abs(gap) > 6) {
            bot.facing = Math.sign(gap);
            // pace only slows a rival down in the modes it is bad at.
            bot.vx = Math.sign(gap) * Math.min(level.speed * (level.pace?.[plan.mode] ?? 1), Math.abs(gap));
        } else bot.facing = -1;
        if (plan.jumpIn === 0 && bot.isGrounded && mind.hop <= 0) {
            // Headers need nerve: lower levels sometimes stay on the ground.
            if (plan.mode === 'evade' || plan.mode === 'recover' || (level.bite && seen.kicking) || botRandom() < level.header) jump('bot');
            else mind.hop = 24;
            plan.jumpIn = -1;
        } else if (plan.jumpIn > 0) plan.jumpIn--;
        if (mind.hop > 0) mind.hop--;
        if (!bot.isGrounded) bot.vx *= .85;
        if (plan.kick && wantsKick(bot, seen, level)) triggerKick('bot');
    }

    return { mind, reset, path, think, decide, perceive };
})();
