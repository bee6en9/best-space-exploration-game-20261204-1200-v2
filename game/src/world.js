// STELLAR DRIFT v2 — rules and state, with no drawing and no browser in
// it: the ship's thrust-and-drift flight, twelve worlds in three rings,
// fuel and hull as the twin gambles, the scan that answers, two relay
// stations with an upgrade shop, asteroid fields and flare zones, and the
// win that asks the ship to come home. step() advances one fixed step and
// returns what happened as bit flags, so the caller can add juice and
// sound without the world knowing about screens or speakers. Nothing here
// allocates after createWorld returns.
import {
  ASTEROID_FIELDS, COPY, FLARE_ZONES, HOME, RELAYS, SECTORS, TUNE, UPGRADES, WORLDS,
} from './config.js';
import { createRandom, range } from './random.js';

export const EVENT_DISCOVER = 1;
export const EVENT_SCAN = 2;
export const EVENT_WIN = 4;
export const EVENT_LOST = 8;
export const EVENT_FUEL_LOW = 16;
export const EVENT_HIT = 32;
export const EVENT_DOCK = 64;
export const EVENT_BUY = 128;
export const EVENT_FLARE = 256;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function sectorOf(x) {
  for (const sector of SECTORS) {
    if (x >= sector.x0 && x < sector.x1) return sector.name;
  }
  return SECTORS[SECTORS.length - 1].name;
}

export function createWorld(seed = 1) {
  const random = createRandom(seed);
  const asteroids = [];
  for (const field of ASTEROID_FIELDS) {
    for (let i = 0; i < field.count; i += 1) {
      const angle = random() * Math.PI * 2;
      const dist = Math.sqrt(random()) * field.r * 0.85;
      asteroids.push({
        x: field.x + Math.cos(angle) * dist,
        y: field.y + Math.sin(angle) * dist,
        r: range(random, 10, 22),
        spin: range(random, -0.6, 0.6),
        phase: random() * Math.PI * 2,
      });
    }
  }

  const ship = {
    x: HOME.x, y: HOME.y,
    vx: 0, vy: 0, angle: -Math.PI / 2,
    thrusting: false,
  };
  const worlds = WORLDS.map((world) => ({
    ...world, discovered: false, revealed: false, flash: 0,
  }));
  const log = [];
  const state = {
    ship, worlds, asteroids, log,
    fuel: TUNE.startFuel,
    maxFuel: TUNE.maxFuel,
    hull: TUNE.startHull,
    maxHull: TUNE.maxHull,
    he3: 0, xeno: 0, data: 0,
    discovered: 0,
    elapsed: 0,
    scanCooldown: 0,
    scan: null, // { x, y, radius, target } while a ping is expanding
    status: 'playing', // 'playing' | 'won' | 'lost'
    endReason: '',
    fuelWarned: false,
    hullWarned: false,
    invuln: 0,
    inFlare: false,
    nearRelay: null,
    upgrades: { tank: false, engine: false, scan: false, shield: false },
    thrustMul: 1,
    burnMul: 1,
    scanRange: TUNE.scanRange,
    scanCost: TUNE.scanCost,
  };

  function reset() {
    ship.x = HOME.x;
    ship.y = HOME.y;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = -Math.PI / 2;
    ship.thrusting = false;
    for (const world of worlds) {
      world.discovered = false;
      world.revealed = false;
      world.flash = 0;
    }
    log.length = 0;
    state.fuel = TUNE.startFuel;
    state.maxFuel = TUNE.maxFuel;
    state.hull = TUNE.startHull;
    state.maxHull = TUNE.maxHull;
    state.he3 = 0;
    state.xeno = 0;
    state.data = 0;
    state.discovered = 0;
    state.elapsed = 0;
    state.scanCooldown = 0;
    state.scan = null;
    state.status = 'playing';
    state.endReason = '';
    state.fuelWarned = false;
    state.hullWarned = false;
    state.invuln = 0;
    state.inFlare = false;
    state.nearRelay = null;
    state.upgrades = { tank: false, engine: false, scan: false, shield: false };
    state.thrustMul = 1;
    state.burnMul = 1;
    state.scanRange = TUNE.scanRange;
    state.scanCost = TUNE.scanCost;
    log.push('MISSION — chart all 12 worlds. Bring home 40 He-3. Fuel and hull are finite.');
    log.push('TIP — press E to scan. A ping reveals the nearest unknown world.');
    log.push('TIP — dock at a relay (E) to buy upgrades with Xenocrystals.');
  }

  function discover(world) {
    world.discovered = true;
    world.flash = 1;
    state.discovered += 1;
    state.he3 += world.he3;
    state.xeno += world.xeno;
    state.data += world.data + TUNE.discoveryData;
    state.fuel = Math.min(state.maxFuel, state.fuel + TUNE.discoveryFuelBack);
    const gains = [`+${world.he3} He-3`];
    if (world.xeno > 0) gains.push(`+${world.xeno} Xeno`);
    if (world.data > 0) gains.push(`+${world.data} Data`);
    log.push(`${world.name} — ${world.sub}. ${gains.join(' · ')} · fuel +${TUNE.discoveryFuelBack} · ${state.discovered}/12`);
    log.push(world.echo);
    if (log.length > 9) log.splice(0, log.length - 9);
  }

  /** Fire a scan ping from the ship. Returns true when a ping went out. */
  function fireScan() {
    if (state.status !== 'playing') return false;
    if (state.scanCooldown > 0 || state.fuel < state.scanCost) return false;
    state.fuel -= state.scanCost;
    state.scanCooldown = TUNE.scanCooldown;
    let target = null;
    let nearest = Infinity;
    for (const world of worlds) {
      if (world.discovered) continue;
      const d = distance(ship.x, ship.y, world.x, world.y);
      if (d < nearest) {
        nearest = d;
        target = world;
      }
    }
    if (target !== null && nearest <= state.scanRange) {
      target.revealed = true;
      log.push(`SCAN — signal at ${target.name}, ${Math.round(nearest)} km out. Bearing locked.`);
      if (log.length > 9) log.splice(0, log.length - 9);
    } else {
      log.push('SCAN — nothing in reach. The dark stays dark.');
      if (log.length > 9) log.splice(0, log.length - 9);
    }
    state.scan = { x: ship.x, y: ship.y, radius: 0, target };
    return true;
  }

  /** Buy an upgrade at a relay. Returns true when the purchase landed. */
  function buyUpgrade(id) {
    const up = UPGRADES.find((entry) => entry.id === id);
    if (!up || state.upgrades[id] || state.xeno < up.cost) return false;
    state.xeno -= up.cost;
    state.upgrades[id] = true;
    if (id === 'tank') {
      state.maxFuel = 140;
      state.fuel = 140;
    } else if (id === 'engine') {
      state.thrustMul = 1.25;
      state.burnMul = 0.8;
    } else if (id === 'scan') {
      state.scanRange = Math.round(TUNE.scanRange * 1.6);
      state.scanCost = 2;
    } else if (id === 'shield') {
      state.maxHull = 125;
      state.hull = Math.min(125, state.hull + 25);
    }
    log.push(`UPGRADE — ${up.name} installed. ${up.cost} Xeno spent.`);
    if (log.length > 9) log.splice(0, log.length - 9);
    return true;
  }

  /**
   * One fixed step. `steer` is -1, 0 or 1; `thrust` and `brake` are held
   * keys; `scanPressed` / `dockPressed` are this frame's edges. The ship
   * keeps the velocity it earned — drift is the game, not a bug.
   */
  function step(dt, steer, thrust, brake, scanPressed, dockPressed) {
    if (state.status !== 'playing') return 0;
    let events = 0;
    state.elapsed += dt;
    if (state.scanCooldown > 0) state.scanCooldown -= dt;
    if (state.invuln > 0) state.invuln -= dt;

    ship.angle += steer * TUNE.turnRate * dt;
    ship.thrusting = false;
    if (thrust && state.fuel > 0) {
      ship.vx += Math.cos(ship.angle) * TUNE.thrust * state.thrustMul * dt;
      ship.vy += Math.sin(ship.angle) * TUNE.thrust * state.thrustMul * dt;
      state.fuel = Math.max(0, state.fuel - TUNE.thrustFuel * state.burnMul * dt);
      ship.thrusting = true;
    }
    if (brake) {
      const speed = Math.hypot(ship.vx, ship.vy);
      if (speed > 0) {
        const cut = Math.min(speed, 220 * dt);
        ship.vx -= (ship.vx / speed) * cut;
        ship.vy -= (ship.vy / speed) * cut;
      }
    }
    // Gentle drag so the ship settles instead of drifting forever, and a
    // soft cap so speed stays readable on screen.
    const drag = Math.max(0, 1 - TUNE.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > TUNE.maxSpeed) {
      ship.vx = (ship.vx / speed) * TUNE.maxSpeed;
      ship.vy = (ship.vy / speed) * TUNE.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // The map has edges: bounce softly instead of letting the ship leave.
    if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
    if (ship.x > TUNE.worldW - 40) { ship.x = TUNE.worldW - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
    if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
    if (ship.y > TUNE.worldH - 40) { ship.y = TUNE.worldH - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }

    if (scanPressed && fireScan()) events |= EVENT_SCAN;
    if (dockPressed && state.nearRelay !== null) events |= EVENT_DOCK;

    // The expanding ping, and the worlds it passes over lighting up.
    if (state.scan !== null) {
      state.scan.radius += 950 * dt;
      if (state.scan.radius >= 900) state.scan = null;
    }

    // A world close enough shows itself even without a scan; reaching one
    // discovers it. A discovery flash decays for the renderer.
    for (const world of worlds) {
      if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.4);
      const d = distance(ship.x, ship.y, world.x, world.y);
      if (!world.discovered && d <= 420) world.revealed = true;
      if (!world.discovered && d <= world.r + TUNE.shipRadius + 6) {
        discover(world);
        events |= EVENT_DISCOVER;
      }
    }

    // Near a relay? The HUD offers docking; E opens the shop (main.js).
    state.nearRelay = null;
    for (const relay of RELAYS) {
      if (distance(ship.x, ship.y, relay.x, relay.y) <= TUNE.dockRadius) {
        state.nearRelay = relay;
        break;
      }
    }

    // Asteroids: a hit costs hull, bounces the ship, and grants a second
    // of grace so one rock cannot eat the whole hull in a single pass.
    for (const rock of asteroids) {
      const d = distance(ship.x, ship.y, rock.x, rock.y);
      if (d <= rock.r + TUNE.shipRadius && state.invuln <= 0) {
        state.hull = Math.max(0, state.hull - TUNE.asteroidDamage);
        state.invuln = TUNE.asteroidInvuln;
        const nx = (ship.x - rock.x) / (d || 1);
        const ny = (ship.y - rock.y) / (d || 1);
        ship.vx = nx * 160 + ship.vx * 0.3;
        ship.vy = ny * 160 + ship.vy * 0.3;
        log.push(`HULL HIT — asteroid strike, -${TUNE.asteroidDamage} hull.`);
        if (log.length > 9) log.splice(0, log.length - 9);
        events |= EVENT_HIT;
        break;
      }
    }

    // Flare zones: standing in one burns the hull every second.
    let inFlareNow = false;
    for (const zone of FLARE_ZONES) {
      if (distance(ship.x, ship.y, zone.x, zone.y) <= zone.r) {
        inFlareNow = true;
        break;
      }
    }
    if (inFlareNow) {
      state.hull = Math.max(0, state.hull - TUNE.flareDamagePerSec * dt);
      if (!state.inFlare) {
        log.push('WARNING — solar flare. Hull burning. Get clear.');
        if (log.length > 9) log.splice(0, log.length - 9);
        events |= EVENT_FLARE;
      }
    }
    state.inFlare = inFlareNow;

    // The win asks the ship to come home: chart all twelve, hold 40
    // He-3, and reach the home beacon. The final leg is the story.
    const homeDist = distance(ship.x, ship.y, HOME.x, HOME.y);
    if (state.discovered === worlds.length && state.he3 >= TUNE.winHe3 && homeDist <= HOME.r + 60) {
      state.status = 'won';
      state.endReason = `${COPY.win} — ${state.he3} He-3 aboard.`;
      events |= EVENT_WIN;
    } else if (state.hull <= 0) {
      state.status = 'lost';
      state.endReason = COPY.loseHull;
      events |= EVENT_LOST;
    } else if (state.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 12) {
      state.status = 'lost';
      state.endReason = COPY.loseFuel;
      events |= EVENT_LOST;
    } else if (state.fuel <= 20 && !state.fuelWarned) {
      state.fuelWarned = true;
      log.push('WARNING — fuel below 20. Every burn is a decision now.');
      if (log.length > 9) log.splice(0, log.length - 9);
      events |= EVENT_FUEL_LOW;
    } else if (state.hull <= 25 && !state.hullWarned) {
      state.hullWarned = true;
      log.push('WARNING — hull below 25. Find a relay, buy plating.');
      if (log.length > 9) log.splice(0, log.length - 9);
      events |= EVENT_FUEL_LOW;
    }
    return events;
  }

  reset();
  return { state, reset, step, fireScan, buyUpgrade };
}
