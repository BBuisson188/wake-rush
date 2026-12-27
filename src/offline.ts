declare const BUILD: string;
export function offline(el: HTMLElement, menu: () => boolean) {
  const status = (label: string, ok = false) => {
    el.textContent = label;
    el.classList.toggle("ready", ok);
  };
  if (!("serviceWorker" in navigator) || !import.meta.env.PROD) {
    status("Online only");
    return () => {};
  }
  const sw = navigator.serviceWorker;
  let reg: ServiceWorkerRegistration | undefined,
    changed = false,
    applying = false;
  function apply() {
    if (!menu()) return;
    if (changed) {
      location.reload();
      return;
    }
    if (reg?.waiting && sw.controller) {
      applying = true;
      status("Updating…");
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
        worker.onstatechange = () => {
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
