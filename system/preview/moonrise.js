const root = document.querySelector("#moonrise");
const find = selector => root.querySelector(selector);
const screens = find(".studies");
const timeline = find("#time");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const formats = {
  phone: { height: 716, width: 224, ship: 85, label: "Phone · 64%" },
  tablet: { height: 467, width: 190, ship: 85, label: "Tablet · 54.29%" },
  tv: { height: 197, width: 143, ship: 48, label: "TV · 40.86%" },
};
const clamp = x => Math.max(0, Math.min(1, x));
const out = x => 1 - (1 - clamp(x)) ** 3;
const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
const noise = x => Math.abs(Math.sin(x * 937.47) * 9781.43) % 1;

function spark(c, x, y, radius, color) {
  c.fillStyle = color;
  c.fillRect(x - radius, y - radius / 4, radius * 2, radius / 2);
  c.fillRect(x - radius / 4, y - radius, radius / 2, radius * 2);
}

function charcoal({ c, t, part, x, y, scale }) {
  if (t >= 1.32) return part(0, 0, 376, 112);
  c.globalAlpha = 0.13;
  part(0, 0, 376, 112);
  c.globalAlpha = 1;
  const bounds = [0, 82, 162, 223, 255, 295, 376];
  for (let i = 0; i < bounds.length - 1; i++) {
    const start = bounds[i], width = bounds[i + 1] - start;
    if (i === 3) {
      part(start, 0, width, 60, 0, -(1 - out((t - 0.11) / 0.4)) * 36);
      continue;
    }
    const u = (t - i * 0.055) / 0.43;
    if (u >= 1.1) {
      part(start, 0, width, 112);
      continue;
    }
    const bounce = Math.sin(clamp((u - 0.65) / 0.45) * Math.PI) * 5;
    for (let row = 0; row < 112; row += 14) {
      for (let col = 0; col < width; col += 14) {
        const f = out(u * 1.45 - noise(col * 7 + row) * 0.35);
        c.globalAlpha = f;
        part(start + col, row, Math.min(14, width - col), 14,
          (noise(col + row) * 2 - 1) * 24 * (1 - f),
          -(1 - f) * (32 + noise(col * 9 + row) * 65) - bounce);
      }
    }
    c.globalAlpha = 1;
  }
  const u = clamp((t - 0.05) / 0.78);
  const px = x + (8 + 231 * u) * scale;
  const py = y + 76 * scale - (1 - u) * 24 - Math.abs(Math.sin(Math.PI * 3 * u)) * (1 - u * 0.7) * 64;
  if (u < 1) {
    c.fillStyle = "#fdce45";
    c.fillRect(px - 5, py - 5, 10, 10);
  } else {
    part(223, 60, 32, 52);
    const f = out((t - 0.83) / 0.4);
    for (let i = 0; i < 8; i++) {
      spark(c, px + Math.cos(i * 0.785) * 22 * f, py + Math.sin(i * 0.785) * 22 * f, 3 * (1 - f), "#fdce45");
    }
  }
}

function starfield({ c, t, part, x, y, scale, width, height, ship, art }) {
  for (let top = -350; top < height; top += 350) c.drawImage(art.stars, 0, top + t * 2, 350, 350);
  for (let i = 0; i < 20; i++) {
    const top = noise(i + 7) * height;
    if (Math.abs(top - height / 2) > width * 0.18) {
      spark(c, noise(i + 12) * 350, top, 1.9 + 1.6 * Math.sin(t * 3 + i), i % 3 ? "#fff" : "#fdce45");
    }
  }
  const moon = Math.min(420, height * 0.74);
  c.drawImage(art.moon, -moon * 0.4, height - moon * (0.17 + 0.29 * out(t / 0.9)), moon, moon);
  const dotX = x + 273 * scale, dotY = y + 28 * scale;
  const lift = smooth((t - 0.48) / 0.44) - smooth((t - 1.13) / 0.34);
  const drift = smooth((t - 1.6) / 0.7);
  const approach = 1 - out(t / 0.56);
  const sx = dotX + approach * 170 + drift * (16 + Math.sin(t * 3) * 6);
  const sy = height * 0.255 + Math.sin(t * 4) * 3;
  const beam = clamp((t - 0.36) * 9) * clamp((1.56 - t) * 8);
  if (beam > 0) {
    const gradient = c.createLinearGradient(sx, sy, sx, dotY);
    gradient.addColorStop(0, "#ffdc7b99");
    gradient.addColorStop(1, "#ffdc7b10");
    c.globalAlpha = beam;
    c.fillStyle = gradient;
    c.beginPath();
    c.moveTo(sx - 4, sy);
    c.lineTo(dotX - 15, dotY + 4);
    c.lineTo(dotX + 15, dotY + 4);
    c.lineTo(sx + 4, sy);
    c.fill();
    for (let j = 0; j < 6; j++) {
      spark(c, dotX + Math.sin(j * 4) * 5, sy + (dotY - sy) * ((j / 6 + 2 - t * 0.84) % 1), 1.4, "#fff");
    }
    c.globalAlpha = 1;
  }
  part(0, 0, 255, 112);
  part(255, 46, 40, 66);
  part(295, 0, 81, 112);
  part(255, 0, 40, 46, 0, (sy + ship * 0.23 - dotY) * lift);
  c.translate(sx, sy);
  c.rotate(-approach * 0.38 + Math.sin(t * 3) * 0.045);
  c.drawImage(art.saucer, -ship / 2, -ship * 0.23, ship, ship * 0.46);
}

function blueprint({ c, t, part, x, y, scale, width, height }) {
  function line(x1, y1, x2, y2, color, weight = 1) {
    c.strokeStyle = color;
    c.lineWidth = weight;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  }
  const grid = out(t / 0.55);
  for (let i = -20; i <= 20; i++) {
    const color = i % 4 ? "#ffffff22" : "#ffffff44";
    line(175 + i * 20, height / 2 * (1 - grid), 175 + i * 20, height / 2 * (1 + grid), color, 0.7);
    line(175 * (1 - grid), height / 2 + i * 20, 175 * (1 + grid), height / 2 + i * 20, color, 0.7);
  }
  const trace = smooth(t / 0.95);
  c.save();
  c.globalAlpha = 0.17;
  part(0, 0, 376, 112);
  c.globalAlpha = 1;
  c.beginPath();
  c.rect(x, y, width * trace, 112 * scale);
  c.clip();
  part(0, 0, 376, 112);
  c.restore();
  if (t >= 1.38) return;
  c.globalAlpha = clamp((1.38 - t) * 3);
  const px = x + width * trace, py = y + (56 + 35 * Math.sin(38 * trace)) * scale;
  c.setLineDash([4, 4]);
  for (const v of [y + 16 * scale, y + 96 * scale]) line(0, v, 350, v, "#ffffff99");
  for (const v of [x, x + width]) line(v, 0, v, height, "#ffffff99");
  c.setLineDash([]);
  line(px, 0, px, height, "#ffffffaa");
  line(0, py, 350, py, "#ffffff88");
  c.strokeStyle = "white";
  c.beginPath();
  c.arc(px, py, 7, 0, Math.PI * 2);
  c.stroke();
  spark(c, px, py, 4, "#fff");
}

function start(art) {
  const studies = [
    [charcoal, "#333", art.logo],
    [starfield, "#050505", art.logo],
    [blueprint, "#1978e6", art.white],
  ];
  const contexts = [...screens.querySelectorAll("canvas")].map(canvas => canvas.getContext("2d"));
  let format = formats.phone;
  let time = 3600, state, request, last;
  const pressed = id => find(id).getAttribute("aria-pressed") === "true";

  function render() {
    const { width, height } = format;
    const scale = width / 376, x = (350 - width) / 2, y = (height - 112 * scale) / 2;
    contexts.forEach((c, i) => {
      const [draw, color, logo] = studies[i];
      if (c.canvas.height !== height * 3) {
        c.canvas.width = 1050;
        c.canvas.height = height * 3;
      }
      c.save();
      c.scale(3, 3);
      c.fillStyle = color;
      c.fillRect(0, 0, 350, height);
      const part = (left, top, w, h, dx = 0, dy = 0) =>
        c.drawImage(logo, left, top, w, h, x + left * scale + dx, y + top * scale + dy, w * scale, h * scale);
      draw({ c, t: time / 1000, part, x, y, scale, ...format, art });
      c.restore();
    });
    timeline.value = time;
    const elapsed = `${(time / 1000).toFixed(2)} s`;
    timeline.setAttribute("aria-valuetext", elapsed);
    find("#elapsed").textContent = `${elapsed} / 3.60 s`;
  }

  function tick(now) {
    time += Math.max(0, now - last) * (pressed("#slow") ? 0.25 : 1);
    last = now;
    if (time >= 3600) {
      if (!pressed("#loop")) return setState("finished", 3600);
      time %= 3600;
    }
    render();
    request = requestAnimationFrame(tick);
  }

  function setState(next, position) {
    cancelAnimationFrame(request);
    state = next;
    time = position;
    const playing = state === "playing";
    screens.style.visibility = state === "interrupted" ? "hidden" : "visible";
    find("#handoff").hidden = state !== "interrupted";
    find("#play").textContent = playing ? "Pause" : "Play";
    find("#still").setAttribute("aria-pressed", state === "static");
    find("#motion-status").textContent = {
      playing: "Playing all three studies.",
      paused: "Paused. Use the arrow keys on the timeline to step through frames.",
      interrupted: "Interrupted. Replay starts a new restoration.",
      finished: "Final frames. Replay to compare the entrances.",
      static: "Reduced motion. Static frames stay still until you choose playback.",
    }[state];
    render();
    if (playing) {
      last = performance.now();
      request = requestAnimationFrame(tick);
    }
  }

  const buttons = root.querySelectorAll("button[data-format]");
  function select(button) {
    for (const option of buttons) option.setAttribute("aria-pressed", option === button);
    screens.dataset.format = button.dataset.format;
    format = formats[button.dataset.format];
    find("#geometry").textContent = `${format.label} · ${format.width} wide · 350 × ${format.height}`;
    render();
  }
  for (const button of buttons) button.onclick = () => select(button);
  for (const id of ["#loop", "#slow"]) find(id).onclick = () => find(id).setAttribute("aria-pressed", !pressed(id));
  find("#play").onclick = () => {
    if (state === "playing") setState("paused", time);
    else setState("playing", state === "paused" && time < 3600 ? time : 0);
  };
  find("#replay").onclick = () => setState("playing", 0);
  find("#interrupt").onclick = () => setState("interrupted", time);
  find("#still").onclick = () => state === "static" ? setState("finished", 3600) : setState("static", 3200);
  timeline.oninput = () => setState("paused", timeline.valueAsNumber);
  reduced.onchange = () => reduced.matches ? setState("static", 3200) : setState("finished", 3600);
  select(buttons[0]);
  reduced.onchange();
  find("fieldset").disabled = false;
}

async function load(name) {
  const image = new Image();
  image.src = `../assets/${name}`;
  await image.decode();
  return image;
}

Promise.all(["logo-retro-dark.svg", "nightly-fullmoon.png", "nightly-saucer.png", "nightly-starfield.png"].map(load))
  .then(([logo, moon, saucer, stars]) => {
    const white = document.createElement("canvas");
    white.width = logo.width;
    white.height = logo.height;
    const context = white.getContext("2d");
    context.drawImage(logo, 0, 0);
    context.globalCompositeOperation = "source-in";
    context.fillStyle = "white";
    context.fillRect(0, 0, white.width, white.height);
    start({ logo, moon, saucer, stars, white });
  })
  .catch(error => {
    find("#motion-status").textContent = "Could not load the studies. Reload to try again.";
    console.error(error);
  });
