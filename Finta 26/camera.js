// Live camera of the slice. It only reads the match and only changes the drawing.
const Camera = (() => {
    const W = 1120, H = 630, GROUND = 540, MAX = 1.5;
    const HARD = 24, SOFT_X = 110, SOFT_Y = 60, HEAD = 34, SIDE = 34;
    const view = { zoom: 1, left: 0, now: null };
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    // Box that holds the ball and both athletes, crown included.
    function subject({ ball, player, bot }) {
        const mid = c => c.x + c.width / 2;
        return {
            left: Math.min(ball.x - ball.radius, mid(player) - SIDE, mid(bot) - SIDE),
            right: Math.max(ball.x + ball.radius, mid(player) + SIDE, mid(bot) + SIDE),
            top: Math.min(ball.y - ball.radius, player.y - HEAD, bot.y - HEAD)
        };
    }
    // Widest zoom that still shows the box with a margin. The ground line never moves on screen.
    function fitZoom(box, mx, my) {
        const left = Math.max(0, box.left - mx), right = Math.min(W, box.right + mx), top = Math.max(0, box.top - my);
        return clamp(Math.min(W / (right - left), GROUND / (GROUND - Math.min(top, GROUND - 1))), 1, MAX);
    }
    // Next camera from the previous one. dt in seconds.
    function step(prev, state, dt) {
        const box = subject(state), wish = fitZoom(box, SOFT_X, SOFT_Y), limit = fitZoom(box, HARD, HARD);
        const ease = 1 - Math.exp(-dt / (wish < prev.zoom ? .22 : .9));
        const zoom = Math.min(limit, prev.zoom + (wish - prev.zoom) * ease), span = W / zoom;
        const aim = clamp((box.left + box.right) / 2 - span / 2, 0, W - span);
        let left = prev.left + (aim - prev.left) * (1 - Math.exp(-dt / .28));
        // Hard edges win over smoothing, so nobody leaves the frame.
        const min = Math.max(0, Math.min(W, box.right + HARD) - span), max = Math.min(W - span, Math.max(0, box.left - HARD));
        left = clamp(left, Math.min(min, max), Math.max(min, max));
        return { zoom, left };
    }
    function reset() { Object.assign(view, { zoom: 1, left: 0, now: null }); }
    function apply(ctx, state, now, still) {
        if (still) return;
        const dt = view.now === null ? 0 : clamp((now - view.now) / 1000, 0, .1);
        Object.assign(view, step(view, state, dt), { now });
        ctx.translate(-view.left * view.zoom, GROUND - GROUND * view.zoom);
        ctx.scale(view.zoom, view.zoom);
    }
    // Match the drawing buffer to the screen, up to twice the logical size.
    function fit(canvas) {
        const wide = Math.round(W * clamp((canvas.clientWidth || W) * (window.devicePixelRatio || 1) / W, 1, 2));
        if (canvas.width !== wide) { canvas.width = wide; canvas.height = Math.round(wide * H / W); }
    }
    return { view, subject, fitZoom, step, reset, apply, fit, HARD, MAX, GROUND };
})();
