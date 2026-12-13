(() => {
  const root = document.documentElement;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const command = "./boot-garden-state";
  const commandStart = 210;
  const letterTime = 13;
  const logStart = commandStart + command.length * letterTime + 34;
  const logSpeed = 5.4;
  const finishAt = 1500;
  const handoffTime = 100;

  // Startup messages arrive in short bursts after the command, like a kernel log.
  const burst = (phase, start, messages) => messages.map((message, index) => {
    const [type, text] = typeof message === "string" ? ["info", message] : message;
    const time = start + Math.floor(index / 4) * 105 + (index % 4) * 12;
    return [time, index === 0 ? phase : "", type, text];
  });
  const logs = [
    ...burst("Kernel", 0, [
      "Booting NJ Hackers kernel",
      "Firmware: Garden State board rev. 21",
      "console [tty0] enabled",
      "printk: ring buffer online",
      "Clocksource: switched to monotonic",
      "Calibrating delay loop",
      "Memory check complete",
      "Initializing cgroup subsystems",
      "SMP: bringing secondary cores online",
      "sched: initialized per-CPU run queues",
      "VFS: root filesystem mounted read-only",
      "devtmpfs: initialized",
      "devtmpfs: mounted on /dev",
      "NET: registered protocol family 2",
      "NET: IPv6 stack initialized",
      "random: crng init done",
      "futex: hash table initialized",
      "zram0: compressed swap online",
      "CPU: thermal monitoring enabled",
      "workqueue: initialized background workers",
      "audit: initializing event journal",
      "Run /sbin/init as init process",
      "systemd[1]: Reached target Local File Systems",
      "Mounted /proc",
      "Mounted /sys",
      "Mounted /home/builders",
      "Mounted /var/log/bad-ideas",
      "EXT4-fs: remounted workbench read-write",
      ["ok", "Started Journal Service"],
      ["ok", "Set up virtual console"],
      "udev: coldplug scan complete",
      ["ok", "Initialized the dot grid"],
      ["ok", "Reached target System Initialization"],
    ]),
    ...burst("Hardware", 940, [
      "ACPI: registered power button",
      "PCI: probing bus 00",
      "usb 1-1: new high-speed device",
      "hid-generic: wired keyboard attached",
      "nvme0n1: scratch disk online",
      "blk-mq: enabled queued I/O",
      "IOMMU: initialized device mappings",
      "drm: registered framebuffer device",
      "fbcon: taking over from firmware",
      "EDID: read preferred display mode",
      ["ok", "Console switched to native resolution"],
      "snd: muted until demos start",
      "hpet: registered event timer",
      "rtc0: hardware clock is four minutes fast",
      ["warn", "NJ Transit time detected. Checking system clock."],
      "clock: synchronized with monotonic timer",
      "eth0: link detected",
      "loopback: enabled local transport",
      "resolver: loaded hosts file",
      ["ok", "Local networking available"],
      "usb 1-2: serial adapter attached",
      "ttyUSB0: opened at 115200 baud",
      "i2c: scanning the workbench bus",
      "sensor hub: temperature probe responding",
      "power: battery readings available",
      "gpio: reserved pins assigned",
      ["warn", "Mystery jumper wire left disconnected"],
      "storage: checking project scratch space",
      "fsck: workspace clean",
      "systemd[1]: Reached target Paths",
      ["ok", "Device setup complete"],
    ]),
    ...burst("Services", 1840, [
      "systemd[1]: Reached target Basic System",
      "Starting hackathon scheduler",
      ["ok", "Started Hackathon Scheduler"],
      "Starting community archive",
      "archive: checking gallery manifest",
      "archive: scanned photo dimensions",
      ["ok", "Restored community photo archive"],
      "media: registered thumbnail decoder",
      "fonts: loading Archivo",
      "fonts: loading IBM Plex Mono",
      "fonts: loading Pirata One",
      "fonts: loading UnifrakturMaguntia",
      ["ok", "Loaded local typefaces"],
      "theme: checking device color scheme",
      "theme: checking saved preference",
      ["ok", "Ready for both light and dark mode"],
      "systemd[1]: Listening on Builder IPC Socket",
      "dbus: activated session bus",
      "tmpfiles: prepared /tmp/workshop",
      "journal: flushed boot messages to disk",
      "scheduler: resumed the demo countdown",
      "input: keyboard registered",
      "input: pointer registered",
      "input: touch fallback enabled",
      "display: checking spare HDMI cables",
      ["warn", "HDMI adapter still missing. Continuing boot."],
      "display: using the current framebuffer",
      "network: loopback interface up",
      ["ok", "Started Network Service"],
      "routes: registered /competitions/",
      "routes: registered /photos/",
      "routes: registered /get-involved/",
      "routes: registered /faq/",
      ["ok", "Navigation ready"],
    ]),
    ...burst("Build", 2750, [
      "make: entering /home/builders/garden-state",
      "manifest: loaded homepage assets",
      "cache: checking saved image thumbnails",
      "cache: removed one stale favicon",
      "map: read Census boundary dataset",
      ["ok", "Loaded all 21 New Jersey counties"],
      "geometry: applied shared map projection",
      "geometry: joined county borders",
      ["ok", "Matched county boundaries to the outline"],
      "renderer: compiled SVG paths",
      "outline: closed the perimeter",
      "overlay: indexed county hit areas",
      "tooltip: loaded county names",
      "compositor: prepared lift shadows",
      "ticker: queued the title reveal",
      "scroll: precomputed section fades",
      "animation: checked reduced-motion preference",
      "gallery: decoded contact sheet",
      "renderer: queued lightning animation",
      "circuit: continuity check passed",
      "power: charging the trail",
      "colour: phase order blue → red → green",
      ["ok", "State outline has power"],
      "fonts: measured hero line breaks",
      "assets: every file is where we left it",
      ["warn", "README last opened during the demo"],
      "make: linking the homepage",
      "make: writing build output",
      ["ok", "Garden State build complete"],
      "make: leaving /home/builders/garden-state",
    ]),
    ...burst("Session", 3630, [
      "systemd[1]: Created slice User Session",
      "logind: registered builder seat",
      "workshop: opening the doors",
      "workshop: checking for a team",
      ["ok", "Solo builders welcome"],
      "check-in: loaded name tag printer",
      "check-in: tape jam cleared",
      "tables: moved the power strip closer",
      "whiteboard: room found for one more idea",
      "workshop: found two working chargers",
      "workshop: put the good one back",
      "demo queue: reserved three minutes per team",
      "soundcheck: microphone on",
      "soundcheck: microphone off again",
      "coffee: second pot already gone",
      "shell: loaded builder profile",
      ["ok", "Connected to the Garden State"],
      "display: synchronized refresh",
      "viewport: safe area applied",
      "renderer: prepared homepage",
      "session: ready to hand off tty0",
      ["ok", "All services ready"],
    ]),
    [4310, "", "command", "nj@hackers:~$ startx"],
    [4500, "", "info", "xinit: starting the graphical session"],
    [4630, "", "info", "display: switching to homepage"],
    [4790, "Ready", "ok", "Starting the homepage"],
    [4960, "", "welcome", "Welcome to NJ Hackers."],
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
        }, handoffTime);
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
        type === "info" ? `[${((logStart + time / logSpeed) / 1000).toFixed(3)}]` : "";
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
      const logTime = (elapsed - logStart) * logSpeed;
      if (nextLog < logs.length && logTime >= logs[nextLog][0]) {
        cursor.hidden = true;
        while (nextLog < logs.length && logTime >= logs[nextLog][0]) writeLog(logs[nextLog++]);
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
