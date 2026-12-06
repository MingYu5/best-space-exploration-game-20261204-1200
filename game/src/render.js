// Everything the player sees: the starfield, the suns and worlds, the ship
// and its scan pulse, and the cockpit panels — fuel, cargo, the discovery
// log, the minimap and the mission objective. The view is 1280 by 720
// logical pixels, scaled to the window; the camera follows the ship.
import { VIEW, WORLD, PALETTE, FONT, MONO, SHIP, GAME } from './config.js';
import { stamp } from './cluster.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;
export const SCREEN_COMPLETE = 4;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = { x: 1, y: 1, ox: 0, oy: 0 };
  let nebula = null;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const s = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    scale.x = s;
    scale.y = s;
    scale.ox = (canvas.width - VIEW.width * s) / 2;
    scale.oy = (canvas.height - VIEW.height * s) / 2;
  }

  /** Three soft nebula clouds, painted once to an offscreen canvas. */
  function paintNebula() {
    const off = document.createElement('canvas');
    off.width = WORLD.width;
    off.height = WORLD.height;
    const c = off.getContext('2d');
    const blobs = [
      [900, 900, 1500, PALETTE.nebulaA],
      [3800, 2600, 1700, PALETTE.nebulaB],
      [2600, 700, 1300, PALETTE.nebulaC],
      [4200, 1100, 1100, PALETTE.nebulaA],
      [1300, 2900, 1200, PALETTE.nebulaC],
    ];
    for (const [x, y, r, colour] of blobs) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, colour);
      g.addColorStop(1, 'rgba(7, 10, 24, 0)');
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return off;
  }

  function drawBackground(ship, time) {
    ctx.fillStyle = PALETTE.space;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (!nebula) nebula = paintNebula();
    const camX = ship.x - VIEW.width / 2;
    const camY = ship.y - VIEW.height / 2;
    ctx.save();
    ctx.translate(scale.ox, scale.oy);
    ctx.scale(scale.x, scale.y);
    ctx.drawImage(nebula, -camX * 0.5 - 400, -camY * 0.5 - 300, WORLD.width + 800, WORLD.height + 600);
    ctx.restore();
  }

  function worldToScreen(ship, x, y) {
    const camX = ship.x - VIEW.width / 2;
    const camY = ship.y - VIEW.height / 2;
    return [scale.ox + (x - camX) * scale.x, scale.oy + (y - camY) * scale.y];
  }

  function drawStars(ship, cluster, time) {
    ctx.save();
    ctx.translate(scale.ox, scale.oy);
    ctx.scale(scale.x, scale.y);
    const camX = ship.x - VIEW.width / 2;
    const camY = ship.y - VIEW.height / 2;
    for (const star of cluster.stars) {
      const depth = [1, 0.7, 0.45][star.layer];
      const sx = star.x - camX * depth - (1 - depth) * VIEW.width / 2;
      const sy = star.y - camY * depth - (1 - depth) * VIEW.height / 2;
      if (sx < -10 || sx > VIEW.width + 10 || sy < -10 || sy > VIEW.height + 10) continue;
      const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + star.twinkle);
      ctx.globalAlpha = tw;
      ctx.fillStyle = star.layer === 2 ? '#cfe0ff' : '#ffffff';
      ctx.fillRect(sx, sy, star.size, star.size);
    }
    ctx.restore();
  }

  function drawSun(ship, sun, time) {
    const [sx, sy] = worldToScreen(ship, sun.x, sun.y);
    const r = sun.radius * scale.x;
    const glow = ctx.createRadialGradient(sx, sy, r * 0.2, sx, sy, r * 2.4);
    glow.addColorStop(0, sun.hue);
    glow.addColorStop(0.35, 'rgba(255, 140, 0, 0.25)');
    glow.addColorStop(1, 'rgba(255, 140, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPlanet(ship, planet, time) {
    const [px, py] = worldToScreen(ship, planet.x, planet.y);
    const r = planet.radius * scale.x;
    if (px < -r - 40 || px > canvas.width + r + 40 || py < -r - 40 || py > canvas.height + r + 40) return;
    // Atmosphere glow, stronger once the world is charted.
    const glow = ctx.createRadialGradient(px, py, r * 0.8, px, py, r * 1.5);
    glow.addColorStop(0, planet.surveyed ? 'rgba(128, 237, 153, 0.30)' : 'rgba(140, 170, 255, 0.18)');
    glow.addColorStop(1, 'rgba(140, 170, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(px, py, r * 1.5, 0, Math.PI * 2);
    ctx.fill();

    if (planet.ring) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-0.4);
      ctx.strokeStyle = 'rgba(220, 205, 255, 0.55)';
      ctx.lineWidth = Math.max(2, r * 0.1);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.7, r * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const body = ctx.createRadialGradient(px - r * 0.35, py - r * 0.35, r * 0.1, px, py, r);
    body.addColorStop(0, planet.land);
    body.addColorStop(0.55, planet.base);
    body.addColorStop(1, '#0a0d1c');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();

    // Surface bands that drift slowly, so a still world still feels alive.
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = Math.max(2, r * 0.08);
    for (let i = -2; i <= 2; i += 1) {
      const yy = py + i * r * 0.36 + Math.sin(time * 0.2 + planet.spin) * 3;
      ctx.beginPath();
      ctx.moveTo(px - r, yy);
      ctx.bezierCurveTo(px - r * 0.3, yy - r * 0.22, px + r * 0.3, yy + r * 0.22, px + r, yy);
      ctx.stroke();
    }
    // Night side.
    const night = ctx.createLinearGradient(px - r, py, px + r, py);
    night.addColorStop(0, 'rgba(4, 6, 16, 0.55)');
    night.addColorStop(0.6, 'rgba(4, 6, 16, 0)');
    ctx.fillStyle = night;
    ctx.fillRect(px - r, py - r, r * 2, r * 2);
    ctx.restore();

    // Surveyed worlds wear a small green tick; unscanned ones a question mark.
    ctx.fillStyle = planet.surveyed ? PALETTE.logGood : PALETTE.bright;
    ctx.font = `bold ${Math.max(14, r * 0.42)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(planet.surveyed ? '✓' : planet.scanned ? '◐' : '?', px, py - r - 14);

    // Name label.
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 ${Math.max(12, r * 0.24)}px ${FONT}`;
    ctx.fillText(planet.name, px, py + r + 16);
    if (planet.scanned && !planet.surveyed) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `12px ${MONO}`;
      ctx.fillText(`${planet.resource} · ${planet.amount} units`, px, py + r + 34);
    }
  }

  function drawStation(ship, station, time) {
    const [sx, sy] = worldToScreen(ship, station.x, station.y);
    const r = station.radius * scale.x;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(time * 0.15);
    ctx.strokeStyle = PALETTE.station;
    ctx.lineWidth = 3;
    ctx.strokeRect(-r, -r * 0.45, r * 2, r * 0.9);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = PALETTE.station;
    ctx.font = `600 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('Port Meridian — refuel here', sx, sy + r + 18);
  }

  function drawCells(ship, cluster, time) {
    for (const cell of cluster.cells) {
      if (cell.taken) continue;
      const [cx, cy] = worldToScreen(ship, cell.x, cell.y);
      const pulse = 1 + 0.25 * Math.sin(time * 3 + cell.pulse);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = PALETTE.fuel;
      const s = 9 * pulse * scale.x;
      ctx.fillRect(-s / 2, -s / 2, s, s);
      ctx.strokeStyle = 'rgba(76, 201, 240, 0.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-s, -s, s * 2, s * 2);
      ctx.restore();
    }
  }

  function drawAsteroids(ship, cluster) {
    ctx.fillStyle = '#5a6274';
    for (const rock of cluster.asteroids) {
      const [ax, ay] = worldToScreen(ship, rock.x, rock.y);
      const r = rock.radius * scale.x;
      if (ax < -r || ax > canvas.width + r || ay < -r || ay > canvas.height + r) continue;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(rock.spin);
      ctx.beginPath();
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2;
        const rr = r * (0.75 + 0.25 * Math.sin(i * 2.7));
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawShip(ship, cluster, time) {
    const [sx, sy] = worldToScreen(ship, ship.x, ship.y);
    const r = SHIP.radius * scale.x;
    // Scan pulse: an expanding ring around the ship.
    if (ship.scanPulse > 0) {
      const p = 1 - ship.scanPulse;
      ctx.strokeStyle = `rgba(128, 237, 153, ${0.8 * ship.scanPulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, r + p * SHIP.scanRange * scale.x, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Nav line to the clicked target.
    if (ship.navTarget) {
      const [tx, ty] = worldToScreen(ship, ship.navTarget.x, ship.navTarget.y);
      ctx.strokeStyle = 'rgba(147, 161, 196, 0.6)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = PALETTE.muted;
      ctx.beginPath();
      ctx.arc(tx, ty, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ship.angle + Math.PI / 2);
    if (ship.thrusting) {
      const flick = 0.8 + 0.4 * Math.sin(time * 40);
      ctx.fillStyle = PALETTE.flame;
      ctx.beginPath();
      ctx.moveTo(-6, 10);
      ctx.lineTo(0, 10 + 18 * flick);
      ctx.lineTo(6, 10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(11, 12);
    ctx.lineTo(0, 6);
    ctx.lineTo(-11, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath();
    ctx.arc(0, -2, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();
  }

  function drawHud(ship, cluster, best, muted) {
    const pad = 16;
    // Top-left: fuel, score, objective.
    panel(pad, pad, 300, 118);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `11px ${MONO}`;
    ctx.fillText('STARLIGHT CARTOGRAPHER', pad + 14, pad + 22);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(`Score  ${cluster.score}`, pad + 14, pad + 46);
    ctx.fillText(`Charted  ${cluster.charted} / ${cluster.planets.length}`, pad + 14, pad + 68);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${MONO}`;
    ctx.fillText(`Mission time  ${stamp(cluster.time)}`, pad + 14, pad + 90);
    ctx.fillText(`Best  ${best}`, pad + 14, pad + 108);
    // Fuel bar.
    const fx = pad + 14;
    const fy = pad + 128;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `11px ${MONO}`;
    ctx.fillText('FUEL', fx, fy - 6);
    ctx.fillStyle = '#1a2340';
    ctx.fillRect(fx, fy, 272, 12);
    ctx.fillStyle = ship.fuel < 25 ? PALETTE.fuelLow : PALETTE.fuel;
    ctx.fillRect(fx, fy, 272 * (ship.fuel / SHIP.fuelMax), 12);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `11px ${MONO}`;
    ctx.fillText(`${Math.round(ship.fuel)}%`, fx + 280, fy + 10);

    // Cargo: what the surveys brought in.
    const cargo = {};
    for (const p of cluster.planets) {
      if (p.surveyed) cargo[p.resource] = (cargo[p.resource] || 0) + p.amount;
    }
    const entries = Object.entries(cargo);
    panel(pad, pad + 158, 300, 30 + entries.length * 20);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `11px ${MONO}`;
    ctx.fillText('CARGO', pad + 14, pad + 180);
    ctx.font = `13px ${FONT}`;
    if (entries.length === 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('Empty — survey a world to fill it.', pad + 14, pad + 202);
    } else {
      entries.forEach(([name, amount], i) => {
        ctx.fillStyle = PALETTE.text;
        ctx.fillText(`${name}`, pad + 14, pad + 202 + i * 20);
        ctx.textAlign = 'right';
        ctx.fillText(`${amount} units`, pad + 286, pad + 202 + i * 20);
        ctx.textAlign = 'left';
      });
    }

    // Bottom-left: the discovery log.
    const logH = 24 + cluster.log.length * 19;
    panel(pad, VIEW.height - pad - logH, 560, logH);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `11px ${MONO}`;
    ctx.fillText('DISCOVERY LOG', pad + 14, VIEW.height - pad - logH + 18);
    ctx.font = `13px ${FONT}`;
    cluster.log.forEach((line, i) => {
      ctx.fillStyle = line.kind === 'good' ? PALETTE.logGood : line.kind === 'bad' ? PALETTE.logBad : line.kind === 'warn' ? PALETTE.logWarn : PALETTE.text;
      ctx.fillText(`[${stamp(line.time)}]  ${line.text}`, pad + 14, VIEW.height - pad - logH + 40 + i * 19);
    });

    // Bottom-right: hint bar.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText('WASD / arrows — fly      E — scan      Click — set course', VIEW.width - pad, VIEW.height - pad - 8);
    ctx.fillText('P — pause      M — sound ' + (muted ? 'off' : 'on'), VIEW.width - pad, VIEW.height - pad - 26);
    ctx.textAlign = 'left';
  }

  function drawMinimap(ship, cluster) {
    const mw = 190;
    const mh = 140;
    const mx = VIEW.width - 16 - mw;
    const my = 16;
    panel(mx, my, mw, mh);
    const sx = mw / WORLD.width;
    const sy = mh / WORLD.height;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `10px ${MONO}`;
    ctx.fillText('VEIL REACH', mx + 8, my + 14);
    for (const sun of cluster.suns) {
      ctx.fillStyle = '#ffb703';
      ctx.beginPath();
      ctx.arc(mx + sun.x * sx, my + sun.y * sy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.station;
    ctx.fillRect(mx + cluster.station.x * sx - 2, my + cluster.station.y * sy - 2, 4, 4);
    for (const planet of cluster.planets) {
      ctx.fillStyle = planet.surveyed ? PALETTE.logGood : planet.scanned ? PALETTE.bright : '#5a6b94';
      ctx.beginPath();
      ctx.arc(mx + planet.x * sx, my + planet.y * sy, planet.surveyed ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Viewport box and the ship.
    const camX = ship.x - VIEW.width / 2;
    const camY = ship.y - VIEW.height / 2;
    ctx.strokeStyle = 'rgba(232, 238, 252, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mx + camX * sx, my + camY * sy, VIEW.width * sx, VIEW.height * sy);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mx + ship.x * sx, my + ship.y * sy, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTitle(cluster, best) {
    ctx.fillStyle = 'rgba(4, 6, 16, 0.55)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.bright;
    ctx.font = `600 15px ${MONO}`;
    ctx.fillText('A SURVEY OF THE VEIL REACH', VIEW.width / 2, 168);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText('Starlight Cartographer', VIEW.width / 2, 240);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `19px ${FONT}`;
    ctx.fillText('Nine worlds wait in the dark. Chart them all before your tanks run dry.', VIEW.width / 2, 282);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `17px ${FONT}`;
    ctx.fillText('Fly with WASD or the arrow keys — thrust burns fuel.', VIEW.width / 2, 350);
    ctx.fillText('Press E near a world to scan it, then drift in slow to survey it.', VIEW.width / 2, 380);
    ctx.fillText('Click anywhere to set a course. Dock at Port Meridian to refuel.', VIEW.width / 2, 410);
    ctx.fillStyle = PALETTE.bright;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('Press Enter or click to launch', VIEW.width / 2, 480);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `15px ${FONT}`;
      ctx.fillText(`Best survey so far: ${best} points`, VIEW.width / 2, 520);
    }
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(4, 6, 16, 0.6)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillText('Paused', VIEW.width / 2, VIEW.height / 2 - 10);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT}`;
    ctx.fillText('Press P to keep flying.', VIEW.width / 2, VIEW.height / 2 + 30);
    ctx.textAlign = 'left';
  }

  function drawOver(cluster, best) {
    ctx.fillStyle = 'rgba(4, 6, 16, 0.62)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.logBad;
    ctx.font = `bold 48px ${FONT}`;
    ctx.fillText('Out of fuel', VIEW.width / 2, VIEW.height / 2 - 60);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${FONT}`;
    ctx.fillText(`You charted ${cluster.charted} of ${cluster.planets.length} worlds and scored ${cluster.score}.`, VIEW.width / 2, VIEW.height / 2 - 10);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `17px ${FONT}`;
    ctx.fillText('Watch the tanks, and dock at Port Meridian before they run dry.', VIEW.width / 2, VIEW.height / 2 + 26);
    ctx.fillStyle = PALETTE.bright;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('Press Enter to fly again', VIEW.width / 2, VIEW.height / 2 + 76);
    ctx.textAlign = 'left';
  }

  function drawComplete(cluster, best) {
    ctx.fillStyle = 'rgba(4, 6, 16, 0.55)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.logGood;
    ctx.font = `bold 48px ${FONT}`;
    ctx.fillText('Survey complete', VIEW.width / 2, VIEW.height / 2 - 90);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `21px ${FONT}`;
    ctx.fillText(`All nine worlds of the Veil Reach are charted in ${stamp(cluster.time)}.`, VIEW.width / 2, VIEW.height / 2 - 40);
    ctx.fillText(`Final score ${cluster.score}  ·  Best ${Math.max(best, cluster.score)}`, VIEW.width / 2, VIEW.height / 2 - 4);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `17px ${FONT}`;
    ctx.fillText('The cartographers back home will be reading your log for years.', VIEW.width / 2, VIEW.height / 2 + 36);
    ctx.fillStyle = PALETTE.bright;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('Press Enter to survey it again', VIEW.width / 2, VIEW.height / 2 + 86);
    ctx.textAlign = 'left';
  }

  return {
    resize,
    draw(state, screen, best, muted) {
      const { ship, cluster, time } = state;
      resize();
      drawBackground(ship, time);
      drawStars(ship, cluster, time);
      for (const sun of cluster.suns) drawSun(ship, sun, time);
      drawAsteroids(ship, cluster);
      drawCells(ship, cluster, time);
      drawStation(ship, cluster.station, time);
      for (const planet of cluster.planets) drawPlanet(ship, planet, time);
      drawShip(ship, cluster, time);
      drawHud(ship, cluster, best, muted);
      drawMinimap(ship, cluster);
      if (screen === SCREEN_TITLE) drawTitle(cluster, best);
      else if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawOver(cluster, best);
      else if (screen === SCREEN_COMPLETE) drawComplete(cluster, best);
    },
  };
}
