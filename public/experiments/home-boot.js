(() => {
  const root = document.documentElement;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const command = "./boot-garden-state";
  const commandStart = 720;
  const letterTime = 35;
  const logStart = commandStart + command.length * letterTime + 145;
  const finishAt = 5600;

  const logs = [
    [0, "Kernel", "info", "Booting NJ Hackers kernel"],
    [105, "", "info", "Memory check complete"],
    [175, "", "info", "Detected 21 New Jersey counties"],
    [275, "", "ok", "Loaded Garden State boundary data"],
    [340, "", "info", "Mounted /home/builders"],
    [412, "", "info", "Mounted /var/log/bad-ideas"],
    [560, "", "ok", "Initialized the dot grid"],
    [670, "Services", "info", "Starting hackathon scheduler"],
    [750, "", "info", "Checking spare HDMI cables"],
    [870, "", "warn", "HDMI adapter still missing. Continuing boot."],
    [980, "", "ok", "Restored community photo archive"],
    [1070, "", "info", "Loading palette and typefaces"],
    [1175, "", "ok", "Ready for both light and dark mode"],
    [1290, "", "info", "Warming up the lightning circuit"],
    [1410, "", "ok", "State outline has power"],
    [1530, "", "info", "Starting a clean terminal session"],
    [1660, "Session", "ok", "Connected to the Garden State"],
    [1810, "", "info", "Checking for a team"],
    [1955, "", "ok", "Solo builders welcome"],
    [2085, "", "info", "Opening the workshop"],
    [2260, "", "ok", "All services ready"],
    [2530, "", "command", "nj@hackers:~$ startx"],
    [2910, "Ready", "ok", "Starting the homepage"],
    [3100, "", "welcome", "Welcome to NJ Hackers."],
  ];

  function start() {
    if (root.dataset.homeBoot !== "active") return;
    if (motion.matches) {
      delete root.dataset.homeBoot;
      return;
    }

    const intro = document.createElement("div");
    intro.className = "home-boot";
    intro.innerHTML = `
      <section class="home-boot__terminal" role="dialog" aria-modal="true" aria-labelledby="home-boot-title">
        <header class="home-boot__bar">
          <h1 id="home-boot-title">NJ Hackers <span>/ boot console</span></h1>
          <button type="button" class="home-boot__skip">Skip intro <kbd>Esc</kbd></button>
        </header>
        <div class="home-boot__screen" aria-hidden="true">
          <div class="home-boot__command"><span data-prompt hidden>nj@hackers:~$ </span><span data-command></span><span class="home-boot__cursor"></span></div>
          <div data-logs></div>
        </div>
        <div class="home-boot__status">
          <span data-phase>Starting</span>
          <progress aria-label="Startup progress" max="100" value="0"></progress>
          <span data-percent aria-hidden="true">0%</span>
        </div>
      </section>`;
    document.body.append(intro);

    const skip = intro.querySelector("button");
    const screen = intro.querySelector(".home-boot__screen");
    const prompt = intro.querySelector("[data-prompt]");
    const input = intro.querySelector("[data-command]");
    const cursor = intro.querySelector(".home-boot__cursor");
    const output = intro.querySelector("[data-logs]");
    const phase = intro.querySelector("[data-phase]");
    const bar = intro.querySelector("progress");
    const percent = intro.querySelector("[data-percent]");
    let frame = 0;
    let lastTyped = -1;
    let nextLog = 0;
    let lastPercent = 0;

    const onKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        finish(true);
      } else if (event.key === "Tab") {
        event.preventDefault();
        skip.focus();
      }
    };
    const onMotion = () => { if (motion.matches) finish(true); };

    function finish(skipped) {
      cancelAnimationFrame(frame);
      clearTimeout(deadline);
      document.removeEventListener("keydown", onKey);
      motion.removeEventListener("change", onMotion);
      const active = root.dataset.homeBoot === "active";
      if (active && !skipped) {
        root.dataset.homeBoot = "leaving";
        intro.inert = true;
        setTimeout(() => {
          delete root.dataset.homeBoot;
          intro.remove();
        }, 240);
      } else {
        delete root.dataset.homeBoot;
        intro.remove();
        if (active && skipped) {
          const main = document.getElementById("main");
          if (main) {
            main.tabIndex = -1;
            main.focus({ preventScroll: true });
            main.addEventListener("blur", () => main.removeAttribute("tabindex"), { once: true });
          }
        }
      }
      if (active) {
        try { sessionStorage.setItem("nj-home-boot-seen", "1"); } catch {}
      }
    }

    function writeLog([time, label, type, message]) {
      if (label) phase.textContent = label;
      const line = document.createElement("div");
      line.className = "home-boot__line";
      line.dataset.kind = type;
      const stamp = document.createElement("span");
      stamp.className = "home-boot__stamp";
      stamp.textContent = type === "ok" ? "[ OK ]" : type === "warn" ? "[WARN]" :
        type === "info" ? `[${((logStart + time) / 1000).toFixed(3)}]` : "";
      const text = document.createElement("span");
      text.textContent = message;
      line.append(stamp, text);
      output.append(line);
    }

    const begin = performance.now();
    function tick(now) {
      if (root.dataset.homeBoot !== "active") {
        finish(true);
        return;
      }
      const elapsed = now - begin;

      if (elapsed >= commandStart) {
        prompt.hidden = false;
        const typed = Math.min(command.length, Math.floor((elapsed - commandStart) / letterTime));
        if (typed !== lastTyped) {
          input.textContent = command.slice(0, typed);
          lastTyped = typed;
        }
      }
      if (nextLog < logs.length && elapsed >= logStart + logs[nextLog][0]) {
        cursor.hidden = true;
        while (nextLog < logs.length && elapsed >= logStart + logs[nextLog][0]) writeLog(logs[nextLog++]);
        screen.scrollTop = screen.scrollHeight;
      }
      const progress = Math.min(100, Math.floor((elapsed / finishAt) * 100));
      if (progress !== lastPercent) {
        bar.value = progress;
        percent.textContent = `${progress}%`;
        lastPercent = progress;
      }
      if (elapsed >= finishAt) finish(false);
      else frame = requestAnimationFrame(tick);
    }

    const deadline = setTimeout(() => finish(false), finishAt + 45);
    skip.addEventListener("click", () => finish(true));
    document.addEventListener("keydown", onKey);
    motion.addEventListener("change", onMotion);
    skip.focus({ preventScroll: true });
    frame = requestAnimationFrame(tick);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
