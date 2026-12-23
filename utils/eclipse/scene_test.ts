import { END, pose, SKILLS } from "./scene.ts";

const SCREENS = [[1440, 900], [390, 844], [820, 1180], [2560, 1080]];

function assert(ok: boolean, msg: string) {
  if (!ok) throw new Error(msg);
}

Deno.test("the open disc covers the whole screen before the handover", () => {
  for (const [w, h] of SCREENS) {
    const { x, y, R } = pose(w, h, END);
    for (const [cx, cy] of [[0, 0], [w, 0], [0, h], [w, h]]) {
      assert(Math.hypot(cx - x, cy - y) < R, `corner showing at ${w}x${h}`);
    }
  }
});

Deno.test("the skill names are unique and fit the texture", () => {
  assert(new Set(SKILLS).size === SKILLS.length, "duplicate skill");
  assert(SKILLS.length <= 36, "the name texture has 36 slots");
});
