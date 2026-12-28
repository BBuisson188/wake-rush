declare const BUILD: string;
export function offline(
  el: HTMLElement,
  update: HTMLButtonElement,
  menu: () => boolean,
) {
  const status = (label: string, ok = false) => {
    el.textContent = label;
    el.classList.toggle("ready", ok);
  };
  if (!("serviceWorker" in navigator) || !import.meta.env.PROD) {
    update.hidden = true;
    status("Online only");
    return () => {};
  }
  const sw = navigator.serviceWorker;
  let reg: ServiceWorkerRegistration | undefined,
    changed = false,
    applying = false;
  let reset = 0;
  function feedback(label: string, busy = false) {
    clearTimeout(reset);
    update.textContent = label;
    update.disabled = busy;
    if (!busy)
      reset = window.setTimeout(
        () => (update.textContent = "Check for updates"),
        6000,
      );
  }
  try {
    const prior = sessionStorage.getItem("wr.updating");
    if (prior && prior !== BUILD) feedback("Updated · " + BUILD);
    sessionStorage.removeItem("wr.updating");
  } catch {}
  function apply() {
    if (!menu()) return;
    if (changed) {
      try {
        sessionStorage.setItem("wr.updating", BUILD);
      } catch {}
      location.reload();
      return;
    }
    if (reg?.waiting && sw.controller) {
      applying = true;
      feedback("Updating…", true);
      reg.waiting.postMessage("activate");
    }
  }
  function check() {
    apply();
    reg?.active?.postMessage("verify");
    if (reg && !reg.installing && navigator.onLine)
      void reg.update().catch(() => {});
  }
  sw.onmessage = (e) => {
    const m = e.data;
    if (m.download) {
      if (e.source === reg?.installing)
        feedback("Downloading " + m.download + "%", true);
      return;
    }
    if (m.id !== BUILD) {
      changed = true;
      apply();
      return;
    }
    if (m.progress) status("Checking " + m.progress + "%");
    else if (m.ready) status("Offline Ready", true);
    else status("Retry download");
  };
  sw.oncontrollerchange = () => {
    if (applying) {
      changed = true;
      apply();
    } else sw.controller?.postMessage("verify");
  };
  update.onclick = async () => {
    if (!navigator.onLine) {
      feedback("Connect to update");
      return;
    }
    if (!reg) {
      location.reload();
      return;
    }
    feedback("Checking…", true);
    if (reg.waiting) {
      apply();
      return;
    }
    try {
      if (!reg.installing) await reg.update();
      if (reg.waiting) apply();
      else if (!reg.installing && !applying && !changed) feedback("Up to date");
    } catch {
      feedback("Retry update");
    }
  };
  el.onclick = () => {
    status("Checking…");
    if (reg) check();
    else location.reload();
  };
  sw.register("./sw.js", { updateViaCache: "none" })
    .then(async (r) => {
      reg = r;
      function watch() {
        const worker = r.installing;
        if (!worker) return;
        if (r.active) {
          feedback("Downloading…", true);
          worker.postMessage("watch");
        }
        worker.onstatechange = () => {
          if (worker.state === "redundant" && r.active)
            feedback("Retry update");
          if (worker.state === "activated" && !applying) feedback("Up to date");
          if (worker.state === "installed") setTimeout(apply, 0);
          if (worker.state === "redundant" && !r.active)
            status("Retry download");
        };
      }
      r.onupdatefound = watch;
      watch();
      apply();
      await sw.ready;
      r.active?.postMessage("verify");
    })
    .catch(() => status("Retry download"));
  window.addEventListener("online", check);
  setInterval(() => {
    if (menu() && !document.hidden) check();
  }, 300000);
  return check;
}
