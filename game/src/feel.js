// Juice, kept apart from the rules: screen shake driven by trauma (the
// offset is trauma squared, so small bumps stay small and big ones land),
// hit-stop that freezes the world for a few frames on the moments that
// matter, particles that burst and fade, and number pops that rise and
// die. Nothing here changes the game state; it only makes it felt.
import { TOKENS } from './config.js';

const MAX_PARTICLES = 240;

export function createFeel() {
  const feel = {
    trauma: 0,
    hitStop: 0,
    particles: [],
    pops: [],
  };

  function addTrauma(amount) {
    feel.trauma = Math.min(1, feel.trauma + amount);
  }

  function burst(x, y, color, count, speed = 160) {
    for (let i = 0; i < count; i += 1) {
      if (feel.particles.length >= MAX_PARTICLES) feel.particles.shift();
      const angle = Math.random() * Math.PI * 2;
      const velocity = speed * (0.3 + Math.random() * 0.7);
      const life = 0.5 + Math.random() * 0.5;
      feel.particles.push({
        x, y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life,
        maxLife: life,
        size: 1.5 + Math.random() * 2.5,
        color,
      });
    }
  }

  function pop(x, y, text, color) {
    feel.pops.push({ x, y, text, color, life: 1.2, maxLife: 1.2 });
    if (feel.pops.length > 8) feel.pops.shift();
  }

  function update(dt) {
    feel.trauma = Math.max(0, feel.trauma - dt * 1.6);
    if (feel.hitStop > 0) feel.hitStop -= dt;
    for (let i = feel.particles.length - 1; i >= 0; i -= 1) {
      const particle = feel.particles[i];
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= 1 - 2.4 * dt;
      particle.vy *= 1 - 2.4 * dt;
      if (particle.life <= 0) feel.particles.splice(i, 1);
    }
    for (let i = feel.pops.length - 1; i >= 0; i -= 1) {
      const popItem = feel.pops[i];
      popItem.life -= dt;
      popItem.y -= 34 * dt;
      if (popItem.life <= 0) feel.pops.splice(i, 1);
    }
  }

  /** Map world events to juice. Called by main.js after each world step. */
  function react(events, state) {
    if (events & 1) { // EVENT_DISCOVER
      addTrauma(0.25);
      feel.hitStop = Math.max(feel.hitStop, 0.09);
      burst(state.ship.x, state.ship.y, TOKENS.teal, 26, 200);
      const found = state.worlds.find((world) => world.flash > 0.9);
      pop(state.ship.x, state.ship.y - 30, found ? `+${found.he3} He-3` : `+${state.he3}`, TOKENS.amber);
    }
    if (events & 2) { // EVENT_SCAN
      addTrauma(0.08);
    }
    if (events & 32) { // EVENT_HIT
      addTrauma(0.55);
      feel.hitStop = Math.max(feel.hitStop, 0.06);
      burst(state.ship.x, state.ship.y, TOKENS.rose, 22, 240);
      pop(state.ship.x, state.ship.y - 30, '-12 HULL', TOKENS.rose);
    }
    if (events & 256) { // EVENT_FLARE
      addTrauma(0.3);
    }
    if (events & 4) { // EVENT_WIN
      burst(state.ship.x, state.ship.y, TOKENS.amber, 60, 260);
      burst(state.ship.x, state.ship.y, TOKENS.teal, 40, 200);
    }
  }

  return { feel, addTrauma, burst, pop, update, react };
}
