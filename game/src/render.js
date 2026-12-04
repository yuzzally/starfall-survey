// STARFALL SURVEY — everything drawn.
// One job: canvas rendering — space, planets, the ship, the HUD with fuel,
// credits, discovery log and star-chart minimap, and the title / pause /
// complete screens. It reads game state, it never changes it.

import { CAM_ZOOM, UI, GAME_NAME, SHIP_NAME, SECTOR_NAME, MISSION_TARGET } from './config.js';
import { shipSpeed } from './ship.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let w = 1280;
  let h = 720;
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = canvas.clientWidth || window.innerWidth;
    h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);
  return {
    get width() { return w; },
    get height() { return h; },
    draw(game, time) { drawFrame(ctx, w, h, game, time); },
  };
}

function drawFrame(ctx, w, h, game, time) {
  const { sector, ship } = game;
  // Deep space backdrop.
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#040814');
  bg.addColorStop(0.55, '#071024');
  bg.addColorStop(1, '#0a0618');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const camX = clamp(ship.x - w / 2 / CAM_ZOOM, -60, sector.width - w / CAM_ZOOM + 60);
  const camY = clamp(ship.y - h / 2 / CAM_ZOOM, -60, sector.height - h / CAM_ZOOM + 60);

  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(CAM_ZOOM, CAM_ZOOM);
  ctx.translate(-ship.x, -ship.y);
  drawNebulae(ctx, sector, camX, camY, w, h);
  drawStars(ctx, sector, ship, time);
  drawSectorEdge(ctx, sector);
  for (const site of sector.sites) drawSite(ctx, site, ship, time);
  drawTrail(ctx, ship);
  drawShip(ctx, ship, time);
  ctx.restore();

  if (game.screen === 'play' || game.screen === 'paused') {
    drawHud(ctx, w, h, game);
  }
  if (game.screen === 'title') drawTitle(ctx, w, h, game);
  if (game.screen === 'paused') drawPaused(ctx, w, h);
  if (game.screen === 'complete') drawComplete(ctx, w, h, game);
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function drawNebulae(ctx, sector) {
  for (const n of sector.nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStars(ctx, sector, ship, time) {
  for (const s of sector.stars) {
    // Parallax: far layers drift less with the ship.
    const par = [0.25, 0.5, 0.85][s.layer];
    const sx = s.x - ship.x * (1 - par) * 0.12;
    const sy = s.y - ship.y * (1 - par) * 0.12;
    const twinkle = 0.55 + 0.45 * Math.sin(time * 1.6 + s.tw);
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = s.layer === 2 ? '#cfe8ff' : '#9fc4e8';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSectorEdge(ctx, sector) {
  ctx.strokeStyle = 'rgba(95, 212, 255, 0.25)';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 14]);
  ctx.strokeRect(0, 0, sector.width, sector.height);
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(143, 180, 201, 0.8)';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`— ${SECTOR_NAME} · SURVEY BOUNDARY —`, sector.width / 2, 36);
}

function drawSite(ctx, site, ship, time) {
  if (site.kind === 'planet') {
    drawPlanet(ctx, site);
  } else if (site.kind === 'station') {
    drawStation(ctx, site, time);
  } else if (site.kind === 'anomaly') {
    if (!site.revealed && !site.scanned) return;
    drawAnomaly(ctx, site, time);
  }

  // Site marker + label for anything worth reaching.
  const scannable = site.kind !== 'station' && !site.scanned;
  const dist = Math.hypot(ship.x - site.x, ship.y - site.y);
  const inRange = scannable && dist < 240 + site.radius * 0.4;
  ctx.save();
  ctx.translate(site.x, site.y);
  ctx.strokeStyle = site.scanned
    ? 'rgba(125, 255, 158, 0.7)'
    : inRange ? 'rgba(255, 200, 87, 0.95)' : 'rgba(95, 212, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash(site.scanned ? [] : [6, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, site.radius + 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (site.scanned) {
    ctx.fillStyle = '#7dff9e';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓', 0, -site.radius - 26);
  } else if (site.kind !== 'station') {
    ctx.fillStyle = inRange ? '#ffc857' : '#dff3ff';
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(inRange ? 'SCAN READY' : '?', 0, -site.radius - 26);
  }
  ctx.fillStyle = 'rgba(223, 243, 255, 0.92)';
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(site.name, 0, site.radius + 38);
  ctx.restore();
}

function drawPlanet(ctx, site) {
  const { style } = site;
  const g = ctx.createRadialGradient(
    site.x - site.radius * 0.35, site.y - site.radius * 0.4, site.radius * 0.1,
    site.x, site.y, site.radius,
  );
  g.addColorStop(0, style.base);
  g.addColorStop(0.75, style.base);
  g.addColorStop(1, style.deep);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius, 0, Math.PI * 2);
  ctx.fill();
  // Atmosphere glow.
  ctx.strokeStyle = style.glow;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius + 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Craters / surface detail.
  for (const c of site.craters) {
    ctx.fillStyle = `rgba(0, 0, 0, ${0.16 * c.shade})`;
    ctx.beginPath();
    ctx.arc(site.x + c.x, site.y + c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Terminator shadow on the far side.
  const sh = ctx.createRadialGradient(
    site.x + site.radius * 0.55, site.y + site.radius * 0.5, site.radius * 0.2,
    site.x + site.radius * 0.4, site.y + site.radius * 0.35, site.radius * 1.05,
  );
  sh.addColorStop(0, 'rgba(0,0,10,0.42)');
  sh.addColorStop(1, 'rgba(0,0,10,0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius, 0, Math.PI * 2);
  ctx.fill();
  // Ring for the gas giant.
  if (style.ring) {
    ctx.save();
    ctx.translate(site.x, site.y);
    ctx.rotate(-0.35);
    ctx.strokeStyle = 'rgba(232, 217, 168, 0.75)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(0, 0, site.radius * 1.55, site.radius * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 243, 196, 0.5)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, site.radius * 1.75, site.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawStation(ctx, site, time) {
  ctx.save();
  ctx.translate(site.x, site.y);
  ctx.rotate(Math.sin(time * 0.4) * 0.05);
  // Spoked ring station.
  ctx.strokeStyle = '#c8d8e8';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, site.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#7d9bb0';
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
    ctx.lineTo(Math.cos(a) * site.radius, Math.sin(a) * site.radius);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd27a';
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d5568';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  // Docking lights.
  const blink = Math.sin(time * 3) > 0;
  ctx.fillStyle = blink ? '#7dff9e' : '#2a6b45';
  ctx.beginPath();
  ctx.arc(site.radius, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAnomaly(ctx, site, time) {
  ctx.save();
  ctx.translate(site.x, site.y);
  const pulse = 0.6 + 0.4 * Math.sin(time * 2.2);
  ctx.strokeStyle = `rgba(255, 120, 220, ${0.55 + 0.35 * pulse})`;
  ctx.lineWidth = 3;
  if (site.id === 'beacon') {
    // The Ancient Beacon: a tall spire with a light cone.
    const cone = ctx.createLinearGradient(0, -150, 0, 0);
    cone.addColorStop(0, `rgba(255, 210, 122, ${0.35 * pulse})`);
    cone.addColorStop(1, 'rgba(255, 210, 122, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(0, -150);
    ctx.lineTo(-26, 10);
    ctx.lineTo(26, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.lineTo(10, 10);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    ctx.fill();
  } else if (site.id === 'monolith') {
    ctx.fillStyle = '#b9a7ff';
    ctx.beginPath();
    ctx.moveTo(-14, 26);
    ctx.lineTo(-10, -30);
    ctx.lineTo(0, -44);
    ctx.lineTo(12, -28);
    ctx.lineTo(14, 26);
    ctx.closePath();
    ctx.fill();
  } else {
    // Derelict Ark: a broken hull, drifting.
    ctx.rotate(0.5);
    ctx.fillStyle = '#8fa3b5';
    ctx.fillRect(-34, -10, 68, 20);
    ctx.fillStyle = '#5a6d80';
    ctx.fillRect(6, -16, 22, 10);
    ctx.fillStyle = `rgba(255, 107, 107, ${pulse})`;
    ctx.fillRect(-30, -4, 6, 8);
  }
  ctx.beginPath();
  ctx.arc(0, 0, site.radius + 10 + pulse * 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawTrail(ctx, ship) {
  for (const p of ship.trail) {
    ctx.globalAlpha = (p.life / 0.55) * 0.5;
    ctx.fillStyle = '#5fd4ff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2);
  // Thrust flame: length flickers with time so the burn reads on screen.
  if (ship.thrusting) {
    const flick = 26 + Math.sin(time * 31) * 7 + Math.random() * 5;
    const flame = ctx.createLinearGradient(0, 14, 0, 14 + flick);
    flame.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    flame.addColorStop(0.5, 'rgba(255, 120, 60, 0.8)');
    flame.addColorStop(1, 'rgba(255, 80, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-7, 14);
    ctx.lineTo(0, 14 + flick);
    ctx.lineTo(7, 14);
    ctx.closePath();
    ctx.fill();
  }
  // Survey hull: long nose, swept wings, dish on the spine.
  ctx.fillStyle = '#e8f2fa';
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(7, -6);
  ctx.lineTo(16, 12);
  ctx.lineTo(7, 10);
  ctx.lineTo(4, 16);
  ctx.lineTo(-4, 16);
  ctx.lineTo(-7, 10);
  ctx.lineTo(-16, 12);
  ctx.lineTo(-7, -6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b6cb0';
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(5, -8);
  ctx.lineTo(-5, -8);
  ctx.closePath();
  ctx.fill();
  // Cockpit glass.
  ctx.fillStyle = '#5fd4ff';
  ctx.beginPath();
  ctx.ellipse(0, -12, 3.4, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Survey dish.
  ctx.strokeStyle = '#ffc857';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 2, 7, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  // Scan ring while scanning: it answers around the ship.
  if (ship.scanProgress > 0 && ship.scanTarget) {
    const r = 34 + ship.scanProgress * 60;
    ctx.strokeStyle = `rgba(125, 255, 158, ${0.9 - ship.scanProgress * 0.4})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(125, 255, 158, 0.35)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + ship.scanProgress * Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Scan progress bar floating under the ship, in world space.
  if (ship.scanProgress > 0 && ship.scanTarget) {
    ctx.save();
    ctx.translate(ship.x, ship.y + 46);
    ctx.fillStyle = 'rgba(6, 18, 30, 0.8)';
    ctx.fillRect(-52, -9, 104, 18);
    ctx.strokeStyle = 'rgba(125, 255, 158, 0.8)';
    ctx.strokeRect(-52, -9, 104, 18);
    ctx.fillStyle = '#7dff9e';
    ctx.fillRect(-50, -7, 100 * ship.scanProgress, 14);
    ctx.fillStyle = '#dff3ff';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SCANNING ${ship.scanTarget.name}`, 0, 26);
    ctx.restore();
  }
}

// ---- HUD ----

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = UI.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = UI.panelEdge;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function drawHud(ctx, w, h, game) {
  const { ship, sector } = game;
  // Top-left: ship status — fuel, credits, discoveries, time.
  panel(ctx, 14, 14, 300, 128);
  ctx.textAlign = 'left';
  ctx.fillStyle = UI.accent;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(`${SHIP_NAME}  ·  ${SECTOR_NAME}`, 28, 36);
  ctx.fillStyle = UI.text;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('FUEL', 28, 62);
  const fuelW = 190;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(78, 50, fuelW, 14);
  const fuelFrac = ship.fuel / 100;
  ctx.fillStyle = fuelFrac > 0.3 ? UI.green : fuelFrac > 0.12 ? UI.amber : UI.red;
  ctx.fillRect(78, 50, fuelW * fuelFrac, 14);
  ctx.fillStyle = UI.text;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(`${Math.ceil(ship.fuel)}%`, 276, 62);
  ctx.fillStyle = UI.amber;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText(`◈ ${Math.floor(ship.credits)} cr`, 28, 94);
  ctx.fillStyle = UI.text;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(`DISCOVERIES  ${ship.discoveries}/${MISSION_TARGET}`, 150, 94);
  ctx.fillStyle = UI.dim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText(`TIME ${formatTime(ship.time)}   SPEED ${Math.round(shipSpeed(ship))} u/s`, 28, 122);

  // Top-right: star-chart minimap.
  const mapW = 220;
  const mapH = 168;
  const mapX = w - mapW - 14;
  const mapY = 14;
  panel(ctx, mapX, mapY, mapW, mapH);
  ctx.fillStyle = UI.accent;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('STAR CHART', mapX + 10, mapY + 18);
  const sx = (v) => mapX + 10 + (v / sector.width) * (mapW - 20);
  const sy = (v) => mapY + 26 + (v / sector.height) * (mapH - 36);
  for (const site of sector.sites) {
    if (site.kind === 'anomaly' && !site.revealed && !site.scanned) continue;
    const px = sx(site.x);
    const py = sy(site.y);
    if (site.kind === 'planet') {
      ctx.fillStyle = site.scanned ? '#7dff9e' : site.style.glow;
      ctx.beginPath();
      ctx.arc(px, py, site.scanned ? 5 : 6.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (site.kind === 'station') {
      ctx.fillStyle = '#ffd27a';
      ctx.fillRect(px - 4, py - 4, 8, 8);
    } else {
      ctx.fillStyle = '#ff78dc';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', px, py + 4);
      ctx.textAlign = 'left';
    }
  }
  // Ship marker on the chart.
  ctx.save();
  ctx.translate(sx(ship.x), sy(ship.y));
  ctx.rotate(ship.angle + Math.PI / 2);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(5, 6);
  ctx.lineTo(-5, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Bottom-left: discovery log — the last four entries.
  const logLines = ship.log.slice(-4);
  const logH = 34 + logLines.length * 20;
  const logY = h - logH - 14;
  panel(ctx, 14, logY, 460, logH);
  ctx.fillStyle = UI.accent;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('DISCOVERY LOG', 28, logY + 20);
  ctx.font = '600 14px system-ui, sans-serif';
  logLines.forEach((entry, i) => {
    ctx.fillStyle = entry.tone === 'good' ? UI.green
      : entry.tone === 'warn' ? UI.red
        : entry.tone === 'hint' ? UI.amber : UI.text;
    ctx.fillText(wrapLine(entry.text, 58), 28, logY + 42 + i * 20);
  });

  // Bottom-centre: context prompt.
  const prompt = contextPrompt(game);
  if (prompt) {
    ctx.font = '700 16px system-ui, sans-serif';
    const pw = ctx.measureText(prompt).width + 28;
    panel(ctx, (w - pw) / 2, h - 52, pw, 34);
    ctx.fillStyle = UI.amber;
    ctx.textAlign = 'center';
    ctx.fillText(prompt, w / 2, h - 29);
    ctx.textAlign = 'left';
  }

  // Discovery banner: the moment a find lands.
  if (ship.banner && ship.bannerTimer > 0) {
    const alpha = Math.min(1, ship.bannerTimer / 0.8);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 30px system-ui, sans-serif';
    const bw = ctx.measureText(ship.banner.title).width + 60;
    panel(ctx, (w - bw) / 2, 170, bw, 78);
    ctx.fillStyle = UI.green;
    ctx.textAlign = 'center';
    ctx.fillText(`✦ ${ship.banner.title}`, w / 2, 202);
    ctx.fillStyle = UI.text;
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(ship.banner.sub, w / 2, 230);
    ctx.restore();
    ctx.textAlign = 'left';
  }
}

function contextPrompt(game) {
  const { ship } = game;
  if (ship.docked) return `DOCKED AT ${ship.docked.name} — REFUELLING…  (fly off to undock)`;
  if (ship.scanTarget && ship.scanProgress > 0) return 'SCANNING… hold E';
  if (ship.scanTarget) return `HOLD  E  TO SCAN ${ship.scanTarget.name}`;
  if (ship.fuel <= 0) return 'FUEL EMPTY — reserve thruster only. Reach a station (◆ on the chart)';
  if (ship.fuel < 25) return 'LOW FUEL — head for a station (◆ on the chart)';
  const next = game.nextSite;
  if (next) return `NEXT: ${next.name} — follow the chart`;
  return 'Fly with ↑ / W · steer with ← → / A D';
}

function wrapLine(text, maxChars) {
  return text.length > maxChars ? text.slice(0, maxChars - 1) + '…' : text;
}

function formatTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// ---- Screens ----

function drawTitle(ctx, w, h, game) {
  ctx.fillStyle = 'rgba(3, 8, 18, 0.62)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = UI.accent;
  ctx.font = '700 54px system-ui, sans-serif';
  ctx.fillText(GAME_NAME, w / 2, 190);
  ctx.fillStyle = UI.amber;
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('Chart the unknown. Scan five wonders. Find the Ancient Beacon.', w / 2, 226);
  ctx.fillStyle = UI.text;
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText('Pilot the survey ship SSV Kestrel across the Veldor Reach.', w / 2, 268);
  ctx.fillText('Thrust burns fuel — dock at stations to refuel. Every discovery', w / 2, 294);
  ctx.fillText('points to the next one, further out into the dark.', w / 2, 320);

  panel(ctx, w / 2 - 260, 360, 520, 148);
  ctx.textAlign = 'left';
  ctx.fillStyle = UI.accent;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('CONTROLS', w / 2 - 240, 388);
  ctx.fillStyle = UI.text;
  ctx.font = '600 16px system-ui, sans-serif';
  const controls = [
    '↑ / W — thrust      ← → / A D — steer',
    'E — scan a planet or anomaly (hold)',
    'P — pause      R — restart      M — mute',
    'Mouse — click to launch',
  ];
  controls.forEach((line, i) => ctx.fillText(line, w / 2 - 240, 414 + i * 24));

  const pulse = 0.65 + 0.35 * Math.sin(performance.now() / 350);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = UI.green;
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('— CLICK OR PRESS ENTER TO LAUNCH —', w / 2, 560);
  ctx.globalAlpha = 1;
  ctx.fillStyle = UI.dim;
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText('A complete survey: 6 planets · 3 hidden anomalies · 2 refuel stations', w / 2, 596);
  ctx.textAlign = 'left';
}

function drawPaused(ctx, w, h) {
  ctx.fillStyle = 'rgba(3, 8, 18, 0.66)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = UI.text;
  ctx.font = '700 44px system-ui, sans-serif';
  ctx.fillText('PAUSED', w / 2, h / 2 - 10);
  ctx.fillStyle = UI.dim;
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('P or Esc to resume  ·  R to restart the survey', w / 2, h / 2 + 28);
  ctx.textAlign = 'left';
}

function drawComplete(ctx, w, h, game) {
  const { ship } = game;
  ctx.fillStyle = 'rgba(3, 8, 18, 0.78)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = UI.green;
  ctx.font = '700 46px system-ui, sans-serif';
  ctx.fillText('SURVEY COMPLETE', w / 2, 150);
  ctx.fillStyle = UI.amber;
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('The Ancient Beacon burns. The Veldor Reach is charted.', w / 2, 186);

  panel(ctx, w / 2 - 330, 220, 660, 260);
  ctx.textAlign = 'left';
  ctx.fillStyle = UI.accent;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('MISSION SUMMARY', w / 2 - 306, 248);
  ctx.fillStyle = UI.text;
  ctx.font = '600 17px system-ui, sans-serif';
  const found = ship.log.filter((e) => e.text.startsWith('DISCOVERY'));
  found.forEach((entry, i) => {
    ctx.fillStyle = UI.green;
    ctx.fillText('✓', w / 2 - 306, 280 + i * 26);
    ctx.fillStyle = UI.text;
    ctx.fillText(entry.text, w / 2 - 282, 280 + i * 26);
  });
  ctx.fillStyle = UI.amber;
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText(
    `CREDITS  ◈ ${Math.floor(ship.credits)}    ·    TIME  ${formatTime(ship.time)}    ·    FUEL USED  ${Math.round(ship.fuelUsed)}`,
    w / 2 - 306, 452,
  );

  const pulse = 0.65 + 0.35 * Math.sin(performance.now() / 350);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = UI.green;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PRESS R OR ENTER TO SURVEY AGAIN', w / 2, 540);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}
