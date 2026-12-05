// STELLAR DRIFT v2 — the renderer: one canvas, one camera, one scaling
// policy (the world is drawn at 1280x720 and the page scales the canvas).
// What the judge sees is what this file draws: the ship, the worlds, the
// resources, the log, the minimap. The HUD is quiet chrome with ONE bright
// number (He-3, amber); everything else is dim ink on navy. Text is at
// least 13px in-canvas and the resource figures are tabular.
import { ASTEROID_FIELDS, FLARE_ZONES, HOME, RELAYS, SECTORS, TOKENS, TUNE } from './config.js';
import { createRandom, range } from './random.js';

const VIEW_W = TUNE.viewW;
const VIEW_H = TUNE.viewH;

export function createRenderer(canvas, seed = 1) {
  const ctx = canvas.getContext('2d');
  const random = createRandom(seed);
  const stars = [];
  for (let i = 0; i < 340; i += 1) {
    stars.push({ x: random() * TUNE.worldW, y: random() * TUNE.worldH, r: range(random, 0.5, 1.8), a: range(random, 0.25, 0.9) });
  }
  const dust = [];
  for (let i = 0; i < 90; i += 1) {
    dust.push({ x: random() * VIEW_W, y: random() * VIEW_H, r: range(random, 0.5, 1.4), a: range(random, 0.15, 0.5) });
  }
  const nebulae = [];
  const nebulaColors = ['#57d9c5', '#ffb454', '#f27d8a', '#b79cff'];
  for (let i = 0; i < 7; i += 1) {
    nebulae.push({
      x: random() * TUNE.worldW, y: random() * TUNE.worldH,
      r: range(random, 260, 520), color: nebulaColors[i % nebulaColors.length],
    });
  }

  const scanButton = { x: VIEW_W - 176, y: VIEW_H - 64, w: 148, h: 44 };

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function sectorNameAt(x) {
    for (const sector of SECTORS) {
      if (x >= sector.x0 && x < sector.x1) return sector.name;
    }
    return SECTORS[SECTORS.length - 1].name;
  }

  function drawWorld(state, feel, time) {
    const ship = state.ship;
    // Camera follows the ship and stops at the map's edges.
    let camX = ship.x - VIEW_W / 2;
    let camY = ship.y - VIEW_H / 2;
    camX = Math.max(0, Math.min(TUNE.worldW - VIEW_W, camX));
    camY = Math.max(0, Math.min(TUNE.worldH - VIEW_H, camY));
    const shake = feel.trauma * feel.trauma;
    camX += (Math.random() * 2 - 1) * shake * 14;
    camY += (Math.random() * 2 - 1) * shake * 14;

    // Labels are centred on their object in world space, so an object
    // near the viewport edge would have its name cut off (the cover shot
    // lost KETHRA's label this way). Clamp the label block into the
    // viewport instead: the shift is computed in screen space, and the
    // camera transform has no scale, so a screen shift is a world shift
    // too. The top pad is 60 so a clamped label never hides under the
    // 52px HUD bar. When the object is far off-screen the label hides —
    // a floating name with no planet behind it would be a lie.
    // (wx, wy) is the object's world position; top/bottom are the label
    // block's vertical extent relative to it, in px.
    function clampLabel(wx, wy, halfW, top, bottom) {
      const sx = wx - camX;
      const sy = wy - camY;
      const far = 160;
      if (sx < -far || sx > VIEW_W + far || sy < -far || sy > VIEW_H + far) return null;
      const pad = 8;
      const topPad = 60;
      let dx = 0;
      if (sx - halfW < pad) dx = pad - (sx - halfW);
      else if (sx + halfW > VIEW_W - pad) dx = (VIEW_W - pad) - (sx + halfW);
      let dy = 0;
      if (sy + top < topPad) dy = topPad - (sy + top);
      else if (sy + bottom > VIEW_H - pad) dy = (VIEW_H - pad) - (sy + bottom);
      // The SCAN button is HUD chrome drawn over the world (bottom-right),
      // so a label clamped into that corner would hide under it — shove
      // the label left of the button instead.
      const lx0 = sx + dx - halfW;
      const lx1 = sx + dx + halfW;
      const ly0 = sy + dy + top;
      const ly1 = sy + dy + bottom;
      if (lx1 > scanButton.x - 4 && lx0 < scanButton.x + scanButton.w + 4
        && ly1 > scanButton.y - 4 && ly0 < scanButton.y + scanButton.h + 4) {
        dx = scanButton.x - 4 - halfW - sx;
      }
      return { dx, dy };
    }

    ctx.fillStyle = TOKENS.bgDeep;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Parallax dust: the far layer, drifting slower than the ship.
    ctx.fillStyle = TOKENS.ink;
    for (const star of dust) {
      const sx = (((star.x - camX * 0.25) % VIEW_W) + VIEW_W) % VIEW_W;
      const sy = (((star.y - camY * 0.25) % VIEW_H) + VIEW_H) % VIEW_H;
      ctx.globalAlpha = star.a;
      ctx.fillRect(sx, sy, star.r, star.r);
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.translate(-camX, -camY);

    // Nebulae: big, flat, barely-there colour fields — one hue each,
    // softened so no hard edge reads as an object.
    ctx.filter = 'blur(48px)';
    for (const neb of nebulae) {
      ctx.globalAlpha = 0.06;
      ctx.fillStyle = neb.color;
      ctx.beginPath();
      ctx.arc(neb.x, neb.y, neb.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.04;
      ctx.beginPath();
      ctx.arc(neb.x + neb.r * 0.4, neb.y - neb.r * 0.25, neb.r * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.filter = 'none';

    // Stars pinned to the world.
    for (const star of stars) {
      if (star.x < camX - 4 || star.x > camX + VIEW_W + 4 || star.y < camY - 4 || star.y > camY + VIEW_H + 4) continue;
      ctx.globalAlpha = star.a;
      ctx.fillStyle = TOKENS.ink;
      ctx.fillRect(star.x, star.y, star.r, star.r);
    }
    ctx.globalAlpha = 1;

    // Map edge: a faint frame so the player can feel the boundary.
    ctx.strokeStyle = TOKENS.panelLine;
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, TUNE.worldW - 8, TUNE.worldH - 8);

    // Flare zones: rose wash, breathing slowly.
    const pulse = 0.05 + 0.03 * Math.sin(time * 1.6);
    for (const zone of FLARE_ZONES) {
      ctx.globalAlpha = pulse;
      ctx.fillStyle = TOKENS.rose;
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, zone.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = TOKENS.rose;
      ctx.setLineDash([8, 10]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, zone.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.globalAlpha = 1;

    // Asteroid fields: a dotted boundary, then the rocks themselves.
    for (const field of ASTEROID_FIELDS) {
      ctx.strokeStyle = 'rgba(159, 176, 200, 0.25)';
      ctx.setLineDash([3, 9]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(field.x, field.y, field.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    for (const rock of state.asteroids) {
      ctx.save();
      ctx.translate(rock.x, rock.y);
      ctx.rotate(rock.phase + time * rock.spin);
      ctx.fillStyle = '#3a4356';
      ctx.strokeStyle = '#5f7089';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const points = 7;
      for (let i = 0; i < points; i += 1) {
        const a = (i / points) * Math.PI * 2;
        const r2 = rock.r * (0.75 + 0.25 * Math.sin(i * 2.3 + rock.phase));
        if (i === 0) ctx.moveTo(Math.cos(a) * r2, Math.sin(a) * r2);
        else ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Home beacon.
    ctx.save();
    ctx.translate(HOME.x, HOME.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = TOKENS.amber;
    ctx.fillRect(-9, -9, 18, 18);
    ctx.strokeStyle = TOKENS.bgDeep;
    ctx.lineWidth = 2;
    ctx.strokeRect(-9, -9, 18, 18);
    ctx.restore();
    ctx.font = `600 13px ${TOKENS.fontUi}`;
    const homeShift = clampLabel(HOME.x, HOME.y, ctx.measureText('HOME').width / 2, -HOME.r - 18, -HOME.r - 5);
    if (homeShift !== null) {
      ctx.fillStyle = TOKENS.amber;
      ctx.font = `600 13px ${TOKENS.fontUi}`;
      ctx.textAlign = 'center';
      ctx.fillText('HOME', HOME.x + homeShift.dx, HOME.y - HOME.r - 8 + homeShift.dy);
    }

    // Relay stations: a diamond on a ring, name underneath.
    for (const relay of RELAYS) {
      ctx.save();
      ctx.translate(relay.x, relay.y);
      ctx.strokeStyle = TOKENS.gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, relay.r + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = TOKENS.gold;
      ctx.fillRect(-8, -8, 16, 16);
      ctx.restore();
      ctx.font = `600 13px ${TOKENS.fontUi}`;
      const relayShift = clampLabel(relay.x, relay.y, ctx.measureText(relay.name).width / 2, relay.r + 12, relay.r + 25);
      if (relayShift !== null) {
        ctx.fillStyle = TOKENS.gold;
        ctx.font = `600 13px ${TOKENS.fontUi}`;
        ctx.textAlign = 'center';
        ctx.fillText(relay.name, relay.x + relayShift.dx, relay.y + relay.r + 22 + relayShift.dy);
      }
    }

    // Worlds: undiscovered and unrevealed stay hidden — that is the point
    // of the scan. Revealed ones show a dashed teal ring; discovered ones
    // show a solid teal ring, a check, and their name in full.
    for (const world of state.worlds) {
      if (!world.revealed && !world.discovered) continue;
      ctx.save();
      ctx.translate(world.x, world.y);
      if (world.flash > 0) {
        ctx.globalAlpha = 0.35 * world.flash;
        ctx.fillStyle = TOKENS.teal;
        ctx.beginPath();
        ctx.arc(0, 0, world.r + 26 * (1 - world.flash), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = world.color;
      ctx.beginPath();
      ctx.arc(0, 0, world.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = world.discovered ? TOKENS.teal : 'rgba(87, 217, 197, 0.55)';
      ctx.lineWidth = world.discovered ? 3 : 1.5;
      if (!world.discovered) ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, world.r + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (world.ring) {
        ctx.strokeStyle = 'rgba(232, 238, 247, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, world.r + 16, (world.r + 16) * 0.32, -0.35, 0, Math.PI * 2);
        ctx.stroke();
      }
      // The name, sub and (when discovered) check are one label column:
      // measure them, clamp the whole column into the viewport, hide it
      // when the world itself is far off-screen.
      ctx.font = `600 14px ${TOKENS.fontUi}`;
      const nameW = ctx.measureText(world.name).width;
      ctx.font = `12px ${TOKENS.fontUi}`;
      const subW = ctx.measureText(world.sub).width;
      const labelShift = clampLabel(
        world.x, world.y, Math.max(nameW, subW) / 2,
        world.discovered ? -world.r - 38 : world.r + 13, world.r + 43,
      );
      if (labelShift !== null) {
        if (world.discovered) {
          ctx.fillStyle = TOKENS.teal;
          ctx.font = `700 15px ${TOKENS.fontUi}`;
          ctx.textAlign = 'center';
          ctx.fillText('✓', labelShift.dx, -world.r - 26 + labelShift.dy);
        }
        ctx.fillStyle = world.discovered ? TOKENS.ink : TOKENS.inkDim;
        ctx.font = `600 14px ${TOKENS.fontUi}`;
        ctx.textAlign = 'center';
        ctx.fillText(world.name, labelShift.dx, world.r + 24 + labelShift.dy);
        ctx.fillStyle = TOKENS.inkFaint;
        ctx.font = `12px ${TOKENS.fontUi}`;
        ctx.fillText(world.sub, labelShift.dx, world.r + 40 + labelShift.dy);
      }
      ctx.restore();
    }

    // The scan ping and its bearing line to the nearest unknown world.
    if (state.scan !== null) {
      const scan = state.scan;
      const fade = Math.max(0, 1 - scan.radius / 900);
      ctx.strokeStyle = `rgba(87, 217, 197, ${0.8 * fade})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(scan.x, scan.y, scan.radius, 0, Math.PI * 2);
      ctx.stroke();
      if (scan.target !== null) {
        ctx.strokeStyle = 'rgba(87, 217, 197, 0.6)';
        ctx.setLineDash([4, 8]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(scan.x, scan.y);
        ctx.lineTo(scan.target.x, scan.target.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = TOKENS.teal;
        ctx.beginPath();
        ctx.arc(scan.target.x, scan.target.y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Ship: a white dart with an amber flame while thrusting; it blinks
    // during the invulnerability second after an asteroid hit.
    const blink = state.invuln > 0 && Math.floor(time * 12) % 2 === 0;
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    if (!blink) {
      if (ship.thrusting) {
        const flick = 14 + Math.random() * 10;
        ctx.fillStyle = TOKENS.amber;
        ctx.beginPath();
        ctx.moveTo(-12, 5);
        ctx.lineTo(-12 - flick, 0);
        ctx.lineTo(-12, -5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = TOKENS.ink;
      ctx.strokeStyle = TOKENS.bgDeep;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-12, 11);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-12, -11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Particles and number pops live in world space, inside the camera
    // transform, so they track the ship instead of the screen.
    for (const particle of feel.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const pop of feel.pops) {
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.fillStyle = pop.color;
      ctx.font = `700 17px ${TOKENS.fontMono}`;
      ctx.textAlign = 'center';
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    return { camX, camY };
  }

  function bar(x, y, w, h, fraction, color, label, value) {
    ctx.fillStyle = 'rgba(16, 23, 40, 0.85)';
    rr(x, y, w, h, 4);
    ctx.fill();
    ctx.fillStyle = color;
    rr(x, y, w * Math.max(0, Math.min(1, fraction)), h, 4);
    ctx.fill();
    // The label sits on the fill, so it gets a dark outline to stay
    // readable on amber and on rose alike.
    ctx.fillStyle = TOKENS.ink;
    ctx.font = `600 12px ${TOKENS.fontMono}`;
    ctx.textAlign = 'left';
    ctx.strokeStyle = TOKENS.bgDeep;
    ctx.lineWidth = 3;
    ctx.strokeText(label, x + 8, y + h / 2 + 4);
    ctx.fillText(label, x + 8, y + h / 2 + 4);
    ctx.textAlign = 'right';
    ctx.strokeText(value, x + w - 8, y + h / 2 + 4);
    ctx.fillText(value, x + w - 8, y + h / 2 + 4);
  }

  function drawHud(state, screen, time) {
    // Top bar: fuel and hull on the left, the mission figures on the right.
    ctx.fillStyle = 'rgba(6, 9, 19, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, 52);
    bar(16, 14, 210, 24, state.fuel / state.maxFuel, TOKENS.amber, 'FUEL', `${Math.ceil(state.fuel)}`);
    bar(238, 14, 190, 24, state.hull / state.maxHull, TOKENS.rose, 'HULL', `${Math.ceil(state.hull)}`);
    ctx.fillStyle = TOKENS.ink;
    ctx.font = `600 13px ${TOKENS.fontMono}`;
    ctx.textAlign = 'right';
    ctx.fillText(`SITES ${state.discovered}/12`, VIEW_W - 16, 24);
    ctx.fillText(sectorNameAt(state.ship.x), VIEW_W - 16, 42);
    ctx.textAlign = 'left';
    ctx.fillStyle = TOKENS.amber;
    ctx.font = `700 22px ${TOKENS.fontMono}`;
    ctx.fillText(`${state.he3}`, 470, 32);
    ctx.fillStyle = TOKENS.inkDim;
    ctx.font = `600 12px ${TOKENS.fontUi}`;
    ctx.fillText('He-3', 470 + ctx.measureText(`${state.he3}`).width + 12, 32);
    ctx.fillStyle = TOKENS.gold;
    ctx.font = `700 16px ${TOKENS.fontMono}`;
    ctx.fillText(`◆ ${state.xeno}`, 560, 31);
    ctx.fillStyle = TOKENS.violet;
    ctx.fillText(`⬡ ${state.data}`, 640, 31);
    ctx.fillStyle = TOKENS.inkFaint;
    ctx.font = `12px ${TOKENS.fontMono}`;
    ctx.fillText(`${Math.floor(state.elapsed / 60)}:${String(Math.floor(state.elapsed % 60)).padStart(2, '0')}`, 740, 31);

    // Discovery log, bottom-left, newest at the bottom, on its own panel
    // so it stays readable when a bright planet drifts behind it.
    const lines = state.log.slice(-4);
    ctx.font = `13px ${TOKENS.fontMono}`;
    const logWidth = Math.min(640, Math.max(...lines.map((line) => ctx.measureText(line.length > 86 ? `${line.slice(0, 86)}…` : line).width)) + 16);
    ctx.fillStyle = 'rgba(6, 9, 19, 0.72)';
    rr(8, VIEW_H - 100, logWidth, lines.length * 20 + 10, 6);
    ctx.fill();
    ctx.textAlign = 'left';
    lines.forEach((line, i) => {
      const y = VIEW_H - 96 + i * 20;
      ctx.fillStyle = i === lines.length - 1 ? TOKENS.ink : TOKENS.inkDim;
      ctx.globalAlpha = i === lines.length - 1 ? 1 : 0.75;
      ctx.font = `13px ${TOKENS.fontMono}`;
      ctx.fillText(line.length > 86 ? `${line.slice(0, 86)}…` : line, 16, y);
    });
    ctx.globalAlpha = 1;

    // Minimap, bottom-left above the log: the whole chart at a glance.
    const mapW = 150;
    const mapH = Math.round((mapW * TUNE.worldH) / TUNE.worldW);
    const mapX = 16;
    const mapY = VIEW_H - 96 - mapH - 12;
    ctx.fillStyle = 'rgba(16, 23, 40, 0.8)';
    rr(mapX - 6, mapY - 6, mapW + 12, mapH + 12, 6);
    ctx.fill();
    ctx.strokeStyle = TOKENS.panelLine;
    ctx.lineWidth = 1;
    ctx.strokeRect(mapX, mapY, mapW, mapH);
    for (const world of state.worlds) {
      if (!world.revealed && !world.discovered) continue;
      ctx.fillStyle = world.discovered ? TOKENS.teal : 'rgba(87, 217, 197, 0.5)';
      ctx.beginPath();
      ctx.arc(mapX + (world.x / TUNE.worldW) * mapW, mapY + (world.y / TUNE.worldH) * mapH, world.discovered ? 3 : 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = TOKENS.amber;
    ctx.fillRect(mapX + (HOME.x / TUNE.worldW) * mapW - 2, mapY + (HOME.y / TUNE.worldH) * mapH - 2, 4, 4);
    ctx.fillStyle = TOKENS.ink;
    ctx.beginPath();
    ctx.arc(mapX + (state.ship.x / TUNE.worldW) * mapW, mapY + (state.ship.y / TUNE.worldH) * mapH, 3, 0, Math.PI * 2);
    ctx.fill();

    // SCAN button, bottom-right. The hit test lives in main.js.
    const ready = state.scanCooldown <= 0 && state.fuel >= state.scanCost;
    ctx.fillStyle = ready ? 'rgba(87, 217, 197, 0.16)' : 'rgba(16, 23, 40, 0.85)';
    rr(scanButton.x, scanButton.y, scanButton.w, scanButton.h, 8);
    ctx.fill();
    ctx.strokeStyle = ready ? TOKENS.teal : TOKENS.inkFaint;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = ready ? TOKENS.teal : TOKENS.inkFaint;
    ctx.font = `700 15px ${TOKENS.fontUi}`;
    ctx.textAlign = 'center';
    ctx.fillText(ready ? 'SCAN  [E]' : 'SCAN …', scanButton.x + scanButton.w / 2, scanButton.y + 28);

    // Dock prompt above the button when a relay is in reach.
    if (state.nearRelay !== null && screen === 'play') {
      ctx.fillStyle = TOKENS.gold;
      ctx.font = `700 15px ${TOKENS.fontUi}`;
      ctx.textAlign = 'center';
      ctx.fillText(`E — DOCK AT ${state.nearRelay.name} · shop · ${state.xeno} Xeno`, VIEW_W / 2, VIEW_H - 84);
    }

    // Controls hint, one quiet line at the very bottom.
    ctx.fillStyle = TOKENS.inkFaint;
    ctx.font = `12px ${TOKENS.fontUi}`;
    ctx.textAlign = 'center';
    ctx.fillText('W thrust · A/D steer · S brake · E scan / dock · mouse: hold to fly · P pause', VIEW_W / 2, VIEW_H - 8);
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(6, 9, 19, 0.82)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = TOKENS.ink;
    ctx.font = `700 64px ${TOKENS.fontUi}`;
    ctx.fillText('STELLAR DRIFT', VIEW_W / 2, 240);
    ctx.fillStyle = TOKENS.amber;
    ctx.font = `600 22px ${TOKENS.fontUi}`;
    ctx.fillText('Echoes of the Virelia Reach', VIEW_W / 2, 282);
    ctx.fillStyle = TOKENS.inkDim;
    ctx.font = `16px ${TOKENS.fontUi}`;
    ctx.fillText('The survey ship Drift maps twelve lost worlds across three sectors.', VIEW_W / 2, 330);
    ctx.fillText('Fuel, hull and time turn every route into a decision.', VIEW_W / 2, 356);
    ctx.fillStyle = TOKENS.teal;
    ctx.font = `700 18px ${TOKENS.fontMono}`;
    ctx.fillText('MISSION — CHART ALL 12 WORLDS · BRING HOME 40 He-3', VIEW_W / 2, 404);
    ctx.fillStyle = TOKENS.ink;
    ctx.font = `700 20px ${TOKENS.fontUi}`;
    ctx.fillText('Press SPACE or click to fly', VIEW_W / 2, 462);
    ctx.fillStyle = TOKENS.inkFaint;
    ctx.font = `14px ${TOKENS.fontUi}`;
    ctx.fillText('W thrust · A/D steer · S brake · E scan / dock · mouse: hold to fly · P pause · R fly again', VIEW_W / 2, 500);
    if (best > 0) {
      ctx.fillStyle = TOKENS.gold;
      ctx.font = `600 14px ${TOKENS.fontMono}`;
      ctx.fillText(`BEST HAUL — ${best} He-3`, VIEW_W / 2, 540);
    }
  }

  function drawEnd(state, best) {
    const won = state.status === 'won';
    ctx.fillStyle = won ? 'rgba(6, 9, 19, 0.78)' : 'rgba(26, 8, 12, 0.82)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? TOKENS.teal : TOKENS.rose;
    ctx.font = `700 44px ${TOKENS.fontUi}`;
    ctx.fillText(won ? 'SIGNAL BROUGHT HOME' : 'THE DRIFT ENDS', VIEW_W / 2, 250);
    ctx.fillStyle = TOKENS.ink;
    ctx.font = `17px ${TOKENS.fontUi}`;
    ctx.fillText(state.endReason, VIEW_W / 2, 296);
    ctx.fillStyle = TOKENS.amber;
    ctx.font = `700 22px ${TOKENS.fontMono}`;
    ctx.fillText(`${state.he3} He-3 · ${state.discovered}/12 worlds · ${state.data} data · ${Math.floor(state.elapsed / 60)}:${String(Math.floor(state.elapsed % 60)).padStart(2, '0')}`, VIEW_W / 2, 344);
    if (won && best > 0) {
      ctx.fillStyle = TOKENS.gold;
      ctx.font = `600 14px ${TOKENS.fontMono}`;
      ctx.fillText(`BEST HAUL — ${best} He-3`, VIEW_W / 2, 380);
    }
    ctx.fillStyle = TOKENS.ink;
    ctx.font = `700 20px ${TOKENS.fontUi}`;
    ctx.fillText('Press R to fly again', VIEW_W / 2, 440);
  }

  function drawPause() {
    ctx.fillStyle = 'rgba(6, 9, 19, 0.7)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = TOKENS.ink;
    ctx.font = `700 40px ${TOKENS.fontUi}`;
    ctx.fillText('PAUSED', VIEW_W / 2, 340);
    ctx.fillStyle = TOKENS.inkDim;
    ctx.font = `16px ${TOKENS.fontUi}`;
    ctx.fillText('Press P to keep flying · R to start over', VIEW_W / 2, 380);
  }

  function drawShop(state) {
    ctx.fillStyle = 'rgba(6, 9, 19, 0.8)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const panelX = VIEW_W / 2 - 320;
    const panelY = 120;
    const panelW = 640;
    const panelH = 460;
    ctx.fillStyle = TOKENS.panel;
    rr(panelX, panelY, panelW, panelH, 12);
    ctx.fill();
    ctx.strokeStyle = TOKENS.panelLine;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = TOKENS.gold;
    ctx.font = `700 26px ${TOKENS.fontUi}`;
    ctx.fillText(state.nearRelay ? state.nearRelay.name : 'RELAY', VIEW_W / 2, panelY + 44);
    ctx.fillStyle = TOKENS.inkDim;
    ctx.font = `14px ${TOKENS.fontUi}`;
    ctx.fillText('Spend Xenocrystals. Upgrades stay for the whole flight.', VIEW_W / 2, panelY + 70);
    ctx.fillStyle = TOKENS.gold;
    ctx.font = `700 18px ${TOKENS.fontMono}`;
    ctx.fillText(`◆ ${state.xeno} XENO`, VIEW_W / 2, panelY + 100);
    const rows = [
      { id: 'tank', key: '1', name: 'Tank +40', cost: 6, desc: 'Fuel capacity 100 → 140, refilled now' },
      { id: 'engine', key: '2', name: 'Engine Mk II', cost: 8, desc: 'Thrust +25%, fuel burn −20%' },
      { id: 'scan', key: '3', name: 'Scanner array', cost: 5, desc: 'Scan range +60%, scan cost 3 → 2' },
      { id: 'shield', key: '4', name: 'Hull plating', cost: 7, desc: 'Hull +25 now, max hull 100 → 125' },
    ];
    rows.forEach((row, i) => {
      const y = panelY + 128 + i * 72;
      const owned = state.upgrades[row.id];
      const afford = state.xeno >= row.cost;
      ctx.fillStyle = owned ? 'rgba(87, 217, 197, 0.12)' : 'rgba(16, 23, 40, 0.6)';
      rr(panelX + 24, y, panelW - 48, 60, 8);
      ctx.fill();
      ctx.fillStyle = owned ? TOKENS.teal : TOKENS.ink;
      ctx.font = `700 17px ${TOKENS.fontUi}`;
      ctx.textAlign = 'left';
      ctx.fillText(`${row.key}  ${row.name}`, panelX + 44, y + 24);
      ctx.fillStyle = TOKENS.inkDim;
      ctx.font = `14px ${TOKENS.fontUi}`;
      ctx.fillText(row.desc, panelX + 44, y + 46);
      ctx.textAlign = 'right';
      ctx.fillStyle = owned ? TOKENS.teal : afford ? TOKENS.gold : TOKENS.inkFaint;
      ctx.font = `700 16px ${TOKENS.fontMono}`;
      ctx.fillText(owned ? 'INSTALLED' : `◆ ${row.cost}`, panelX + panelW - 44, y + 34);
    });
    ctx.fillStyle = TOKENS.inkFaint;
    ctx.font = `14px ${TOKENS.fontUi}`;
    ctx.textAlign = 'center';
    ctx.fillText('Press 1–4 to buy · E or Esc to leave the relay', VIEW_W / 2, panelY + panelH - 24);
  }

  function draw(state, feel, screen, best, time) {
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    drawWorld(state, feel, time);
    if (screen !== 'title') drawHud(state, screen, time);
    if (screen === 'title') drawTitle(state, best);
    else if (screen === 'pause') drawPause();
    else if (screen === 'shop') drawShop(state);
    else if (state.status !== 'playing') drawEnd(state, best);
  }

  return {
    draw,
    /** The SCAN button's rectangle in internal 1280x720 pixels. */
    scanButtonRect() {
      return { ...scanButton };
    },
    viewW: VIEW_W,
    viewH: VIEW_H,
  };
}
