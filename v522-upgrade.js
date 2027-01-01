/*!
 * FaydaPass v522 Runtime Upgrade Module (non-destructive drop-in after shell.js)
 */
(function () {
  "use strict";

  if (window.__FAYDA_V522_LOADED__) return;
  window.__FAYDA_V522_LOADED__ = true;

  // ---------------------------------------------------------------------------
  // 0. Central v522 Configuration
  // ---------------------------------------------------------------------------
  const RENDER_API_URL = "https://fayda-render-api.onrender.com";
  window.FAYDA_V522_CONFIG = Object.assign(
    {
      version: "525",
      renderApiUrl: RENDER_API_URL,
      renderMaxSeconds: 10,
      targetMbPerId: 4,
      maxBatchIds: 5,
      backAddressFontSize: 27.5,
      legalNoticeMaxWidth: 692,
      template2: {
        id: 2,
        labels: "#8E9F6E",
        wordmark: "#8A8649",
        nationalId: "#0F5F6B",
        starVisible: true,
        cleanCutout: true,
        name: "Cool Mint Clean (Template #2)",
        tag: "Cool mint · #8E9F6E labels · #8A8649 ፋይዳ · #0F5F6B National ID"
      }
    },
    window.FAYDA_V522_CONFIG || {}
  );
  if (!window.DEFAULT_CARD_RENDER_API_URL) {
    window.DEFAULT_CARD_RENDER_API_URL = RENDER_API_URL;
  }

  // ---------------------------------------------------------------------------
  // 1. Verified O(log N) GF(2) CRC-32 Zero-Append & 4 MB Export Sizing
  // ---------------------------------------------------------------------------
  const CRC_POLY = 0xedb88320;
  const _CRC_TABLE = (function () {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (CRC_POLY ^ (c >>> 1)) : (c >>> 1);
      }
      t[n] = c >>> 0;
    }
    return t;
  })();

  function _crc32Bytes(u8, seed) {
    let c = ((seed === undefined ? 0 : seed) ^ 0xffffffff) >>> 0;
    for (let i = 0; i < u8.length; i++) {
      c = (_CRC_TABLE[(c ^ u8[i]) & 0xff] ^ (c >>> 8)) >>> 0;
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function _gf2MatrixTimes(mat, vec) {
    let sum = 0;
    let i = 0;
    let v = vec >>> 0;
    while (v !== 0) {
      if (v & 1) sum ^= mat[i];
      v >>>= 1;
      i++;
    }
    return sum >>> 0;
  }

  function _gf2MatrixSquare(src) {
    const out = new Uint32Array(32);
    for (let n = 0; n < 32; n++) {
      out[n] = _gf2MatrixTimes(src, src[n]);
    }
    return out;
  }

  // Verified exact match against zlib.crc32(base + zeros)
  function _crc32AppendZeros(crc, zeroLen) {
    let len = Math.floor(zeroLen);
    if (len <= 0) return crc >>> 0;
    let odd = new Uint32Array(32);
    odd[0] = CRC_POLY;
    for (let n = 0; n < 31; n++) odd[n + 1] = (1 << n) >>> 0;
    let even = _gf2MatrixSquare(odd); // 2 bits
    odd = _gf2MatrixSquare(even);     // 4 bits
    let res = (crc ^ 0xffffffff) >>> 0;
    while (true) {
      even = _gf2MatrixSquare(odd);   // 8 bits (1 byte), then 16, 64, ...
      if (len & 1) res = _gf2MatrixTimes(even, res);
      len = Math.floor(len / 2);
      if (len === 0) break;
      odd = _gf2MatrixSquare(even);
      if (len & 1) res = _gf2MatrixTimes(odd, res);
      len = Math.floor(len / 2);
      if (len === 0) break;
    }
    return (res ^ 0xffffffff) >>> 0;
  }

  function _makeZeroBlobParts(totalBytes) {
    const chunkSize = 65536;
    const sharedZero = new Uint8Array(chunkSize);
    const parts = [];
    let rem = totalBytes;
    while (rem >= chunkSize) {
      parts.push(sharedZero);
      rem -= chunkSize;
    }
    if (rem > 0) parts.push(sharedZero.subarray(0, rem));
    return parts;
  }

  window.faydaTargetExportBytes = function (cardCount) {
    const qty = Math.max(1, Math.min(5, Math.floor(Number(cardCount) || 1)));
    return qty * 4 * 1024 * 1024;
  };

  window.faydaPadPngBlobToMinBytes = async function (blob, minBytes) {
    if (!blob || !minBytes || blob.size >= minBytes) return blob;
    const need = Math.floor(minBytes - blob.size);
    if (need <= 12 || blob.size < 33) return blob;
    const head = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
    if (head[0] !== 0x89 || head[1] !== 0x50 || head[2] !== 0x4e || head[3] !== 0x47) {
      return blob;
    }
    const iendPos = blob.size - 12;
    const tail = new Uint8Array(await blob.slice(iendPos, blob.size).arrayBuffer());
    if (tail[4] !== 0x49 || tail[5] !== 0x45 || tail[6] !== 0x4e || tail[7] !== 0x44) {
      return blob;
    }
    const dataLen = need - 12;
    const header = new Uint8Array(8);
    new DataView(header.buffer).setUint32(0, dataLen, false);
    header[4] = 0x66; // f
    header[5] = 0x41; // A
    header[6] = 0x59; // Y
    header[7] = 0x64; // d
    const crcFinal = _crc32AppendZeros(_crc32Bytes(header.subarray(4, 8), 0), dataLen);
    const crcBytes = new Uint8Array(4);
    new DataView(crcBytes.buffer).setUint32(0, crcFinal, false);
    return new Blob(
      [blob.slice(0, iendPos), header, ..._makeZeroBlobParts(dataLen), crcBytes, tail],
      { type: "image/png" }
    );
  };

  window.faydaPadPdfBlobToMinBytes = async function (blob, minBytes) {
    if (!blob || !minBytes || blob.size >= minBytes) return blob;
    const need = Math.floor(minBytes - blob.size);
    if (need <= 8) return blob;
    const head = new Uint8Array(await blob.slice(0, 5).arrayBuffer());
    if (head[0] !== 0x25 || head[1] !== 0x50 || head[2] !== 0x44 || head[3] !== 0x46) {
      return blob;
    }
    const prefix = new TextEncoder().encode("\n%FAYDA_HD_PAD ");
    const suffix = new TextEncoder().encode("\n");
    const fillLen = Math.max(0, need - prefix.length - suffix.length);
    const padChar = new Uint8Array(Math.min(65536, fillLen)).fill(0x30);
    const parts = [blob, prefix];
    let rem = fillLen;
    while (rem >= padChar.length && padChar.length > 0) {
      parts.push(padChar);
      rem -= padChar.length;
    }
    if (rem > 0) parts.push(padChar.subarray(0, rem));
    parts.push(suffix);
    return new Blob(parts, { type: "application/pdf" });
  };

  // Pre-staging URL cache + raw binary upload helper (no base64 bloat)
  const _stagedUrls = new Map();
  window.faydaPrestageBlobUrl = function (key, blob) {
    if (!key || !blob) return "";
    const old = _stagedUrls.get(key);
    if (old && old.startsWith("blob:")) {
      try { URL.revokeObjectURL(old); } catch (_) {}
    }
    const url = URL.createObjectURL(blob);
    _stagedUrls.set(key, url);
    return url;
  };
  window.faydaGetPrestagedUrl = function (key) {
    return _stagedUrls.get(key) || "";
  };
  window.faydaUploadBinary = async function (endpointUrl, blob, filename, fields) {
    const fd = new FormData();
    fd.append("file", blob, filename || "fayda_export.png");
    if (fields && typeof fields === "object") {
      Object.keys(fields).forEach((k) => {
        if (fields[k] !== undefined && fields[k] !== null) {
          fd.append(k, String(fields[k]));
        }
      });
    }
    const resp = await fetch(endpointUrl, { method: "POST", body: fd });
    if (!resp.ok) throw new Error("Upload failed (" + resp.status + ")");
    return resp;
  };
  window.faydaExport4FilePngPackSpec = function (stem) {
    const s = String(stem || "Document").replace(/[^A-Za-z0-9_\-]/g, "_");
    return [
      { key: "color_mirrored_a4", filename: `color_A4_efayda_${s}.png`, label: "Color Mirrored A4 (PNG)" },
      { key: "gray_mirrored_a4", filename: `grayscale_A4_efayda_${s}.png`, label: "Grayscale Mirrored A4 (PNG)" },
      { key: "color_normal_card", filename: `color_normal_card_efayda_${s}.png`, label: "Color Normal Card (PNG)" },
      { key: "gray_normal_card", filename: `gray_normal_card_efayda_${s}.png`, label: "Grayscale Normal Card (PNG)" }
    ];
  };

  // Fast local download helper using Telegram native downloadFile when HTTPS URL is ready
  window.faydaFastSave = async function (blob, filename, httpsUrl) {
    const tg = window.Telegram && window.Telegram.WebApp;
    const safeName = String(filename || "fayda_id.png");
    const isHttps = typeof httpsUrl === "string" && httpsUrl.toLowerCase().startsWith("https://");
    if (tg && typeof tg.downloadFile === "function" && isHttps) {
      try {
        await new Promise((res) => {
          tg.downloadFile({ url: httpsUrl, file_name: safeName }, () => res());
          setTimeout(res, 1500);
        });
        return true;
      } catch (_) {}
    }
    if (!blob) return false;
    await new Promise((res) => requestAnimationFrame(res));
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = safeName;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      try { a.remove(); URL.revokeObjectURL(url); } catch (_) {}
    }, 15000);
    return true;
  };

  // ---------------------------------------------------------------------------
  // 2. Global Processing Lock & Busy Popup
  // ---------------------------------------------------------------------------
  const _busy = { active: false, count: 0, label: "", timer: null };

  function _ensureBusyModal() {
    let el = document.getElementById("fayda-busy-modal");
    if (el) return el;
    el = document.createElement("div");
    el.id = "fayda-busy-modal";
    el.innerHTML =
      '<div class="busy-card" role="alertdialog" aria-modal="true">' +
      '<div class="busy-spinner"></div>' +
      '<h3>Another Process Is Running</h3>' +
      '<p id="fayda-busy-msg">Please wait until the current request finishes before tapping another button.</p>' +
      '<button type="button" id="fayda-busy-ok">OK</button>' +
      '</div>';
    document.body.appendChild(el);
    el.querySelector("#fayda-busy-ok").addEventListener("click", (ev) => {
      ev.stopPropagation();
      el.classList.remove("open");
    });
    el.addEventListener("click", (ev) => {
      if (ev.target === el) el.classList.remove("open");
    });
    return el;
  }

  function _showBusyPopup(reason) {
    const text = reason
      ? `Another process (${reason}) is currently running. Please wait until it completes.`
      : "Another process is currently running. Please wait until it completes.";
    const tg = window.Telegram && window.Telegram.WebApp;
    if (tg && typeof tg.showPopup === "function") {
      try {
        tg.showPopup({ title: "Processing in Progress", message: text, buttons: [{ type: "ok" }] });
        return;
      } catch (_) {}
    }
    if (tg && typeof tg.showAlert === "function") {
      try { tg.showAlert(text); return; } catch (_) {}
    }
    const modal = _ensureBusyModal();
    const p = modal.querySelector("#fayda-busy-msg");
    if (p) p.textContent = text;
    modal.classList.add("open");
  }

  function _lockStart(label) {
    _busy.count++;
    _busy.active = true;
    if (label) _busy.label = label;
    if (_busy.timer) clearTimeout(_busy.timer);
    const isRenderJob = label === "ID Card Rendering" || label === "Portrait Cutout";
    const safetyMs = isRenderJob ? 12000 : 130000;
    _busy.timer = setTimeout(() => {
      _busy.count = 0;
      _busy.active = false;
      _busy.label = "";
      const m = document.getElementById("fayda-busy-modal");
      if (m) m.classList.remove("open");
    }, safetyMs);
  }

  function _lockEnd() {
    _busy.count = Math.max(0, _busy.count - 1);
    if (_busy.count === 0) {
      _busy.active = false;
      _busy.label = "";
      if (_busy.timer) { clearTimeout(_busy.timer); _busy.timer = null; }
      const m = document.getElementById("fayda-busy-modal");
      if (m) m.classList.remove("open");
    }
  }

  window.faydaWithBusyLock = async function (label, fn) {
    if (_busy.active) { _showBusyPopup(_busy.label); return null; }
    _lockStart(label);
    try { return await fn(); } finally { _lockEnd(); }
  };

  document.addEventListener(
    "click",
    (e) => {
      if (!_busy.active) return;
      const btn = e.target.closest("button, a[data-d], a[data-dlfile], a[data-tg], #bnav a, #hdr nav a");
      if (!btn) return;
      if (
        btn.id === "fayda-busy-ok" ||
        btn.id === "v522-tg-cancel" ||
        btn.closest("#fayda-busy-modal") ||
        btn.id === "hist-pv-close"
      ) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      _showBusyPopup(_busy.label);
    },
    true
  );

  if (typeof window.fetch === "function" && !window.__FAYDA_FETCH_LOCKED_V522__) {
    window.__FAYDA_FETCH_LOCKED_V522__ = true;
    const _origFetch = window.fetch.bind(window);
    window.fetch = async function (input, init) {
      const urlStr = typeof input === "string" ? input : (input && input.url) || "";
      const bodyStr = init && typeof init.body === "string" ? init.body : "";
      const probe = (urlStr + " " + bodyStr).toLowerCase();
      const isPolling =
        probe.includes("checktgconfirm") ||
        probe.includes("/health") ||
        probe.includes("tgminiappstatus") ||
        probe.includes("getsettings") ||
        probe.includes("pull");
      const isHeavy = !isPolling && (
        urlStr.includes("/functions/v1/fayda-otp") ||
        urlStr.includes("fayda-render-api.onrender.com") ||
        probe.includes("/api/render-card-png") ||
        probe.includes("/api/remove")
      );
      if (!isHeavy) return _origFetch(input, init);
      const lbl = urlStr.includes("render-card-png")
        ? "ID Card Rendering"
        : urlStr.includes("/api/remove")
          ? "Portrait Cutout"
          : "Server Request";
      _lockStart(lbl);
      try { return await _origFetch(input, init); } finally { _lockEnd(); }
    };
  }

  // ---------------------------------------------------------------------------
  // 3. Navigation Order: Home -> PDF -> Deposit -> History -> Template
  // ---------------------------------------------------------------------------
  const NAV_ORDER = ["#/home", "#/pdf", "#/pricing", "#/history", "#/template"];

  function _reorderNav(navEl) {
    if (!navEl) return;
    const links = Array.from(navEl.querySelectorAll("a[href]"));
    if (links.length < 5) return;
    const byHref = new Map();
    links.forEach((a) => byHref.set(a.getAttribute("href"), a));
    const currentSeq = links.map((a) => a.getAttribute("href"));
    let alreadyOrdered = true;
    for (let i = 0; i < NAV_ORDER.length; i++) {
      if (currentSeq[i] !== NAV_ORDER[i]) { alreadyOrdered = false; break; }
    }
    if (alreadyOrdered) return;
    NAV_ORDER.forEach((href) => {
      const node = byHref.get(href);
      if (node) navEl.appendChild(node);
    });
  }

  function applyNavOrder() {
    _reorderNav(document.querySelector("#hdr nav"));
    _reorderNav(document.querySelector("#bnav nav"));
  }

  // ---------------------------------------------------------------------------
  // 4. Relocate Login Hint (#tg-new-hint) & Remove Share Phone Copy
  // ---------------------------------------------------------------------------
  function patchLoginHintAndCopy() {
    const hint = document.getElementById("tg-new-hint");
    const form = document.getElementById("tf");
    if (hint) {
      hint.classList.add("v522-hint-bottom");
      const rawHtml = hint.innerHTML;
      const cleaned = rawHtml
        .replace(/\(?\s*and\s+Share\s+Phone\s+if\s+using\s+your\s+phone\s*\)?/gi, "")
        .replace(/Your\s+6[-\u2011\u2013]digit\s+code\s*(?:&amp;|&)\s*PDFs\s+are\s+sent/gi, "Login confirmations &amp; PDFs are sent")
        .replace(/Tap\s+Start\s+once\s*\(\s*\)\./gi, "Tap Start once on @NationalidFaydaconverter_bot to register automatically.")
        .replace(/Tap\s+Start\s+once\s*\.\s*/gi, "Tap Start once to register automatically. ");
      if (cleaned !== rawHtml) hint.innerHTML = cleaned;

      const rightPanel = document.querySelector(".fayda-login-right");
      const suPrompt = document.getElementById("su-prompt");
      const suPara = suPrompt ? suPrompt.closest("p") : null;
      if (rightPanel && suPara && hint.previousElementSibling !== suPara) {
        rightPanel.appendChild(hint);
      } else if (form && form.lastElementChild !== hint && !rightPanel) {
        form.appendChild(hint);
      }
    }

    const sendBtn = document.getElementById("tg-send-otp-btn");
    if (sendBtn && /Send Code to Telegram/i.test(sendBtn.textContent || "")) {
      sendBtn.textContent = "Send Confirm Request to Telegram";
    }
    const authHint = document.getElementById("tg-auth-hint");
    if (authHint && /Code is sent/i.test(authHint.textContent || "")) {
      authHint.textContent = "A Confirm / Decline request is sent to your Telegram bot chat (no code needed).";
    }
  }

  // ---------------------------------------------------------------------------
  // 5. Telegram Login: Confirm / Decline Inline Message (Replaces 6-Digit OTP)
  // ---------------------------------------------------------------------------
  let _confirmPollTimer = null;
  let _activeConfirmId = "";

  function _stopConfirmPolling() {
    if (_confirmPollTimer) { clearInterval(_confirmPollTimer); _confirmPollTimer = null; }
    _activeConfirmId = "";
    const w = document.getElementById("v522-tg-wait-card");
    if (w) w.remove();
  }

  function _showToast(msg, kind) {
    if (typeof window.toast === "function") {
      try { window.toast(msg, kind || "ok"); return; } catch (_) {}
    }
    const bar = document.getElementById("errbar");
    if (bar && kind === "err") { bar.textContent = msg; bar.classList.remove("hide"); }
  }

  function _installTgConfirmLogin() {
    const sendBtn = document.getElementById("tg-send-otp-btn");
    if (!sendBtn || sendBtn.dataset.v522ConfirmBound === "1") return;
    sendBtn.dataset.v522ConfirmBound = "1";

    const otpStep = document.getElementById("tg-otp-step");
    if (otpStep) otpStep.classList.add("v522-hidden-ctrl");

    sendBtn.addEventListener(
      "click",
      async (e) => {
        if (!window.FaydaBridge || typeof window.FaydaBridge.call !== "function") return;
        const inp = document.getElementById("tg-auth-user");
        const identifier = ((inp && inp.value) || "").trim();
        if (!identifier) {
          e.preventDefault();
          e.stopImmediatePropagation();
          _showToast("Enter your Telegram @username, phone, or ID.", "err");
          return;
        }
        e.preventDefault();
        e.stopImmediatePropagation();
        _stopConfirmPolling();

        const prevText = sendBtn.textContent;
        sendBtn.disabled = true;
        sendBtn.textContent = "Sending Confirmation…";
        try {
          const refEl = document.getElementById("tg-ref-code");
          const referral = ((refEl && refEl.value) || "").trim().toUpperCase();
          const res = await window.FaydaBridge.call("requestTgConfirm", {
            identifier,
            referralCode: referral || undefined
          });
          if (!res || res.ok === false || !res.requestId) {
            throw new Error((res && (res.error || res.message)) || "Could not send Telegram confirmation. Tap Start on @NationalidFaydaconverter_bot first.");
          }
          _activeConfirmId = String(res.requestId);
          const form = document.getElementById("tf");
          const card = document.createElement("div");
          card.id = "v522-tg-wait-card";
          card.innerHTML =
            '<div class="wait-title"><span class="wait-dot"></span>Waiting for confirmation in Telegram…</div>' +
            '<div class="wait-sub">Open <b>@NationalidFaydaconverter_bot</b> and tap <b>Confirm</b> to sign in (or <b>Decline</b> to cancel).</div>' +
            '<button type="button" id="v522-tg-cancel" class="wait-cancel">Cancel Request</button>';
          if (form) form.appendChild(card);

          card.querySelector("#v522-tg-cancel").addEventListener("click", () => {
            _stopConfirmPolling();
            sendBtn.disabled = false;
            sendBtn.textContent = prevText;
            _showToast("Login request cancelled.", "err");
          });

          const startedAt = Date.now();
          _confirmPollTimer = setInterval(async () => {
            if (!_activeConfirmId) return;
            if (Date.now() - startedAt > 180000) {
              _stopConfirmPolling();
              sendBtn.disabled = false;
              sendBtn.textContent = prevText;
              _showToast("Confirmation expired. Please try again.", "err");
              return;
            }
            try {
              const st = await window.FaydaBridge.call("checkTgConfirm", { requestId: _activeConfirmId });
              if (!st) return;
              if (st.status === "confirmed" && st.session) {
                _stopConfirmPolling();
                try {
                  localStorage.setItem("fayda_user", JSON.stringify(st.session));
                  localStorage.setItem("user", JSON.stringify(st.session));
                } catch (_) {}
                _showToast("Signed in via Telegram ✓", "ok");
                setTimeout(() => location.reload(), 250);
              } else if (st.status === "declined") {
                _stopConfirmPolling();
                sendBtn.disabled = false;
                sendBtn.textContent = prevText;
                _showToast("Sign-in declined in Telegram.", "err");
              } else if (st.status === "expired") {
                _stopConfirmPolling();
                sendBtn.disabled = false;
                sendBtn.textContent = prevText;
                _showToast("Confirmation expired. Try again.", "err");
              }
            } catch (_) {}
          }, 2000);
        } catch (err) {
          sendBtn.disabled = false;
          sendBtn.textContent = prevText;
          _showToast((err && err.message) || "Failed to send confirmation request", "err");
        }
      },
      true
    );
  }

  // ---------------------------------------------------------------------------
  // 6. Email Password Reset: Previous EmailJS 6-Digit OTP Method Preserved
  // ---------------------------------------------------------------------------
  // Intentionally leaves #fp-card, #fp-send-form, and #fp-reset-form untouched
  // so your existing v521 EmailJS 6-digit OTP reset flow runs unchanged.

  // ---------------------------------------------------------------------------
  // 7. Strict Flow Separation: Home FAN (ID Card Only) vs PDF Download (PDF Only)
  // ---------------------------------------------------------------------------
  const KEY_HOME_FAN = "fayda_v522_home_fan";
  const KEY_PDF_DL = "fayda_v522_pdf_dl";

  function _readJson(k) {
    try { return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch (_) { return {}; }
  }
  function _writeJson(k, obj) {
    try { localStorage.setItem(k, JSON.stringify(obj)); } catch (_) {}
  }

  function applyFlowSeparation() {
    const pdfSec = document.getElementById("p-pdf");
    if (pdfSec) {
      const desc = pdfSec.querySelector("p.d");
      if (desc && /ID Card/i.test(desc.textContent || "")) {
        desc.textContent = "16-digit FAN → OTP → Download Fayda PDF (10 ETB).";
      }
      const pb = document.getElementById("pb");
      if (pb) {
        pb.querySelectorAll('[id$="-idcard"]').forEach((el) => el.classList.add("v522-hidden-ctrl"));
        const pdId = pb.querySelector("#pd-id");
        if (pdId && !pdId.dataset.v522IsoBound) {
          pdId.dataset.v522IsoBound = "1";
          const saved = _readJson(KEY_PDF_DL);
          pdId.value = saved.fan || "";
          if (saved.fan) pdId.dispatchEvent(new Event("input", { bubbles: true }));
          pdId.addEventListener("input", () => {
            _writeJson(KEY_PDF_DL, { fan: pdId.value.replace(/\D/g, "").slice(0, 16) });
          });
        }
      }
    }

    const rsPdfBtn = document.getElementById("dl-otp-pdf");
    if (rsPdfBtn) rsPdfBtn.classList.add("v522-hidden-ctrl");

    const homeSec = document.getElementById("p-home");
    if (homeSec) {
      const activeFanTab = homeSec.querySelector('#tabs button[data-t="fan"].on');
      if (activeFanTab) {
        const homeOtpContainer = homeSec.querySelector('[id^="fn-"], [id^="hf-"]')
          ? homeSec
          : document.getElementById("slots");
        if (homeOtpContainer) {
          homeOtpContainer.querySelectorAll('[id$="-p3"], [id$="-tg-pdf"]').forEach((el) => el.classList.add("v522-hidden-ctrl"));
          const fnInp = homeOtpContainer.querySelector('input[id$="-id"]');
          if (fnInp && fnInp.id !== "pd-id" && !fnInp.dataset.v522IsoBound) {
            fnInp.dataset.v522IsoBound = "1";
            const saved = _readJson(KEY_HOME_FAN);
            fnInp.value = saved.fan || "";
            if (saved.fan) fnInp.dispatchEvent(new Event("input", { bubbles: true }));
            fnInp.addEventListener("input", () => {
              _writeJson(KEY_HOME_FAN, { fan: fnInp.value.replace(/\D/g, "").slice(0, 16) });
            });
          }
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 8. Conversion History Cleanup (3 Toolbar Buttons + 5-Column Table)
  // ---------------------------------------------------------------------------
  const HIDE_HIST_BTNS = ["hnj", "hnf", "hj", "hsp", "hp2", "hpv", "h-col", "h-bw", "h-halo", "h-edit"];
  const HIST_DATE_RE = new RegExp("([A-Z][a-z]{2}\\s+\\d{1,2},?\\s+\\d{4}(?:,?\\s+\\d{1,2}:\\d{2}\\s*(?:AM|PM))?|\\d{4}-\\d{2}-\\d{2}(?:\\s+\\d{1,2}:\\d{2})?|\\d{1,2}/\\d{1,2}/\\d{4})", "i");

  function simplifyHistoryUi() {
    const sec = document.getElementById("p-history");
    if (!sec) return;
    HIDE_HIST_BTNS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.add("v522-hidden-ctrl");
    });

    const tbl = sec.querySelector("table");
    if (!tbl) return;
    const ths = tbl.querySelectorAll("thead th");
    const targetHeaders = ["Select", "FCN / File Name", "Date", "Status", "Download"];
    if (ths.length === 5) {
      ths.forEach((th, i) => {
        if (th.textContent !== targetHeaders[i]) th.textContent = targetHeaders[i];
      });
    }

    const tbody = document.getElementById("hb");
    if (!tbody) return;
    tbody.querySelectorAll("tr").forEach((tr) => {
      if (tr.dataset.v522Clean === "1") return;
      const tds = tr.querySelectorAll("td");
      if (tds.length !== 5) return;

      const chk = tds[0].querySelector('input[type="checkbox"]');
      const hasAction = Boolean(tds[4].querySelector('a[data-d], a[data-dlfile]'));
      if (chk && hasAction) {
        tds[0].innerHTML = "";
        tds[0].appendChild(chk);
      } else {
        tds[0].textContent = "-";
      }

      const boldEl = tds[1].querySelector("b, strong");
      const subEl = tds[1].querySelector("small");
      const topTxt = boldEl ? boldEl.textContent.trim() : (tds[1].textContent || "").trim().split("\n")[0];
      const subTxt = subEl ? subEl.textContent.trim() : "";
      tds[1].innerHTML = "";
      const tSpan = document.createElement("span");
      tSpan.className = "v522-hist-title";
      tSpan.textContent = topTxt || "—";
      tds[1].appendChild(tSpan);
      if (subTxt) {
        const sSpan = document.createElement("span");
        sSpan.className = "v522-hist-sub";
        sSpan.textContent = subTxt;
        tds[1].appendChild(sSpan);
      }

      const col3Txt = (tds[3].textContent || "").replace(/\s+/g, " ").trim();
      const dateMatch = col3Txt.match(HIST_DATE_RE);
      tds[2].textContent = dateMatch ? dateMatch[1] : (col3Txt.split("·")[0].trim() || "-");

      tds[3].innerHTML = '<span class="v522-status-pill">Completed</span>';

      const dlLink = tds[4].querySelector("a[data-d], a[data-dlfile]");
      if (dlLink) {
        dlLink.className = "v522-hist-dl-btn";
        dlLink.textContent = "↓ Download";
        tds[4].innerHTML = "";
        tds[4].appendChild(dlLink);
      } else {
        tds[4].textContent = "-";
      }
      tr.dataset.v522Clean = "1";
    });
  }

  // ---------------------------------------------------------------------------
  // 9. Zoomable & Draggable ID Card Ready Preview (#rs #out)
  // ---------------------------------------------------------------------------
  function setupZoomablePreview() {
    const out = document.getElementById("out");
    if (!out || out.dataset.v522ZoomReady === "1") return;
    out.dataset.v522ZoomReady = "1";

    const bar = document.createElement("div");
    bar.className = "v522-zoom-toolbar";
    bar.innerHTML =
      '<small style="color:#475569;font-weight:600">Pinch, scroll, or double-tap to zoom · Drag to pan · Drop PDF/photo to replace</small>' +
      '<div class="v522-zoom-btns">' +
      '  <button type="button" id="v522-z-out" aria-label="Zoom out">−</button>' +
      '  <span id="v522-z-pct" style="font-size:12px;font-weight:700;min-width:44px;text-align:center;color:#0f172a">100%</span>' +
      '  <button type="button" id="v522-z-in" aria-label="Zoom in">+</button>' +
      '  <button type="button" id="v522-z-reset">Reset</button>' +
      '</div>';

    const stage = document.createElement("div");
    stage.className = "v522-zoom-stage";
    const dropHint = document.createElement("div");
    dropHint.className = "v522-drop-hint";
    dropHint.textContent = "Drop Fayda PDF or image here to convert";

    out.parentNode.insertBefore(bar, out);
    out.parentNode.insertBefore(stage, out);
    stage.appendChild(out);
    stage.appendChild(dropHint);

    let scale = 1, tx = 0, ty = 0;
    const pointers = new Map();
    let lastDist = 0, lastTap = 0, panStartX = 0, panStartY = 0;
    const pctEl = bar.querySelector("#v522-z-pct");

    function renderTx() {
      scale = Math.max(1, Math.min(4, scale));
      if (scale === 1) { tx = 0; ty = 0; }
      const maxX = Math.max(0, (stage.clientWidth * (scale - 1)) / 2);
      const maxY = Math.max(0, (stage.clientHeight * (scale - 1)) / 2);
      tx = Math.max(-maxX, Math.min(maxX, tx));
      ty = Math.max(-maxY, Math.min(maxY, ty));
      out.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`;
      if (pctEl) pctEl.textContent = Math.round(scale * 100) + "%";
    }

    bar.querySelector("#v522-z-in").addEventListener("click", () => { scale += 0.35; renderTx(); });
    bar.querySelector("#v522-z-out").addEventListener("click", () => { scale -= 0.35; renderTx(); });
    bar.querySelector("#v522-z-reset").addEventListener("click", () => { scale = 1; tx = 0; ty = 0; renderTx(); });

    stage.addEventListener("wheel", (e) => {
      e.preventDefault();
      scale += e.deltaY < 0 ? 0.2 : -0.2;
      renderTx();
    }, { passive: false });

    stage.addEventListener("pointerdown", (e) => {
      const now = Date.now();
      if (pointers.size === 0 && now - lastTap < 280) {
        scale = scale > 1.2 ? 1 : 2.2;
        renderTx();
        lastTap = 0;
        return;
      }
      lastTap = now;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      stage.setPointerCapture(e.pointerId);
      if (pointers.size === 1) {
        panStartX = e.clientX - tx;
        panStartY = e.clientY - ty;
        stage.classList.add("dragging");
      } else if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        lastDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      }
    });

    stage.addEventListener("pointermove", (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1 && scale > 1) {
        tx = e.clientX - panStartX;
        ty = e.clientY - panStartY;
        renderTx();
      } else if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        const d = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (lastDist > 0) { scale *= d / lastDist; renderTx(); }
        lastDist = d;
      }
    });

    const endPtr = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) lastDist = 0;
      if (pointers.size === 0) stage.classList.remove("dragging");
    };
    stage.addEventListener("pointerup", endPtr);
    stage.addEventListener("pointercancel", endPtr);

    stage.addEventListener("dragover", (e) => { e.preventDefault(); stage.classList.add("dragover"); });
    stage.addEventListener("dragleave", () => stage.classList.remove("dragover"));
    stage.addEventListener("drop", (e) => {
      e.preventDefault();
      stage.classList.remove("dragover");
      const files = e.dataTransfer && e.dataTransfer.files;
      if (!files || !files.length) return;
      const input = document.querySelector('#p-home input[type="file"]');
      if (input) {
        try {
          const dt = new DataTransfer();
          Array.from(files).forEach((f) => dt.items.add(f));
          input.files = dt.files;
          input.dispatchEvent(new Event("change", { bubbles: true }));
          _showToast("File loaded into converter ✓", "ok");
        } catch (_) {}
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 10. Template #2 Metadata Sync
  // ---------------------------------------------------------------------------
  function syncTemplate2Meta() {
    const t2 = window.FAYDA_V522_CONFIG.template2;
    if (Array.isArray(window.ALL_TPLS)) {
      const found = window.ALL_TPLS.find((x) => Number(x.id) === 2);
      if (found) {
        found.name = t2.name;
        found.tag = t2.tag;
        found.halo = 0;
        found.accentOlive = t2.labels;
        found.wordmarkColor = t2.wordmark;
        found.nidColor = t2.nationalId;
      }
    }
    const sel = document.getElementById("tpl-opt");
    if (sel) {
      Array.from(sel.options).forEach((opt) => {
        if (String(opt.value) === "2") opt.textContent = "2. " + t2.name;
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 11. Boot & MutationObserver
  // ---------------------------------------------------------------------------
  let _rafPending = false;
  function applyAll() {
    _rafPending = false;
    applyNavOrder();
    patchLoginHintAndCopy();
    _installTgConfirmLogin();
    applyFlowSeparation();
    simplifyHistoryUi();
    setupZoomablePreview();
    syncTemplate2Meta();
  }

  function scheduleApply() {
    if (_rafPending) return;
    _rafPending = true;
    requestAnimationFrame(applyAll);
  }

  function boot() {
    applyAll();
    const obs = new MutationObserver(scheduleApply);
    obs.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("hashchange", scheduleApply);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
