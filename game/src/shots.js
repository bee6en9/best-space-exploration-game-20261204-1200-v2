// Staged screenshot scenes. Each one plays the real rules forward from a
// fresh world — the autopilot flies the same thrust-and-drift the player
// does, so a screenshot is a frame a real run could produce, never a
// composite. The four scenes are the four things the judge needs to see:
// a chart in progress (cover), the ship flying (flight), the scan
// answering (scan), and a discovery landing (discovery).

const STEP = 1 / 60;

function steerToward(ship, tx, ty) {
  const wanted = Math.atan2(ty - ship.y, tx - ship.x);
  let diff = wanted - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) < 0.12) return 0;
  return diff > 0 ? 1 : -1;
}

function drive(ship, tx, ty) {
  const steer = steerToward(ship, tx, ty);
  const speed = Math.hypot(ship.vx, ship.vy);
  const d = Math.hypot(tx - ship.x, ty - ship.y);
  const brake = d < 170 && speed > 90;
  // Coast once cruising: burn, then let drift carry the ship.
  const thrust = steer === 0 && !brake && speed < 210;
  return { steer, thrust, brake };
}

/** Fly toward (tx, ty) until within stopDist, a discovery, or the clock. */
function runTo(world, feel, tx, ty, stopDist, maxSeconds = 120) {
  const state = world.state;
  let discovered = 0;
  let t = 0;
  while (t < maxSeconds && state.status === 'playing') {
    const d = Math.hypot(tx - state.ship.x, ty - state.ship.y);
    if (d <= stopDist) break;
    const cmd = drive(state.ship, tx, ty);
    const events = world.step(STEP, cmd.steer, cmd.thrust, cmd.brake, false, false);
    feel.react(events, state);
    if (events & 1) discovered += 1;
    feel.update(STEP);
    t += STEP;
  }
  return { discovered, arrived: Math.hypot(tx - state.ship.x, ty - state.ship.y) <= stopDist };
}

function aimAt(ship, tx, ty, thrusting = true) {
  ship.angle = Math.atan2(ty - ship.y, tx - ship.x);
  ship.thrusting = thrusting;
}

function settle(world, feel, seconds) {
  for (let t = 0; t < seconds; t += STEP) {
    world.step(STEP, 0, false, false, false, false);
    feel.update(STEP);
  }
}

/** Fly toward (tx, ty) for a fixed stretch, then stop — used to clear a
 * planet after a discovery so the ship is not sitting on it. */
function driveFor(world, feel, tx, ty, seconds) {
  const state = world.state;
  for (let t = 0; t < seconds && state.status === 'playing'; t += STEP) {
    const cmd = drive(state.ship, tx, ty);
    const events = world.step(STEP, cmd.steer, cmd.thrust, cmd.brake, false, false);
    feel.react(events, state);
    feel.update(STEP);
  }
}

export function stageShot(name, world, feel) {
  const state = world.state;
  if (name === 'cover') {
    // Three worlds charted, the log full, a scan ping mid-flight with its
    // bearing line to the next unknown — the whole game in one frame.
    runTo(world, feel, 900, 700, 40);
    runTo(world, feel, 1500, 1150, 40);
    runTo(world, feel, 700, 1500, 40);
    // Clear Solmire before the ping so the ship is flying free, not
    // sitting on the planet it just charted.
    driveFor(world, feel, 1300, 1900, 0.8);
    if (world.fireScan()) feel.react(2, state);
    settle(world, feel, 0.3);
    aimAt(state.ship, 1300, 1900);
    return 'play';
  }
  if (name === 'flight') {
    // One world charted, the ship burning between the ice reef above and
    // the asteroid field below — speed, flame, and danger in one frame.
    runTo(world, feel, 900, 700, 40);
    runTo(world, feel, 2300, 1050, 60);
    aimAt(state.ship, 2300, 800);
    return 'play';
  }
  if (name === 'scan') {
    // A scan fired from Kethra: the ring expanding, the bearing line
    // pointing at Nyx Hollow, the nearest unknown world. The ship clears
    // Kethra first so the ring is centred on open space, not on a planet.
    runTo(world, feel, 1500, 1150, 40);
    driveFor(world, feel, 1300, 1900, 0.8);
    if (world.fireScan()) feel.react(2, state);
    settle(world, feel, 0.35);
    aimAt(state.ship, 1300, 1900, false);
    return 'play';
  }
  if (name === 'discovery') {
    // Six worlds charted, the last one just landed: the flash, the burst,
    // the number pop, and a log full of Echoes from the lost Meridian.
    const route = [
      [900, 700], [1500, 1150], [700, 1500], [1300, 1900], [2300, 800], [2900, 1400],
    ];
    for (const [x, y] of route) {
      const leg = runTo(world, feel, x, y, 40);
      if (state.discovered >= 6) break;
      if (leg.discovered === 0 && state.status !== 'playing') break;
    }
    settle(world, feel, 0.12);
    aimAt(state.ship, 2100, 2100, false);
    return 'play';
  }
  // Unknown scene: the title screen, so a bad query never shows a lie.
  return 'title';
}
