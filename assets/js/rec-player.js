/* Mounts the SyncPlayer from the earlier round on each public recording. A player is built only when its panel is first opened. */
(function () {
  // the few helpers SyncPlayer needs
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  window.RZ = window.RZ || {
    esc, ui: (key, fallback) => fallback,
    fmt: (t) => { t = Math.max(0, Number(t) || 0); return Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0"); },
    el: (tag, attrs, ...kids) => {
      const n = document.createElement(tag);
      for (const [k, v] of Object.entries(attrs || {})) {
        if (v === null || v === undefined || v === false) continue;
        if (k === "class") n.className = v; else if (k === "html") n.innerHTML = v;
        else if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v);
      }
      for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) n.append(c.nodeType ? c : document.createTextNode(c));
      return n;
    },
  };
  const mounted = {};
  function mount(d) {
    const id = d.dataset.rec;
    if (mounted[id]) return mounted[id];
    // the transcript is inside the page, so it shows even with no network; if anything fails the plain transcript stays
    mounted[id] = Promise.resolve().then(() => {
      if (!/^https?:$/.test(location.protocol)) return null;   // YouTube will not play inside a page opened as a file
      const stt = JSON.parse(document.getElementById("recdata-" + id).textContent);
      return new window.SyncPlayer(document.getElementById("sync-" + id), stt, { key: id, baseline: d.dataset.other });
    }).catch(() => null);
    return mounted[id];
  }
  function start() {
    document.querySelectorAll("details.rec").forEach((d) => {
      if (d.open) mount(d);
      d.addEventListener("toggle", () => { if (d.open) mount(d); });
    });
    // timestamps in the coaching report play the recording from that moment
    document.addEventListener("click", (e) => {
      const b = e.target.closest(".tjump");
      if (!b) return;
      e.preventDefault();
      const d = document.getElementById("rec-" + b.dataset.rec);
      if (!d) return;
      d.open = true;
      mount(d).then((p) => { if (!p) { d.scrollIntoView(); return; } const t = Number(b.dataset.t) || 0; const go = () => (p.ready ? p.seekPlay(t) : setTimeout(go, 300)); go(); });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
