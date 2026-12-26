// One body for physics, rival and drawing. Match pixels from the top of the box.
export interface Body { height: number; scale: number; headY: number; headR: number; torsoHalf: number; torsoTop: number; side: number; jump: number; ball: number }
const build = (height: number, rest: Omit<Body, 'height' | 'scale' | 'side' | 'jump' | 'ball'>): Body => ({ height, scale: .397 * height / 85, side: 20, jump: 6.43, ball: 13, ...rest });
// A is the published body. B is the approved proportion: 110 px, 4.8 heads.
export const BODIES = {
  A: build(92, { headY: 10.12, headR: 11.04, torsoHalf: 10.12, torsoTop: 22.08 }),
  B: build(110, { headY: 110 * .127 * .93, headR: 110 * .127, torsoHalf: 12.1, torsoTop: 110 * .127 * 1.95 }),
};
