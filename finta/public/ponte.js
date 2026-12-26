// Bridge between today's match and the 3D proof. It runs after app.js as a plain script, so it sees the match state.
// It never changes a rule: it keeps the position before each physics step, for smooth drawing, and swaps the drawing.
window.Ponte = (() => {
    const api = {
        Kit, tones, BODY, DEUS, Camera, Show, Powers, maps, WIDTH: GAME_WIDTH, HEIGHT: GAME_HEIGHT, GROUND: PITCH_GROUND_Y,
        draw3d: null,                  // set by the module when it is ready
        get state() { return soccerState; },
        get counting() { return isGameCountdown; },
        get scored() { return isGoalScored; },
        get goalAge() { return isGoalScored ? (performance.now() - goalStart) / 1000 : -1; },
        get map() { return maps[currentMapIndex]; },
        get shake() { return cameraShakeTime; },
        get still() { return reducedMotion.matches; },
        get blend() { return isGameCountdown || Powers.state.freeze ? 1 : Math.min(1, physicsRemainder / PHYSICS_STEP_MS); },
        before: { player: {}, bot: {}, ball: {} },
        foot: (char, frame) => Kit.foot(char, frame),
        paint2d: drawSoccerScene,
        // What stays flat over the 3D pitch: powers, training marks and names.
        overlay(ctx) {
            ctx.save();
            ctx.scale(ctx.canvas.width / GAME_WIDTH, ctx.canvas.width / GAME_WIDTH);
            const v = Camera.view;
            ctx.translate(-v.left * v.zoom, PITCH_GROUND_Y - PITCH_GROUND_Y * v.zoom);
            ctx.scale(v.zoom, v.zoom);
            const frame = Show.frame; Show.frame = () => {};
            Powers.draw(ctx);
            Show.frame = frame;
            if (soccerState.active) {
                if (soccerState.training) Training.draw(ctx);
                for (const side of soccerState.training ? ['player'] : ['player', 'bot']) {
                    // The tag follows the drawn head, which can be taller than the box. The height goes back at once.
                    const char = soccerState[side], y = char.y;
                    char.y = y - (api.lift?.(side) || 0);
                    drawCharacterNameTag(ctx, char, soccerState[side + 'Name'], '#fff');
                    char.y = y;
                }
            }
            ctx.restore();
        },
        moveCamera() { Camera.apply({ translate() {}, scale() {} }, soccerState, performance.now(), reducedMotion.matches); }
    };
    const keep = () => {
        for (const side of ['player', 'bot']) { const c = soccerState[side]; Object.assign(api.before[side], { x: c.x, y: c.y, vy: c.vy, frame: c.frame }); }
        Object.assign(api.before.ball, { x: soccerState.ball.x, y: soccerState.ball.y, angle: soccerState.ball.angle || 0 });
    };
    keep();
    const physics = updatePhysics;
    updatePhysics = function () { keep(); return physics.apply(this, arguments); };
    drawSoccerScene = function () { if (api.draw3d) api.draw3d(); else api.paint2d(); };
    return api;
})();
