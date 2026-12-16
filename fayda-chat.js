/* Direct Message between customer and admin via Supabase fayda_messages. */
(function () {
  const get = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
  const token = () => (get("user") || {}).token;
  const userName = () => {
    const u = get("user") || {};
    return u.name || (u.email ? u.email.split("@")[0] : "there");
  };

  const T = {
    en: {
      title: "Direct Message",
      sub: "Admin Support · Leave a message anytime",
      banner: "Ask a question, share a suggestion, or send a recommendation.",
      welcome: name => `Welcome ${name}! 👋 Do you have any question, suggestion, or recommendation for our team? Send your message below—our admin will see it and reply right here.`,
      chips: [
        { label: "? Ask a Question", text: "Question: " },
        { label: "💡 Share a Suggestion", text: "Suggestion: " },
        { label: "⭐ Recommendation", text: "Recommendation: " }
      ],
      ph: "Write your message…",
      send: "Send",
      fail: "Not sent. Tap to retry",
      you: "You",
      admin: "Admin",
      newMsg: "New message from admin"
    },
    am: {
      title: "ቀጥታ መልእክት",
      sub: "የአስተዳዳሪ ድጋፍ · በማንኛውም ጊዜ መልእክት ይላኩ",
      banner: "ጥያቄ ይጠይቁ፣ ሃሳብ ያጋሩ ወይም ምክር ይላኩ።",
      welcome: name => `እንኳን ደህና መጡ ${name}! 👋 ጥያቄ፣ ሃሳብ ወይም ምክር ካለዎት እዚህ ይጻፉ፤ አስተዳዳሪው አይቶ እዚህ ይመልሳል።`,
      chips: [
        { label: "? ጥያቄ መጠየቅ", text: "ጥያቄ: " },
        { label: "💡 ሃሳብ ማጋራት", text: "ሃሳብ: " },
        { label: "⭐ ምክር", text: "ምክር: " }
      ],
      ph: "መልእክትዎን እዚህ ይጻፉ…",
      send: "ላክ",
      fail: "አልተላከም። እንደገና ለመሞከር ይንኩ",
      you: "እርስዎ",
      admin: "አስተዳዳሪ",
      newMsg: "ከአስተዳዳሪ አዲስ መልእክት"
    }
  };
  const L = () => T[get("lang") === "am" ? "am" : "en"];

  let isOpen = false, lastId = 0, unread = 0, busy = false, timer = null, built = false;
  const msgs = new Map();
  let pending = [];

  const css = document.createElement("style");
  css.textContent = `
  #fc-btn{position:fixed;right:16px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:40;width:54px;height:54px;border-radius:50%;border:0;cursor:pointer;
    background:var(--brand,#1c5468);color:#fff;box-shadow:0 8px 24px rgba(15,23,42,.28);display:flex;align-items:center;justify-content:center}
  @media(min-width:861px){#fc-btn{bottom:24px;right:24px}}
  #fc-btn svg{width:26px;height:26px}
  #fc-badge{position:absolute;top:-6px;right:-6px;height:20px;padding:0 7px;border-radius:999px;background:#dc2626;color:#fff;font:700 11px/20px system-ui;text-align:center;white-space:nowrap;letter-spacing:.02em}
  .dm-new-pill{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:999px;background:#dc2626;color:#fff;font:700 10.5px/16px system-ui;vertical-align:middle}
  #fc-toast{display:none!important}
  body.is-login #fc-btn,body.is-login #fc-panel{display:none!important}
  #fc-panel{position:fixed;right:14px;left:14px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:2147483640;
    max-width:420px;margin-left:auto;height:min(560px,calc(100vh - 108px));
    background:var(--surface,#fff);color:var(--fg,#0f172a);border:1px solid var(--border,rgba(15,23,42,.12));
    border-radius:20px;box-shadow:0 24px 64px rgba(15,23,42,.28);
    display:none;flex-direction:column;overflow:hidden;font:14px/1.45 system-ui,-apple-system,sans-serif}
  #fc-panel.open{display:flex}
  @media(min-width:861px){#fc-panel{left:auto;right:24px;bottom:24px;width:410px}}
  #fc-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;
    background:var(--surface,#fff);color:var(--fg,#0f172a);border-bottom:1px solid var(--border,rgba(15,23,42,.08))}
  #fc-head b{display:block;font-size:16px;font-weight:700;letter-spacing:-.01em}
  #fc-head small{display:block;color:var(--muted,#64748b);font-size:12px;margin-top:2px}
  #fc-x{width:34px;height:34px;border-radius:50%;border:0;background:var(--subtle,#f1f5f9);color:var(--fg,#0f172a);
    font-size:20px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center}
  #fc-subbar{margin:10px 14px 4px;padding:8px 12px;border-radius:10px;background:#eff6ff;color:#1e3a8a;
    font-size:12.5px;font-weight:500;text-align:center}
  #fc-log{flex:1;overflow-y:auto;padding:10px 14px 12px;display:flex;flex-direction:column;gap:9px;background:var(--bg,#f8fafc)}
  .fc-m{max-width:84%;padding:10px 13px;border-radius:14px;white-space:pre-wrap;word-break:break-word;font-size:13.5px;line-height:1.45}
  .fc-m small{display:block;margin-top:5px;font-size:11px;opacity:.72}
  .fc-m.me{align-self:flex-end;background:#1e3a8a;color:#fff;border-bottom-right-radius:4px}
  .fc-m.ad{align-self:flex-start;background:#eef2ff;color:#0f172a;border:1px solid rgba(30,58,138,.12);border-bottom-left-radius:4px}
  .fc-m.bad{background:#b91c1c;color:#fff;cursor:pointer}
  #fc-chips{display:flex;gap:6px;flex-wrap:wrap;padding:8px 12px 4px;background:var(--surface,#fff);border-top:1px solid var(--border,rgba(15,23,42,.08))}
  .fc-chip{border:1px solid var(--border,rgba(15,23,42,.14));background:var(--surface,#fff);color:var(--fg,#0f172a);
    border-radius:999px;padding:5px 11px;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap}
  .fc-chip:hover{border-color:#1e3a8a;background:#eff6ff}
  #fc-form{display:flex;align-items:center;gap:8px;padding:8px 12px 12px;background:var(--surface,#fff)}
  #fc-in{flex:1;resize:none;min-height:40px;max-height:96px;border:1px solid var(--border,rgba(15,23,42,.18));
    border-radius:20px;padding:9px 14px;font:inherit;font-size:13.5px;background:var(--surface,#fff);color:var(--fg,#0f172a);outline:0}
  #fc-in:focus{border-color:#1e3a8a}
  #fc-send{border:0;border-radius:20px;padding:0 18px;height:40px;font-weight:700;font-size:13.5px;
    background:#1e3a8a;color:#fff;cursor:pointer;flex-shrink:0}
  #fc-send:disabled{opacity:.55}
  #fc-toast{position:fixed;right:16px;bottom:calc(150px + env(safe-area-inset-bottom));z-index:9995;background:#0f172a;color:#fff;
    padding:10px 14px;border-radius:12px;font:600 13px system-ui;box-shadow:0 8px 24px rgba(0,0,0,.3);cursor:pointer;display:none;max-width:260px}
  `;
  document.head.appendChild(css);

  const $ = id => document.getElementById(id);

  function build() {
    if (built && $("fc-panel")) return;
    built = true;
    if (!$("fc-btn")) {
      const btn = document.createElement("button");
      btn.id = "fc-btn"; btn.type = "button"; btn.setAttribute("aria-label", "Direct Message");
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><span id="fc-badge" style="display:none">0</span>';
      btn.onclick = () => (isOpen ? close() : open());
      document.body.appendChild(btn);
    }
    if (!$("fc-panel")) {
      const panel = document.createElement("div");
      panel.id = "fc-panel";
      panel.innerHTML = `
        <div id="fc-head">
          <div><b id="fc-t"></b><small id="fc-s"></small></div>
          <button type="button" id="fc-x" aria-label="Close">×</button>
        </div>
        <div id="fc-subbar"></div>
        <div id="fc-log"></div>
        <div id="fc-chips"></div>
        <form id="fc-form">
          <textarea id="fc-in" rows="1" maxlength="1000"></textarea>
          <button id="fc-send" type="submit"></button>
        </form>`;
      panel.querySelector("#fc-x").onclick = close;
      panel.querySelector("#fc-form").onsubmit = e => { e.preventDefault(); send(); };
      panel.querySelector("#fc-in").onkeydown = e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } };
      document.body.appendChild(panel);
    }
    if (!$("fc-toast")) {
      const toast = document.createElement("div");
      toast.id = "fc-toast";
      toast.onclick = () => { toast.style.display = "none"; open(); };
      document.body.appendChild(toast);
    }
    label();
  }

  function label() {
    const l = L();
    if ($("fc-t")) $("fc-t").textContent = l.title;
    if ($("fc-s")) $("fc-s").textContent = l.sub;
    if ($("fc-subbar")) $("fc-subbar").textContent = l.banner;
    if ($("fc-in")) $("fc-in").placeholder = l.ph;
    if ($("fc-send")) $("fc-send").textContent = l.send;
    const chipsEl = $("fc-chips");
    if (chipsEl) {
      chipsEl.innerHTML = "";
      l.chips.forEach(c => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "fc-chip";
        b.textContent = c.label;
        b.onclick = () => {
          const inp = $("fc-in");
          if (!inp) return;
          if (!inp.value.trim()) inp.value = c.text;
          inp.focus();
        };
        chipsEl.appendChild(b);
      });
    }
  }

  function badge() {
    const showNew = unread > 0 && !isOpen;
    const b = $("fc-badge");
    if (b) {
      b.style.display = showNew ? "inline-block" : "none";
      b.textContent = showNew ? "New" : "";
    }
    document.querySelectorAll('[data-act="dm-admin"]').forEach(btn => {
      let pill = btn.querySelector(".dm-new-pill");
      if (showNew) {
        if (!pill) {
          pill = document.createElement("span");
          pill.className = "dm-new-pill";
          btn.appendChild(pill);
        }
        pill.textContent = "New";
      } else if (pill) {
        pill.remove();
      }
    });
  }

  function render() {
    const log = $("fc-log"); if (!log) return;
    const l = L();
    const near = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
    const all = [...msgs.values()].sort((a, b) => a.id - b.id).concat(pending);
    log.textContent = "";

    const welcomeCard = document.createElement("div");
    welcomeCard.className = "fc-m ad";
    welcomeCard.textContent = l.welcome(userName());
    const wMeta = document.createElement("small");
    wMeta.textContent = l.admin + " · " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    welcomeCard.appendChild(wMeta);
    log.appendChild(welcomeCard);

    all.forEach(m => {
      const d = document.createElement("div");
      d.className = "fc-m " + (m.from === "user" ? "me" : "ad") + (m.failed ? " bad" : "");
      d.textContent = m.text;
      const s = document.createElement("small");
      s.textContent = m.failed ? l.fail : (m.from === "user" ? l.you : l.admin) + " · " + new Date(m.t).toLocaleString([], { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "short" });
      d.appendChild(s);
      if (m.failed) d.onclick = () => retry(m);
      log.appendChild(d);
    });
    if (near || isOpen) log.scrollTop = log.scrollHeight;
  }

  function api(action, data) {
    const B = window.FaydaBridge;
    if (!B || typeof B.rpc !== "function") return Promise.reject(new Error("Bridge not ready"));
    if (action === "msgList") return B.rpc("fayda_msg_list", { p_token: token(), p_since: data.since || 0, p_open: !!data.open });
    return B.rpc("fayda_msg_send", { p_token: token(), p_text: data.text });
  }

  async function poll() {
    if (!token() || busy || !window.FaydaBridge) return;
    busy = true;
    try {
      const r = await api("msgList", { since: lastId, open: isOpen });
      const fresh = [];
      (r.messages || []).forEach(m => {
        if (!msgs.has(m.id)) { msgs.set(m.id, m); if (m.from === "admin") fresh.push(m); }
        else msgs.set(m.id, m);
        lastId = Math.max(lastId, m.id);
      });
      unread = isOpen ? 0 : Number(r.unread) || 0;
      if (fresh.length && !isOpen) {
        const t = $("fc-toast");
        if (t) t.style.display = "none";
      }
      badge();
      if (isOpen || fresh.length || (r.messages || []).length) render();
    } catch (_) {}
    busy = false;
  }

  async function send(textOverride) {
    const inp = $("fc-in");
    if (!inp) return;
    const text = (textOverride != null ? textOverride : inp.value).trim();
    if (!text) return;
    if (textOverride == null) { inp.value = ""; inp.style.height = ""; }
    const temp = { id: Number.MAX_SAFE_INTEGER, from: "user", text, t: Date.now(), tmp: true };
    pending.push(temp); render();
    try {
      const r = await api("msgSend", { text });
      pending = pending.filter(p => p !== temp);
      if (r && r.message) {
        msgs.set(r.message.id, r.message);
        lastId = Math.max(lastId, r.message.id);
      }
      await poll();
    } catch (e) {
      temp.failed = true; temp.err = e.message;
      if (e.message && !/fetch|server/i.test(e.message)) temp.text = text;
    }
    render();
  }
  function retry(m) { pending = pending.filter(p => p !== m); render(); send(m.text); }

  function open() {
    document.body.classList.remove("is-login");
    build();
    isOpen = true; unread = 0;
    const pnl = $("fc-panel");
    if (pnl) {
      pnl.classList.add("open");
      pnl.style.display = "flex";
    }
    const tst = $("fc-toast");
    if (tst) tst.style.display = "none";
    label(); badge(); render(); poll();
    clearTimeout(timer);
    timer = setTimeout(loop, 2500);
    setTimeout(() => { const inp = $("fc-in"); if (inp) inp.focus(); }, 50);
  }
  function close() {
    isOpen = false;
    const pnl = $("fc-panel");
    if (pnl) { pnl.classList.remove("open"); pnl.style.display = ""; }
    badge();
    clearTimeout(timer);
    timer = setTimeout(loop, 5000);
  }

  function tick() {
    const logged = !!token();
    if (logged) build();
    const b = $("fc-btn"); if (b) b.style.display = logged ? "" : "none";
    if (!logged) { if (isOpen) close(); msgs.clear(); pending = []; lastId = 0; unread = 0; return; }
    if (!document.hidden) poll();
  }
  function loop() {
    clearTimeout(timer);
    tick();
    timer = setTimeout(loop, isOpen ? 2500 : 5000);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) loop(); });
  window.addEventListener("storage", e => { if (e.key === "user") loop(); });
  window.addEventListener("hashchange", () => setTimeout(loop, 200));
  const start = () => loop();
  document.addEventListener("click", e => {
    const dmBtn = e.target && e.target.closest ? e.target.closest('[data-act="dm-admin"]') : null;
    if (!dmBtn) return;
    e.preventDefault();
    const avm = document.getElementById("avm");
    if (avm) avm.classList.add("hide");
    const side = document.getElementById("side");
    if (side) side.classList.remove("open");
    const ov = document.getElementById("ov");
    if (ov) ov.classList.add("hide");
    open();
  }, true);
  window.openFaydaChat = () => { open(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
