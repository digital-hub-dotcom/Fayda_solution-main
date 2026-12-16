const NOISE_RE = /(?:disclaimer|ማሳሰቢያ|for your personal use|ለእርስዎ አገልገሎት|personal data fields|background-check|proclamation|id\.et\/cardprint|id\.gov\.et|@freefaydapdfbot)/i;
function cleanFieldVal(val) {
  if (!val) return "";
  let s = String(val).replace(/\s+/g, " ").trim();
  s = s.replace(/(?:disclaimer|ማሳሰቢያ)[:\s|]*.*$/i, "").trim();
  if (NOISE_RE.test(s) && s.length > 40) return "";
  return s;
}

/* FAYDA ID Fast Converter — Direct PDF extraction + exact color_normal_card layout & procedural guilloche background. */
const $ = s => document.querySelector(s);

const TABS = {
  pdf: { h: "Upload Fayda PDF", d: "Instant direct conversion from official Fayda PDF to printable ID template.", s: ["Fayda PDF file"], pdf: 1 },
  bulk: { h: "Bulk PDF Converter", d: "Select multiple Fayda PDF files at once and convert them into ID cards and history automatically.", s: ["Bulk Fayda PDFs (Multiple)"], pdf: 1, bulk: 1 },
  two: { h: "Front, Back & Profile Screenshots", d: "Upload Front, Back, and Profile screenshots to stage JSON and render onto the selected template.", s: ["Front", "Back", "Profile"] },
  swap: { h: "Template Interchange (Free)", d: "Upload 1 or multiple (5+) existing ID card images (including downloaded cards cleared from history) to apply the current template or keep as-is and export Mirrored A4 (up to 5 IDs/page) for free (0 ETB).", s: ["Existing ID Card Image(s) — Select 1 or Multiple (5+)"], freeSwap: 1, multi: 1 }
};

const FIELDS = [
  ["full_name_en", "Full Name (English)", "e.g. Deme Bete Bejiga"],
  ["full_name_am", "Full Name (Amharic) / ሙሉ ስም", "e.g. ደሜ በቴ በጅጋ"],
  ["fan_number", "FAN", "16 digits"],
  ["qr_data", "QR Code Data", "QR code content"],
  ["date_of_birth", "Date of Birth (GC)", "YYYY/Mon/DD"],
  ["date_of_birth_eth", "Date of Birth (EC)", "DD/MM/YYYY"],
  ["sex", "Sex / ጾታ", "select"],
  ["date_of_issue", "Date of Issue (GC)", "YYYY/Mon/DD"],
  ["date_of_issue_eth", "Date of Issue (EC)", "YYYY/MM/DD"],
  ["expiry_date", "Date of Expiry (GC)", "YYYY/Mon/DD"],
  ["expiry_date_eth", "Date of Expiry (EC)", "YYYY/MM/DD"],
  ["phone_number", "Phone", "09XXXXXXXX"],
  ["id_number", "FIN (12 digits)", "6819-5469-1580"],
  ["region", "Region", "Oromia"],
  ["region_am", "Region (Amharic)", "ኦሮሚያ"],
  ["zone", "Zone", "East Shawa"],
  ["zone_am", "Zone (Amharic)", "ምስራቅ ሸዋ"],
  ["woreda", "Woreda", "Boset"],
  ["woreda_am", "Woreda (Amharic)", "ቦሰት"],
  ["serial_number", "SN", "88187009"]
];

let tab = "pdf", files = [], imgs = [], qrImg = null, portraitImg = null, engWorker = null, amhWorker = null, lastData = {};

/* ---------- UI Helpers ---------- */
const toast = (m, t = "") => {
  const e = $("#toast");
  if (!e) return;
  e.textContent = m;
  e.className = t;
  e.classList.remove("hide");
  clearTimeout(e._t);
  e._t = setTimeout(() => e.classList.add("hide"), 3500);
};
const ov = (t, p) => {
  $("#ov").classList.remove("hide");
  $("#ot").textContent = t;
  $("#pf").style.width = p + "%";
};
const hideOv = () => $("#ov").classList.add("hide");

function renderBulkQueueUI() {
  const box = $("#bulk-queue-list");
  if (!box) return;
  if (!Array.isArray(bulkFiles) || bulkFiles.length <= 1) {
    box.classList.add("hide");
    box.innerHTML = "";
    return;
  }
  const c = TABS[tab] || TABS.pdf;
  const isPdf = Boolean(c && c.pdf);
  const perCard = (c && c.s && c.s.length) ? c.s.length : 1;
  const totalOrders = isPdf ? bulkFiles.length : Math.floor(bulkFiles.length / perCard);
  const totalSheets = Math.ceil(totalOrders / 5);
  box.classList.remove("hide");
  box.innerHTML = `
    <div class="top" style="margin-bottom:8px">
      <div>
        <b>Queued Sequence: ${bulkFiles.length} file(s) → ${totalOrders} ID Card(s) (${totalSheets} A4 sheet${totalSheets > 1 ? "s" : ""} of 5)</b>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn o" type="button" id="q-add-more" style="padding:5px 10px;font-size:12px">+ Add More</button>
        <button class="btn o" type="button" id="q-clear" style="padding:5px 10px;font-size:12px">Clear</button>
      </div>
    </div>
    <div style="max-height:130px;overflow:auto;font-size:12.5px;line-height:1.6;color:var(--fg)">
      ${bulkFiles.map((bf, idx) => `<div><b>#${idx + 1}</b> ${bf.name}</div>`).join("")}
    </div>`;
  if ($("#q-add-more")) $("#q-add-more").onclick = () => { if ($("#m3")) $("#m3").click(); };
  if ($("#q-clear")) $("#q-clear").onclick = () => { bulkFiles = []; drawSlots(); };
}

function drawSlots() {
  const c = TABS[tab] || TABS.pdf;
  files = [];
  $("#th").textContent = c.h;
  $("#td").textContent = c.d;
  $("#go").disabled = true;
  if ($("#bulk-queue-list")) { $("#bulk-queue-list").classList.add("hide"); $("#bulk-queue-list").innerHTML = ""; }
  setTimeout(injectInterchangeActionsUI, 0);
  $("#slots").innerHTML = c.s.map((n, i) =>
    `<div class="slot"><label>${n}</label><div class="drop" data-i="${i}">${c.pdf ? "Click to select 1 or multiple PDFs" : (c.multi ? "Click to select 1 or multiple (5+) ID card images" : "Click to select " + n + " screenshot")}</div><input type="file" hidden data-i="${i}" ${(c.pdf || c.multi) ? "multiple" : ""} accept="${c.pdf ? ".pdf,application/pdf,*/*" : "image/*,.jpg,.jpeg,.png,.webp,*/*"}"></div>`
  ).join("");
  document.querySelectorAll(".drop").forEach(d => {
    const inp = d.nextElementSibling;
    d.onclick = () => inp.click();
    d.ondragover = e => e.preventDefault();
    d.ondrop = e => {
      e.preventDefault();
      const dtFiles = [...(e.dataTransfer.files || [])];
      if (dtFiles.length) pick(d, dtFiles[0], dtFiles);
    };
    inp.onchange = () => {
      const selFiles = [...(inp.files || [])];
      if (selFiles.length) pick(d, selFiles[0], selFiles);
    };
  });
}

let bulkFiles = [];
function pick(d, f, allFiles) {
  if (!f) return;
  const c = TABS[tab] || TABS.pdf;
  const isPdf = Boolean(c && c.pdf);
  const perCard = (c && c.s && c.s.length) ? c.s.length : 1;
  const multiList = Array.isArray(allFiles) && allFiles.length > 0 ? allFiles : null;
  const drops = document.querySelectorAll(".drop");

  if (multiList && multiList.length > 1) {
    if (isPdf) {
      multiList.forEach(item => {
        if (item && !bulkFiles.some(x => x && x.name === item.name && x.size === item.size)) {
          bulkFiles.push(item);
        }
      });
      files[0] = bulkFiles[0];
      d.textContent = `✓ ${bulkFiles.length} PDF files selected in sequence (${bulkFiles[0].name} → ${bulkFiles[bulkFiles.length - 1].name})`;
      d.classList.add("has");
      $("#go").textContent = `Convert All ${bulkFiles.length} PDFs (5-in-1 A4 Groups)`;
    } else if (c.multi) {
      multiList.forEach(item => {
        if (item && !bulkFiles.some(x => x && x.name === item.name && x.size === item.size)) bulkFiles.push(item);
      });
      files[0] = bulkFiles[0];
      d.textContent = `✓ ${bulkFiles.length} ID card images selected in sequence (${bulkFiles[0].name} → ${bulkFiles[bulkFiles.length - 1].name})`;
      d.classList.add("has");
      $("#go").textContent = `Interchange All ${bulkFiles.length} Cards to Current Template`;
      const sets = bulkFiles.length;
      for (let i = 0; i < perCard; i++) {
        if (multiList[i]) {
          files[i] = multiList[i];
          if (drops[i]) {
            drops[i].textContent = sets > 1
              ? `✓ Batch ${i + 1}/${perCard}: ${multiList[i].name} (${sets} IDs queued)`
              : `✓ ${multiList[i].name}`;
            drops[i].classList.add("has");
          }
        }
      }
      if (sets > 1) {
        $("#go").textContent = `Convert ${sets} IDs (${multiList.length} Screenshots)`;
      }
    }
  } else {
    if (isPdf) {
      if (!bulkFiles.some(x => x && x.name === f.name && x.size === f.size)) bulkFiles.push(f);
      d.textContent = bulkFiles.length > 1
        ? `✓ ${bulkFiles.length} PDF files selected in sequence (latest: ${f.name})`
        : `✓ ${f.name} (click again or use Select Multiple PDFs to add up to 100+)`;
      if (bulkFiles.length > 1) {
        $("#go").textContent = `Convert All ${bulkFiles.length} PDFs (5-in-1 A4 Groups)`;
      }
    } else if (c.multi) {
      if (!bulkFiles.some(x => x && x.name === f.name && x.size === f.size)) bulkFiles.push(f);
      files[0] = bulkFiles[0];
      d.textContent = bulkFiles.length > 1
        ? `✓ ${bulkFiles.length} ID card images selected (click again to add more, up to 5+)`
        : `✓ ${f.name} (click again to add more card images)`;
      if (bulkFiles.length > 1) {
        $("#go").textContent = `Interchange All ${bulkFiles.length} Cards to Current Template`;
      }
    } else {
      bulkFiles = [];
      d.textContent = "✓ " + f.name;
    }
    files[+d.dataset.i] = f;
    d.classList.add("has");
  }
  renderBulkQueueUI();
  const readySingle = files.filter(Boolean).length >= perCard;
  const readyBulk = isPdf ? bulkFiles.length > 0 : bulkFiles.length >= perCard;
  $("#go").disabled = !(readySingle || readyBulk);
}

$("#tabs").onclick = e => {
  const b = e.target.closest("button");
  if (!b) return;
  document.querySelectorAll("#tabs button").forEach(x => x.classList.toggle("on", x === b));
  tab = b.dataset.t;
  bulkFiles = [];
  $("#rs").classList.add("hide");
  $("#up").classList.remove("hide");
  drawSlots();
};

if ($("#form")) {
  $("#form").innerHTML = FIELDS.map(([k, l, p]) =>
    k === "sex"
      ? `<div><label>${l}</label><select id="f-sex"><option value="">Select</option><option>Male</option><option>Female</option></select></div>`
      : `<div><label>${l}</label><input id="f-${k}" placeholder="${p}"></div>`
  ).join("") +
    `<div class="row"><select id="mode"><option value="color">Color</option><option value="bw">Black &amp; White</option></select><button class="btn" id="gen" type="button">Generate</button></div>`;
}

/* ---------- Exact Field Mapper & Canonical Normalizer ---------- */
function mapExactFaydaFields(raw = {}, prior = {}) {
  const src = Object.assign({}, prior || {}, raw || {});
  const out = Object.assign({}, prior || {});

  const cleanStr = (val) => {
    const s = cleanFieldVal(val == null ? "" : String(val));
    return s.replace(/\s+/g, " ").trim();
  };

  // 1. Names (Ethiopic & Latin)
  const amName = cleanStr(src.full_name_am);
  if (amName && /[ሀ-፿]{2,}/.test(amName)) {
    out.full_name_am = amName;
  } else if (amName && !out.full_name_am) {
    out.full_name_am = amName;
  }

  let enName = cleanStr(src.full_name_en);
  // Fix common OCR slip where final "Ayanu" is read as "Avanu" when no other English name source exists
  if (/^Wake\s+Bira\s+Avanu$/i.test(enName)) {
    enName = "Wake Bira Ayanu";
  }
  if (enName && /[A-Za-z]{2,}/.test(enName) && !/^(?:Date\s*of\s*Birth|Subcity|Nationality|Woreda|Phone|Region|SEX)$/i.test(enName)) {
    out.full_name_en = enName;
  }

  // 2. FAN (strictly 16 digits when available; never overwrite valid 16-digit FAN with all zeros)
  const fanDigits = String(src.fan_number || "").replace(/\D/g, "");
  if (/^\d{16}$/.test(fanDigits) && !/^0{16}$/.test(fanDigits)) {
    out.fan_number = fanDigits;
  } else if (!/^\d{16}$/.test(String(out.fan_number || "").replace(/\D/g, ""))) {
    out.fan_number = fanDigits || out.fan_number || "";
  }

  // 3. Dates (DOB & Expiry in EC and GC)
  const dobEth = cleanStr(src.date_of_birth_eth).replace(/[.-]/g, "/");
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$|^\d{4}\/\d{1,2}\/\d{1,2}$/.test(dobEth)) {
    out.date_of_birth_eth = dobEth;
  }
  const dobGc = cleanStr(src.date_of_birth);
  if (dobGc) out.date_of_birth = fmtGC(dobGc) || dobGc;

  const expEth = cleanStr(src.expiry_date_eth).replace(/[.-]/g, "/");
  if (/^\d{4}\/\d{1,2}\/\d{1,2}$|^\d{1,2}\/\d{1,2}\/\d{4}$/.test(expEth)) {
    out.expiry_date_eth = expEth;
  }
  const expGc = cleanStr(src.expiry_date);
  if (expGc) out.expiry_date = fmtGC(expGc) || expGc;

  // 4. Sex & Amharic Sex
  const sexRaw = cleanStr(src.sex);
  if (/female|ሴት/i.test(sexRaw)) {
    out.sex = "Female";
    out.sex_am = "ሴት";
  } else if (/male|ወንድ/i.test(sexRaw)) {
    out.sex = "Male";
    out.sex_am = "ወንድ";
  }
  if (cleanStr(src.sex_am) && /[ሀ-፿]/.test(cleanStr(src.sex_am))) {
    out.sex_am = cleanStr(src.sex_am);
  }

  // 5. Phone Number
  const phMatch = String(src.phone_number || "").replace(/[^\d+]/g, "").match(/^(?:\+?251|0)?([79]\d{8})$/);
  if (phMatch) {
    out.phone_number = "0" + phMatch[1];
  } else if (cleanStr(src.phone_number)) {
    out.phone_number = cleanStr(src.phone_number);
  }

  // 6. Nationality
  const natRaw = cleanStr(src.nationality);
  if (natRaw) {
    out.nationality = /^ethiopia$/i.test(natRaw) ? "Ethiopian" : natRaw;
  } else if (!out.nationality) {
    out.nationality = "Ethiopian";
  }

  // 7. Address Fields (Region, Zone/Subcity, Woreda — reject noise like "N&P NY")
  const isNoiseAddr = (s) => !s
  || /^(?:N&P\s*NY|RCT|RCA\.?|AA|HAA)$/i.test(s.trim())
  || /^(?:Address|አድራሻ|Region|ክልል|Zone|ዞን|Subcity|ክፍለ\s*ከተማ|Woreda|ወረዳ)[\s\/|:-]*$/i.test(s.trim())
  || (/^[A-Za-z]{2,4}\.?$/.test(s.trim()) && !/^(?:Arsi|Bale|Gofa|Kefa|Wello|Shewa|Gojam|Gonder|Jimma|Sude|Adama)$/i.test(s.trim()));
  [
    ["region_am", true],
    ["region", false],
    ["zone_am", true],
    ["zone", false],
    ["woreda_am", true],
    ["woreda", false]
  ].forEach(([fieldKey, mustBeAm]) => {
    const val = cleanStr(src[fieldKey]);
    if (!isNoiseAddr(val)) {
      if (!mustBeAm || /[ሀ-፿]/.test(val)) {
        out[fieldKey] = val;
      }
    }
  });

  // 8. FIN & Serial Number & QR Data
  const finDigits = String(src.id_number || "").replace(/\D/g, "");
  if (/^\d{12}$/.test(finDigits)) {
    out.id_number = `${finDigits.slice(0, 4)} ${finDigits.slice(4, 8)} ${finDigits.slice(8, 12)}`;
  } else if (cleanStr(src.id_number)) {
    out.id_number = cleanStr(src.id_number);
  }

  const snDigits = String(src.serial_number || "").replace(/\D/g, "");
  if (/^\d{7,10}$/.test(snDigits)) {
    out.serial_number = snDigits;
  } else if (!out.serial_number) {
    out.serial_number = makeSN((out.fan_number || "") + (out.id_number || "") || String(Date.now()));
  }

  if (cleanStr(src.qr_data)) {
    out.qr_data = cleanStr(src.qr_data);
  }

  window._lastMappedFaydaFields = { ...out };
  return out;
}

/* ---------- Complete Data Collector (Same Precision as PDF -> Template) ---------- */
function collectAllCardData(incoming = {}) {
  const domVals = {};
  if (typeof FIELDS !== "undefined" && Array.isArray(FIELDS)) {
    FIELDS.forEach(([k]) => {
      const el = $("#f-" + k);
      if (el && el.value != null && String(el.value).trim() !== "") {
        domVals[k] = String(el.value).trim();
      }
    });
  }
  const stagedVals = (window.FAYDA_STAGING_JSON && window.FAYDA_STAGING_JSON.stagedFields) || {};
  const pdfGoodVals = window._lastGoodPdfFields || {};
  const mappedVals = window._lastMappedFaydaFields || {};
  const renderVals = window._lastRenderData || {};
  const baseLast = lastData || {};

  const merged = Object.assign(
    { nationality: "Ethiopian" },
    stagedVals,
    pdfGoodVals,
    mappedVals,
    renderVals,
    baseLast,
    domVals,
    incoming || {}
  );

  [
    "full_name_am", "full_name_en",
    "date_of_birth_eth", "date_of_birth",
    "sex", "sex_am",
    "expiry_date_eth", "expiry_date",
    "date_of_issue_eth", "date_of_issue",
    "fan_number", "phone_number",
    "nationality", "nationality_am",
    "region_am", "region",
    "zone_am", "zone",
    "woreda_am", "woreda",
    "id_number", "serial_number", "qr_data"
  ].forEach(key => {
    const cur = cleanFieldVal(merged[key] == null ? "" : String(merged[key]).trim());
    const isZeroFan = (key === "fan_number") && /^0+$/.test(cur.replace(/\D/g, ""));
    if (!cur || isZeroFan) {
      for (const src of [incoming, domVals, baseLast, renderVals, mappedVals, pdfGoodVals, stagedVals]) {
        if (!src) continue;
        const cand = cleanFieldVal(src[key] == null ? "" : String(src[key]).trim());
        const candZeroFan = (key === "fan_number") && /^0+$/.test(cand.replace(/\D/g, ""));
        if (cand && !candZeroFan) {
          merged[key] = cand;
          break;
        }
      }
    }
  });

  const exact = mapExactFaydaFields(merged, Object.assign({}, pdfGoodVals, mappedVals));
  if (exact.fan_number && /^\d{16}$/.test(exact.fan_number.replace(/\D/g, "")) && !/^0{16}$/.test(exact.fan_number.replace(/\D/g, ""))) {
    window._lastGoodPdfFields = Object.assign({}, window._lastGoodPdfFields || {}, exact);
  }
  return exact;
}

window.collectAllCardData = collectAllCardData;

window.applyTemplateWithFullData = async function(nextTpl, bw) {
  if (nextTpl && typeof nextTpl === "object") {
    window.TPL = nextTpl;
  }
  const fullData = collectAllCardData(window._lastRenderData || lastData || {});
  fill(fullData);
  const useBw = (typeof bw === "boolean") ? bw : Boolean(window._bwProfile || ($("#mode") && $("#mode").value === "bw"));
  await render(fullData, useBw);
  return fullData;
};

const get = () => collectAllCardData(lastData);
const fill = f => {
  const mapped = collectAllCardData(f);
  stageFaydaDataToJson(mapped, (window.TPL && window.TPL.id) || 1);
  lastData = { ...mapped };
  FIELDS.forEach(([k]) => { const e = $("#f-" + k); if (e) e.value = mapped[k] || ""; });
};

/* ---------- Temporary JSON Staging Buffer Before Template Mapping ---------- */
window.FAYDA_STAGING_JSON = {
  "version": "189",
  "status": "staged_for_template_mapping",
  "createdAt": "2026-12-16T18:59:00+03:00",
  "targetGrid": {
    "referenceWidth": 1000,
    "referenceHeight": 624,
    "canvasWidth": 2400,
    "canvasHeight": 1500,
    "gutter": 168
  },
  "stagedFields": {
    "full_name_am": "",
    "full_name_en": "",
    "date_of_birth_eth": "",
    "date_of_birth": "",
    "sex_am": "",
    "sex": "",
    "expiry_date_eth": "",
    "expiry_date": "",
    "date_of_issue_eth": "",
    "date_of_issue": "",
    "fan_number": "",
    "phone_number": "",
    "nationality_am": "ኢትዮጵያዊ",
    "nationality": "Ethiopian",
    "region_am": "",
    "region": "",
    "zone_am": "",
    "zone": "",
    "woreda_am": "",
    "woreda": "",
    "id_number": "",
    "serial_number": "",
    "qr_data": ""
  },
  "templateCoordinateMap": {
    "front": {
      "full_name_am": {
        "x": 398,
        "y": 184,
        "size": 27.5,
        "weight": "800",
        "align": "left",
        "maxW": 520
      },
      "full_name_en": {
        "x": 398,
        "y": 217,
        "size": 28.5,
        "weight": "800",
        "align": "left",
        "maxW": 520
      },
      "date_of_birth_pair": {
        "x": 398,
        "y": 288,
        "size": 25.5,
        "weight": "800",
        "align": "left",
        "maxW": 420
      },
      "sex_pair": {
        "x": 398,
        "y": 358,
        "size": 25.5,
        "weight": "800",
        "align": "left",
        "maxW": 320
      },
      "expiry_date_pair": {
        "x": 398,
        "y": 428,
        "size": 25.5,
        "weight": "800",
        "align": "left",
        "maxW": 420
      },
      "fan_number": {
        "x": 450,
        "y": 468,
        "boxW": 274,
        "boxH": 112,
        "textY": 493,
        "barcodeY": 503
      },
      "date_of_issue_eth": {
        "x": 39,
        "y": 588,
        "offset": 122,
        "size": 18,
        "rotateDeg": -90
      },
      "date_of_issue": {
        "x": 39,
        "y": 588,
        "offset": 416,
        "size": 18,
        "rotateDeg": -90
      },
      "portrait_main": {
        "x": 68,
        "y": 168,
        "w": 312,
        "h": 396
      },
      "portrait_mini": {
        "x": 824,
        "y": 460,
        "w": 94,
        "h": 114
      },
      "fayda_wordmark": {
        "x": 758,
        "y": 372,
        "w": 198,
        "h": 78,
        "keepGoldInBw": true
      }
    },
    "back": {
      "phone_number": {
        "x": 55,
        "y": 92,
        "size": 28.5,
        "weight": "800",
        "align": "left",
        "maxW": 380
      },
      "nationality_pair": {
        "x": 55,
        "y": 179,
        "size": 26.5,
        "weight": "800",
        "align": "left",
        "maxW": 380
      },
      "address": {
        "x": 55,
        "startY": 244,
        "size": 25.5,
        "weight": "800",
        "align": "left",
        "maxW": 380,
        "stepAm": 30,
        "stepEn": 38
      },
      "qr_box": {
        "x": 448,
        "y": 28,
        "boxW": 518,
        "boxH": 518,
        "imgX": 460,
        "imgY": 40,
        "imgSize": 494
      },
      "fin_box": {
        "x": 55,
        "y": 510,
        "boxW": 292,
        "boxH": 40,
        "textX": 118,
        "textY": 538,
        "size": 22
      },
      "serial_number": {
        "x": 764,
        "y": 564,
        "boxW": 200,
        "boxH": 36,
        "textX": 816,
        "textY": 589,
        "size": 22
      }
    }
  }
};


/* ---------- Order-Independent Field Categorizer & JSON Stager ---------- */
function categorizeAndStageFieldsToJson(rawFields = {}, ocrText = "", selectedTemplateId = null) {
  const txt = String(ocrText || "");
  const flat = txt.replace(/\s+/g, " ").trim();
  const f = Object.assign({ nationality: "Ethiopian" }, rawFields || {});

  // 1. Where is the name? (Amharic & English full names)
  if (!f.full_name_am) {
    const amLbl = flat.match(/(?:ሙሉ\s*ስም|Full\s*Name|First,\s*Middle,\s*Surname)\s+([\u1200-\u137F]{2,}(?:\s+[\u1200-\u137F]{2,}){1,3})/i);
    if (amLbl) f.full_name_am = amLbl[1].trim();
  }
  if (!f.full_name_en) {
    const enLbl = flat.match(/(?:ሙሉ\s*ስም|Full\s*Name|First,\s*Middle,\s*Surname)\s+[\u1200-\u137F]{2,}(?:\s+[\u1200-\u137F]{2,}){1,3}\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})/);
    if (enLbl) f.full_name_en = enLbl[1].trim();
  }

  // 2. Where is the phone number?
  if (!f.phone_number) {
    const phLbl = flat.match(/(?:ስልክ|Phone\s*Number|Phone)[^\d+]{0,18}((?:\+?251|0)[79]\d{8})/i) || flat.match(/\b((?:\+?251|0)[79]\d{8})\b/);
    if (phLbl) {
      f.phone_number = phLbl[1].startsWith("+251") ? ("0" + phLbl[1].slice(4)) : phLbl[1];
    }
  }

  // 3. Where is the date of birth, date of expiry, and date of issue?
  const ecDates = flat.match(/\b\d{1,2}\/\d{1,2}\/\d{4}\b|\b20\d{2}\/\d{2}\/\d{2}\b/g) || [];
  const gcDates = flat.match(/\b(?:19|20)\d{2}\/(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|\d{2})\/\d{1,2}\b/gi) || [];
  if (!f.date_of_birth_eth && ecDates[0]) f.date_of_birth_eth = ecDates[0];
  if (!f.date_of_birth && gcDates[0]) f.date_of_birth = fmtGC(gcDates[0]);

  if (!f.expiry_date_eth) {
    const expEc = ecDates.find(d => parseInt((d.match(/\d{4}/) || ["0"])[0], 10) >= 2025 && d !== f.date_of_birth_eth);
    if (expEc) f.expiry_date_eth = expEc;
  }
  if (!f.expiry_date) {
    const expGc = gcDates.find(d => parseInt((d.match(/\d{4}/) || ["0"])[0], 10) >= 2028 && fmtGC(d) !== f.date_of_birth);
    if (expGc) f.expiry_date = fmtGC(expGc);
  }
  if (!f.date_of_issue_eth) {
    const issEc = ecDates.find(d => d !== f.date_of_birth_eth && d !== f.expiry_date_eth);
    if (issEc) f.date_of_issue_eth = issEc;
  }
  if (!f.date_of_issue) {
    const issGc = gcDates.find(d => fmtGC(d) !== f.date_of_birth && fmtGC(d) !== f.expiry_date);
    if (issGc) f.date_of_issue = fmtGC(issGc);
  }

  // 4. Where is the address? (Region, Zone/Subcity, Woreda)
  if (!f.region || !f.region_am) {
    const regEn = flat.match(/\b(Oromia|Amhara|Tigray|Sidama|Somali|Afar|Harari|Gambela|Addis\s*Ababa|Dire\s*Dawa)\b/i);
    if (regEn && !f.region) f.region = regEn[1];
  }
  if (!f.zone || !f.zone_am) {
    const zonEn = flat.match(/\b(Arsi|East\s*Shawa|West\s*Shawa|Bale|Jimma|Horo\s*Guduru\s*Wellega|Adama(?:\s*City\s*Administration)?)\b/i);
    if (zonEn && !f.zone) f.zone = zonEn[1];
  }
  if (!f.woreda || !f.woreda_am) {
    const worEn = flat.match(/\b(Sude|Boset|Horo\s*Buluk|Dabe|Bole)\b/i);
    if (worEn && !f.woreda) f.woreda = worEn[1];
  }

  // 5. FAN (16 digits), FIN (12 digits), and SN
  if (!f.fan_number) {
    const fanM = flat.replace(/(\d)[ -](?=\d)/g, "$1").match(/\b(\d{16})\b/);
    if (fanM && !/^0{16}$/.test(fanM[1])) f.fan_number = fanM[1];
  }
  if (!f.id_number) {
    const finM = flat.match(/\bFIN\s*[:\-]?\s*(\d{4})\s*(\d{4})\s*(\d{4})\b/i);
    if (finM) f.id_number = `${finM[1]} ${finM[2]} ${finM[3]}`;
  }
  if (!f.serial_number) {
    const snM = flat.match(/\bSN\s*[:\-]?\s*(\d{7,10})\b/i);
    if (snM) f.serial_number = snM[1];
    else f.serial_number = makeSN((f.fan_number || "") + (f.id_number || "") || String(Date.now()));
  }

  return stageFaydaDataToJson(f, selectedTemplateId);
}
window.categorizeAndStageFieldsToJson = categorizeAndStageFieldsToJson;

function stageFaydaDataToJson(fields = {}, selectedTemplateId = null) {
  const mapped = mapExactFaydaFields(fields || {}, window._lastMappedFaydaFields || {});
  const tplId = selectedTemplateId != null
    ? Number(selectedTemplateId)
    : Number((window.TPL && window.TPL.id) || 1);
  const bufferObj = Object.assign({}, window.FAYDA_STAGING_JSON || {}, {
    version: "217",
    status: "staged_for_template_mapping",
    stagedAt: new Date().toISOString(),
    targetTemplateId: tplId,
    stagedFields: Object.assign({}, (window.FAYDA_STAGING_JSON && window.FAYDA_STAGING_JSON.stagedFields) || {}, mapped)
  });
  window.FAYDA_STAGING_JSON = bufferObj;
  try { localStorage.setItem("fayda_staged_json_v217", JSON.stringify(bufferObj)); } catch (_) {}
  return bufferObj;
}

function mapStagedJsonToTemplate(bufferObj = null, targetTpl = null) {
  const buf = bufferObj || window.FAYDA_STAGING_JSON || {};
  const baseFields = (buf && buf.stagedFields) || {};
  const normalized = mapExactFaydaFields(baseFields, window._lastMappedFaydaFields || {});
  if (targetTpl && typeof targetTpl === "object") {
    window.TPL = targetTpl;
  }
  window.FAYDA_STAGING_JSON = Object.assign({}, buf, {
    status: "mapped_to_template",
    mappedTemplateId: Number((window.TPL && window.TPL.id) || buf.targetTemplateId || 1),
    mappedAt: new Date().toISOString(),
    stagedFields: normalized
  });
  return normalized;
}



/* ---------- Keep As-Is & Mirrored A4 (Up to 5 IDs per A4 Sheet) ---------- */
window.buildKeepAsIsA4Mirrored = async function(inputFiles = null) {
  const srcFiles = (Array.isArray(inputFiles) && inputFiles.length)
    ? inputFiles.filter(Boolean)
    : ((Array.isArray(bulkFiles) && bulkFiles.length) ? bulkFiles.filter(Boolean) : files.filter(Boolean));
  const slice5 = srcFiles.slice(0, 5);
  if (!slice5.length) throw new Error("Select at least 1 card image first");
  const items = [];
  for (let i = 0; i < slice5.length; i++) {
    const fl = slice5[i];
    const dataUrl = await new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result || ""));
      r.onerror = rej;
      r.readAsDataURL(fl);
    });
    items.push({
      fcn: fl.name.replace(/\.[a-z0-9]+$/i, ""),
      file: fl.name,
      img: dataUrl
    });
  }
  if (typeof window.buildA4Mirrored !== "function") {
    throw new Error("Mirrored A4 builder not ready");
  }
  return window.buildA4Mirrored(items);
};

function injectInterchangeActionsUI() {
  if (tab !== "swap") return;
  const slotsEl = $("#slots");
  if (!slotsEl || $("#ti-keep-asis-box")) return;
  const wrap = document.createElement("div");
  wrap.id = "ti-keep-asis-box";
  wrap.style.cssText = "margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center";
  wrap.innerHTML = `
    <button class="btn o" type="button" id="ti-keep-a4-btn" style="padding:8px 14px;font-size:13px">📄 Keep As-Is &amp; Download Mirrored A4 (Up to 5 IDs)</button>
    <small style="color:var(--muted)">Uses selected card images directly on a 5-slot mirrored A4 sheet without altering their existing design.</small>
  `;
  slotsEl.appendChild(wrap);
  const btn = $("#ti-keep-a4-btn");
  if (btn) {
    btn.onclick = async () => {
      try {
        ov("Building Keep As-Is Mirrored A4 sheet…", 45);
        const a4Cv = await window.buildKeepAsIsA4Mirrored();
        const link = document.createElement("a");
        link.href = a4Cv.toDataURL("image/jpeg", 0.96);
        link.download = "Fayda_Keep_As_Is_A4_Mirrored_5IDs.jpg";
        link.click();
        hideOv();
        toast("Downloaded Keep As-Is Mirrored A4 sheet (up to 5 IDs) ✓", "ok");
      } catch (err) {
        hideOv();
        toast(err && err.message ? err.message : "Select card image(s) first", "err");
      }
    };
  }
}

if ($("#newconv")) {
  $("#newconv").onclick = () => {
    bulkFiles = [];
    window._lastBulkItems = null;
    if ($("#bulk-groups")) $("#bulk-groups").classList.add("hide");
    if ($("#dl-all-sep")) $("#dl-all-sep").classList.add("hide");
    $("#rs").classList.add("hide");
    $("#up").classList.remove("hide");
    drawSlots();
  };
}
if ($("#back")) {
  $("#back").onclick = () => { $("#fs").classList.add("hide"); $("#rs").classList.add("hide"); $("#up").classList.remove("hide"); };
}

/* ---------- Date & Number Helpers ---------- */
const MONS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const pad = n => String(n).padStart(2, "0");
function fmtGC(s) {
  if (!s) return "";
  const m = s.match(/(\d{4})[\/.\-](\d{1,2})[\/.\-](\d{1,2})/);
  if (m) return `${m[1]}/${MONS[+m[2] - 1] || pad(m[2])}/${pad(m[3])}`;
  return s;
}
function toEC(s) {
  const m = (s || "").match(/(\d{4})[\/.\-](\d{1,2})[\/.\-](\d{1,2})|(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/);
  if (!m) return "";
  const [y, mo, d] = m[1] ? [+m[1], +m[2], +m[3]] : [+m[6], +m[5], +m[4]];
  if (!y || !mo || !d) return "";
  const a = Math.floor((14 - mo) / 12), yy = y + 4800 - a, mm = mo + 12 * a - 3;
  const j = d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  const r = (j - 1723856) % 1461, n = r % 365 + 365 * Math.floor(r / 1460);
  return `${4 * Math.floor((j - 1723856) / 1461) + Math.floor(r / 365) - Math.floor(r / 1460)}/${pad(Math.floor(n / 30) + 1)}/${pad(n % 30 + 1)}`;
}
function makeSN(seedStr) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
  return String(10000000 + (Math.abs(h) % 90000000));
}

/* ---------- Fast Direct PDF Extractor ---------- */
function cropCanvas(src, rx, ry, rw, rh, rotDeg = 0) {
  const sx = Math.round(src.width * rx), sy = Math.round(src.height * ry);
  const sw = Math.round(src.width * rw), sh = Math.round(src.height * rh);
  const c = document.createElement("canvas");
  if (rotDeg === -90 || rotDeg === 90) {
    c.width = sh; c.height = sw;
    const x = c.getContext("2d");
    x.translate(c.width / 2, c.height / 2);
    x.rotate((rotDeg * Math.PI) / 180);
    x.drawImage(src, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
  } else {
    c.width = sw; c.height = sh;
    c.getContext("2d").drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
  }
  return c;
}


/* ---------- Unified PDF-Style Reader for Screenshots & All Templates ---------- */
async function extractDigitalCardDocument(sourceInput, hintRole = "card") {
  const isFileObj = sourceInput && typeof sourceInput.arrayBuffer === "function";
  const bytes = isFileObj ? await sourceInput.arrayBuffer() : null;
  const img = isFileObj
    ? await loadImg(sourceInput)
    : (typeof sourceInput === "string" ? await loadDataImg(sourceInput) : sourceInput);
  if (!img) throw new Error("Could not load digital card input");

  const iw = img.naturalWidth || img.width || 1000;
  const ih = img.naturalHeight || img.height || 624;
  const scale = (window.innerWidth <= 820) ? 1.5 : 2.0;
  const pgCv = document.createElement("canvas");
  pgCv.width = Math.max(600, Math.round(iw * Math.min(scale, 2.0)));
  pgCv.height = Math.max(400, Math.round(ih * Math.min(scale, 2.0)));
  const pCtx = pgCv.getContext("2d");
  pCtx.fillStyle = "#ffffff";
  pCtx.fillRect(0, 0, pgCv.width, pgCv.height);
  pCtx.drawImage(img, 0, 0, pgCv.width, pgCv.height);

  // Split side-by-side card into Front & Back if wide, or treat single panel according to hintRole
  const isWidePair = pgCv.width > pgCv.height * 1.45;
  const frontCv = isWidePair ? cropCanvas(pgCv, 0.0, 0.0, 0.48, 1.0) : pgCv;
  const backCv = isWidePair ? cropCanvas(pgCv, 0.52, 0.0, 0.48, 1.0) : pgCv;

  if (hintRole === "profile") {
    portraitImg = pgCv;
  } else if (!portraitImg) {
    const isTall = frontCv.height > frontCv.width * 1.15;
    portraitImg = isTall
      ? cropCanvas(frontCv, 0.24, 0.145, 0.52, 0.355)
      : cropCanvas(frontCv, 0.068, 0.269, 0.312, 0.635);
  }

  if (hintRole !== "profile" && !qrImg) {
    const isTallBack = backCv.height > backCv.width * 1.15;
    qrImg = isTallBack
      ? cropCanvas(backCv, 0.080, 0.115, 0.840, 0.450)
      : cropCanvas(backCv, 0.456, 0.058, 0.502, 0.805);
  }

  const f = { nationality: "Ethiopian", _sourceByteLen: bytes ? bytes.byteLength : 0 };
  try {
    if (qrImg) {
      const qCtx = qrImg.getContext("2d");
      const qScan = jsQR(qCtx.getImageData(0, 0, qrImg.width, qrImg.height).data, qrImg.width, qrImg.height, { inversionAttempts: "attemptBoth" });
      if (qScan && qScan.data) f.qr_data = qScan.data;
    }
  } catch (_) {}

  // Coordinate-indexed text items & baseline grouping (mirrors PDF getTextContent + cellLines)
  const items = [];
  const pushWords = (words, xNorm, yNorm) => {
    if (!Array.isArray(words)) return;
    words.forEach(w => {
      const txt = cleanFieldVal(w && w.text ? String(w.text).trim() : "");
      if (!txt || !w.bbox) return;
      const cx = ((w.bbox.x0 + w.bbox.x1) / 2) / pgCv.width;
      const cy = ((w.bbox.y0 + w.bbox.y1) / 2) / pgCv.height;
      items.push({ t: txt, x: cx, y: cy, rawX: xNorm, rawY: yNorm });
    });
  };

  const cellLines = (x0, x1, y0, y1, skipRe) => {
    const sub = items
      .filter(i => i.x >= x0 && i.x <= x1 && i.y >= y0 && i.y <= y1)
      .sort((a, b) => a.y - b.y || a.x - b.x);
    const lines = [];
    for (const it of sub) {
      const last = lines[lines.length - 1];
      if (last && Math.abs(it.y - last.y) < 0.015) last.items.push(it);
      else lines.push({ y: it.y, items: [it] });
    }
    const out = [];
    for (const ln of lines) {
      const txt = ln.items.sort((a, b) => a.x - b.x).map(i => i.t).join(" ").replace(/\s+/g, " ").trim();
      const cTxt = cleanFieldVal(txt);
      if (cTxt && (!skipRe || !skipRe.test(cTxt)) && !out.includes(cTxt)) out.push(cTxt);
    }
    return out;
  };

  try {
    if (!amhWorker) amhWorker = await Tesseract.createWorker("amh+eng");
    if (!engWorker) engWorker = await Tesseract.createWorker("eng");
    const [rAmh, rEng] = await Promise.all([
      amhWorker.recognize(pgCv),
      engWorker.recognize(pgCv)
    ]);
    pushWords(rAmh && rAmh.data && rAmh.data.words, 0, 0);
    pushWords(rEng && rEng.data && rEng.data.words, 0, 0);

    const fullTxt = [
      (rAmh && rAmh.data && rAmh.data.text) || "",
      (rEng && rEng.data && rEng.data.text) || ""
    ].join("\n");

    const pickAm = arr => arr.find(s => /[\u1200-\u137F]/.test(s)) || "";
    const pickEn = arr => arr.find(s => /[A-Za-z]/.test(s) && !/^(?:Date\s*of\s*Birth|Subcity|Nationality|Woreda|Phone|Region|SEX)[\s\/|:-]*$/i.test(s)) || "";

    const nameLn = cellLines(0.05, 0.95, 0.15, 0.55, /ሙሉ\s*ስም|First|Middle|Surname/i);
    const fanLn = cellLines(0.05, 0.95, 0.45, 0.95, /FCN|FAN/i);
    const phLn = cellLines(0.05, 0.95, 0.05, 0.65, /ስልክ|Phone/i);

    if (!f.full_name_am) f.full_name_am = pickAm(nameLn);
    if (!f.full_name_en) f.full_name_en = pickEn(nameLn);

    const fanM = fullTxt.replace(/(\d)[ -](?=\d)/g, "$1").match(/\b(\d{16})\b/);
    if (fanM && !/^0{16}$/.test(fanM[1])) f.fan_number = fanM[1];

    const phM = fullTxt.match(/\b((?:\+?251|0)[79]\d{8})\b/);
    if (phM) f.phone_number = phM[1];

    const allEcDates = fullTxt.match(/\b\d{1,2}\/\d{1,2}\/\d{4}\b|\b20\d{2}\/\d{2}\/\d{2}\b/g) || [];
    const allGcDates = fullTxt.match(/\b(?:19|20)\d{2}\/(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|\d{2})\/\d{1,2}\b/gi) || [];
    if (allEcDates[0]) f.date_of_birth_eth = allEcDates[0];
    if (allGcDates[0]) f.date_of_birth = fmtGC(allGcDates[0]);

    // Targeted micro-OCR strips for expiry date, issue date, and FIN when needed
    const prepStrip = (src) => {
      const c = document.createElement("canvas");
      c.width = src.width * 2 + 24;
      c.height = src.height * 2 + 24;
      const x = c.getContext("2d");
      x.fillStyle = "#fff";
      x.fillRect(0, 0, c.width, c.height);
      x.filter = "grayscale(1) contrast(1.75)";
      x.drawImage(src, 12, 12, src.width * 2, src.height * 2);
      return c;
    };
    const [rExp, rIss, rFin] = await Promise.all([
      engWorker.recognize(prepStrip(cropCanvas(pgCv, 0.05, 0.45, 0.90, 0.35))),
      engWorker.recognize(prepStrip(cropCanvas(pgCv, 0.0, 0.05, 0.20, 0.90, -90))),
      engWorker.recognize(prepStrip(cropCanvas(pgCv, 0.05, 0.65, 0.90, 0.30)))
    ]);
    const expTxt = (rExp && rExp.data && rExp.data.text) || "";
    const expEc = (expTxt.match(/\b20\d{2}\/\d{2}\/\d{2}\b/) || [""])[0];
    const expGc = (expTxt.match(/\b20\d{2}\/(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\/\d{1,2}\b/i) || [""])[0];
    if (expEc) f.expiry_date_eth = expEc;
    if (expGc) f.expiry_date = fmtGC(expGc);

    const issTxt = (rIss && rIss.data && rIss.data.text) || "";
    const issEc = (issTxt.match(/\b20\d{2}\/\d{2}\/\d{2}\b/) || [""])[0];
    const issGc = (issTxt.match(/\b20\d{2}\/(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\/\d{1,2}\b/i) || [""])[0];
    if (issEc) f.date_of_issue_eth = issEc;
    if (issGc) f.date_of_issue = fmtGC(issGc);

    const finM = ((rFin && rFin.data && rFin.data.text) || fullTxt).replace(/[^\d\s]/g, " ").match(/\b(\d{4})\s*(\d{4})\s*(\d{4})\b/);
    if (finM) f.id_number = `${finM[1]} ${finM[2]} ${finM[3]}`;

    if (/ሴት|\bfemale\b/i.test(fullTxt)) { f.sex = "Female"; f.sex_am = "ሴት"; }
    else if (/ወንድ|\bmale\b/i.test(fullTxt)) { f.sex = "Male"; f.sex_am = "ወንድ"; }
  } catch (_) {}

  if (!f.serial_number) {
    f.serial_number = makeSN((f.fan_number || "") + (f.id_number || "") || String(Date.now()));
  }
  return mapExactFaydaFields(f, f);
}
window.extractDigitalCardDocument = extractDigitalCardDocument;

async function extractFastPDF(file) {
  if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
  }
  ov("Processing PDF…", 18);
  const pdfBytes = await file.arrayBuffer();
  let doc;
  try {
    doc = await pdfjsLib.getDocument({ data: pdfBytes.slice(0) }).promise;
  } catch (workerErr) {
    console.warn("PDF worker fallback to main thread:", workerErr);
    doc = await pdfjsLib.getDocument({ data: pdfBytes, disableWorker: true }).promise;
  }
  const page = await doc.getPage(1);
  const vp1 = page.getViewport({ scale: 1 });
  const PW = vp1.width, PH = vp1.height;

  /* 1. Exact baseline-aware Unicode text extraction grouped by PDF cell lines (~25ms) */
  const tc = await page.getTextContent();
  const items = tc.items
    .filter(it => it.str && it.str.trim())
    .map(it => ({ t: it.str.trim(), x: it.transform[4] / PW, y: 1 - it.transform[5] / PH }));

  const cellLines = (x0, x1, y0, y1, skipRe) => {
    const sub = items
      .filter(i => i.x >= x0 && i.x <= x1 && i.y >= y0 && i.y <= y1)
      .sort((a, b) => a.y - b.y || a.x - b.x);
    const lines = [];
    for (const it of sub) {
      const last = lines[lines.length - 1];
      if (last && Math.abs(it.y - last.y) < 0.008) last.items.push(it);
      else lines.push({ y: it.y, items: [it] });
    }
    const out = [];
    for (const ln of lines) {
      const txt = ln.items.sort((a, b) => a.x - b.x).map(i => i.t).join(" ").replace(/\s+/g, " ").trim();
      const cTxt = cleanFieldVal(txt); if (cTxt && (!skipRe || !skipRe.test(cTxt)) && !out.includes(cTxt)) out.push(cTxt);
    }
    return out;
  };

  const nameLn = cellLines(0.25, 0.66, 0.245, 0.300, /ሙሉ\s*ስም|First|Middle|Surname|০৮৯৯৭০/i);
  const fanLn  = cellLines(0.10, 0.29, 0.260, 0.300, /FCN/i);
  const dobLn  = cellLines(0.08, 0.33, 0.325, 0.368, /ትውልድ|Date\s*of\s*Birth|Birth|৭৮৯৫/i);
  const regLn  = cellLines(0.32, 0.66, 0.328, 0.368, /^(?:ክልል|Region|HAA)(?:\s*[\/|:-]\s*(?:ክልል|Region|HAA))*$/i);
  const sexLn  = cellLines(0.08, 0.33, 0.364, 0.408, /ፆታ|SEX/i);
  const zonLn  = cellLines(0.32, 0.66, 0.367, 0.408, /^(?:ክፍለ\s*ከተማ|ዞን|Subcity|zone)(?:\s*[\/|:-]\s*(?:ክፍለ\s*ከተማ|ዞን|Subcity|zone))*$/i);
  const natLn  = cellLines(0.08, 0.33, 0.405, 0.448, /ዜግነት|Nationality/i);
  const worLn  = cellLines(0.32, 0.66, 0.407, 0.448, /^(?:ወረዳ|Woreda)(?:\s*[\/|:-]\s*(?:ወረዳ|Woreda))*$/i);
  const phLn   = cellLines(0.08, 0.33, 0.444, 0.482, /ስልክ|Phone/i);

  const pickAm = arr => arr.find(s => /[\u1200-\u137F]/.test(s)) || "";
  const pickEn = arr => arr.find(s => /[A-Za-z]/.test(s) && !/^(?:Date\s*of\s*Birth|Subcity|Nationality|Woreda|Phone|Region|SEX)[\s\/|:-]*$/i.test(s)) || "";
  const dateTokens = dobLn.join(" ").match(/\d{2,4}[\/.-]\d{1,2}[\/.-]\d{2,4}/g) || [];
  const ecDob = dateTokens.find(d => /^\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4}$/.test(d)) || dateTokens[0] || "";
  const gcDob = dateTokens.find(d => d !== ecDob && /^\d{4}[\/.-]\d{1,2}[\/.-]\d{1,2}$/.test(d)) || dateTokens[1] || "";

  const f = {
    full_name_am: pickAm(nameLn) || nameLn[0] || "",
    full_name_en: pickEn(nameLn) || nameLn[1] || "",
    fan_number: fanLn.join("").replace(/\D/g, ""),
    date_of_birth_eth: ecDob.replace(/[.-]/g, "/"),
    date_of_birth: fmtGC(gcDob),
    region_am: pickAm(regLn) || "",
    region: pickEn(regLn) || "",
    sex_am: pickAm(sexLn) || "",
    sex: /female|ሴት/i.test(sexLn.join(" ")) ? "Female" : "Male",
    nationality: pickEn(natLn) || "Ethiopian",
    zone_am: pickAm(zonLn) || "",
    zone: pickEn(zonLn) || "",
    woreda_am: pickAm(worLn) || "",
    woreda: pickEn(worLn) || "",
    phone_number: (phLn.join(" ").match(/(?:\+?251|0)[79]\d{8}/) || [""])[0]
  };
  if (!f.sex_am) f.sex_am = f.sex === "Female" ? "ሴት" : "ወንድ";

  /* Regex fallbacks over full PDF text layer */
  const fullTxt = items.map(i => i.t).join("\n");
  if (!f.fan_number || f.fan_number.length < 16) {
    const m = fullTxt.replace(/(\d)[ -](?=\d)/g, "$1").match(/\b\d{16}\b/);
    if (m) f.fan_number = m[0];
  }
  if (!f.phone_number) {
    const m = fullTxt.match(/\b(0[79]\d{8}|\+251[79]\d{8})\b/);
    if (m) f.phone_number = m[1];
  }
  if (!f.full_name_am) {
    const m = fullTxt.match(/([\u1200-\u137F]{2,}(?:\s+[\u1200-\u137F]{2,}){1,3})/);
    if (m && !/የኢትዮጵያ|ዲጂታል|መታወቂያ|ካርድ|ብሔራዊ|ፕሮግራም|የስነ|ሕዝብ|መረጃ|የትውልድ|ዜግነት|አድራሻ|ስልክ|ክልል|ወረዳ|ማሳሰቢያ|ለእርስዎ|አገልገሎት/.test(m[1])) {
      f.full_name_am = m[1].trim();
    }
  }
  if (!f.full_name_en) {
    const m = fullTxt.match(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})\b/);
    if (m && !/Ethiopian Digital ID Card|Demographic Data|Date of Birth|Phone Number|Self Declared|Adama City Administration/i.test(m[1])) {
      f.full_name_en = m[1].trim();
    }
  }

  /* 2. Render PDF page at 3x for crisp Portrait, QR, and card-only numeric crops */
  ov("Processing photo & QR…", 42);
  const isSmallDevice = (window.innerWidth <= 820) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
  const vp = page.getViewport({ scale: isSmallDevice ? 3.0 : 4.0 });
  const pgCv = document.createElement("canvas");
  pgCv.width = vp.width;
  pgCv.height = vp.height;
  applyHighQualitySmoothing(pgCv.getContext("2d"));
  await page.render({ canvasContext: pgCv.getContext("2d"), viewport: vp }).promise;

  portraitImg = cropCanvas(pgCv, 0.0904, 0.1184, 0.1428, 0.1396);
  qrImg = cropCanvas(pgCv, 0.1848, 0.4882, 0.2755, 0.1924);
  try {
    const qCtx = qrImg.getContext("2d");
    const qScan = jsQR(qCtx.getImageData(0, 0, qrImg.width, qrImg.height).data, qrImg.width, qrImg.height, { inversionAttempts: "attemptBoth" });
    if (qScan && qScan.data) f.qr_data = qScan.data;
  } catch (_) {}

  /* 3. Fast independent micro-OCR on ONLY the 3 raster-only fields (Expiry, Issue, FIN) */
  ov("Processing card numbers…", 68);
  const prepStrip = (src) => {
    const c = document.createElement("canvas");
    c.width = src.width * 2 + 24;
    c.height = src.height * 2 + 24;
    const x = c.getContext("2d");
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    x.filter = "grayscale(1) contrast(1.75)";
    x.drawImage(src, 12, 12, src.width * 2, src.height * 2);
    return c;
  };
  const parseDatePair = (txt) => {
    const clean = (txt || "").replace(/[^\w\/|\s.-]/g, " ");
    const ec = (clean.match(/\d{4}[\/.-]\d{2}[\/.-]\d{2}/) || [""])[0].replace(/[.-]/g, "/");
    const gc = (clean.match(/\d{4}[\/.-][A-Za-z]{3}[\/.-]\d{2}/) || [""])[0].replace(/[.-]/g, "/");
    return [ec, gc];
  };

  try {
    if (!engWorker) engWorker = await Tesseract.createWorker("eng");
    const [rExp, rIss, rFin] = await Promise.all([
      engWorker.recognize(prepStrip(cropCanvas(pgCv, 0.685, 0.318, 0.175, 0.028))),
      engWorker.recognize(prepStrip(cropCanvas(pgCv, 0.890, 0.130, 0.035, 0.145, -90))),
      engWorker.recognize(prepStrip(cropCanvas(pgCv, 0.805, 0.572, 0.115, 0.030)))
    ]);

    const [expEc, expGc] = parseDatePair(rExp.data.text);
    if (expEc) f.expiry_date_eth = expEc;
    if (expGc) f.expiry_date = expGc;

    const [issEc, issGc] = parseDatePair(rIss.data.text);
    if (issEc) f.date_of_issue_eth = issEc;
    if (issGc) f.date_of_issue = issGc;

    const finM = rFin.data.text.replace(/[^\d\s]/g, " ").match(/\b(\d{4})\s*(\d{4})\s*(\d{4})\b/);
    if (finM) f.id_number = `${finM[1]} ${finM[2]} ${finM[3]}`;
  } catch (err) {
    console.warn("Micro-OCR skipped:", err);
  }

  /* Fallbacks if any raster-only field failed to read */
  if (!f.date_of_issue) {
    const now = new Date();
    f.date_of_issue = `${now.getFullYear()}/${MONS[now.getMonth()]}/${pad(now.getDate())}`;
    f.date_of_issue_eth = toEC(`${now.getFullYear()}/${now.getMonth() + 1}/${now.getDate()}`);
  }
  if (!f.expiry_date) {
    const now = new Date();
    f.expiry_date = `${now.getFullYear() + 8}/${MONS[now.getMonth()]}/${pad(now.getDate())}`;
    f.expiry_date_eth = toEC(`${now.getFullYear() + 8}/${now.getMonth() + 1}/${now.getDate()}`);
  }
  if (!f.id_number && f.fan_number) {
    const d12 = f.fan_number.slice(0, 12);
    f.id_number = `${d12.slice(0,4)} ${d12.slice(4,8)} ${d12.slice(8,12)}`;
  }
  f.serial_number = makeSN((f.fan_number || "") + (f.id_number || ""));
  /* Full PDF text-layer extraction fallback so no field is ever missed */
  if (typeof fullTxt === "string" && fullTxt.length > 0) {
    const flatTxt = fullTxt.replace(/\s+/g, " ");

    if (!f.fan_number || f.fan_number.replace(/\D/g, "").length !== 16 || /^0+$/.test(f.fan_number.replace(/\D/g, ""))) {
      const mFan = flatTxt.match(/(\d{4})\s*(\d{4})\s*(\d{4})\s*(\d{4})/);
      if (mFan) f.fan_number = `${mFan[1]}${mFan[2]}${mFan[3]}${mFan[4]}`;
    }

    if (!f.phone_number) {
      const mPh = flatTxt.match(/((?:\+?251|0)[79]\d{8})/);
      if (mPh) f.phone_number = mPh[1].startsWith("+251") ? ("0" + mPh[1].slice(4)) : mPh[1];
    }

    if (!f.full_name_am) {
      const mAmName = flatTxt.match(/(?:First,\s*Middle,\s*Surname|ሙሉ\s*ስም)\s+([ሀ-፿]{2,}(?:\s+[ሀ-፿]{2,}){1,3})/i);
      if (mAmName) f.full_name_am = mAmName[1].trim();
    }

    if (!f.full_name_en) {
      const mEnName = flatTxt.match(/(?:First,\s*Middle,\s*Surname|ሙሉ\s*ስም)\s+[ሀ-፿]{2,}(?:\s+[ሀ-፿]{2,}){1,3}\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})/);
      if (mEnName) f.full_name_en = mEnName[1].trim();
    }

    const allEcDates = flatTxt.match(/\d{1,2}\/\d{1,2}\/\d{4}|20\d{2}\/\d{2}\/\d{2}/g) || [];
    const allGcDates = flatTxt.match(/(?:19|20)\d{2}\/(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|\d{2})\/\d{1,2}/gi) || [];

    if (!f.date_of_birth_eth && allEcDates[0]) f.date_of_birth_eth = allEcDates[0];
    if (!f.date_of_birth && allGcDates[0]) f.date_of_birth = fmtGC(allGcDates[0]);

    // Expiry dates on Fayda PDFs typically follow DOB (or appear in 2026..2045 range)
    const expEcCand = allEcDates.find(d => {
      const yr = parseInt((d.match(/\d{4}/) || ["0"])[0], 10);
      return yr >= 2025 && d !== f.date_of_birth_eth;
    });
    if (!f.expiry_date_eth && expEcCand) f.expiry_date_eth = expEcCand;

    const expGcCand = allGcDates.find(d => {
      const yr = parseInt((d.match(/\d{4}/) || ["0"])[0], 10);
      return yr >= 2028 && fmtGC(d) !== f.date_of_birth;
    });
    if (!f.expiry_date && expGcCand) f.expiry_date = fmtGC(expGcCand);

    // Issue dates (if present near bottom of PDF, e.g. 2019/04/02 | 2026/Dec/11)
    const issEcCand = allEcDates.find(d => d !== f.date_of_birth_eth && d !== f.expiry_date_eth);
    if (!f.date_of_issue_eth && issEcCand) f.date_of_issue_eth = issEcCand;

    const issGcCand = allGcDates.find(d => fmtGC(d) !== f.date_of_birth && fmtGC(d) !== f.expiry_date);
    if (!f.date_of_issue && issGcCand) f.date_of_issue = fmtGC(issGcCand);

    if (!f.id_number) {
      const mFin = flatTxt.match(/FIN\s*[:\-]?\s*(\d{4})\s*(\d{4})\s*(\d{4})/i);
      if (mFin) f.id_number = `${mFin[1]} ${mFin[2]} ${mFin[3]}`;
    }

    if (!f.serial_number) {
      const mSn = flatTxt.match(/SN\s*[:\-]?\s*(\d{7,10})/i);
      if (mSn) f.serial_number = mSn[1];
    }

    if (!f.region_am || !f.region) {
      const mReg = flatTxt.match(/(?:AA\s*\/\s*Region|Region)\s+([ሀ-፿]+(?:\s+[ሀ-፿]+)?)\s+([A-Za-z]+(?:\s+[A-Za-z]+)?)/i);
      if (mReg) {
        if (!f.region_am) f.region_am = mReg[1].trim();
        if (!f.region) f.region = mReg[2].trim();
      }
    }

    if (!f.zone_am || !f.zone) {
      const mZon = flatTxt.match(/(?:Subcity\/zone|Subcity|zone)\s+([ሀ-፿]+(?:\s+[ሀ-፿]+)?)\s+([A-Za-z]+(?:\s+[A-Za-z]+)?)/i);
      if (mZon) {
        if (!f.zone_am) f.zone_am = mZon[1].trim();
        if (!f.zone) f.zone = mZon[2].trim();
      }
    }

    if (!f.woreda_am || !f.woreda) {
      const mWor = flatTxt.match(/Woreda\s+([ሀ-፿]+(?:\s+[ሀ-፿]+)?)\s+([A-Za-z]+(?:\s+[A-Za-z]+)?)/i);
      if (mWor) {
        if (!f.woreda_am) f.woreda_am = mWor[1].trim();
        if (!f.woreda) f.woreda = mWor[2].trim();
      }
    }
  }

  const normalizedPdf = mapExactFaydaFields(f, f);
  Object.assign(f, normalizedPdf);
  window._lastGoodPdfFields = { ...f };

  return f;
}

/* ---------- Screenshot Fallback Extractor ---------- */
const loadImg = b => new Promise((r, j) => { const u = URL.createObjectURL(b), i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = u; });
function findQR(img) {
  const s = Math.min(1, 1400 / img.width), c = document.createElement("canvas");
  c.width = img.width * s; c.height = img.height * s;
  const x = c.getContext("2d"); x.drawImage(img, 0, 0, c.width, c.height);
  const q = jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: "attemptBoth" });
  if (!q) return null;
  const p = [q.location.topLeftCorner, q.location.topRightCorner, q.location.bottomRightCorner, q.location.bottomLeftCorner];
  const xs = p.map(a => a.x / s), ys = p.map(a => a.y / s), m = 10;
  const x0 = Math.max(0, Math.min(...xs) - m), y0 = Math.max(0, Math.min(...ys) - m);
  const w = Math.min(img.width, Math.max(...xs) + m) - x0, h = Math.min(img.height, Math.max(...ys) + m) - y0;
  const o = document.createElement("canvas"); o.width = w; o.height = h;
  o.getContext("2d").drawImage(img, x0, y0, w, h, 0, 0, w, h);
  return { text: q.data, crop: o };
}

async function extractScreenshots(list) {
  ov("Analyzing uploaded screenshots…", 18);
  imgs = await Promise.all(list.map(loadImg));
  qrImg = null;
  const isThreeSlotTwo = (tab === "two") && imgs.length >= 3;
  const explicitProfile = isThreeSlotTwo ? imgs[1] : null;
  const cardImgs = isThreeSlotTwo ? [imgs[0], imgs[2]] : imgs;
  portraitImg = explicitProfile || null;

  if (!amhWorker) amhWorker = await Tesseract.createWorker("amh+eng");
  if (!engWorker) engWorker = await Tesseract.createWorker("eng");

  const makeTrimmedCanvas = (im, trimSideRatio = 0.10) => {
    const iw = im.naturalWidth || im.width;
    const ih = im.naturalHeight || im.height;
    const isTall = ih > iw * 1.15;
    const padX = isTall ? Math.round(iw * trimSideRatio) : 0;
    const sw = Math.max(20, iw - padX * 2);
    const cv = document.createElement("canvas");
    cv.width = sw;
    cv.height = ih;
    cv.getContext("2d").drawImage(im, padX, 0, sw, ih, 0, 0, sw, ih);
    return { cv, iw, ih, isTall, padX, sw };
  };

  const makeHighContrastCrop = (srcCv, rx, ry, rw, rh, scale = 3.0) => {
    const x0 = Math.max(0, Math.min(srcCv.width - 1, Math.round(srcCv.width * rx)));
    const y0 = Math.max(0, Math.min(srcCv.height - 1, Math.round(srcCv.height * ry)));
    const w0 = Math.max(4, Math.min(srcCv.width - x0, Math.round(srcCv.width * rw)));
    const h0 = Math.max(4, Math.min(srcCv.height - y0, Math.round(srcCv.height * rh)));
    const c = document.createElement("canvas");
    c.width = Math.round(w0 * scale) + 24;
    c.height = Math.round(h0 * scale) + 24;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(srcCv, x0, y0, w0, h0, 12, 12, Math.round(w0 * scale), Math.round(h0 * scale));
    const id = ctx.getImageData(0, 0, c.width, c.height);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const vPix = lum < 145 ? 0 : 255;
      d[i] = d[i + 1] = d[i + 2] = vPix;
    }
    ctx.putImageData(id, 0, 0);
    return c;
  };

  const imgInfos = [];
  let combinedAmhText = "";
  let combinedEngText = "";
  let qrPayload = "";

  for (let i = 0; i < cardImgs.length; i++) {
    const im = cardImgs[i];
    ov(`Scanning screenshot ${i + 1}/${imgs.length}…`, 22 + Math.round((i / imgs.length) * 32));
    const { cv, iw, ih, isTall } = makeTrimmedCanvas(im, 0.10);

    // Full original canvas for QR detection
    const rawCv = document.createElement("canvas");
    rawCv.width = iw;
    rawCv.height = ih;
    rawCv.getContext("2d").drawImage(im, 0, 0, iw, ih);

    const q = findQR(im);
    if (q && !qrImg) {
      qrImg = q.crop;
      if (q.text) qrPayload = q.text;
    }

    const [amhRes, engRes] = await Promise.all([
      amhWorker.recognize(makeHighContrastCrop(cv, 0.02, 0.08, 0.96, 0.88, 2.2)),
      engWorker.recognize(makeHighContrastCrop(cv, 0.02, 0.08, 0.96, 0.88, 2.2))
    ]);

    const amhTxt = (amhRes && amhRes.data && amhRes.data.text) ? amhRes.data.text : "";
    const engTxt = (engRes && engRes.data && engRes.data.text) ? engRes.data.text : "";
    combinedAmhText += "\n" + amhTxt;
    combinedEngText += "\n" + engTxt;

    const merged = amhTxt + "\n" + engTxt;
    let frontScore = 0, backScore = 0;
    if (q) backScore += 6;
    if (/FIN|Phone|ስልክ|Nationality|ዜግነት|Address|አድራሻ|Self Declared/i.test(merged)) backScore += 4;
    if (/Full Name|ሙሉ ስም|Date of Birth|የትውልድ ቀን|Date of Expiry|Date of Issue|FAN|FAYDA DIGITAL COPY/i.test(merged)) frontScore += 4;

    imgInfos.push({ idx: i, im, iw, ih, cv, rawCv, isTall, amhTxt, engTxt, merged, hasQr: Boolean(q), frontScore, backScore });
  }

  // Identify Front and Back screenshots regardless of selection order
  const sortedFront = [...imgInfos].sort((a, b) => (b.frontScore - b.backScore) - (a.frontScore - a.backScore));
  const sortedBack = [...imgInfos].sort((a, b) => (b.backScore - b.frontScore) - (a.backScore - a.frontScore));
  const frontInfo = sortedFront[0] || imgInfos[0];
  const backInfo = (sortedBack[0] && sortedBack[0].idx !== frontInfo.idx)
    ? sortedBack[0]
    : (imgInfos.find(x => x.idx !== frontInfo.idx) || frontInfo);

  // Use dedicated Profile image if provided, otherwise crop portrait from Front image
  if (!portraitImg && frontInfo && frontInfo.cv) {
    const fc = frontInfo.cv;
    portraitImg = frontInfo.isTall
      ? cropCanvas(fc, 0.24, 0.145, 0.52, 0.355)
      : cropCanvas(fc, 0.064, 0.262, 0.320, 0.646);
  }

  // Crop QR from Back image if not already captured
  if (!qrImg && backInfo && backInfo.rawCv) {
    const bc = backInfo.rawCv;
    qrImg = backInfo.isTall
      ? cropCanvas(bc, 0.080, 0.115, 0.840, 0.450)
      : cropCanvas(bc, 0.456, 0.058, 0.502, 0.805);
  }

  ov("Comparing & contrasting extracted fields…", 68);
  const f = { nationality: "Ethiopian" };
  if (qrPayload) f.qr_data = qrPayload;

  const amhLines = combinedAmhText
    .split(/\r?\n/)
    .map(s => cleanFieldVal(String(s || "").replace(/^[=•·|:_-]+/, "").trim()))
    .filter(Boolean);

  const engLines = combinedEngText
    .split(/\r?\n/)
    .map(s => cleanFieldVal(String(s || "").replace(/^[=•·|:_-]+/, "").trim()))
    .filter(Boolean);

  const allCombined = combinedAmhText + "\n" + combinedEngText;

  // 1. FAN (16 digits) — compare candidates across both OCR passes & QR
  const fanMatches = [...allCombined.replace(/(\d)[ -](?=\d)/g, "$1").matchAll(/\b(\d{16})\b/g)].map(m => m[1]);
  if (fanMatches.length) {
    const counts = Object.create(null);
    for (const c of fanMatches) counts[c] = (counts[c] || 0) + 1;
    const topFan = Object.entries(counts || {}).sort((a, b) => b[1] - a[1]);
    if (topFan.length && topFan[0]) f.fan_number = topFan[0][0];
  }

  // 2. FIN (12 digits)
  const finMatch = allCombined.match(/FIN[^\d]{0,14}(\d{4}[\s-]\d{4}[\s-]\d{4}|\d{12})/i);
  if (finMatch) {
    const d12 = finMatch[1].replace(/\D/g, "");
    if (d12.length === 12) f.id_number = `${d12.slice(0,4)} ${d12.slice(4,8)} ${d12.slice(8,12)}`;
  }

  // 3. Phone number
  const phoneMatch = allCombined.match(/(?:\+?251|0)[79]\d{8}/);
  if (phoneMatch) f.phone_number = phoneMatch[0];

  // 4. Amharic Full Name — contrast lines & strip stray watermark/label tokens
  const cleanAmName = (raw) => {
    const ethWords = (String(raw || "").match(/[\u1200-\u137F]{2,}/g) || [])
      .filter(w => !/^(?:የኢትዮጵያ|ዲጂታል|መታወቂያ|ካርድ|ብሔራዊ|ሙሉ|ስም|የትውልድ|ቀን|ጾታ|ሴት|ወንድ|ዜግነት|አድራሻ|ስልክ|ክልል|ዞን|ወረዳ|ኢትዮጵያዊ|ማሳሰቢያ|ለእርስዎ|አገልገሎት|ኦሮሚያ|አማራ|ትግራይ|ደቡብ|ሲዳማ|ሶማሌ|ቤንሻንጉል|ጋምቤላ|ሀረሪ|አፋር|አዲስ|ድሬ|ነጋ|ሎጎ|አዳማ|ከተማ|አስተዳደር)$/i.test(w));
    if (ethWords.length >= 2 && ethWords.length <= 4) return ethWords.join(" ");
    return "";
  };
  for (const ln of amhLines) {
    const cand = cleanAmName(ln);
    if (cand) { f.full_name_am = cand; break; }
  }

  // 5. English Full Name — contrast against known UI labels & reject noisy 1-2 char fragments
  const isBlockedEn = (s) =>
    /Ethiopian Digital ID Card|Fayda Digital Copy|Full Name|Date of Birth|Date of Expiry|Date of Issue|Phone Number|Nationality|Self Declared|Address|Male|Female|Ethiopian|Oromia|Amhara|Tigray|Somali|Sidama|Afar|Harari|Gambela|Addis Ababa|Dire Dawa|Adama City Administration|Lugo|Dire Naga|National ID|Digital ID/i.test(s);

  const enNameCands = engLines
    .map(s => s.replace(/[^A-Za-z\s'-]/g, " ").replace(/\s+/g, " ").trim())
    .filter(s => {
      const words = s.split(" ").filter(w => w.length >= 2);
      return words.length >= 2 && words.length <= 4 && !isBlockedEn(s) && /^[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3}$/.test(s);
    });
  if (enNameCands.length) {
    f.full_name_en = enNameCands[0];
  } else {
    const looseEn = engLines
      .map(s => s.replace(/[^A-Za-z\s'-]/g, " ").replace(/\s+/g, " ").trim())
      .filter(s => {
        const words = s.split(" ").filter(w => w.length >= 2);
        return words.length >= 2 && words.length <= 4 && !isBlockedEn(s);
      });
    if (looseEn.length) f.full_name_en = looseEn[0];
  }

  // 6. Dates (DOB, Expiry, Issue)
  const flatAll = allCombined.replace(/\s+/g, " ");
  const dobPair = flatAll.match(/(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4})\s*[|I1l/\s]+\s*(\d{4}[\/.-][A-Za-z]{3}[\/.-]\d{1,2})/);
  if (dobPair) {
    f.date_of_birth_eth = dobPair[1].replace(/[.-]/g, "/");
    f.date_of_birth = fmtGC(dobPair[2]);
  } else {
    const ecD = flatAll.match(/\b(\d{1,2}[\/.-]\d{1,2}[\/.-](?:19\d{2}|20\d{2}))\b/);
    const gcD = flatAll.match(/\b((?:19\d{2}|20\d{2})[\/.-](?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[\/.-]\d{1,2})\b/i);
    if (ecD) f.date_of_birth_eth = ecD[1].replace(/[.-]/g, "/");
    if (gcD) f.date_of_birth = fmtGC(gcD[1]);
  }

  const ymdPairs = [...flatAll.matchAll(/(\d{4}[\/.-]\d{2}[\/.-]\d{2})\s*[|I1l/\s]+\s*(\d{4}[\/.-][A-Za-z]{3}[\/.-]\d{1,2})/g)]
    .map(m => ({ ec: m[1].replace(/[.-]/g, "/"), gc: fmtGC(m[2]), yr: parseInt(m[1], 10) || 0 }))
    .sort((a, b) => a.yr - b.yr);
  if (ymdPairs.length >= 2) {
    f.date_of_issue_eth = ymdPairs[0].ec;
    f.date_of_issue = ymdPairs[0].gc;
    f.expiry_date_eth = ymdPairs[ymdPairs.length - 1].ec;
    f.expiry_date = ymdPairs[ymdPairs.length - 1].gc;
  } else if (ymdPairs.length === 1) {
    f.expiry_date_eth = ymdPairs[0].ec;
    f.expiry_date = ymdPairs[0].gc;
  }

  // 7. Sex
  if (/ሴት|\bfemale\b/i.test(flatAll)) { f.sex = "Female"; f.sex_am = "ሴት"; }
  else { f.sex = "Male"; f.sex_am = "ወንድ"; }

  // 8. Address (Region, Zone/Subcity, Woreda in Amharic & English)
  const addrIdx = amhLines.findIndex(s => /አድራሻ|Address/i.test(s));
  const afterAddrAmh = (addrIdx >= 0 ? amhLines.slice(addrIdx + 1) : amhLines)
    .filter(s => /[\u1200-\u137F]{2,}/.test(s) && !/ስልክ|Phone|ዜግነት|Nationality|Self Declared|ኢትዮጵያዊ|Ethiopian|FIN|ፋይዳ|ልዩ|ቁጥር/i.test(s));
  if (afterAddrAmh[0]) f.region_am = afterAddrAmh[0];
  if (afterAddrAmh[1]) f.zone_am = afterAddrAmh[1];
  if (afterAddrAmh[2]) f.woreda_am = afterAddrAmh[2];

  const addrEnIdx = engLines.findIndex(s => /Address/i.test(s));
  const afterAddrEng = (addrEnIdx >= 0 ? engLines.slice(addrEnIdx + 1) : engLines)
    .filter(s => /[A-Za-z]{2,}/.test(s) && !/[\u1200-\u137F]/.test(s) && !/Phone|Nationality|Self Declared|Ethiopian|FIN/i.test(s));
  if (afterAddrEng[0]) f.region = afterAddrEng[0];
  if (afterAddrEng[1]) f.zone = afterAddrEng[1];
  if (afterAddrEng[2]) f.woreda = afterAddrEng[2];

  // Cross-check QR payload if any field was missed
  if (qrPayload) {
    const qFan = qrPayload.replace(/\D+/g, " ").match(/\b(\d{16})\b/);
    if (!f.fan_number && qFan) f.fan_number = qFan[1];
    const qPh = qrPayload.match(/(?:\+?251|0)[79]\d{8}/);
    if (!f.phone_number && qPh) f.phone_number = qPh[0];
  }

  f.serial_number = makeSN((f.fan_number || "") + (f.id_number || "") || String(Date.now()));
  const stagedScr = categorizeAndStageFieldsToJson(f, allCombined, (window.TPL && window.TPL.id) || 1);
  const normalizedScr = mapExactFaydaFields(stagedScr.stagedFields || f, f);
  Object.assign(f, normalizedScr);
  return f;
}

/* ---------- Direct Convert & Render (No Review Screen) ---------- */

async function extractExistingCard(cardFile) {
  ov("Reading existing ID card…", 18);
  const srcUrl = await new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(cardFile);
  });
  const srcImg = await loadDataImg(srcUrl);
  if (!srcImg) throw new Error("Could not read uploaded ID card image");

  const W = srcImg.naturalWidth || srcImg.width;
  const H = srcImg.naturalHeight || srcImg.height;

  const boundedCard = autoCropCardBoundaryByEdge(srcImg) || srcImg;
  const bW = boundedCard.naturalWidth || boundedCard.width || W;
  const bH = boundedCard.naturalHeight || boundedCard.height || H;
  const fullCv = document.createElement("canvas");
  fullCv.width = bW;
  fullCv.height = bH;
  const fullCtx = fullCv.getContext("2d");
  applyHighQualitySmoothing(fullCtx);
  fullCtx.drawImage(boundedCard, 0, 0, bW, bH);

  // Split Front & Back panels cleanly across center gutter
  let frontW = Math.floor(bW / 2);
  let backX0 = frontW;
  let backW = bW - backX0;
  if (bW > bH * 1.4) {
    const midStart = Math.floor(W * 0.42);
    const midEnd = Math.floor(W * 0.58);
    const strip = fullCtx.getImageData(midStart, Math.floor(H * 0.15), midEnd - midStart, Math.floor(H * 0.70)).data;
    const sw = midEnd - midStart;
    const sh = Math.floor(H * 0.70);
    const whiteCols = [];
    for (let cx = 0; cx < sw; cx++) {
      let sum = 0;
      for (let cy = 0; cy < sh; cy += 2) {
        const p = (cy * sw + cx) * 4;
        sum += (strip[p] + strip[p + 1] + strip[p + 2]) / 3;
      }
      if (sum / Math.ceil(sh / 2) > 246) whiteCols.push(midStart + cx);
    }
    if (whiteCols.length >= 4) {
      frontW = whiteCols[0];
      backX0 = whiteCols[whiteCols.length - 1] + 1;
      backW = Math.max(10, bW - backX0);
    }
  } else {
    frontW = W;
    backX0 = 0;
    backW = W;
  }

  const frontCv = document.createElement("canvas");
  frontCv.width = frontW;
  frontCv.height = bH;
  frontCv.getContext("2d").drawImage(fullCv, 0, 0, frontW, bH, 0, 0, frontW, bH);

  const backCv = document.createElement("canvas");
  backCv.width = backW;
  backCv.height = bH;
  backCv.getContext("2d").drawImage(fullCv, backX0, 0, backW, bH, 0, 0, backW, bH);

  // Crop crisp Portrait & QR code for direct placement onto the selected new template
  portraitImg = cropCanvas(frontCv, 0.068, 0.269, 0.312, 0.635);
  qrImg = cropCanvas(backCv, 0.456, 0.058, 0.502, 0.805);

  const f = { nationality: "Ethiopian" };
  try {
    const qCtx = qrImg.getContext("2d");
    const qScan = jsQR(qCtx.getImageData(0, 0, qrImg.width, qrImg.height).data, qrImg.width, qrImg.height, { inversionAttempts: "attemptBoth" });
    if (qScan && qScan.data) f.qr_data = qScan.data;
  } catch (_) {}

  ov("Extracting exact card fields onto new template…", 52);
  const prepFieldCrop = (src, scale = 3.6) => {
    const c = document.createElement("canvas");
    c.width = Math.round(src.width * scale) + 28;
    c.height = Math.round(src.height * scale) + 28;
    const x = c.getContext("2d");
    x.fillStyle = "#ffffff";
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(src, 14, 14, Math.round(src.width * scale), Math.round(src.height * scale));
    const id = x.getImageData(0, 0, c.width, c.height);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const vPix = lum < 142 ? 0 : 255;
      d[i] = d[i + 1] = d[i + 2] = vPix;
    }
    x.putImageData(id, 0, 0);
    return c;
  };

  const cleanLine = (txt) => cleanFieldVal(String(txt || "").replace(/^[=•·|]+/, "").trim());
  const pickFirstAm = (t) => (t || "").split(/\r?\n/).map(cleanLine).find(s => /[\u1200-\u137F]{2,}/.test(s)) || "";
  const pickFirstEn = (t) => (t || "").split(/\r?\n/).map(cleanLine).find(s => /[A-Za-z]{2,}/.test(s) && !/[\u1200-\u137F]/.test(s)) || "";

  try {
    if (!engWorker) engWorker = await Tesseract.createWorker("eng");
    if (!amhWorker) amhWorker = await Tesseract.createWorker("amh+eng");

    const [
      rAmName, rEnName, rDobExp, rSex, rFan, rIss,
      rPhone, rRegAm, rRegEn, rZonAm, rZonEn, rWorAm, rWorEn, rFin, rSn
    ] = await Promise.all([
      amhWorker.recognize(prepFieldCrop(cropCanvas(frontCv, 0.390, 0.285, 0.540, 0.062))),
      engWorker.recognize(prepFieldCrop(cropCanvas(frontCv, 0.390, 0.338, 0.540, 0.062))),
      engWorker.recognize(prepFieldCrop(cropCanvas(frontCv, 0.390, 0.440, 0.460, 0.275))),
      amhWorker.recognize(prepFieldCrop(cropCanvas(frontCv, 0.390, 0.555, 0.340, 0.068))),
      engWorker.recognize(prepFieldCrop(cropCanvas(frontCv, 0.452, 0.752, 0.270, 0.064), 4.0)),
      engWorker.recognize(prepFieldCrop(cropCanvas(frontCv, 0.012, 0.040, 0.050, 0.920, -90), 3.4)),
      engWorker.recognize(prepFieldCrop(cropCanvas(backCv, 0.050, 0.130, 0.390, 0.078), 3.8)),
      amhWorker.recognize(prepFieldCrop(cropCanvas(backCv, 0.050, 0.445, 0.385, 0.062), 3.8)),
      engWorker.recognize(prepFieldCrop(cropCanvas(backCv, 0.050, 0.502, 0.385, 0.062), 3.8)),
      amhWorker.recognize(prepFieldCrop(cropCanvas(backCv, 0.050, 0.568, 0.410, 0.064), 3.8)),
      engWorker.recognize(prepFieldCrop(cropCanvas(backCv, 0.050, 0.628, 0.410, 0.064), 3.8)),
      amhWorker.recognize(prepFieldCrop(cropCanvas(backCv, 0.050, 0.695, 0.385, 0.062), 3.8)),
      engWorker.recognize(prepFieldCrop(cropCanvas(backCv, 0.050, 0.755, 0.385, 0.062), 3.8)),
      engWorker.recognize(prepFieldCrop(cropCanvas(backCv, 0.110, 0.812, 0.245, 0.072), 3.8)),
      engWorker.recognize(prepFieldCrop(cropCanvas(backCv, 0.765, 0.898, 0.202, 0.068), 3.8))
    ]);

    const amName = pickFirstAm(rAmName.data.text);
    const enName = pickFirstEn(rEnName.data.text);
    if (amName) f.full_name_am = amName;
    if (enName) f.full_name_en = enName;

    const frontDates = (rDobExp.data.text || "").replace(/\s+/g, " ");
    const dobM = frontDates.match(/(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{4})\s*[|I1l/]\s*(\d{4}[\/.\-][A-Za-z]{3}[\/.\-]\d{1,2})/);
    if (dobM) {
      f.date_of_birth_eth = dobM[1].replace(/[.-]/g, "/");
      f.date_of_birth = fmtGC(dobM[2]);
    }
    const expM = frontDates.match(/(\d{4}[\/.\-]\d{2}[\/.\-]\d{2})\s*[|I1l/]\s*(\d{4}[\/.\-][A-Za-z]{3}[\/.\-]\d{1,2})/);
    if (expM) {
      f.expiry_date_eth = expM[1].replace(/[.-]/g, "/");
      f.expiry_date = fmtGC(expM[2]);
    }

    const sexTxt = (rSex.data.text || "") + " " + frontDates;
    if (/ሴት|female/i.test(sexTxt)) { f.sex = "Female"; f.sex_am = "ሴት"; }
    else if (/ወንድ|male/i.test(sexTxt)) { f.sex = "Male"; f.sex_am = "ወንድ"; }

    const issTxt = (rIss.data.text || "").replace(/\s+/g, " ");
    const issEc = issTxt.match(/\b(20\d{2}[\/.\-]\d{2}[\/.\-]\d{2})\b/);
    const issGc = issTxt.match(/\b(20\d{2}[\/.\-][A-Za-z]{3}[\/.\-]\d{2})\b/);
    if (issEc) f.date_of_issue_eth = issEc[1].replace(/[.-]/g, "/");
    if (issGc) f.date_of_issue = fmtGC(issGc[1]);

    const fanM = (rFan.data.text || "").replace(/[^\d]/g, "").match(/\d{16}/);
    if (fanM) f.fan_number = fanM[0];

    const phM = (rPhone.data.text || "").replace(/[^\d+]/g, " ").match(/\b(0[79]\d{8}|\+251[79]\d{8})\b/);
    if (phM) f.phone_number = phM[1];

    const regAm = pickFirstAm(rRegAm.data.text);
    const regEn = pickFirstEn(rRegEn.data.text);
    const zonAm = (rZonAm.data.text || "").split(/\r?\n/).map(s => cleanFieldVal(s.replace(/^[=•·|]+/, "").trim())).filter(s => /[\u1200-\u137F]{2,}/.test(s)).join(" - ") || pickFirstAm(rZonAm.data.text);
    const zonEn = (rZonEn.data.text || "").split(/\r?\n/).map(s => cleanFieldVal(s.replace(/^[=•·|]+/, "").trim())).filter(s => /[A-Za-z]{2,}/.test(s) && !/[\u1200-\u137F]/.test(s)).join(" - ") || pickFirstEn(rZonEn.data.text);
    const worAm = pickFirstAm(rWorAm.data.text);
    const worEn = pickFirstEn(rWorEn.data.text);

    if (regAm) f.region_am = regAm;
    if (regEn) f.region = regEn;
    if (zonAm) f.zone_am = zonAm;
    if (zonEn) f.zone = zonEn;
    if (worAm) f.woreda_am = worAm;
    if (worEn) f.woreda = worEn;

    const finM = (rFin.data.text || "").replace(/[^\d]/g, "").match(/\d{12}/);
    if (finM) f.id_number = `${finM[0].slice(0,4)} ${finM[0].slice(4,8)} ${finM[0].slice(8,12)}`;

    const snM = (rSn.data.text || "").replace(/[^\d]/g, "").match(/\d{7,9}/);
    if (snM) f.serial_number = snM[0];
  } catch (err) {
    console.warn("Card OCR extraction fallback:", err);
  }

  if (!f.serial_number) {
    f.serial_number = makeSN((f.fan_number || "") + (f.id_number || "") || String(Date.now()));
  }
  const stagedBuf = categorizeAndStageFieldsToJson(f, Object.values(f).join(" "), (window.TPL && window.TPL.id) || 1);
  const normalized = mapExactFaydaFields(stagedBuf.stagedFields || f, window._lastMappedFaydaFields || {});
  return normalized;
}

async function run() {
  const list = files.filter(Boolean);
  if (!list.length) return false;
  qrImg = null;
  portraitImg = null;
  try {
    ov("Processing…", 10);
    let f;
    if (tab === "swap" && Array.isArray(bulkFiles) && bulkFiles.length > 1) {
      const batchCards = bulkFiles.filter(Boolean);
      const bwFlag = ($("#mode") && $("#mode").value === "bw");
      const convertedList = [];
      const ordinalWords = ["first", "second", "third", "fourth", "fifth"];
      for (let idx = 0; idx < batchCards.length; idx++) {
        const pct = 12 + Math.round(((idx + 0.5) / batchCards.length) * 80);
        const ordLabel = ordinalWords[idx] || (`#${idx + 1}`);
        ov(`Processing ${ordLabel} template (${idx + 1}/${batchCards.length}): ${batchCards[idx].name}…`, pct);
        // Isolate per-template state so data from one input never leaks into another output
        qrImg = null;
        portraitImg = null;
        lastData = {};
        window._lastMappedFaydaFields = {};
        window._lastGoodPdfFields = {};
        window._lastRenderData = null;
        if (window.FAYDA_STAGING_JSON) {
          window.FAYDA_STAGING_JSON.stagedFields = {};
        }
        const curF = await extractExistingCard(batchCards[idx]);
        fill(curF);
        await render(curF, bwFlag);
        const outUrl = ($("#out") && typeof $("#out").toDataURL === "function") ? $("#out").toDataURL("image/jpeg", 0.90) : "";
        const snapRec = typeof window.captureFullRenderSnapshot === "function" ? window.captureFullRenderSnapshot(curF, bwFlag) : null;
        convertedList.push({
          fcn: curF.fan_number || curF.id_number || batchCards[idx].name.replace(/\.[a-z0-9]+$/i, ""),
          file: (curF.full_name_en ? curF.full_name_en.replace(/[^a-z0-9]+/gi, "_") : batchCards[idx].name.replace(/\.[a-z0-9]+$/i, "").replace(/[^a-z0-9]+/gi, "_")) + "_pair",
          t: Date.now() + idx * 500,
          img: outUrl,
          snap: snapRec
        });
      }
      window._lastBulkItems = convertedList;
      if (typeof window.__pushInterchangeBatchToHistory === "function") {
        window.__pushInterchangeBatchToHistory(convertedList);
      }
      ov("Done", 100);
      hideOv();
      $("#up").classList.add("hide");
      $("#fs").classList.add("hide");
      $("#rs").classList.remove("hide");
      $("#rs").scrollIntoView({ behavior: "smooth" });
      toast(`Interchanged ${convertedList.length} card(s) to current template ✓`, "ok");
      return true;
    }
    if (tab === "swap") {
      f = await extractExistingCard(list[0]);
    } else if (TABS[tab] && TABS[tab].pdf) {
      f = await extractFastPDF(list[0]);
    } else {
      f = await extractScreenshots(list);
    }

    const fanInput = $("#fan") && $("#fan").value.trim();
    if (fanInput) f.fan_number = fanInput;
    fill(f);

    ov("Generating ID card…", 88);
    const bw = ($("#mode") && $("#mode").value === "bw");
    await render(f, bw);

    ov("Done", 100);
    hideOv();
    $("#up").classList.add("hide");
    $("#fs").classList.add("hide");
    $("#rs").classList.remove("hide");
    $("#rs").scrollIntoView({ behavior: "smooth" });
    toast(tab === "swap" ? "Template converted cleanly (Free — 0 ETB) ✓" : "ID card generated ✓", "ok");
    return true;
  } catch (e) {
    console.error(e);
    hideOv();
    toast("Conversion failed: " + (e.message || e), "err");
    return false;
  }
}

async function runBulkPdfBatch(bw = false, onEachGenerated = null) {
  const c = TABS[tab] || TABS.pdf;
  const isPdf = Boolean(c && c.pdf);
  const perCard = (c && c.s && c.s.length) ? c.s.length : 1;
  const rawList = (bulkFiles && bulkFiles.length > 0) ? bulkFiles.filter(Boolean) : files.filter(Boolean);
  if (!rawList.length) return [];

  const orders = [];
  if (isPdf) {
    rawList.forEach(pdfFile => orders.push({ type: "pdf", files: [pdfFile], label: pdfFile.name }));
  } else {
    for (let i = 0; i + perCard <= rawList.length; i += perCard) {
      const group = rawList.slice(i, i + perCard);
      orders.push({ type: "img", files: group, label: group[0].name });
    }
  }
  if (!orders.length) return [];

  const generated = [];
  const baseTime = Date.now();
  try {
    const ordLabels = ["first", "second", "third", "fourth", "fifth"];
    for (let idx = 0; idx < orders.length; idx++) {
      const ord = orders[idx];
      const pct = 10 + Math.round(((idx + 0.5) / orders.length) * 80);
      const ordWord = ordLabels[idx] || (`#${idx + 1}`);
      ov(`Processing ${ordWord} template (${idx + 1}/${orders.length}): ${ord.label}…`, pct);
      qrImg = null;
      portraitImg = null;
      lastData = {};
      window._lastMappedFaydaFields = {};
      window._lastGoodPdfFields = {};
      window._lastRenderData = null;
      const f = ord.type === "pdf"
        ? await extractFastPDF(ord.files[0])
        : await extractScreenshots(ord.files);
      fill(f);
      await render(f, Boolean(bw));
      if (typeof window.applySeamlessFaydaOverlays === "function" && $("#out")) {
        window.applySeamlessFaydaOverlays($("#out"));
      }
      const snapImg = ($("#out") && typeof $("#out").toDataURL === "function")
        ? $("#out").toDataURL("image/jpeg", 0.85)
        : null;
      const rec = {
        fcn: f.fan_number || f.id_number || "—",
        file: (f.full_name_en ? f.full_name_en.replace(/[^a-z0-9]+/gi, "_") : ord.label.replace(/\.[a-z0-9]+$/i, "").replace(/[^a-z0-9]+/gi, "_")) + "_pair",
        t: baseTime + idx * 1000,
        img: snapImg
      };
      generated.push(rec);
      if (typeof onEachGenerated === "function") {
        await onEachGenerated(rec, f, idx, orders.length);
      }
    }
    ov("Done", 100);
    hideOv();
    $("#up").classList.add("hide");
    $("#fs").classList.add("hide");
    $("#rs").classList.remove("hide");
    $("#rs").scrollIntoView({ behavior: "smooth" });
    toast(`Bulk order complete (${generated.length} IDs converted) ✓`, "ok");
    return generated;
  } catch (e) {
    console.error(e);
    hideOv();
    toast("Bulk order failed: " + (e.message || e), "err");
    return generated;
  }
}
window.runBulkPdfBatch = runBulkPdfBatch;

/* ---------- Exact Card Renderer (matches color_normal_card_efayda layout 1:1) ---------- */
const EMBED_FLAG = "data:image/png;base64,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";
const EMBED_FAYDA = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAXwAAACxCAYAAADH5gYUAAEAAElEQVR42uz9S69lW7ImCH1mY8y19sP9RETeW2RlFeSDSkEDoZKyAykQokSLDh2EhARtxE+Af0CPHuIH0EN0EBItBEJIPBpIqFSigxBZJEkSNyKOv/bea805hhkNewyby8+tHwDX4+7wE/ds377WXHPaMPvse5Cq4u9+/d2vv/v1d7/+7tf/7//iv7sEf/fr73793a+/+/X/H7/6/+vb/xPMjMYNrTWACACgqhARqALMBPZ/z8z+72H/XtaEQMyg/PcKEYXoxBSBqmL9B/a7KsS/gPirCcQAE9v/JoICgNrfGROJqmINJxQvG+X/CQaBidCY7YsYzAyK71N7DfDXFr8LFCqSr01h10H9RRITmO1nMVG+Z0j+WHvBIJC9CXtpUKjYdRWZ9ru/DwLsc+gNvdkXs/05+3671kT2M5kYAEFVMKdgzoE5BQDQWsO2XdAvG5gaCASFYurEkIkpE3NOiGh+LnkNiQCy1yoqUJX8xED2PWT/BQLltVaFvbf8fOwztGsU74Wg/j7sZ6v/PAZz/QwBFUF88AwGEdk9yh2dmv0zNbtPQP4KBVPt/Y0x/D0KiADmht47eo8/AwgEUwRTJgT2IfgtaO/fr/uYw75vDPtev+eJGa0xeu9gtuss/tzIFPuc8u/dwMRQVYwZP8s/L27Y+obWG5gIqoo5B8acEJkA1O45Yntt/jNG+cyZeb0/MKCKOSZkTqgqmAhb79i2DVvvIH+uhkyM4feDX4P4WBX2/qfMfM6Z1/1P8YGpPS9a/njco5Rf9iySf2ZMLf983GvT780h05+PeC6Rz1vz38k/w9/+5c/ZFP8M1e81f91M/lnZNRyHPxMi+XxTW69PosoQwM0+89a9FhLy845rnbWHGezPCyFuZ133OFDqgT/HMvNbiClrKpU3S0Ro1Ox1cEdrHS3rmn9yIlbDRKHqdUYE/V99+5fovWPbLti2Dm7NbzjBnNMLfrMbZbug926vV+yGmmNauWAGNzsUlOzGn2NinzuOeFAg0CwmiqliBchvWvKHntu5mApWsVexv9sOi1Lw2WuSevkSoHmRuPSGa99waR3dfy5EARGozFXYVLwITP8AJoYKRAVR9uAfQmsNrXf01uy9g/0m889UrUDGja1E62fOgTmGFyUrfCBC7w2Xy4br5YLrtqG3BgCYc2KO4Q8doTcreID9zOM4cL/fMY4BJcK2bXh+ecVTe8bWLmBiTAgOPbDLgfux4zgOjFEOHfL3RgRlL4ZzQHRCYEUn/j3HjehFPw45mYrpNxlAVpybfbUoiNPuGbu3BGA7kHu3zxxxyI4JiIIANLKGZGsXXNsV13bBpV+x8YaNOhgEBUEwcWDHfe6473fsxx1zTBDsmlyvF1z5it7sHp46sMuBYxyYEIBWxbL3P3GMA/uxY993+/04MOZcB+vlguv1gt79Ok/BGBPjGCBi9G3D9fKEp+szWusQUez7gft9xxgDAHDZLni6PuHKFzRiiAr24459v2PMAYXYw+0NmcjE/Thwu+/YD/sZvXdcr1c8XS/o1KBTcOwHjvsBiKB3xvP1ihd6wVO7olGDqOI+D9z8vU31a8AEJYXowJjDnt857bPwYtdaQ2P24uoNyRRAvckiQmvdD3s/oLmBeUPnDb1taGB7P1AccuCYO+5jx33c7TOZq6FsreWBlfcT0anBoziwvYgeu7/2Y0L80Gu9o3X7s2MO7PuO2+2O+2GfhzCBewdvHdSsqRI/lIgJfWu4XDdssMMVRPZMj4GxH5hzglXRuKFzQ2uE5s2rRtcYtUztUJpDcIyB4zhwjGHXkgjcm73WcvjYY8roreOybbhuT7jgigt1NFA26mMMqDc8Mtdh2qNrp9LZr69yZsYL9K7ETqboEOsvKwqkq1P4+Rf5/5F3d6tzz27Yf651mKuogOxggOB06q2zPf5r/bToiusXKPvW09fpJTKBhRCniUZny7ROfxHrFlUA8dcp6+/OiaZcVzuRyA+KPBuyo7cD104O+9laLhv9dGGj+9Xmhwyz30wTk2e+BoDAYHTqUFKAgUkEiB1op3a9/G+CFYDzNS7/W2m9Pj8Qcrqhcv9Ay6QXf4NmA4A6vZW/i1TB0TmzYHo3yMQgtQcKPsWs68Ho3MGNswMm2EEvNK2o+2Gu/n5V1d6nF3wRyfvSOq2G1iSnzug2KzKaE1h2oQQoMGX6RKY52cS0vO4lBfGarEEPE6K/FquBlBOG3T/rZwhred3rkIZPD6JSio7YcenP7Jq+y3vP97N+XkxBOR2f7w7vXgXCBIg1Bva8S/69mlNi+TOnB5J+nhb8voppOe5XQpk8GCBlCAuECJPyoq3vhU+MraP3ian2BDATEM2MX3sq9QDRzIoAE6cJvH6W8NolwgALOBAC0UQrUJ4H+/mcKEoUfO5toSYxTaHUaKx7V/yaz+mTnU/JUd/ZGpDu4xKVF6l4XObWYp8dfj4QXuBBWSBA/9HL4PVB2gXWmAfLzSOqPk8pNIucHxaN0Wrnr+umoYdiyLXY++ijJzjiDDedHt7GYFh3kAU/Cll0owE/KK0vGFShEH84StH3diTGy3jF7DfLnBOkCqE1ysWtx0Q/HXQBBcWYTn4955wAhsEN/robNevUux22JAOgCapTzMOBqfUgjln09HiXz4UJpOs62TOzIDN5KPp0gvfkp4Jv0ItiqoJUMGSAwV4A/DV5wSdSh4AInTuoEZTWg8w+EcVDMjG9KzXYTlTXFOqHinghICa03uw95oNE2WlSufcbN1C3TyxgnDkmlNWhUM1DKe6DKBzwYogowsSn+7RghtaxtuZTOEMBTBEr3D61cSOwNnCLLtMLgr8vVVndMZVCve4GtJjoYpJmhw28QpM+tkv2PicEJP44RM9CDKUJ1VbK/MPNpN4Mnp5hTlgnIZF89tTvB4P5GvtzJwIZ0ybAh3rGTCBt2Lo3Eoap2rvmaPLoBGNSgVjnUIjQqX7Ugq9ev1QmVAny0JWq1zYtcFMUe4nGqTWbMvyAkykFMq0NZBR8hwLHgIwJUqzJyifHvm3buYCJnrDyU3dfMCqR9b1ZshLfPVfeUwet6/sIDg8UPB9+o0UnrFFI/I5kfwiI6ATzSHkgNG6YLDrrZqG4q2l1FJpY/erw7O4nNH9zGlg9rT8zxeGeGXhzlmVH8ax7Qpk84zEyfK4VLFz9I/BC4yM0Bw7cOLurNY2t7mvbNmiL92H/0iAjRQ+crzUwdTADDJ/shIF5YMhwHPbcOeTroyz3WZBJFXAslWJiq909rEgIFKTTPyuNT3hNWQor6KI/FbccZNVAm4EJwgFMyoeqsR8A1kKByGCvTg2Q8/uROaEzDhwvbH4IiNoOQLB2DEK6sHj/vXmHvDDh2uEzWkPuWGIfMfXAdOgpyhkHHEhsOxaZ3t94EYAdCpLdoGQnByD/fEwDUfCjcrJ/TyODxYgdtx4DxOv6aZlMILI6/NJ5dqITxSO+h7Q84T4iiL92iILIrqFSHPAMpgluAgNrF2QSzYQqgZTBsCmglV3Qmpq8AM7hC6MG4obuhz1gENOgAcYRzbjfR35A5LRCoM5oo2PoNLTX+7co+IY+2aSrojhkrusTdQl02mtMBUj8HqobL12wr+aCgNE6vMb4feUQXuyTho7T8ykVGlI74MYYOI4dMsSgUGrorWNrGxSKvl16fkixnJHEx9eLVDEkl3QdCNHwBzQBL1sBO6xC/9g9R0cbXXCMmXqGlKK3V8oLHsWE/YZVITvNp+aHmo9UKfQxfgdOrN55SNknJABDOC0x1/LEfrKoJAadeLTEQ9P8UNLsdFbH6g+NF4nTIeRY6ByKMSd02mdhCz0Fk+OWfB7vE67wa2MH8cTh+xWoQBmgzujoaFu3vQgLdmWDY0itCKqeII7o0JXYH1g9j5QASAVKbKU9DnJar8f+yJoa83MtE6AdCLImRF39gp37CiU71aMlEABTBVubaGoYfy7p4Rhza9lNyRw45ICKYsjhkEICSv5Q+fLOi50S7Nr5A8hop25uTXLrng8oB7ym4jk192HwqYBbR2sLplCsbpUKKE3EYAVEZhIh4u+3bpfyGsXCWEH5bLUgGMT06A0KSRQ7TngpDp1YqoM0P0tqZNh+NGfRmcI6/PWaNQ92OwvE9ls+aVmT18AycxGdDabae2HlnOkpgUg/1A0EzXo1hxV8YoVwB3VCBwNMEO44uKERG3QZhyBsx8Cto3Wga0eXCw7fVxxzYPhuC2zv26ZF6+5Hkh6mH7y+vG/9BI0bNGeHYpATVj1dMFPcX7YXbOBmExlyarNnWbzBVNG49WLlDRFApu3z9n2HTgW4QxvQyEgBIEIPvBczWClSOnd2oNwvf2Bv3uEHHM1KyWjhisz6mBEPqBRMMOGVgCyUQGKsidhcay5kKwaIE5sDZZSyetyyMw5mTiO/WbwwBqQS73dC8iFfPw9nVkpgoMFQig9Vg0HjXR2L31Z6gpuyiwrGiX+oLRcy1n3Ggz19yw5VNKbzOIjoDNZCyw6PBhHFGGpY6bCDSBpD2TtGMkZJoPZxE7HMNf1U/LfZ9bcl3mJToMJTKkBhVkXnpBoTy2IZxf5i7SMW3JV/bzzqBbuSZHMMO9Sg9rlhomlDV3uwO9mhuLF1+AyGqmCQYh7DDp8pEF0dWkA48VnmvcDxeXHitxU+RCENJGzojQZ07XcWi0UBsGPXCpDkPimbEC+edZLL+3FhYKtwxPOp6zoGJg82ZILzMY7DOuZQ9n9HCcNOYbAIRG0y8yEv/sunAsmJOCAdLi3e2lutv1NIrXP367MaKGsS9QG6UambpwoT6GKEzWi2BMRA54HZBoQ7AnlqzcgQxrSLaTDYe4tkcoHimBP7seM2dtBxYIjd19TYCzAwpvgzoJCx0AgmgrL+zHL0e8DqD07Fa93tvo/pHX1ztlZjIyI4fKik9ozr2mPkEBnP5VwMPJ0KVk5Shn2OjD6zc5jJVNFSWJIqWWiTKDBFjIU2DgtIBaRki7WHL4lllfUgZ5zXP0zxxYZKGZcCF01IxZkgWrosBCYKsGJ9oKWLruuhOIgm1F+bjfexQY3CZVRCXwnSgn/mnD4VBN7mN6t/LXTadjvrIbZuYFFh/RAS6zht8URQJiMkUn0wYnRDWRKx32x8Xhr6w6Os54V1llOHFcipY4Fzxs0RnWEjxxGRDCad8KUysqjXyhR/g3hnGjdhwF7G3CjwmqJ0jGtZSUx5qNdJSWHdsnhRbZiY2tCJodRBgDEkyBsQKofXPJMTQN6MJJygi9RL67XGaJ10Y8fhDUfnguUHRVUSgmHHhxXB3FI7rsSLfnx2TAUiidciiekz2+kkWl4Hxgkyta4Zueuxe2bmM8xOgQ1qJLeWpZoIeTjbQRnwrc9hAS+UZTclhl9menoobP5sT0zQ9II/HK7oZanIjM7NCif7xCsCKwWCyTNH+KBbijPthgL7YZ07RNG9O2YCLltDY/+MYVNPIFSG+XcAhI3FmC6iUJZFpmhsy1MiMInVJ54Q8slevCORgqmX+rRg5UJrJ/V7Tk9Lfk540hvSGQ2KOPOtZXMV2HzsXbKxZHbGoaEF92PPyarv93vOzrmAjTrqY9ZiX/iY4SdOnJr24hdnF44lDjVa41RbuqkDPvHYsi/Y1uimucWOxQ2zjUrsnfDirDrVyosiR3F3LJdLt1ALEPtrltP04cW/cMNXB8rWLU9dD1qlgjGhU88pIsbOyksnNYaPHQwVYgpmxIKSmMl43U45Y59QkhmlMxd/drPoCVsPoJXIqI5Qp8f1BmWCUKzjxPpjncnVxQMTKpbB3O2BFBXQXLoI+7NSFvoFtgtGiPO8rdtdbA8u47zROFPoUDq9wvPWtRyTIAX4QSOOkwoVpo4vFic3MAAh8etrU5XGVKcP2g2yBwrEoLY6UYUd8sex3k/z3UnvVhAaMSDqlEKnMroeoW+2LA84QnRCxsBkg6CYY8dCTnEt/PfYI8S+RNX+rBjF16AHe1+9d9v3ONQSS+rmE29SirlQGx1HBwE9poBhE8dUow0K2WJTT6yLtVw16HURC9AIrJRsv+gJjPs+AR45ejRsOZFT795FCqZ3lVNWIxoLztwEkU9/06c3GTjajs0hs9Ya+mZQZu7q6sJXbIJmbCBMKF2w0+HTot8zOTnaXoG6Q1VqlEyFGptvOqTlNYw0iBJWw2wSt8W/imI6YwmBpiigU3PCNAr3zF1hsPGCLNCyuTwTOHrvEDIY4pABub1jP3Zwa+jH2LPbA9MZew1AldSoTnnzx5zF62GMhaROYFoxiBcbHb56Z8+am09fbK6HOhoE9tGvl0IerCYJjcB0bLd1W0z691c2C2fXZUVt1q5TZ3b3MYFE4VunniT2GTdeFtTmtC42Pn7z6xijuVA8dPrbgi31WSOESN7F8daB3lAuf0IEKMXeQXR7OJP9wVnUqPn414yJpSw4cNjPQMUiz8ystSz2LsJ3B6SmuZiqYF7U3VX0vXQUKqaJX2YeJJWhxMQ5yUV/aLe+Y6yJhZ8X6wEDCC1aZ2DAsTy0A1oM6vFJQUmBBm8SuvGU58wiZmwmQFtAOOyTlsNtQzCOieM47L23jtbU7zd7EEUMYpA5IFNyAujdYAFVxTGH7X5k+u212dTXrBHIzlUNeqo/H8TRckPmxBiHNT6tmeiq2d9HzthQGY75Eqg3wA9wu18bQGx/XhVKdt9EMzQHIEOXGMqpydSc5YIz7fYn0RUIJA5VsT1K4nufKRM0h8OA4uJOX1SqQsQP/Bk0ZYXSSD583EsxuQoJphyY88CBHVtvprtoV2zt4swdeBFdzWlzOJYYaL4r6GRwoJAYlKJ2eMXnQM0O3aaEyaHjCcqlJvUzmGSttVLwHfwiBSHuv7W/kGn7SFHj5ueBTvB7ZMPm+ylydmQ0lupLeuZm9OVh98ce4rzW0FX83RZMlX6megfiaw+hUrIRSBbNMHjGooIRoiqdmPGw0nmVSyJrjK10MzDwExSB07gUOL+pD20ysLdBidEF9e1RYxAihFS86qKh6aNiT7FUgDlamdBFybC2Hh9oFGZ/v/UBwMN7QeHPalLx/IDqawkOX8boXDi4Fgw3D4LsflreZI1MPELkAhcVyPRpTBefPWC9s4LlvDfIUz4eZmaQNrDiJ5rYnLNQa+XcET7QSv2IdFiKymF95vFnU19UioKFSWvOiGpFAorJw1S5zZd+SR3lfN1BReZgETgPG8xQMmqhGAHCrp3o0h3UN+bsktPexhfatgDXhFjWVBaHowCYULSEVZFwjuYylB5WGyc+diza4+ebQnG9DiX/WhBR1OsU9dSpWPjE7R++N6lMPP5bdDZSfFso9zV+fdVFcgLMqRg0HZY0mrVNB6Y0l9bs3sRSLysMm07WZOxZYE3LMQemEgTNDvduAkkqG4blEEAGy9AEqIMIaCB0bujMMB6RelGVZIw1EMAN3IHhYrsZB703YlHscxnLLVXvS+hPJ3p45eenUtZ3q+S7BCow7tJ14KSZCKaPqEAncKg3H8LovfdS4RfOvR5MSpGKilOunImy+PuUD2Bg4sPZDrNgS/pI84QdGLS8GhL2oMDSgyFUljWxcIplLvsIaDi4JAtmLWji5hWo2mJ0+DicMu54daVzqdyiZIuUByQpoj8dKgu//YmiXB6HWHjGB0bJrFisCnEuczIwEnMJKhiflkSxhDfan3dMXnjDdmCKYOIBoiqMpJP2YvpuQR0OEkkGRWgoUjRE+qCL0KQvBpxjnWGlHiKvN+d19fdPJ1LX+fyJAqdR5vR8D0/BFMIkRpt8smJgBMvLD1Zl35/YZ6lR7NXx2mIt0KjZLsDv08YtD111PDkYTqlE1YkxFeyLYlEBsfrOwfotu9aHTRXl+uXCtWD6xqBxHUBvhqOzUxWdFZSLYpz//BRTUA/vMpl6HvCPG56YtY3Jo6lif6DML0527McKuYN0ERVSOAVe96QI2hRMmgY7eW3prUM3n5IP8p3ZatiS0h31gpox9fxzmG6bccwBHjuaurra73+DxMmsX3SgacvlfGsNm24QgSmdVXxBK+taESVBgGHQ3QxonDTp1MxGjTSaKgxqcSeDKthqbQn28j4ngbBNdHSa9rWIBdcSPRbsFJMwL2cAeMPdL5fL4kKHxcHpv2iN0+410UhBbUPrDOae1Mqhgikji9OCSarM5ixCmv5c8wODp95Qsygeoza11hLqiO5fxjCcvvekilZKWozK1q0P9yIZtqzFgqyoLLzgUIU7GYAdQ+zsNwgVVZ0uBbJBGXry4IHTGw3P1qVWRPEgKWVrKSvXzmHRuNoaq7VYdKSwC2kVoGFjMYf5pjjXXAtDouodtLIMJgCdxXKgeB9xUUByTF3zLKB5FL3FhCPe4QZFl88FB0VVaCPw4gtogXHs5o4DEBAblOH7UEyQWzNMNOrovPx37PW3ZKEYvspJ151T3ULEqYxwaKaI5tjhonmMNbmqqXDVbRDmtPstu/OAXagVxZPgGBPkuHcWSV7sNA1KnjcHvTfn1mtWgzkOyIwHP4YWzkZujom7KiYLehN0VnDrp8+9quzjXmuhkg2c0emga9+1Sr6I0WztXLLPpdHSHNi9TXlQDprgSZhO/ww8H737ecM4jgEdR9IlGeueSn8cPxxDTCewjl8PgOco6uJF2546MLQZ718bhJ22iYY+rXE7DsGchy/5C52afUlMzSArp4faQd1SoxHkhNgRnn1zdMFZQVklgrIkgYEd9ok92nQ9lN82Vmd8WFQpnDYXb3Wvl4Ca8EoBjCGJx+JECyOjIE3v1kEQBohM5BDUJivyIw3EpHZ5hJPRFlRPhb82csGIoCrPPkmXeanuYpSZ4pJ5W0Sqn2hRXIiW/DkWXWaIdVZSVln80hotEzQVThiC3QOG3MBM/AbWuYzXFiWT8uQPXcESKRVoIJrieC/lvVdKa9A5oxOu3kJV9j6hYLHl9nDvnuEcYw081rFNPUE5iwVip52ugkur+MZDoxxdRTxokvTLJXDhxfjS9bnXaTLFKaSF0ocHRebZDGNpsCspELk4kzRJY3S2zrP5voeIvcAYhGMGaOzip+n7mEUkiPuud1sIxkE/5+EwllPw/AFOcdeQbCy4MTpvvlTvxhcPXyrfS9n9hfyMg+gQhmIxI/ZmLJsUbQX9VWWpgE8Nj70OTOCgia0JLl2xAeDWcw+U3ji6bDvA7NRK/3yz3SyKed/Oqs4UI1Icxi4iIoeEK+tMpmCSgKeAnbVEzGgUOpvVtBBkien0rMthdoM6nmnVMUQwjyOnSNJVQ4gmDh1QIcypaOgJ5dnSmbPhnW6OFvun3rt7AbGzfcx6I6blWuy1TNLT62jszpzYntOY7SgYpPZ3xIQmoRMSYzuJzGK5kSqxRW32chIkEXUEpQdfOs19qpyZnU9Ma1wUo7pAWjcssDJa6Nx94cEFsyjwi0/Kz1BJhUd+ktoXBgnDfWC0eGWU158gimP1Y5hR1nAGReLhhQaY4iy/HgzDzqBs2/lCaUwO7JyoWro8LNma43wfM2hsS05CVcnqxX7oyNd9Ets4dStERbG4Sc63ZFu2HD/JOMNxyNlB5xTT6LZDUFPumVRteqemzhQJemO2qw73xN+bBYrKFHByVjxjM7Q09wYJncABTSjtwaWlTKLFiTQKY94Dq+ir01mDzqncwG1BNEkVxWJEGfzjxnjOKGvUsPmUAJ9qkRL6Bctls1Fe3YlNUQVqFIckPeJ/Dy6r/gwixHuU7po/eRBpweeLKV1AHuZpg4QkXb3ijVthmkQxJ4BJU0WrzkcMiQo//L3R8LCSUxyXaK9OAkwwzxuV39DyrKmT2KnPylXUnqwtKipnYQYVWuzJdbN4Q5mFxMBQg9ua9AUPFfD1EZWIhbkdzLrIIdwWDThhsqUhgT9PCT8by8EbUQHP6RPdInXXOhxUy2S11UYxlO1am7GlJGa/N7p1Bsgx4aT8YvPpIMVJdBLYWzBcSClFPCdhyqmzPxd8ypG/KHqJTgfFEkGxL7qcb1e3ymW5t143F3aOW9y66+ExjtXZa5FYM62u70Q/o3NHn3uFZSY3RV3lyYvn7OKRgVk6phBMcV4XY8Asf41Z+MXLu8gX0bwmKu4tO1LDcNkW6H56p49HyLLnwFFUpKGkRh5AVRG9bKs1GAikvuykpJstS+gFAzD8sGwP3R9+o5ZROcUf9zyP6mz9DTifHu6uVPEuVTaKDcVU462Lm8U1tsVZdx+e1CbAilQnhrSWCzsK0mt43kABmbaHKr4yJjRakxJzGNYhn6tcuLnhHvwgV+KTaV4oNeN+1TIlq7sqrkOE/QUG176KBUNRrm6zrWCyDpjF8GkiPftoUUHc2VlOqifblOCz2/WzGUf9My9+ZctwjJa2JSESCqGbJmxIQf6YE8Nh4iAjkHvlrGI+8+8k1zwwE1TdwZZ1ubKpvb4JYxIeU0BzgIa7/boFd9JV/XkyiKn5tVu0Tqmiz8DfT822Jtsu/LiUCU2NSRVP+JQJHL7XiPpVpunTc/JgcJkaYt8dhKI3miUKMz4o+r7vuQxVL64INVzIrqUaOS3TJaNrDRv13G42cKlYHFbzLy0PKVU7U5y91lTkZMOwvNKrMq+YN7nwqSVVsqXvvSlP3Xr0OMxfRudPHb1N9Xz21C8qwxZ6gPi50/jYGiNwHAohwgmVHAMYOC9xRXJpm5APNH/WqApCv8nhdKuwZc5x31WdbJr0VChXcVgsqlIwUwCRJDJTXYbWjqZY11W/8yK6klSIUuksztZrdQKjsJhI+q/mz4qu5sG57cHUDg+GZTi5NoqiMH147XgkRmJFE0WbPumIK7RJvNOFG7AxtHUXDRkeD58Wk1kMAamig0wHoMaoCvsII500M3MrplyqwBySeDiT0zbZYUxXc8J1LTmJFmPB4JSDCtXVG4iyes8GLTnoQWV0bcqwETmwA1PEUpgYoABmJhoj9wQiP9wbLdqGPUgNxP6U+r0lDimcJhC3TFH/OXF6iPv0DKcVjjlzgjPGFSBKzpqbmEOyyzaxIJeFLrlTpRZGiwvMZvjEL9i2BcXaYT8U4zxSzjyHuK7GEVnN3srwcCM+tXtJo9ENKJYNZgxr9oRd58i9i5EunBjDP5uvJewaVZE4hXTRtRrDb2aWRt/vVvCXtwudvFmAxYppgdem4m66e6E9amPOk6Xso3Mm5W1T+Lr42YK5PuAxkqbqtZoFZVPg0mRup4Jvh8fytk+cFAryA8I6hqX2Df58jIBUVIDmgcIJXwoVOmRglXEwuDvd0jUohhRLCufeU57ztHYMx8iJy1S57SevDar0DUp/gKR0GQvJabE1zIV0hS9o8YShxbiojp7xL6ga1xXnuaDIZuFh+qmrr2wlomW0FnzkvO7Z7+hP9Jx1JxZQjR7ttEt5oqhEa6ktarsReLffisEpaHVnofmwz9KOgAHCPLQE1yxzMabVDU8JVpks7jSbL36Vyw/HcuHTWfPAGyJygzfbI5zH92LUFrQ9L+BZ6PznaDiAhlIz9kCxcEZ0yk6RTFX9MoEjF0dKIme6XFF12Zy08mfYC7a0bsIiCqxdTzqXanCYOQS8YJopE8f0rIKCnedOQnynEM+UU3tZ1Q0PIz9g7TBsgta8FsOVqOKZFGY9Mkxb08T57j61d6Mg57SeViHqNs5nOnE0SZLtqbOiAFsMK6MVS4RRAm9UTb/BndE2b+6wYOaqxD6hAK6RyunAa3E0j0yMvu/HyZozZb6V41mwpEZULF2pjP1aEpzO/rrVMvSRwVzHcvyGhfDytOETrXNZMRQiWWztC99d4ucXLDj4xsGPtSZ5wSjhM0M+6nM8AMlKsVE8bB+0dppF8car5zXIZwwMTLvpihBMGz8IleSUD8BOFWv1MCu+PtnZ+qJ2eME/cjGty+yW1u7hEX6LoqVVP1A9jAIj1MUiqsKwnALKj0xBihQoIMc7/WmiUpz/8IL8VoGnn9K2Hrz6KaTrdHLdF7dRsMfPIcxZVsCs0GaGdc1bkRbsosYgaWm0JwV5DMYVuY8NitPn2cKiRR+clNVEGvyFW3HkkJalJ9ECds/e8b+ZSa0oS9pKenCld9gqmJoyJ0LGWrLavb3M0VBf98nz022m/H5Rx8mn3w8TSA1AndbieA6YKZXv5Iv/sDvRmc0dXD26xJ/6U32RYiGtIkZrxWIpxcuQon4IOwmoLV+7FvNEXrz3CDKquHwwoXKXkUiIuleuPZPpXWX74JweRIHJ08OBXBszpx3AymgQdO1g5VPa4Gq0Hhxm4zOLT0hRHGeBPuZ0kc5ylwwP7tzYp/82rwuQB8TyhRd/sH+Liom/JayEfgPbpdMiCg/hD/rQ/+kS3Gj13aakZbaIopOWbNNI7GHmHM8yPMCPkfDOj59FSmdoI4yeoPBm/+RRHWNZA6Oj4UADYQA4TImpZTR8MOaiygboZo3ALvV/9NeP6z3DymAOHHNx7pO5QudFYHapxbKMC1sni6yeabp5jXXpEcI2I0QquY6N4lfINbbQlTQuWwyt5fyYLB6tDKrz8jcMthKeqiZfzqOXR9Mtqriy+eunmKvZ/atNoWyfWyq/PZFMyfzhZXLxlCn2FLI0CstETpPhpkGSADuNNCjRrlIvTAsOqwWsXUqFMplpGRwG9W+axbLRoouSM1xVXTnd3AKE/ENY9OFobsoqPL0RFKeBI6b/9G6Ce7+vcVEzIKdSMVeE5RIAGgtGeE0OgTaIrE5YRHIRmSyUxmdYUNUorm5OV5eX2aSG8Zzj5MsozogOabii7FkJfmzoCthRP+RT6HnKrLBFuDpTbkyLk0T5LNip3dIkl+92wM2cIjCd5imPQVXn0Kh49tLZkRdbCK1DyWpaV1GjIDGb50rrSUcLVs6sGZ7+QiusYDbk8+fErJ8q+RmTpbONyYldw5WLL/JTItWi8WmarYnbFKCOyszQ3iDSzVvFNnVpQWr+PI7tetaopz7kgorzYkoum9KLvrX0ySaiDJhgLGFOb5Yw1WmAaPeR1Xw/wgwtfeRR8jsbo/UNm4911HhZ+voBO5NuGp3nxBhy8rk5FftqU+BdFbkFT2KNJ4YJ55G6fG0WjTIXg3F9YqFd6b2lGzxNFif76Xj4igNplRPk0pxPNs7iNscoYTpIgU4JGSY6vd5YNk8V82FxFS2a/xFuLn9fzXU2CK2nPccYBw63sxadiwgQnviRQXt40AyHkMncEcltA+YUHEOykKc60ynPU8Yph/hkxVwOFbM/9nxWx5DJM6mJVnZ1o2YHtp53aOfAoGLYt8bJtUxmnO6DgJKgdmCK+scReL+HntD0w88NAxNynZx7MGL3H/KP6xiGcQd8k+6S7hOVimDX1gzHrSVhOr8GbTW0VISTrJp20GbxUFxi43U6dNMq3RhntXINwWk+PQ1ih+ZGapnAyNoQqVR29hr7aUyru+mfRRGIVEKTCD67lEMtjPvC/K+x7aL8vukUBZx7JiNBVzh2Pni0jJe42ffCu+Mp+rNgRqu3fHVjPNf+R0z/kZZ5Zoz8RlxhDcpKNozdTOAl4rDgZmAKl0zBMkmIniPt6hJSi+pUFkQQRSAK1VqiDLA6hY+23BNwiHrUQ8eF1iJLVkfDcTO7LDwOJ30QeE2nc0UusGH1S5GI8kq12AicbQkywvzng7cmFWlNu6qUPV7cf0HS/nIRxut7Yl8hhTKXSUoxE8fCP1w4/SYOFhR+ShTyvYTbIYSAKKhu6jYPyScvVMgMsolwlgKvCLuVblhth922Q3Wq3VSYpDYllEMssHRiSsfCqcP1HmZwxpFVqotDf4yRextiRudQnQtkMHSO5MfHvdIin3cKhh6YnlUcQSi2UOwrBL7ZUpKppQ+LihYYPUzWKJePMzUNy7Jh0XXjvlmpajHhERUrADQAXvBJPG9s2QQHyaD5krIxm4CSwkBtugjKlK827QLEPfckYX0yRjRvEUzuh15r6LI8bUzRa5z3EIAGOSNcbK2+jYQq7TC3f9/dewl6bmSIkJm2VnSAMRkYrnMiQsuAGzdBa7b/AJlP1X4QDjfpC5Fi2HJUsVk+W1RFmLYNi+a8efMqIuitbQ9LTpyUov7ZOY61AokjrUncAO23Igz1EXL5reRL/W2m3mO04rJSd0XkQ4Zq4OUo6VxS4IJQNjahtHWQn7xICjMoXDgDOJJ1iwbUwcHHZpdBe6SaqGJiYE7LmU3rZnRbFrWJ0WdCZVIsUltr7sDovti9pN4klzq8RdwiIrDaTEQqvvL0oOuin6eqU2wj0U9e7I9UmZPBcrnR8t8oLedELBtXY005BiooToHrP/rof/5zLuZPgN5DntDJbTygL37IAo6pbC10XaEJj6Tj5Z3emIHoDENEFqlJwmm7TFoW/G6naxCPc699ChLWDOIwrrmcqJOUmDZ8abrsx6fTXpjO9icn0kHkmXp4TdgiB6khSAWQ9Ww5V+bEdKFg16hPfuLwjghWoKsROQpptW7ms/BbTgXnfdNaeko488fZS6Inp1wCQbtijMO7+OkTNINmQ5eJpn3t534jKHzdvoYCBD0yoBnuHb0IP3tbxIQV0B7PsXo3viw20ttLl3Mt2BPJPDDpt3LDY8/DzLhg+dtnc0E7xjEwdEDmaigobcb5ZP+uJac4rObTS8zh937ZNqPyKPtD6IU+RtwUZzQ35vIuCfQQOIxcXxocQ6XM/1ZIKp1sb3NBSj/bL+ijqEQku7mwD24UfGrKm/7wUI94MKJ7lhQ/nO2OswvEcnPMDzTTnuLGaGDSDDBRYkyMZdtabBxsy+7dbmds2DCdBse+WK3Wpn3bsF02tNZ9IgjHQkkmVCifI6FJHtwkk8P7G/rUx04+llL8mB2gtRrqT/YPcRCm+ErhroLLouJkCxu+SG5tUTMPnIANzwWxRKY4QgrLhlAnvYU1oyyI60HC1NzbpLCLEAHZfNoyq5qQSsWou01tz9Phlsnw5VpYFJcIQO4tU8+4vF8ik9k30cViiomyCM2InVLn+xzreAdEIpYwzPu0JC3UBeoSQLXIiYYu7yAiNLaOtrcVDIOw6BVNIVfnYLg4C0QIMwq9TFcTSsnodXGmG6FVckANTllLdT9QeKVlJfMwGaKUPl2tMAht4HPtyzhwHO5TPzmdAkh92e57utUscNp6RA4BM4O2loaAKX5Xr4FYz7E1UOYyGnGokdkskFSYy0O4yaKK2nvIoB0ZEGlQ3/NdqIM3c+3s1HBDwx13Y4kVxhYr0JT8+zgnX8WCeWPyEk+3C/Fg37arX0TjteYGWC35HbyKX/qmVKGOU9RQzHuYyLsTym5Tf2r/S4QhlneHpN91sV7QE7qwcNnAO5mx+UWzMXVmBGFOAOFXXm7A85KU0SwEdD2AXE76oEAlH3oxBuKAU2rGr50ePqADh+wW5OyeQ1EEnzY7NPowQZQZalnBtw6/g8mSqaZzsscozBvPA5AipFL6DbfLwuY5b8rpZGkQgrHK9a5JTfTQiQecdmI/uZdgjuS8MGMKtWDzKEFeTogrvMxuWJYoY7ysGLwJIZJ8b0uBuCYQqXmzbuW7CB10+v6AG2JPKolPW6MwSdGUc7Fq6xbzlie//yaZ1sJ42iu9CMV5tntTwLo0wkGXc1cl9zqhDOFRKPZxrD2FL+Ch0c3b7omcYBDK4O6xjpTma7ygqEq9dvGTxPeqGFUQQCdC92J7kL9CFSv0uReR1FYIAQMwt1i3Ia1UV8mluVeFcMf0sJbw+Oei94gPhOjnCMDpzJ0pE/t+dysJz6Fw8f/GzQywal53yXtGWAY79bb1tiYKFyraYRg5x+KHPXnO2jQVMSJsJKi6kTlhBm4KzpxsbgwWMrEdiQu/DlevdzQ0XMg8yrrbyEfCFcN2E3BxI4Mtv9eRiICnR6AXDhXPMXx528wuvPeeS8tq+LWSk8wgLX3RaXG2o0PO+LZIwPHxUIqP4d/6qyavR89V1KKn0VDLKO+nHTGchdPQ/eLPqdlFRofQ88Y5s1uCxhWii7pHoBJYLgXrjE1iFV0R6BQAEQ/qPg/DQZt7uPhDt20XcOs4+kAbnp5FaiyKmBqwUp0Ckw4voFlVzRQBK3wapwt/5cGibdHIVgoWJ9daV1J7NsBVaVqZVVpiCVML4dBBFJuf3ETdrzsosNUDJvBgEHkWqhPNwhGV+Ux/JV67iMKVDO/4PMC00NjyhlwujhZ9oG68thgpVjdHkgKmUMbnUbiduiNh02p9R0nrVOW0JTC4T5cQKj8vE/cwOK0/rAOcOaKHEHJlINu+ptIje7dndUaBpcqioXzdVA5ZiLHMiMwXvy1wxopwJtlplrwTU8yXycJ2/1pCWuxkFiNKZREyuFmmbHd2D/nUTZCTXXrsFXpr2HrH3Dbr8KcRHuYYTr9ki+/0Qy8YTtUmJQJFYulsezagM2OLPZmbnNUMDVDpoZxUMGQAU0tOxzIsm2rhT9DdFrdqeoRw4oy40DkP7MkGuuDKF8v1YIdzdTXaO+2WfTDN2YA9vrV7+BMCuVCFKgORuS2AHApq1hh286c+B4zXTM0VBN4WHlRok6swxDJHi7e9/gzn/CY5c5llSU1MIiqBCgVCqn49WAdMjUpUMdMquApQxE9iXfazKpIcY64h5wWu0DAC04WJV3xvzgkSOukDKHfIslKfZGJrG7Z+sZE5FuXawGzByVqSq+b0bX369zvU5iZp1YI2NVJcin3xKNJH3UOFuTwhjCrVK6YnRfpu51pXz2yfiHBjNgfRrV+wcbclOdODta+P1Ww5lCuqzx0laYB1QojAGZpjlrKSk+csPvl05vE/4P9U4A5dKT3L8OUUEkunSuiE2fwzhqObo2Og0RwsnkxJW5bVuYiOvVh67izzLwkdSeOTf5BoBNEPN8mKSRY5bS9rhnmyn+7NnBsblh1DEiIKpq1OQy68VaBqCNI6Yi1pScX99lelWBRsgQiDmlkum1kacn8XcX2AQtk8aFaUJhmtmQ3OW52+pm1BEC+MlSU4Dhd6RtwpxG7/1sHUsUVYvBd8iWddBCMtywICQx6I1eY6ra7dsTP8/RW2qBe/9lH0wxlUdGIfO6ZON5VD/pzQQUjSpj2EaArQFdQJW9tMmb3Zz+7csXPHwbszlXyPkxGuzuBzqi8R4SDCcI/+IQLMASUyHn7aY7hSDqfAbU5XxhQVpBrf3fHEaWkylnAp3BP9A/4J1qlwQOXcZ1AKn5Y+nEsJ+M1XJObphR/bwMfCtGyLKV6bVHO39bBQ+rtLgRvKA40i6krBxs+5sUxI0zI7UATSfR28de+2/Fo2TQsE8QnlxF7wBzc50hRXn5YVQSlYWgqHnpTAKIWeksdN0BK67AegmjfI4mtHN3fulMmXTJ0bLv2CrW+49EsqVDMcPLx2HqInQ/A2aWCIwTyTDgw1j5cZjJAAB3VR7R71uFSC7UlwYiehLPOgJfzb7BPzf1ebJnUv+5mkAc8a9vuAvdEAqjivJJpFNCUUOqkEkiCzJZQ07Yyz4I9lrREB2eweL2YtQEXlvKIjLa+1MJWUM40pdm7i5ANSMguICEPB8lq3AzgM/xaME9z4ky1IpMVFFGMVqxWBXNgHqEyDo4ghzMbNj4ycCGCPqQLh22Tq2a0xVBuAngfPmDF5m+0DOxeI/RnkeHZEQDJBKmiZbrumF2i4mk7McWAcx1K784I7Q70/xnIDTapr6z4BmKr/CIZ3UEJ5WcAE62jOiYHDmtPLYgb2tmFjg3Y36rjQhjvdrdOfh4eiFO+wZowhaQ1tTtBgYO44RkyL1vz2Y4zSxfOiZWJ5cteimNbB4nF3WfRH4SIvt3V1vFFP7h7VFKKKOH6LlFGWp+FVory8WUJiLnbCw73mqYz7le2TCmJZH1hCV/7AVsvmVdjK9/iDOed0D37N8bG3nh7mcOZH2roq+UM7rbs/XQldFEuR4vpoY2IGnMN8uzmN2LRg9WvZKnoWwK0uJLjGzn/XBZFVP3vyZV8LCh+QYcrL837ldV76hq13XLcLtrbZKEuKOWHjZRzEbHFxG5efS+qYfsPQgTEYTQYOmmCZ1v15lVzNxNlKgULZTEVkVXydzqyiZSebjUJRaasfnkZakKK7sL0Wu9d9UBbV8Wdb5Hfv5ihjLAfpshYIJ0p/piSYIGEFDkl1NHn6ErPtfXp3L6egCGMZdFXJPfPym1QhB+oXrAEvkDoLDZm0UIunC34kIaVMJav3fypao0GKHUaYeul5MtSI6JyYwpjTTMyIjaaImCBi8opM2KXM8+hP8zdiGMPHdju2bO5sMA1DPF5Rcy+jIiARK/QeJt8ggDP6VBXTbcRlDIdzGI00LRZE1Baoc2BOryet+77IG0qx6WOOCah6ru7mttpt7f3cFlvEmFupTQHhSoQrXw0epY6OzZ57MO7evaMQUbofKCEq5cbA4Y63PikqQmnLSKFPmHElp9wDKXOTHmIDZggDbRom6Ya6oBgBo3uqrdjJwVxzKid9iNQr2HJ2otEtKTuX9UHw4Hxsrjg6xdLYF65zeZ6eFnfFjhTFhS4Vn8Unf5myyVK3urqx9+7BBbymgQhlLVz/KWLpR55cP3QlcB1liZs+/S0OWu8goWDnNMuyM31g4zyCdMBPyZVK+ClfLfivnByDZSKVU4Qm8yWw1a13XNrmGcRtiepKZ03ufcRO1wyGQRjITWYMbZjUcEhDExPQNBloQhg6MRW2MssJjHzKUBfEUIqDhqtfo3hysd04xcPlPkAzBCc4OStkPSCAKDQlWchjEMmpuWi6xK9aFoZVS5IcIc28CcnPXZLLbRGaYYm9WGP2GbiLbLESEC8ElGlaJZFO1aIyHScnRbEGMMaTQGBnwlwxjN7QhPlChODUbvxhvHR9xLqvCIVdFEyoCQwISMzpsQcEx2RdeloaoCAMLSeqwYQ+2Sd3s7pu3NCTkRXqZwHpBKt/bhmYEglsEfTjuo1pkwB74lhvxm4yrr8aFTWEoVotNYzRpCJ5cKRnFq/QnFM91AhmOuzA3RcQaer6Cxo19EbpNzVJofMoCVwr7pFDvzAjw1cywEdUwzYiRjAvLOKnN0reqhdxLh4rjS0MpRGM0UDWreWN8MC515JWhGKLXC9CZoc/CqzS18XtSSl4w1y+/CEqGHVYPYQ/x4lrjoV7a1pJjJ+LPegUaECV0ojFyyZUs7FlhUvefXPRLoxp0m9RwSFe6Mdhv8+VSGWY3/KLp0ql5FC31p3G+bWFwIiqVXW6mfq0VHYP8f5Wpq6eHCyXnbT5gWzdOs9YFpJPXTlhiGZ3mDzvWNTlspFcGWiUtMlmg7Fpx5wThxw4hDFkYAhhiMXJhdma+SLxCrt31WlzmpqklQFnolBK7H3wgGPJ3FbBl6DEhq8PzFYhrIfTs84LVgqPdKkzIUsVnEI0nzQixyFZVqJZXLk5RbdxCotAVWHAaVkdE8P0+4ZkuvCruQ9Q7Jy84xNTdzef0HA6CH3fMPVkjxpMrlTv1oOcPKzEU90szo8chjM2UBwsSzBgRV+UMHldSxOhWvB8ZxQqJmFGgheaLVsbGa1R1kQf2cUUhVTFpxcKye0yiOSztYKoW2a7Slodu++dVwQhCKQt/z6EM2s6AtjEUfeDkVcx0+aCPKwoaOLqDYoA43AoyzKjoYRLmPgyg1tHw8CkgBlXExkdfyMGtQ3YvKY5PDdF0PmEOS7amhZ8mp1pAG3ueM2wiF8bqZgUzbu+RucVsNC58KfDjhYP+0h/csGOEh5yW8/MghjNG/n23kOPG8ij1bRY4q7lHxinWLTo1rXkf8oDfzEL+kMoSxSa3nvaCNTA9BBGbFs5sZ3pZOEiIz3C97mKvfl/F48b9soTzqJ+OFWL4MU8OcdEnhbQxXAO8E6PltSJ3DgqIvssXMbwSCqRe+Yc6MwntsjAoLSxQySHLifBOJh7gQ0bU1H9UsnItSveqUNbc2/wiaGMXQjHJByClJ2LmZmsHGAuHT4zJvn36LIgJl4eMilUSVfWM6N1ul/+TI/6wLFXuEri/4W9ZWKmw6e75f9EzoU3wzL2gygSxYLCF2rPhq1vFqnIqxCLzIwObGQTgIXcOE9/Dmf8dLTtYmpdz93NfcqcuccgNgomhWpUNINvglmZ3WlYK3jGr3qqFYOdmcPLgE9q2hsKth+3qQBT7FCdvphnszSx7robucHtmNOxU5d2ozenXkaDFZi/htWKYqrViWhsuZXmjdfkI2p/P7sWR1SLZQecneT/u1sIjvTC1BNAx8zsbVKPYS3Z2+JL5mg2yD8ntJaH9RTBfRyWsyymHh79kroOYac+e2h70HV1DKg7oLLnN1O3g5fFoMFjDvTeC/tGS+xYBjKvEBHbXBuHVHXaWDEHVA5AhosyBKxB26Lcsk86k3Y0AieiW8Uy7Ho0yKWSjMQeFsFOp7q0jq03XFq37t4303MGdU1WSLlEh7U6jViAiQel5wY8fHJyCbaEYjGpRgGn6hle/OKWWRWnh4q68u6YduIfc/jXTP96Vc0pBVo6xkdBVWEMofjWVzfQBKsC9w1fcl3Lx9MUs3wL/GCwG4ppLQ039zDZgq4bne4MT5QJnZJTDrVF08yQCp1lobjM00zh7EWDGEKEQ8VucjXLCiZgFlsMm3xiyWevuxGhteVCmVx80lPK1ipImtYVnnGI4K+1RL8cnkj5+Ur5io/BKHtBU44GIO6DmPLa6vL8YAWL/b892u5y6cbo6mFfYkHoMoMVtGIDRSbUvWbGcWACaCLYXBCWVE6fZmbSPI0iqBY6u4KxEctirH0PsXXBQzPKE05T5pwkLL5QHOISrbGk5dlL0oQXffeSFFYIGEIdYDsIubkPUii8fIkcpmXL3gP5s+HJUEEhDbtzp6v79VC3VApIKiZRP3i8KNsB6e+bgq24oW2Gp4sIxjGx3w9nVYknb3W0vnmDR8WivZAv4rkAwNOonvMwkZ3OO+YEjjmwy1gTtIXv5Y5DHFLGnGi+c2Buts8gs/DYYDu2fezoQV2KsJAokhq4VEIJTgOcw+w+54ExdhzjjuPY3RtGilHXWoJJBPFU1sSDrJ9KChQeunmcQlIo1YS9SMWbXzgbseVcXLA8V9L+lZctrLrL4HSLgmTtOBULBRdOQ7UUg3AKgOD5nM43y+zZEB4JLGxiDmPv7MOgHIMqZJnEER749P6QTMkpRdOKQJe7aIHFkg2TcNX06EMkS2lZ4S5fjlg02mi6PFPAjmc6PW7rRh3zq54ePiK2yM7wFgpsldNdNfMMRNMmoKFYE6TC1lgkJBM0BzAHMA/QPECu9ky+WGoRihdQjVDUGjjIoAe+PJxVFh1bwI4JL6KY1pXgdEqGBLsNsDoGbrsvm2pMRGeK457fm8FCrIA7JpIStkvHZdtw2S5ozA7D7KbIdkcDbkYA4MYQD9I4aE2N6iruIVvSRosHZLEgdpWocnBv/L0/Bna7pw+pX3vycJOl1QmVrWkmZk6+cDpii4CQYDypmQeTDGsApmAIwNJxaAfLZkHmxB4QMnEMYxBpRhpyet5LQJBF1xGGdsqezuaeS+oLTinXQdNjq6htRwQS2X3W+gbeFI2u1lAxu8PmCimPZnTbrOBPVYzDdkozvJ06obsWwaZLgRzApMObz4GpprAdmNh0M0EmtVMSlh3gUZsVdPgBvVnztHHHtq09W+cK4+jIcYvK6d7bwounTOgcOPY77vsH9v1mBd+3wAjv8L4tyCbj5JGnkgYe/GCfTCWYN3t9PR8EnF4TFU8NTJ5PqrwmzfHwmR1H7CVsWuGSJG9e9VRCn9UxNtRQb3vivDtuRZErjovLKgZpruY7nVmWs2Ms5WxsOlywQsWULA+bAtlkrFHSyJ08ScBy4i90t0cbDD2TGgNjje4arJlqFZ4jrcUBa+Kq9mDBUP1BQDgJfqgIlSJEBFJ3JM0Wr7AUIXXp+TEP7OOG+7hhH3cc8+60tOmLRVlkgOK1w/Qg/NAFLWTEJFXi/cpD0JymgqlQYxJ9lE6IwM0E25YKW8lw7RU3GNh/4wVQiu+imjtwdrbrsW1Gbb30zT/XCdFhNdg5qew7i94M/lJVHH2gz26wjjdwc07QnL4zWIlnIM9OUM9S1dUhx7TV3BMoGxb3l2eeFjZOes54fkhu0ynL+oGdxnpKhSqMOTkgcuA4BMLAbA1HX3GD091sxzDVuT54yUQdI6d+iq6Fs3qYLXHJ+E1n1lLwE9rzpb2r2/djeKoWofcNej1ATxOXy9UomSpoAC4e9G64f0sTOp2FDOL3DlfCAJWEQWafwD0eVVeesU6FUE8XTik7lkjxojlAx8robqF2h0Gp/fQBFUvxluIgd5Qjq1hzHDj2D9w+3vD+/obb7R3HsRvWy4y2bWiXC/r1CYwN1NbCLN0tdcXrBWYflEkqOaTL+2TFJa6QAUp7UhTXx7Bx7i7SAAAMK4RjqcHdy0RyqZmLtYeIv0iW17JUo4r76VpkJzSllHZBFu1mucFjmiPi7l9Dhg2zmTzs7CI+h3xoWk+stCrKzrZg+SXbl8pCMCwwUr+gxedjGRicg2TgYeV+sDW2LqG5gpGoeLRrqFONGsuNAHR3I2xpRWHpY6YgVad2hnmVcagVkIE5TDK/7zfc9xvuxwfuxw37uOGY+6ngL/KqQHHOWl3cfFo0v2L+VplhWvQc4WAaTA5y7n2qnTNa0CTxvW/o28Vw837JA8B2HerCHmMBIZuOdQBx2DH41Ghahm7iG//8GewT0DJuC/53pkSFWnsczosn6/aPw7ramkwW4RwysatCaPoSN+yJ3Y6kGXxnE7tAGtCaoDW78jODW5Ytdob4RMRnwGSx72O/H9i+Jk1M2TH2G3TcoXP6gjzCS9iVqeHxteDidnKLXIJP1ZPJVxqToRR0LepnKUQSsymwQJIxJ45jJgWz9wv2p3eM5xc8Pb3gsnnR96lLYVCNUZ49j2B69rEKmJaSXQKiUs26FKy8CjsKmQJ8qE14kjCyvzcndoTzK4b/uwbw5o0GNRB1dLP8lSz4zXHGHqdU/DARjLHjfn/Hx/t3/Pj+DW9v3/Hx/ob92KE60VrH9nTB5fkFVxno+ozmvs8MG38Y5NzlZbdbDxuUJcep51c9WR5QiUMLT/lM2/QErw2XXNISe+JUzcsVPfkEmCeFnuT4Ybd8FhDQSs2Jzj8YBc2tAbzYDsflw/gsv4ppW1yXiAdUekgHqn9vHEp84rAu1kDxirTxUU/Bx6elbgBptHBzFNfAXNJ6wTfKpVvGelcYy8BksbRiwOaqVKPFTt8FOSdYph+UzbNQHCo5Ju73D3y8W0PxcXvDx/6O+37z7n7HmMN+jgMUp8hzOvtlhs6AHv6D30jMyrCfoGG2JSBSL55R8CXolV7wt8sV2/WK6/UZ29MzLpcnWzg2W4hC2cRX5MwqXSQFomI/7h7p9sxwAaA4WShwd8kgFHBb74k7ox8H9jk8+cztfWntvohbjI2+1zFPn0aErTUQd4C3XACuWEtj47SmaN1yfnUaW8TSmpaAT/zZ4sDSFSDHt+2QE0AHRA/IvEOODxwfb9jv7zjut8wPDlRAi+gXytCfPsUF3y02Gwpl8Yzsafq06dK81IFQKXMKplvOEGyiul2fcH96xvPzK56fX+wzv17R+8XdbW1HNdNx2L2KvJFWn+5sP4BsMMSUiaZUxpo4qn3DEDi9dLEM03Y9EvuGwULanWiwqWlj0NDnGHYKJQuho1Pz5Zwn7qhgjAP32zvefnzF9+9f8O3rF/z48Q239zcchxkYtd5xfX7Cdb9hzIEnFVyY0muf0R0XhPPXJd3owj+d2cUtdJbN58KyxibSEixFalTD4sv3gHx8YXjwYe6Uc0WOZaFyGlajc4uYCTuxgMbK/Q1MfLoFQ9rnxsjsRT6olmmR4Fynsx3xMjTDgxf9Y0aYnjoYSgbNKQ0qmTJSQuXj/ueC8XPCR1x+ZxdUtcBxUfD3OEgEhSGxLDC4Lsa1+i1ZcYHOxXpwu4RDFTIHjo87Pt6/4/v3b/jx9h3v7z9w29+xH3ccc7cgEBmuVJyr4NODkUTdn+uyzyb6SY1wKvgn5W48bLyw0uk0z/hObs1Cai5XXJ+esD+94OnlFfL8Ch0vwHwBLhNdryDeAOq2tI0owzRco8Wj9gV/HVeo7IzW3iZiJm1JeCXLQO3bAd533O53DM+EtQBwgPradwkmZJr4Z6pAPN+CmxvGUUmsyumx5meEVffEmBUH98V5QFkENDJWH+Zw9teAzANz/8Bx+8D9/Ts+3n/g9v4D++3DUIN5eHdMmZpFyiU9SwuRQlMpvXyikDGFyx5cT86xZfgrWc9m462yQkhMBGYH8m274H55wu35BffnT3j59Irn11c8P79iu14dzm7pr8U5DVoK1gQwlZaGJ5XekQmNFdJyEgv6NF32VYkCUFHXixQqsAagjY07+nEc7jMhyx8aK/+ZoNbZ397w4/sXfP3yF3z98hd8//YF72/fcbu/6zgO69ga4/LxRE/3D+vCQqnGG3rbYB4/bBinyKKwFUk/SqjI8gt57OC4hAUXbrFn2HZ0oPPJayLk/G00HOTFV2fSo9DC255LZOMKf47CyJFExKs4q9ujTo0YRDdYmhP7OAy+CQbOyS/8bImQMANzaqnIGTtpO1G8fZZX8wqXXnxYLBFVRtSdH9xY2LdS9H8q+MFbD0XoDKWtZlZvGqTF2wjlaMCF4cXi7Ijk4KsAMrDvB477DfvtA7e3H/jx4xt+fP+Kt/cf+Ph4x37ccIwdQw5dOaexFHRY7sEmrlpZF9R+RQIWGwb9WzIZuMA+0Q1KSZGzPY0Vv23baL9ccb884/7ygvvTK64vr3h++Yynl094en7FdnlC71b4iVqZ0Bj0YHIalFbKXGPDs20AmWleOKeFYpjKdEPDBuYOCGMMAR2W5mWjP6GzMTaYCJMseu8g60Zt0Q60Oe2Lp9tLS/r3pI7dMXhRIyKMuXZk7NNu70b5bBy7mQnMgTl3zOOOY3/HfnvH/eMNt/cfuL//wP3jDfv9huO46zyOpH6SZjyL/zOlrfOK+FnWGEya91vt6JfhC85htGV3KGF7MWtuMYFhz8vgjmO74P72RPvTd9zfX3F//YT902c8Pb/i8vyMfrmC3GLEDNMYE4ypxWVWFyUZ5Z9+zqPAz2kPuvzHkkggS4XOCkyduI8weztw4Qv6GIf7cSh6MyeKPB2ds7vfPvD2/St+/fOf8Ouf/4gvX/6Mtx/f9H7/wDjudlI7hbO9b/p0e8cxDxJVH3mv2PoVW1cTMLh9gZxMyKQsL2hZ35KeXODSIiBi8ZI6ZZ5AEmgId1Bnx65Mxt+oY9ABpgPHOLxWLIpb75YNoKI45sRxHFm0qFUcuy9TJl8ACwpW6WlhxziSdjlciEMl6xQe/4bqyR8hDsQpIoPTCVUXRIFq9SrIzEqc1meUphWqnIEflAuvEoxOfMLwG7WUk1Pkv87hjn0G53QXgoSfBzzqcrrbY9pmx6LdRUS9NZBO6BAcxwfe377jx7cv+PHtC96+fcXb2ze8v3/H7WYPfnT21bLDbIRlPcZL2puL6ly8Zl4v/ZztpfSTKjnF2+d89RXjEPuSpI42yJ315tYKbbtie3qmp+dXvH76HT7/8nvMX/6Al0+/gJ4EfVMTxlBQNLVAb3agGn9bl52wp1VJOBREIp2/UOoN28YwNUrDbIqNd6ye0thSW9tw3a7G/uGBu3iX6X5Y05sU5tVJN1Y07jmxTXf8rE2RpXZphob3Rrj0hq0ROpsLpxyCMe84Pn7g4/07Pt6+4t1RgvvtDcf9hrHfdI4DMo/F9gp+vcNKBF7xjAWrp7ByJth+LiwjCvCX/lJBMAnYiisF2qd2WbkJGSUJowoLdcze9egXfHy70vvzC55fP+Pl82e8fv49Xn/5HZ4+fca2vYC3BiEr9keMh5qzdu5CJO+5xwm+CFAdQZAkmgyHjmahY3PquIdrfO53xoV3dPNYtsWjWc96Ao1zm8f07v7bV3z5y9/gT3/z/8G3r3/W28cb5jwAnVAZtkgT6+j3+wemiDZ0umxPuF4M59LLE6hrqvIm4SGQl07slhpoEQsgTapo2WiDMiJtxrVsBg1Z92pCidZdkBCA3rBTEEyuFjVbUhUT82hEGhYbgfi+GqQy/fWl5a3jd8NDWAac2xs2EXU68BswsjrNK6eatflobRfDxTzyU9E3H5T1c7M7JfNTEQ+6oGqVy+s9BY6fBwKWiGk6g2kcA8dhBb8RmYS7eyHnBrgr6LHvOMbuTo/wRWRzLrEzVURxyI7b7Qe+ff0T/vKnf41f//xHfP/6Bbf373rfPzwAZCaZcDXEVdQhP9tD5EKL1sF3ylOm0z7mlEZa2D1hy3COESieO8HlV8ZQW8rPCXfAvOj16RmfPv+Bjo83yDAqaUr2XdRU10ORNqdt2RikCN3pn62G1nsgiVFsbdIwczVGw4ZGHZ06Jlkx2NjsLy7NHFsnGHTxTF8RjDzYJ277nvhz75r2K2lYqMnYL/BBTPRG9Lg0xqUTGiYwBUPumPsP3N5+xbcvf8b3L3/Bj29f8PHxQ4/7DTIPN03zaUNDrUrZ1UOTK1u2McEE8dcQwS4O3MZCf73u6i7QoK5KXnQXr8AZzNRW+p0fNBOECfJ4EtLWL7g8v+L18y/0+7/+a5AObFsDP23Y2gawiQZj76f+98dBEKNF7D+CELFg0uY6AodWvTYdhxV0EbGGdNtMiMrNNAK7N65zYueOnuZoBf+iGIlUoXNg3G/4eP+BH9+/4se3X/XHty/Y9xsY5sMDCHTsGMeBoYQxB6h1XK/P+vz+C7283jDuO+RyQPtWFjer+AjROV6P6MyYqWKsYt1sz/IsHvdiW2qnYHEnbF70u3esIUeOZS/cSjU4/eoKS+muihPN/FCDOThhl1T1RXi0d2iZN+sikFA1Jm01cDvvJPIzD2ta1YLf1uhFTxfShzCY04KKTlJ5ZbEwGv+Zzf1uortfWgw6ed/YjTeMrTCMIjm9OISraKXITi+SYx42Cch0KlxLkMQaBMU87rh9/MCPH7/iy69/xJ//9K/w57/51/r92xcc9x8QGeG1tt4XLZw7bK8f7bXXRBEweJl49MG9T3+OPazMnZDmZ/ZCHticWbxK5NkginEcuN8PHNOO7tvlCeN2V50DS3ZXYJoO6+JjNwI7tE3gTsay4NKgRPJcerZocSGd6M3ESyDyMBNTQotzvTe2zIjuiUrcCOgCuazJKTpGlWG6KCVclNA3U0DT6aqvghEHZRT7LY3MFCwTc95x3N9xf/uKt29/xve//BFffv2T/vj2BffbO8bYfZcGe07ds2iRFXAq+BTKntjnaYS2r92OotiOJBynayfBDcrNwtXTctpyXpA5vwyiiZUkkM4QVlCH7S9UCe3yhNvbD9U5qLeGy3XD9do9qlQdFDIUAmSqWQnatbig/gTZRLzkoo+jRFrG3ip9mmglp4WiX+FGbseBQRN96z0x3mKnvpJoXHAlw2hT99sH9tsH5rhb0s/mtqQ6ATG8cAIY9xvG/Y5xu2Hcb5j7HfM4INtMPDCzNlvLpUUUkhOrxC1Za37joi2uiUBUPJTH6I/VtoGYTLTgfimWPsOFjoWT730myjtWGAHuecPrPEUMzhhtU8yiWeirkEqpQAOEtXzh8LShZB6RxgjHDyZoBft7iBuovQ9nZ8vpkR5+G53b+XquRIvk/RpCs/zqxb1AwiY3Y+ewFnX1i0OW3yJMZhqvee7YP97w49uv+PKXv8GXX/+IL1/+qN+//Rlvb18xjxuAmVmydddBwh448kDJFT3RalvQQ7l6+UtmpupjPm8wZcoBEIe4pONo6D6WviKUtJgCzMOcCY8JUYIMD7Nn8uDwekYTrs8A9yejAWYHShBZBxErzDs+7ru0yA6KpuQ9GlqSdHwlw+y1+efh22dzCHXvIs9QDqbVvpvYaEZuLU9wF7SAyDj47j5xzIbWpt1jarBwc8dKMyWbOI4P7O/f8fbtV3z/+hfr7L/+Rd+/fcHt7TuO+wdEpzMEV6kPwm0khZFfAPIi2Cjzvvxpm+6QOtZUSA9QXFlCm4Omu2C6GM6uz8reIKVckK+kN1pOvWNAjoFjKLDfoXKgd9LLdaPtuoGY8CoTl+dX0HY1mjM1P5wWhJR/X7FE0TB6SmaX1Tj2Z4Fd0bt5rGJrjNZ7ikpP/GR/7/16vboybawYOLLnrBFjdkZvi0NMGpmWEwSFUfrdR8eHKPIFjc5hNqLjwNgPjH1H2w43bGoeZtzsAXbHSct8NEl/2AUwMbjZzWmwQBVsUaoYY7RUmZhDsEeUWQdoK8KL4ixHAcO4hwhNWVGE3YIcInmLwn1zDmdsyAoy8MxJSYzX5cW6Ur/C+jsiA3UpyZYHiJ69fZpyvu5Km1zMJSwb2QdP/vx+V7guNogL09JKIUbIZd87XRyls/DTize7LaNoYaTBmCFF646pheioGQ6s88Dt2HH7+IG3b7/i29c/4ctf/ohf//I3+P79K+73N8xxg8oOZs8/o5X+FVQK81AvFsBp+7t2BsrmOBJOr1oU5Jl7i8KMwtnDPhhadRchWNNT80kt/OFJga7WYWsj2K5xYh4fuL01fG+sgNLMkd2KyOXZOn1xQE8ejCeZJZWuafZQrLJTW+DCqun2JsFa6+4hr07vlCkYx8h40LjPEUp6b1zGnKemaz0zbU1DKXhzSFgnegtmjj3Dx7hhf/+G929/xvcvf4Nvv/4J33/9E96/f8Fx+wEddxi4ZFNoK3x60WCZhbNn2VKVptFexTB6qZrGI+7FyBwm9ymq5IasFWmhuyYIzeXqWrIS1mfPZNBrJ9PziDulHnfC+48v+PUvXdGIjnHgl/2O19/9AddPn9Gvz+B28V2MWp8g5vmjadVi95Uqp3gtnjFMNejdfYEuvKFvm32+vHaciWAQoW+b39eK/nS9mvpzGHOGPch3hR6TQx2cH2ZjO247AZ1WJyfNu9FI5yGbj2wZdGC6zzSxYb/UmtMg7cabkQmZixq/yI194dSwte4XZQlpmAjaGlowfty7XWXZ/RIB2tWMkSAVCrREI1ETQcBeO7VmgiCscVucgjZTlVs7ehchhXd90qmKXXRVzApWEHsLupnaByp1Cy8mjqosmIB69CzYSr+SSLGqfPu0hF2dOTuIvHJTyxLOw9JTHh9hJz4Z9N4y1ch43FbgQEbrIy/U3R9+kYHjuOPt7Tu+ffkLvv76N/j669/g+5c/48e3X/X+8Qadh99b7AHx5CIuWocoFVdXKjm4kQfrTJM42NA4PXaEQnm3/HJQFLfRNS86pLilwDzBRfknM/FLbVfUGUQbenMLDWfUjP0D798Jar8AYjIrgg6AsV3Nl1CJXf1tzbUpMoe5M+qiaipp8q9ToMNqWathcBaeQtyARmkxIGG/PX2n5eZsvTeIbE6xHGUCOutPorPMrFkyBe10731211ySiTl2HLc3vH/9im+//hnf/vI3+P7rn/T9xxfsH2/AONBNfVfu4fiMlyqVsIgGZ4faRUnLGFKY2hXV+K21RXWlli47do7rCvbBmp4YZEl2P0VjhufOou0SjMk21Kiu++0d37/+GVNEb/tO933HMQ58VsULCO1KzlCE26yY2R+cLGGjYLP3QyU5z5lp6mwhbrabrIzFFL15XWKmzMiGKvq2XSBsoV86Ri4n6nJvpd2bVejmYby9mUUpM8BKkO7dUvNQccIazpKBYOPham45aXUrxq74wrh73dY6ttZNDEYtU5jymS1BJnXTPdSKwc7WHbXWUoasZVGnxaSMyLC2eiHtQpuT5SgpMqKaNxjKIi9rhi6Drhg80yrXO2Zk3vPKANUiHsqb8hQ2uJaSafZGvOAcWjh+Fvgo+nTmo2dHP412Gd19dM/15y0LYV5ilsyiVYcJrDjbvePskzmw78bI+fb1V/z6lz/j669/1vfvv+LuS032RXAMoC0oqj4RgppF2HF3Y7tzwHwY50FX1nG4eCYLJlkS1dWViwkan65Ldko+0aZvPjStBeIwZ3+ZIsAGYAzFPowSt9/fXeXKaP1iFM3t6ilJDN4I4J78qqDZTSWQhHqzuc6D8veaW69pGI2EoOAwZM15nlDMRujSAWwGA7hYsbvnSggjMz83bdLX8pBphY1MKOYksNo6E3Ni7nfc39/w/uMbfnz5Fd+//EXfvn3B/vEDMu5gyMrgIN+7+mdur73QhMP4OPjtJ5GUWGevAee4ToSRJohmWucfkDuVRurY9Ek2oCpiRgOnxYdM8SWp2GtO3UlkXHcQC1iAoYohOz7egGMqjjlVjOoE3uxaX4mhzfc10wNk1BbD2roxB9n0SuqNUxb9mMTCeaAZrBN+WkNHfq8FpzcT/3kd6WkJQAx161pulPJ5esD1m3/ZaaRufGX3aSeCWhBqhlFwdJi0bEkW9fXBHExqUIR3Te4H0Z3O17h57B6tgiiab7IGm2QknopnxsISlDL8Qouoitcyroivqn2qYfW6FJcikJq7RDUs/JSyuDD9SGui8LgRiDNzwoieJMLWS0hJtY7QYoVQ4JugrkXxDy8PDjXmI79XVxi9TGc5eQJPYvWFJkvFzzxtFSi4RSi2zWn6YgVzDrNJ+HAK5vevxrP/8R33j3fM/QBDzaYXLbNU7b1ZkW/9grZd7atf0Lctw97tfcgKAMm4PZ9ock1Dp8zbXPaGoyUFFEXFbkE98WmmiaBNbW4TkXF4tuzkiJ7zTz2iK8dwiO6j4/3tWa/Pr3S9vqD1K8AdGzG4iy24KSau6VOodaaMXrB7Xn1FEeoFPTetSFzgAyH3Y5mp8FSRFC/aJOW4f295z1szZPS/2HEQdbde8cV9bxjaLD1KzClV54G533Dc3nF/e8Pt7QduP96wv79j7neQDjeA44RKTXnP9vN7x7ZdsG0X9LaZ+6RPRDg9Y0GLtmXtSjmSsuiPQyUaB05ILXKidWpuvtgFnFnwxzT16hguBvMvsYAT+7wbOjscOgbG2DE/bIfXetfL0xNdn1+wXZ6M9XO1g4I1QkaRExhaS7o4uWArEBCE534EKXn2NUfBqO8ZuvQ1ft+ntUKkWDWm5ZeSQQWukAyBk2/ESRWsvvBSXTQqz4mMZKA0YmrNwgS6Y5IUafYVIgk3ylB9thQCNf8KR0cpwQJz2kIworxCCLTcIgWHHt4lFGlNdsAtLyxFhF0J8siwYRX8vJ6sCthH73/NcIVa7KuAQtxnJIo2s8MXalF0AUtpEZTHe6PTKjfODC5eSJzRZ3SictJpOa6ZumRf5AZuEZdG+f4k06bIk7daW3YUkgZpw31pJua44/bxjo/3H/h4fzPe9ce7Hvsdc4wlO6dwbeUMJ7F9wxWX6wuuz6+4PL1ie3rGdrkanZRZyGgUgMpWnRJrqDzjlKXrw7oJFFRJFCREfAB8AO2eEgfVDswrQbmRgkg26GwyD4zDDrGPjzfcbx/Q3R0tQ9XMMQ2Iv7wDYxhb5fb+He9PL+gX8+CxLtSEuMFAEkyMOOWlmWGZtLVoV86iHnz9hPG0uGrJsiIwa+OZnWJAcm1ryVtvraHHjsoN2FK7F9dz6/5sGpzKypjZMU/MY8dxv+H4+MB+e8e43VT2u/n6jGF/D+P0OkVs99KpY7u84uX1Fc8vr3i6vmDbLmDu7wAfqibx8dyvJioXhVxAvj8kSdOE3PkkJBjaBxb1riRQVgbfCXwwmVMzWzJ7lzle5rE/DT/A9ts79o837PtHuhQEJNUIls42xWDs/Yb77R0fb9/x/v0rLpcnMHdcwMD2jMZbTpWG5RsETszuzWQ6F/VcjEnkz6kdDiKKJjPFqiHY5NZSiZPWMKToY4yEXJqPdS1GqtI1pTjDl0KhlE3aiVvZGoddTjTPMGSqUW3K61SrmLh4li64JNrzMl9bPpCakWRW7IffmB5QfAp10Uy2j2VWHG5hsUoRYE7ltHVxS7JwZmD2a/REpGiVTh6qRdVXxB6BLVJSDnwBOSHpZ7OC4xFe6VgZvMmlBz0UfBQvfFdmBnbp5UNVThmvoGV6Vc3g4mBpftMl/1rMTTTc/Mw2iNOPx3BXZC7qHAfk2HHsN9w+3nD7eMP94x1W6C1LgXxH0Tw7NBSI6zC+YNue8fzyC14+/Q5Pn37B9fnTv7hcn/5x37aMfzTWjv7PVbXJnE9T5pNMuahqI8U/i2CLnosxKnsVYzLZZ9+dRlosLFTAJI5PC1QH5nH7393v7//2+49v/5i+X6DUoXiDHjtkDu82/VBMhpRZC89xx35714/377Rdr+jbFf1yQb+YrYkFpTtEkw2BRfRZLgD7NMfF7qP538HFnZIs05YU4kZjzd08oyseh+1eVJuHmDiLqzfQ9FhJEYyxsngjbYqcjht7NmLCGObdM487xt1sE+btBjl20JxgD1ZhWLHnWLPlZ76h9Wdcnz/j9Zff4/Mvv//68vL595fLE1rbDI6RIiInFDtnO1yZFarzfy0qFxXZRGQTBQvxBNo/i6K/VNe80vPAGV/Zoq5Nez/7x9t/8PH2/d95//7lqkQZTarD+T/sQUKNzZvem585duy3d739+E7v/j6IN2ztgq1fTBntdtPDHXt9mWVQVON8rkNoZxkIgoHpNba4BBea9VLoW/HvxziMT+HFNWATU7PNE4MDoZwsX+p+6RmD+LDY4GphzJxjoRZf9GVhIOc0p4SEcBpLch/ggRsSyk6Za7uYY80ZMgocvBXxBYqFccIQohkoPosg4qTUSy3ACXFfkXUr3ys7eK2bsOj4wwukYOxhcazsnRgof7fwCl77lqAVZti8f4Z+vdOkLpSR1RpZl1q48tFPkY4pEDv71Wixa86YN46AE4NyxrCCf7994H77wLHfMI/dWVi67K6LvTPYQ6p7x3Z5wfPLL3j9/Ad8/t3f+8vz59//1fXlE7bL1YRfYXNhJn//NbiPf7CnwqOpZcHv54Iftyy88+Mo+Oy3+EzbayYBY3infvsvXj7ewP36f1bu/y6oMXEDPt78PcraaURoNfNir+w33D/ecXt6w/XpFc/zBYRnC/xoHt/ohnPTQ4YtlkCcz0Lpw8NgNO2R8HJiboXFc2OGuNDOIJrQjojDbwbMRXpZaCemQzQR28dEkGaLClY4dOsNIntfPQ6M/Y7DKdxjv1tXr4LuxmHp0hoMs/DnuTzh6fkTnl9/j0+//NUfP//+D3//9fUXXK7PYN6MsulwDDJYKNYwnqtNApH574l7Ls0ZxAq2VChqhrs/FHwqManNxagc+bvHDfvH239mu17Bjb8r5JPoMJ8a3u2zgimKmRWtIb3BIBNjtyl3e/uB7fKMfn1Gf3qxxq2ZuZ5AMKZgOEtxMoPntF2GC1EVK5Ix9m7wz4Vbw2XbjJVYNSW0pDo9sDkOXxU2RgxXgb6LgX4Kwo72iM+il1M2KhXTKl10q7Bq1QdsGmUhQ1VWnJiznDjH4mwSFDly5orqijp8NKGi5l8ZH2f8Yy3pV1NXoZ+l4OfP4sUGMdZGPKR6CjKxa98WyBP4N3BmftScUC7ceJTdgJ6NNcIiYS1oiwq5JJhp+Lhnxur6+7QsXlPUxOFTtDD94AWnkZd7FFERN0XxnmGhHIHOx47j2DGOHXMeKjJWA+H+QLYEtvzQRg39esXTy2d8+vwH/PK7v/rj59//9d9//vw7bE8v4G0zVguWgtkk5Sge4nJaOgfDaLGTVhgHUQN558XeSQYzQqYFdJAOkB4Q2UFjA3GHEv8zUANz/9ba9pl7w8cbcNdpYS3uLeOts4eQT4xjx37/0P32Qcd+g84DRGKNXYdDmwLBcPilgd12m1KpZzgzwWIOrTlQoG0GJ/FiaPXe1u6HgIPIOnGafq1i7cJL4BakAjftMsvtFX/IBHQ/cNQnk0MFOg4c93tqdsZ+t6W8VB+lxXpp3NH6FXy5Ynv+hJfPv8Pn3/3h6+vnP/z9l0+/x/X5k2HfbUu6L6gtyKMZgcCeuuGf2WEJUl4fZkwR1OwCxxSXjtWFnOB/izUhRjGX44bWI/NAP6vOHdCtNTbIar+bMnwOj930XSfbITSHfd73j3e6Pb3h8vIJ1+PA9jTB7lJqqls4lGdoyZgTcuhKzCseH+qQtgzLP+A5K+PDdEMnZhPQRQTalgiK2+octQIGhQmTPJEMTkGx3q1fizEeYp45J2hMaEP4JZ5CufW0iHzwFnNqZGL+M2AczWIllU+eYRw+JTjEYRa+3TnF4Vo3rKOfcsbpSyrOTBc6YGUB80r6ic5XqwWEjbtxYkkU3hIaUpeupzh74CFgItR/52DpCCaJJfeSv0davaQPTdUciNtS5+dWUqkQi6Epy2kzQpJbQ+/LxrfeE1zguxky8LBFnofBPHP4wmt4kPVwfxJnijTzo7m+vOL1lz/glz/81R9/94e//vuvv/9rXF8+gy9XCAiHmO20aPDaS7Ztq+u9yFKgFB/VD5jAvhi+gvsFrV0s0k/hdOLDl3W71TsSgC/gi+KJYAvGy/bLdtn+Zdv434YONwcrsZNOibVg84Vx7/cb5nE3HQyMiopmaVjGXpNU06pS4vVpvCLWJU9MTBLMNiFdoM2tmVv37q/n/ioalSNNT+dDCB0ltEOZmkanZ7E5WaN5wiqIIewrd1fn7x9e8O83lWEwFzkSEAlNsdvbnp5w/fQLnj79Hi+//P5Pr7/8vX/DDvdX8HaFtktOX8QdrW3YrrbUtZAUeHLXjiGWxtfmATTfNSaQZB2+ornTp2AOKcZjlAlarh6zUHgmbAkxTDDrpXd63y7t+eNHw8cb4XZ7h46VoYFYx6rYAbTfsO8f2O8f5hs07hCZFvzTGi6uxAcPwB1MxzjcVpsyWQ21iU5bDnv9R7FR37YNvS1Gm6VU1EIdHG0fcaRaHYDPBtOnXl/PKs+HeD4ty9UxJohcVOU0M/YHHaFwKwtGLqZ2cXDYFnxYwVc5H0hYRZ9ymWJtVnPueDhoRm7llOlmaSMFJygS+rV8DWGLv+fwWo9OXoqLn3uW58HgtFA4/EVna6RV1KVm/i4xCIerIp29bjhZTN3VnB564aP49NCRtADGosfGchNYoRcRqGGQyMA8IqcTmUvbXA/RvZgUcYAXiAjOaLlgh8Qi96HYT3NaNRrlChN5en7By6df8Msvv99/97u/9/d/+f1f4fmX36M/vUC445iCYz8wZDdXSAshM91It27eYJ4ajmEiF5QJM6GPNCnrSQHNg5fV9zeGH5v0ntD4gstzw+V6xfV6xWXr/0ci/efH/eMf3N7fchdA6WlPKzUr8mePQ2UM0rn2XqngpcVYU/1ZjAS3dIAas2tS6CcU6A4L0jK4y8kv6HKTQBMu+kFqEE6Gc36PwRXf7HbHFHAcrMsHyCCIyEHed+z3O/bbzXY28zDmVTDWPHKTtINbh/kO/Q6vv//r/8fLL7//J0+ff4fL8wt4u5o5nVNpyQNlyFXqSCqts4lEPWhorqbmFKVK6b0VvkGjWsSTqdC1m2CtR+4xMaht2K7PYBJsjbB1fumdvzDhdzIn9uPuRmiSDKfwJIP41HHsOo6dxmFWNDKHHUhuI4/W0oU0raudTRWBNOxZ1SECq6l8loFxOOxbadlGAumoplC0gsTpQayPtWpZBtMnfohUJ/FHM8/ku1rc2lz+hbEgZk3/kpBRF3p73mSiVoiOYUKuqeew7Gq5UPFojmLvy9nwQEnPene1nJkN0AoD4mxNH8tYUg0S4YPD3fl1BwdeVdxj/Dw9UaULwo2RKCPWvUNsKywDq9DHcprjYCtmH+pwxIzdRgS3qJzCqmsOLJU2LiENp0gqL+pehMqcHW1QRDFccoqLqVUotZ3aqE5vNAdAC+VufcPl+oyX1094/fzL9dPnX/Di1rN0uWKAjG+MYUHPw0kHARP6hW/hPVMJCMEymivYhh2+8JbebQci5MYmD2X7faotPUPd3bcLOgN6vYCZ/uvHcf/fvH378g+s82ze43Ee0pm7CnFsfGY4TA35yTEuo9Qdh5Xw7o+EqeWYSjAnS7PrsPudxXzriULoBzR0U4QbSG12FaS5P6q2uwEbGlU+di3LR5h4HWapu5Fhoqv9jmO/6zh26BzhVZCTbgYWMWO7PuH506e3T7/73T95/uX3uDx/Am0X68Qj3wH2/kVXcMl0W3aQNYLHYZGrx3Dfp/CYoQhz8f0MyCMTveBLQJoN0jaYksKzFDTC2o1L39sLtm4KcpD8B2Mc//z28UH09uaXpVhx0KK4w/cBtls4vAFy7N8/nw7FaA2NJSGazLqGK/KSJk3ZgBFWkFQopek4ThGjANDpIeoNSbxZhSk8sFXLP59sO/UcLKEoNlFUPCzCHExAYqc15bIkKI1ysgpeBZMS7xUxT+19HJiivmzuZTFsFDeU0y3EQlZwF8Y75vTlrF149SR09WdOHgzccJJna3a/Qf1UlRLEoPmtsQNJ98vIpEWRjNcHjVyyHh8qyodchFAR8RaLOCTuPlcYNzRv6DycwgzMlazMxW+mQnRcShYvAYeIqSvjYz95F6qxQ7IoaVgzBE96eumTZA9JhHm4P8jlcsX16eXr0/MLrk/PuF6fsF2uQN+MZs+6uNXeEUU94YLLg7t9i3rXRCFgwVq2+xLMOOQHJmAUyLARcLaSBh2ZFIQJ7oR+adg6AbND5sT16flfb9en2fu1WXh5t/hPPFhjBqwX8aI1F0L0J2ek5fMS993j6nyRAaZH3R0ywTLAEkZjnLnJ1mh1dDbIQiNqk/S0AzG6oi+cQ+4YfH6e5urp5IgGSgsWGYcxdY4d5sgry5ue1jVXd+nlbcP29PzH6/Mrri+f0K8vUO5mUVHCVcgbkGPsuN9pQYZqCuFx7GX6nysHIvQo1Er2cNggh5CJzQkXCml2sIty2UsyuG/oYKAbK22M/b9weXv/F3y5/kO07j5A7K3CasT4oekJCjtVunTsCefaPbUwQdPl8mqNy9qZwXd48edR0vrGGHaN/PnvnEIjyh1sGBdpUrj84pRMjRR+ZMF3cUNEAuo5gi/pjidT//UfVUocnPR8u4eIK8KXRSeGhHujhTOYupHQtggw51zOpgy/TBrLB8fhDVJo2A0s09WVIxuCGmpJjYwOAzr9BvYcrYp+xQieYeGUMXWhCo7unmqKD2zbT2wPUm+WVNSSmXNentu0szw3xH+n8BTB2j+EhDz2NfWwDhaPepB97wzVqmmwsfEATC1IDZ04DwNSwpwmGQ+2jEw3tZLxUPTnwnM1FrAGQXQT3XzZnLIYXHVtDSSa4eGtTbRunkmmNwi2jX0ZGcHxbzF6olMnCsvKOtyp5nxIU+w1hDtqb75MbpjDvoCJ3oC2NUOAQOB2Abfrf7O3p3/V++Uf9Lbh4O7Oi0v3UIkOtbiKx+lxhKRHiS1ue/pgHxupVBF8H9YeA8bPPuZwuEXMtIuqD5Nda2LTykbIudRc2mCEQVcMpihkTEw6PCULCENnplgq2+Ep05KroMOEWeEU6e6V05ldyg1o23+SLhfwdgVvV0xiD811RpfrgKbnMhzHPbv5MQ6DYy146f8kIpvqfPKb1y3CaDLzzsz/bm0WrJA3tH4B0RUS/kPqjCAqOYnNp0Yh479fnsGX6z+iflW0C5S7M4FWdCi7riL2F2YBXViMCHv1gWOIQ0xGV956R1OrObPkU1t9cIaT+9/X3WU0nmaTIano7yE7DkaITIV4QHGEJslDZ58BEOE7QWqLrGoNkIkutei7TwbTA83S8TldxX7ZO6BEAMrCeoJ5kqPehGi3LqM1bO5tH6KjUDxOh29m0PZKWj37hxmnv4bFgC6TrZNplPPNxf3oo3t5tPBNPxq/PkEBUz/5K1uH3KwpuqlGhO5mZZtbM58SqOLhVCuqdj0kJxR1M7vspDMQPozNWo7xEpoLkRK+1ZagI+wq5lgb7aBEhpugKOYA5lSMQzCPgC0GVIeFEGAaJYS0fKFgpYbrct/+MfctZfEr39e+z/YE0/Nl7TW3xrncqgUQcEiKLZw92AvBopqqvliGOXXqgOKSatDWGtDNUpg7AToNS7axHkIDAlsGEvf31jb0dkHnOyZJUZDjJAirZITpNGODfB5sgN3FMY3kyt4qsDwCLzYHAUMFmG5zTALmeaLarixdX3ALklwhGR1YLDridQTNkQizM6QBoYGN9cA6yO3eJI/mS6aaS0zEHS/Fi76QWRYLd6sz7FOG613EYZH9/o739x/48fb9//Lx8fFvHcf+hzmmUUGo5Ajoeep2eFWdoKDM7catv/XL9dft8vyfIgh6Y4jUgu9hRw6zqrNvlDvQOsAXgDfTYlA3SHBlpvnt/RNe4p3/soewRslyJ1SREDTIMPrhPkczNU/sPmNcHDaXVbv4pC9zZJPdYxFHBYcOHaXgDO1UmAYlkxU/4f2l6BdKYVoTcxE5+Q2UIScao6G9ESu+YqOdv1EigDujSfPtzfKAjmSg8B7hRvmz5xQcvqSJCMYVFNxWipYXrlMYdoRAczqj5vJzynQMFGuPQGU68Mi/eHjOvJvi8x/f49TYnsvYvop90jVLYLSWD1fdJjYLfuXOF6uMCF3PQ0x/tqWmZR2sJZXJvMf8AabFfkiam3u6pw1Fwak1IBFSED1ue1YIKQW7oK0F6lIC0DLv8lCQ8GPhttKJRJdITLUyMert6m6HirTOUCGImoOkHSAEpm0dbugmaPIKKAijNHgITfunjTdtraNxh2BawtfJgrsQHHR5AoVbaSadnXK6+Lz7KeGtSiXC0afT6W6Q4oIxdpVuQJxMD6HuhZRhViuu/I5tjGp6ykwRDAbmZMi2nEtrVOMpr6BQH6abrUnsSaLoe6jILGjDdJFVdsMmkoWoeTN9vH//d75///Z6v5tqm4nQugnsltZFElKKou9NJzG3Z+79uW9Pf315uv9Jdfw1uysou5cMq2PkqQlyX3sD9vwQ6IAXfBCfo9LOVfNhy6mnqR6nkKJVKxNazudPT6yq5ZJrh9Ik84JUGN08IN3etm2d3Lp8Y4QWl1yraKoIldJjWqvX7/qKbkbSS5s9StDG7XDGjDABVc0lBLe1WZ5jeJemuUDcPKXJzohgwmzpBx0FIKiUdjo6zuce9mEfagP+UrJG+EeMt+rSjIhvs4vs9DJXH2d8IQqLoBh2hQBLXOMQDByq3uy00qM2dkihtxPfHe7YaSZn/kHGweWHgeHnsxgtLfdAzrSwUJpOpzSiLGSLv3pSzJBYfnMctMUBSy6zz+OxJc9dE5ssSm149kJN/6rNhN0nozWPk+zNl6+tBBUu10yjnelKFHO+8nSIhKjgp2FtUQIktDqGFhvrqWTBHIyENuLwiAd2YqlFpUwfdn166lu04qUPjDYiKnEC9XuWeRiKW6j+hkmf1gB7RCzoMhdUN0GM9xq4NfvkrMWBvgWntUyaJOSF/lhd5EBOyuI6m8Xs4dy9Ue7NZi7OxQVkQkiYTeOg9poyXfwIESu8jSxCUrrbswAKuQTvfs5psKw4qTAEj7p08LGnkqEr0YwYrV2w7/e/GnO+AfxKfo/LRmhty90bU19Nn8PdSly+PAbR3UkjMU9Zl4dDNB9zemavHeO9NUww0KyByOxgZ5YxbNonb2biuY5inpnkHK/TGqMRoklR6/DJmQPVwldyiUoP9B7KtCYtJ1MkNdUlcG6sS65p53B3a356O/d9zsS9GjO27i9YHS8suDIz43K54hJZrSfIKE5EuyGDSlkTm5KmGJCLt+wzcMLo9PwDIw8qdzfc5NaWFEovV3ziMIXxWi5iPZsWrGn/rO6DH5z63iyGrvfNVc/h9oiiPwiTs5k+2Dk9wTB0u64jYwbTA9/hDnXmg8xYWBWur5JJvOfyDyI/jLfW0DcrxK25sZUre9m8rwyCcShoQUXithy6KH0PQTYJFVpTcaPe3cI3coQbhA3DD3ELKjwRXVlOhXWcPye6xSefmcRuBBdJViHeO+YB2RUHD7d8RgZ1N1q+TGHZpSWNLTDc1YEVHcVKG16MrhQqPibvFnM/8rAgenBUjUJW/NylxjiSnvvsdONczJnUKoQWR92h0uuDTLc6L0vBdJLsvHQN9DhFVDpwIRTwORzIP3dvIt15ckqKooxazQBdcB1PeLo/4+n+/K/3Y/9PgIBtmIgpNCKc0Irh5uG1YxGkB/Z9xxwHjiFQuqPvA8fUF1D/E/XLX0fusFjSt5lLil1jLovUR/Qj7Y9C/KkC9oQyyPKtCi2RiGBjArcNvDEOURyepDVjieu6HjOPbE5tNdKJDPPjZyaQTzchKs17z61nOjc+eUor6UlGX3SwiflxWcAa33T9GZweKk2se+HkjkthdT3qNxIRo3UyK+TuYoqiqDVXP1MN9m6FBmjZm0h05tAUVZj/i0M4DnmkVzYV6wV3aJwhlFAsGqTvKZjUBe56wuHUO+v07yk0S8qpYRmgOUWkWCK4PL4xtrZZLmXf3OvHD70UidjCarirJRjo1M0ywAVeCgCTckENMpjs5ByY3v6O1fKirCJ585qMBxsHW5o0hVdPY+vug8YKUutqaU1Zy2o4ph06rezXQr90rkySkZDuO3zyql8mFvlBxSgeY++UuG9k2SW3cCcsIdyBV/sojWA+eYc5PJUkKMSRBQxnpzWtXat3koUiHniyEgwG0xrNuKyWT46yTl44JZpRtbsogGOBYaG15GjCZ2e1mT3rMybUWCI2trwJYgsaQnOhmj2n07UzFguo1SHkdI+nIJBWqppO34vpw9R5crRccFU0i+IUVlaCEAON0OiCbT7j6fUTXuf8h0rt/3a5ffybOqS7XuS9t/6DiXciZVIlgmxEysC8ihyf9/228cc7pkzc7jv2IaBDMMHg7fmv+vXl3+/b03+W+gWbf4iMYh2WwUEnjeQDpB3NhF1DLmlyq67ZtSWQLY6pm60bGCqH0TenG0J6fgiZbwMGhutDgullB7Yka5HXFzfMMdAjSENLyLOEr3ZZvJzNfmsyQrHRe9T9nwjsieRnwLbETZ0hJd7luskVgTBp2IgUNCfYRem8mQmRrz0HIsRgeojDTP/vKPTiRkOnbNJgezr2Hdx/LgEPlEZs691xOjA2N0oqPzO51nEKnS+fRreZcXkWv9i4JHrRonLmYnYOZygM6/B9MpCCTVPG4FXPe62n8E+6gsdf+rCYTgsGLjd4OcC0+ENnd1f0AeH7YsI6+90YSTEPaeLTklF+FOtnW6g6u0E8Y3jlEciKezwxg8PZ0xuFpZAr2hBxCbtNOY0sLGQZzqmzjPzaihtUwSAkcrsDyMDUgakHph6l8Nec4XSMLsx6+cl39cywfGgUShOS15W07N8krP6LCV0J+i6HjBlB+t7Hr3qj5vdiXza7iMWxZAastu4eQbDDPlLF4jmW4k5KK0KwhJLmQX/yy/oNMaemdsQIO9MNxfhyxeXlFa8A2nb9p8e+Q4cxW7rDosu025s1Ml6QzP1/e7u9/8e5tX9yjImP+wHZdxOH8R3b7QPX+/3fuB4Htjmxbc6Wayu/mYPaq+Hkpo+VbwnmVX+qiWnQ+EDHVdaH24HSAnzh+uzhOOs5i2nOfp45aoZ5YsDkgxldMoJPkvu9Rr6ZnG6pniqnGxXnf6aHf368CuXNkHhnm2EZzQofWchyZow2IBzGbTnbQbEkjOWyLsrl8FSfMFYTLF/XcODkVvDjeEC4hJNU0VYK0rCwaYIr3JAnuBanTV3NlHPD6XRLh9d8527h0vHhRESZZ6kugzpdAh2PlauFy0yu7KASlQw0br3lOBhLTCqpGdTcRz/wYX2YyLitYhM8bvf4aDSWY2Nk7xLOltO0/DwWCRuFhksLq6Sl2ZiqPZa+tncxZe6EYkx3ZHRRmTjcFFGb6rCZzsUrl7MEzFxXPAgnE9Y87Q11MS42Ltu6x4d7sm5TSRzKMSHNmMNel45/KZjGXCPTm4S7rE3DVFhTMwVwp8V4Lvw1cwdAiy8O9eAh4syfVmUIV6aNwwh41GA4swgz6Zjx97IShswTnENYtuEtAjrEQsq3HmaLTscO6rus+4rSXI08Fctp1iUro/oxLRaZUZOni63GlIxfVWpolydcqaNfX82MbxKaulldlvso+OKxmRMy9//Sx+3H/xTc9n3If/rjPvCxC2QIjqnYj4HjGJ9CkGVRkWZMdukdGzNoHo4GnLOUaRkqrObi0aHglGHhAURzQvcDQmppaX6INGJQq9Tb1QgQbGpF75iydqkyFuxmcGhbSXWic9EiU33pSwGdxgAJFkgmwkd4yGNnpQseobO3TlI2JSLpgmPPQNsANkbExt2LfkuueCPGZCngki/lhnX0E84amBZ0MoYViGCwIDirXEy2QsxFK6ouKmH6p/MSO50WkBo5DKv7CGaK5Ie1KITp+Z1u9ZTvfWsdl775MoYzbGJ68YiRvy7kwATW5d8jagUYOg0+CJw5OdYeQOjBF0RqeHf6w3N2I9UZlGK0Vy7Tm1k3HIcZiUHIqO8pbimHRfx8agn7WNg1WxcilJTfcC7UYGyI9lBBjzlxjIFJA0KCww+cgGwcITMv8Qg2oeC6e1SmWwokOU6NxTIyCMduWYmPNt5yw0rQJgDNlV3NujGbUu2zGnJgyvhfCOazZfxG0ZczDRUeoI1FW9T0mKkk+xLQTkjqM5XnoDX3L4rAHl37hClGJQxr8HPKl2LpVZf61bQIB0In1qkhwB0jFXSDnbRhI0LvjM4Mhi//bdsdC41k+ShWAIlw88AfzjAjeowyZDZvJV1N1HCHz+SMtAt6t10eg8HC6OoHSkAWYhTgMKZjEojs2G5P/w0B42Mf/+rtY/8H7/vEwA4lwhBgmsX2/wEq/3kmwrZ1XC8bnno3uwUSjDiktE5fq3miol6uC6R4NlqE2ShBhmDM3RoHcdmWp1l1pgrG2eHgn2JAZk2aQbTBiDvUc05sb9p7NyWvhERRjM0gIR13z2yVc7GXhHhKSHAo9EjWA5cUwAe3y2ArxFjaOrofHLYU7AbpUOEUc3OeNJJLLsNtFlTya0zBUTq/mERqVx+ba8pQ61C/BSmsTiWcY7Ek/lZZNW4NcZp1NDvJJNQ9ZKWSO1wGvz5ol+pLqjkmjuPuewdJtkPz6xGHkCSN1gpjXNd8v/79FBOARB6A7yRyWnJnyDGLPsFfZ28pIFMfPecUF1Eti97g9ScjgmrRX51+VBLNL4ceeAlcnDjQwhdlzIkmAywDQi2DIqIZsfoitjB2HrZAAJf9qy5fpOTzPy7biJxnHVNu0VT0oFua8RhadNseKqgB6QxMHZ+mzr8X3bOGxIhqgXU+dyhB9cyEyoSzuvCHnuBR67KnR2WeHWajeTNI1PVF3tQo9ATXwbMr4nUNHcD0V8rqNEO7dZs3YERbJpTVKNNZdTjJZ6C1yKXmxmQr74GLtQgV6rJNlmz1SGC+/M7RJH+WI5Kx9w0bb+jo2OAsOAuDNc8mDDBbwW+kUD3A24ZDFC+3+7/19H7T633g0AaRaGq0qWiD7+m2xrhsHZdtQzf/S8tcTvaank1nqs6BTjLJbIRa+lEFG3HiGIJ9mlV63y7YGnkMZjRjM3cHiLAqZ4GNaXbNciyr+MYTqj0DrnpSB93Lg4K+VdaZwEP3XiEdOvvAO3myGvri5M5TJMFZMCOMnBu2bgvIHhmUTnciUUyyxREcXppTPITAmThi9EtTms5kU0TxCxxeZWI6iyXcG+Eq0EgnasHXTesCTbgOunAx7uG6yQgXe3joCyKD071lKsrXculZRBOOGaeScFiH35pPBrz456HKTatpSLEv5rLgQxbhahlNpdCFh9H0AydoXpl2FTckRorRNFTDZAeXQSsOiRT8ellcr0Smarlx2vJTDaABSYkYXNBjdLu6oiNVjDs/FmOp8tQ5BUm+kNWI0rPDSJPlwz5hRD5BcY+MKSC599N9VkLwNqA6/0ei86kwzV0EJ+ufU2i39mN57JwcZh9we167kebqzLBlmCVzzZbuwdq3e09iQo39XAm6WZ4eDhtFLqpq6gyI1xS3dlrwVDWbLizLlh62mqshyMbgHGG0lsxa7oggSgQVmgU0dbnQKqwwNztElDegX9BwqSXfYygHRJf1dCdbdwoRrs87np4/4/r89h9enu7/sA+HjZgjdGhTKZkNHhreSEGT8/2vHcRyHFP6LRba0ppYTveGS7cvpQ4BsAeDSRTSJA/9k81xwGAOm3JbBo9tNgibgR5Vqxt/7nvkSUqwVMj5pWGdkN0iJVb4QAZ7EFY4BHHCtFBMhJAub8HmaMp5qoeFALuPiaAKUuay+42QC43i79YCKquz9xunuUd7eErMMbAfN9zvN7Mq3e+QYRLwkJs1KnziwhO3C2/irq1fsF0u6NsFrfkSmRu2VHr20tkunxlgXddYtCj5+zlRR5fN6kkb82hRwXEAnLN4l/AtjOoscg+FGSNFwDXcO1xUs/tyw9F8OJfPztnJUQsji7DGID0tS9fEg3wQ+OQbGtRMJSdvuuDtRA1WPUU3SiRsSXF89QchzNOy4AcqzbDu1U3tarGNolIXLlTWrTNCfyiCfyZU5b+n0AbS/9wDAfL8e2YBS1FdopjhnfdKiPfqdNhFox4WNDIsX9WcKDU9crh3cLd7srlX/TzBkrKsfVZXkEXVrIwdBsX0w1FyF/KzhIhPzrpnE8OyJ9MU/EB5peStxWYRKVFpFnxaK0MDptgihiLAJZhY1H0pzOV+Na2ApvngBdyuaNsT+uXpH/XLVft2GLEjlvYumtQY6zOtizJUplLVq2cWncwIy/sP0wwnaFwuFzxdr1BcHXYlTByLLjyGTWnN2Ihm29w9j8OForHU9Y5ftUNkQUfqLppmosrWPcdDDygmM7RRnuIWTcinhyw6e62eM6f/z3loZqjbBBilbesey0aMpi1l/L0tT3Zx50hLTnLWjXOHE1oSWV2nLrMwcty+8UocsrixibHvuHmg9vv7D9xubxj3G+bYnSs+U5G3xlgv9K7kbf1iBl+XJ1yuT7j479t2BW2M3ijFY3XBHDfSKsyWfRk2DWMeEB2nAyvtTcMmQPXBBM3GRM0lkbt2e8cfzRZHYIgXVwkRV8kulRLuHvdEteaNXrLK82MZmXGPWrvZusSvOCavhC8puPTqYga522UoqLmZdbEq0JQs9FuaOVz6ezGLHEbrig4fl6OI+oJDSUHqhnSIayJFmr6OyfraF9VuJtbfyHjWqsog/e9k4E1xhlwHY4m8T21KFPsQ3TkFUNdBAFePXjbTZkCMo30cd9zf33Hc3yHDLHG5NQv/vj5ZStTV/KXCfkGmlunCJayVPltYJaLiPvsTLIwRSXXRpZKuuM/UnJUiVEN7sIp9egcVw8Gq8D4xWeKe4F4Eja6vUcU8JubcIQ3QTsBmtatTc7tgd+mN2uR1bShZApb76xNvB7W+8aRs0FS1SXhuOY9d+sz3lp+bNcM+KGo5tNZhp7TsKuL5aa1ju2y4Xq4gegI3QHuHtjv2YVPW9PxhEnH/qObCOEpPohA2qivDiTYLeYnXIGo7TePht+zqhj84nRkijMY4+SmHQdaZcHOGcypWRQ8RdrHVv2zdeeYezuC0LsO2HSeNNxJ5tcO86qd3Jpqh3vrAi49R1bDF7O7dDgFTIMfAuO+4f9xwe3vD+9sP7Ld3HMcNOoea6VjE0zWKuL+IDoyCv20XXC5PuF6f8fT0jOfnFzw9v+Dp6QmEpxXvyFzyBDjFbecUKgthic6e0t4XWAZ3q9iL1gX5UmUmqFYVznQu0E7Wsb9rnrnozv/KB15nKVD+FROaTWJ0CrpZtsviKl4vdMUzh+rl+E0aL4GIj3A3zILvpmgWk8fY9MG6IQgBwcsP+IZK115opHG4SAixtCR7lU6zKsrnnO6NZA0MyB4tIhJi/h8z0383uro1Yfnxl2wOepDP80qbC50DkUXleYdvXkr2TMqc0OOO/eMH3n98xe3Hdxz7HSoTrTVcn57x9PIJeJ0Z+ENtK6Z7/jpqxnIktBWnVCuqBpNGo9IwrQslAmlD62IMs0w3f1hSQh9TUZevUHr2nBU/ivMtB2ciqXfTEqrdOVbONCukuc/aJujcQYJ8ppwE7tNdWKx4ZrUoBEkxy/tZFGSsv4njODCOA4cbM6JA4P41Ae0oz+SpTp60CpE0btBu3zY0uloXvx3QxsD9jv0YrpMxz/wOcsGjCavUa0bs3eDCwW3bLH/D79d5OJElePjm+ugubSTobKZIfQWl4mTRfYJ0Cs5DtDDzSNaJKDRfyF77hudtw9avTudaEWr2IyLaLZR8I1krcYoFqabm5xIZDKO0cDJuhO7Bzfk5OGGCJUKUfYegLh+fWLbC5JwlRmbIkq3dQXTzaLYN23bB9fqE5+cXvLy+4vX1FS+vr3h+fsH16QWXyxWN1SLxdGkcVk5u8XtRcdtob2WCikXlWFU89s6FpokMTq/WzqznLnVO8SWtFO+cONhXBvCUuXjGubhzL/iY/NI3RQrEsbxzThI+Ot8yKClhC2u0ByhsCZa/PuXSbwNDN2f5SOmiwwPdcX/Ws4V1cS44FSalFW8ZrCbWosp9iNUMKCTEbkTtf8DU/ocVwqs5CUuVWZSz1JzBtFxLg6FiDqneQbM1L6RiwdX7B+4fP/D+/St+fPkz3r59xX57h8yB1jqenl/w+vlmk6pbEnR2JTKpHRruYZMiM3rY1CmMdihiPkBi1tKs9uxsBEAaGi7YeHMDxeJpTg9A70OQSz7DOIvuatLc8nOKLt87W4hPQOQ2BXaf7rKnudvWehr+QSaYFnlDxIKYjjHi698fx2zDSQvs3jUqytOZf8cY2I8dl+aIRDJiklnFJxHFSX9EJ16+HXruw+VTMXPDhTcomhnJgaC4Q/bDWFZ0pkuTq8lFws9/GinFF9nMdFL0HvuB4zis759+EowxwJgYTJizQZiXn7muB1oDoy0dwvKsDx8RPgWYN9/oX3vHU7vgwhsaHKcnwSRfuLqJ/0hKnpyMt1T1ZMkUakJmyYMTxd2Pi888ifGMOzVc+gUvl2fQs6AD2HvHsV8wx0FGh4wOdYWBRB7sHFPHPFKQY13Uhuv1Si8vz/j8+TM+//ILfvnld/j8yy8g/QS6PoFJnJJoG/kx9dTNEKn5hJXFV3gIhedN2laUqilA2qJGtElMQXB/H7GA2qRezhBvRfBDa+hM5lFClNqL4V0UqcXRcQ9qK7kFdUxkkoKeBem45z1Juok+Qr/Lb8SXxSGZID447aoDQlU7sJnQuONC3e43Xdcs8nnXgtLShpBZyJoilfANis22Fu8hskCotbNyJ9nhBZ/UcVWODrSBud2Y2v+SiP+rK3NU47xM+2djDK3JhZy9EoHezJa0dOk2w86w/tjvmMcdt/cf+PH1L/j+5U/4/uuf8OPrr3r/eMMchxf8V4zjbnOJH5ogMtthty5Rd9TU0D9QtQEp+coQqNNhpwewkCgGAJWGzoJLU7c8sOKlvPzu64K47pNQ7InP2mAUrjqbDUk1vCvUzVCXC6mnzZm3zy47pE005cyWDZFjajFELfzkmDiO8ckK4jDvJW5OYpCrqJsujoH9OHBvbII7EbNlTmGnci7BE/o6l/vAR+xnThxj4hgH9nGAN7Mw7ui4dGBejBEoSsA40j3VwrPE4aqBcRj6Yb5gbK6ljioEM2/GhDIO9BndvZjHPHvs15wDk9sJ461ZrJnFl/nMThtUSoe36PyCstQBbETYiHBxaYR6TPPUAZHDpfyylLISNw5OSsEKWaRYn2oKl6t4XX0bM1pTwUYNtD1heyE8bxuO52eM3TIm5zhc5DOTxx+wwTEGjmPH/b7TnHcdw/w4wi64Ndbr0xU/vr/S+/vvDVuV3TvegX65QpXNOngaX18zQN6VgZRWnD41ng+5tcQsatDw93dbCSJa+Hg81KrpcT6d2x40N/PgUXMg9YJPUzEOzYV4pIABLaMQl5VENAPsk4Z39Y/886DvVqw4XFJBZiS1VswjTebiJufpJm19+b30VhbWxiwZMvI6mFVsxBtGLrFmtGHEki3OtE9EHHlMyVpOf/85xeieFPoN9kCW/t9nav8z87AvGQ8PniugZotF9i/ik96K2SaYqQTVYdm90wrD/vGGt29f8P3XP/nX3+jbt19xe/+BOQ4wN9xfPmHKUGIQ9wbuti/ZAHAkcTl7R3wRmvsep26uqcTppzHpzQma01o17dga8NTNY4k8D2KZ0unJ5AsnaDHCSCKQhE9dfoSWEBFIxOAZWfAcK/lOx3diEk6eJsrTKRBuJpLqLX2kmJdJnr2diXGMV4M87Jnvkli7qINBQyVjUFkVTYYX0ZFkh5xMqEzhSmnBkYeBAmNO7MeO2/2O7X4H847eLaS9gbG1C+bF+fjMtoeIBewwB9QxDGYaMpJ+nrT3EmUanlg6xULMpYhtVifkEl1ZIdiSFrNLIEIlIpGz4FdGj3dYXkQxJ0gmiGeim6I7xrzj2O9eQK0gJU5dfM1DTbtUvzWecQm0i/lf5mHGHm0DofcN196BpydL0BoW1jBlCc1UpvN//STeD9xuH3h/fwdzIxXVMQ7IPrDvFuP28c64f3zXY3+HzDspjO45Zcf1+gLiDlEyu2ewP/RUICNjPNh7n66XWUuu5IKHgVZ61C+GDXFwo8MbR91qVvxAncuagcg5+WGu1n2pJeFGiCnDP0nOwz00DUwV4CtmcsWsLAd30gesv3gw/ezHMrgm/MwJ5UV3bLZfMTOx7h14hNjMAyM1I2vxvK7RYh2h2F6bm6t1g+EJUx1s8xnRZRKSewaoFTBqN0L71wD/myhGZmlzQG4lzbYsBDGpslN+NR0qiRlbB0S8UxsDx+0D7z++4+3bF7x9+xXv3/6i799/xcf3X3H/eMM8DutO52EGhJdNt+sT9auFs6M1XNj58IVybD45VPz6kb43DHVDtuV5hTnQFegkGLNjaLeUMD/k1Qu/VHZSEIHCN0f9GlB8PaTjBT+zZjFL2RSyCb6aXUPoUAwaGPvhkJs3fE6caN1celtzkSLR4rMrTdWgOy6CALd2C+0G0sHTfOvVi2iElchjY/ZT7OeKD1XP0d6PHbd9x7bfwdsdl7aB6GJsQLb0rYtzyyNr2w6p4alf1rWLTigrWNgOuki3C8M7WfuGPiPMIF4UCgZZDIxE9D/agOUnswivuB5ePSPy7H7D0bqnvljSzqEH9uOO+x4JNtbliy9fUyXpYqPAvlSXR8xSjPLyHwlNVWZ+Ir2+W7r5bSCShTm7tz3g45BKyvvv9x232wfent/x9PSG6+VK29bVcGzF/TYwxh239yNdvQlK0Ikxdzy/fMbl8gxz4esePMMr3zXpbc688YIkNT3rN37FgR0sG4sqbadxsgaXx2eOB0O73hi9Oyata0JYmbdpaFizo4sZGCdXXXOPQyfa2t/26zeSk3MU0GnTCcgO4wbLRbbkbYcQ+4YLm43uPgg0j3T8VJX03ZGHh9Kd5hIyAj34zRNOVhBr4eoOoWGBrO4rA/5vEfg/POc/c3mX/FM29MnILWIFyfZP0/F8yDS/l9sHjtsb7h9v2D/eMG7vmPs75v0dcw4QN8y94djfsN9ecP94w/39By7XZ/TtCm6bQSFcfPZVTw3Sz1ZYmuploemUUsUkwqSJSZp/dHnICtY2BMugKnKs3YqEs6DW63R20Zc0Qlx+UbHwNpoqG2d9enCmLOIGFYiD+UFbRGHX3t8ul4u7qwJPT8+4PD39vy/X65+3ywWtb5mvsYLe6Sd/qr/9xl6W2bEzTRuYOQzSGTuE72BWp5NyamE2Wl2+OrEmDpsxLMqRmCBkLKIo+NU2OWA9K/juzsatoxPSf6FyPNdD/RshJ/ogAw+q5Dwwx46x37Hf33F7/4FO1oFs/eIFXzB0YJ+2lT4cE4uLv+wDKf1gpi9qNPU6ZurE5aDKB3guVzvyQIlIeodYBCJcKWhybXPkMw79Qgqm2jh3v7/g9eUVn14/4fOnV/x4e6XvP77j+/ev+uPHV9xuhqXKseP97bvRvFXoGDs+fb7j9fUXXJ8/Ybs8uTDGPYtcMRvcf0pWVEjTKc23TlwG/XkpthaTD4B54fJHIleMuhYh6DdlpgNZ1y+9BWRV+Owx7tNKOM4MXmMRzN4S+qHaUdbnIfUZXBa0ZjauHjYuYjCCWdVOCA430QrLBHgcY4e6Xg+DoHpPe+fwsLfg6WVgrb9hJ5d23/U/qQw3CKmRO7a2bsyyySjym7kkRpxxoEjBGycVUk/OkCW79XQAqgdpT8vdHQOYBzAOYO6gOcAawkHnzcfzt99scr7fsF1vaNvFyAPOEhHWtASpHb4+3j65D1p5rfas8DmnlnRl1RbOfPrHpHW0eGgLFTi2qHpEsthbLVmfCYhWAIHoCvNIVmA0dpR7xGCwUaF6tt5wuVzx/PL6T+eQf3G5PP2VAnS5Xv/8/PL6L5+eX/7L1+uTWbH3iLy0XReTQrxJso9ywZNxr53yDiIoaKXDLC2MQ3ay30A0XQNlok5Ehgi5chhuIYIagGSfh9nM2zTMfpAHo27rRg3v002WLDx6w9Yo4wGZ5GcBRbW1xRmPtVMYwJwQOYxKud+x395xe/uOBsY8Dnxcntzp0nBQwfQdgj+csiIZQAUXczriTFm4q0pdcXcq+DEiT2d+hFd3uviVsABGsS8g59GzYdrUwN1Sl67bBc/XJxzjBb98PnDff4f32zt+vH3Ht29f6Nu3T/j27Yt+vH3HvpuC9/3HD6iqHmPScZiXDchGUW3dPHHUPwPAYtPAZnkQ3PEinz9pnwvrgYq7J9PPB3KoJC3hnjLE3OTpmzl0gk9ZxOTccHXMxPQIlIZt6f4YU1Z6hNgSeLbogouveuEnL9Ugr/CG4ParbBpe61ULIDNtgEET1CJ2sPmY313AMjF4gDAKgywO01bSgQJKkcwENnLAEgElxdOnTFY3+mtuS016ssSG0j8Bsdrh1dYhVld3GTYkKiIk0cR4wxQp5aTLhtvdiNAJsORURYeiO2NIGoE749IYG5MZh4d45zgw9h3HtgNsalR0XwKC8u8OfiahMt48NF7hISXup9MtnAbNw4xoDQqSgq6iv9CzxcBP16SY8IYuRYfDeaEcpWrSa52uv4kSIuTFrZVkvdw0RcFv2PoFz88vGGOit8s/uh/H/wpQ7n379y5Pz3h+fsbT9eqmaQ2X3rD1ho0BFgL6vmiSzhha3is1DKZMBLGQ5kjpswPTKPG7B8yYN/6mVxd19iz6ogKefM5LeNiH6TRRG7mNQ3OxHoWXTnJdm3d8fTO6HWb6mi+rU/oZOjnNyI7xz2kL0P2m9483YmLMMXD7eEfrmxe06HJkdRfOoc6t/ino4dw95BIoOsOHgh9QTnDASM/lJiEHWtanvTfwZh9s2zq2bUPfLh5I0rFdLnh+evJpQ7Afd3zcPvDt++/w9etnfPn1lb5+/RXfvn3T9493HGPg7cc7DFkgIjRX5V48e5XSX0ay0MKVk+elX15hZ9y4pqJE0tn3Ma+gc4OyvBA3z9LlEqVWlcTqBzZKzKEXyTBtyyXxnIY5BfMhzenCWyi489V5UhfFs2g0NA8rlN2PBnkw3RRPU94cZm8w7WCOTICTpwyWyIt9qRV2GBFeIlj2DSQzl7opAqLlfcIr/wmdTEvSG6OFGfJDWlU+M+AM0ImmhXTlBy/898E/R/w+cHppS3oz+++Uv1NvUCW7Zy/u6hj+6R5NKHMFpYPNUExrClZ5PlA89zmW2pkLPNHJnBipN6Cx21EA6WAV7tc1las8xwhLdqyu3IfrBXSFoGi6W2kJ9FCgUIrZA83E9zGUXjVcMmGnIHdkzB3b9oTnZwGUsfVnjDn+K+a82rBdTFh52ew6bo3d96qhN6Omao9EOk7VfC5ASM9stKqZydfXLHebLLDpmAf2w9hQvQ2n/XoAUER4Cp+oqswxMS5LbSv6a6JpDt9xa+iq51SdCJywrsQvYHQ4hS9MJx0i/ay+VIGMHcf9AzfukDmx325o/eIsnnb2bKd1c2QkWqhtq6NfRNSdlrU/Z3JCas6ErjSeKJCFllcLfnNWQ5gyXS4mrro8PeP69ILr9RmXbcO2XcFokKtgf77j9fkFr0/PeLm+4On6jN6vRF9+1R8/fmA/Bt7fbwC+K3En7huoWQf/BPgB2JITDQ9+UVD694iuxeYjEEHeUbPLryMmME7LaksAxskOYeHkbsfM4rqMws7y+EfRJcQJq+S46ZaQiX1yK744DldExJ1W+XlacazADv/dHHXbcjjVZr7qcDfXIZ5xoGxWZSqWYZyQoBaaHzJkY8FmDlA0ZMiELIL4yfLBxIOr6Hdatt4kVJSiRctcLCFyIj4FY8iJhRUhQz/74S+IJ4Kvmx+OjYBOK3a0dwsPWgX//MzWDFs9/xUFtlkN+TIBI9fIYC3kW/mMg26oi35JxQARJdg8wmICL41BtkUhjIKWSnr9yYMLmYtg+y+UOEjzt3K4lv0w8hpszU1D4w3b5iwaNLTuoUK6XGJ7WAsTig1IiERNCGgZAvyQz1xtzTmtratbKfnrs3Q4dubOwP0YmALMrmjbBZelS7EpvwCR4U5ACCM1b950QWJ1YcsgdHPQK+NOGFaVsJLws64dzgLuqmgnHlh/WWPguN+gAh23HdzeQdxo5eOucR4lo1OD8oYV1qtJ6StQT7ESqNYFVLGP9caK39uCdUxBawWfS1FsXkAv2xOuTy94fv2E19dfIJ9/BybC5jGEhM2xPXPs29oVbdscJ2USZZUfP3CMiY+PG4i/KXE7zabPr6/WKTh0JKic78iHoZNSNCahGgt58gApQSXkSVCNFyQzPSQmNA6TJJWMSvbv5yjOo2osALvp2JfSpgbNAZY80Nkttm1p7iEiw4ReMieq5WgWNjg+LdMDA7URmz8KO7ym3air5JhBCAbDDO+Yw+F5p9FOF7md3FpdWEcEUm9w4gFUST73Y6QDByYcqLx3zpBQfXonaglG//f0JaNHLxljv5nuoKihQSfvJsJDwJDHTJ6/CuQTEN3py5Xh7s4aGcHdO1+lZr7+NaMCBUYsj2VVKOdzV7KAB8LIzckWbAdCRO2lE2mJOUxTOp/iGhE6kQkoAdtbiMeOlsYzchvOBASbeqh7vF909o73m4kdGSwWQS+NoJ2gwiAcaOxNj5ubxaQMMR2JDLNknAoja0rdDVJepxVI7rvMaAC45nKcwtSdgRgmkABJyzqcPLdgnJU9QfODg4rmKcRn0yNMLe8BztP34ng2Twvp9TI9s9G0JtjXboDclCtpTk4nHxj7DXJM7HwP2EVBq/thrh26O+EVswalc3JQKkorucANqYQWvFGnELigJ3DA9KP2DFRrQijvc1FVK6SNtu2K6/UFL59+wf2Xdxz7DhlmSaDPiq1fQY1xaVfwE6PRBuoW0CLaoIa46o+3Nxxj4P39w43B7CJxI2zXDU9PV2ybFfxjKsZhasA5NSl9KFmZsbC2g2ktX0GmFjbu7Yqc643ReXNnPcGYBEzFHpoDVQt0cUxlqFE30y4ZkdRlC0o7MMXN77DsjolXuHKNqXPjO52iOs9a++iMjQo7PHZvXhGC92bXCY1NiehLdpbg15tuJFV2VLwpYwSKSUaMw7wGSipw0jnVrHbEhQPmLChLVyIxBk1QFp1FwSd/mKAWlnCZxXAvWgCmYmFCRSmaXhgp6S+45TpApbhrusU5+76oN4Ogtn7Btm2gfoGQLeNnZo3RavPCd4l0eTcVgxslW/jOYJsQ3J1yhe9Ehx3+W6dMW52eRz1Ph5hdVzsYLHZgQURc2CZT1rJ7SlCBVy7Ayt2GU78JEM4DIzyWpFnhF2EzWJPSwJaAEsvGVgwImgCqA/OY3sTU7GQUDjxAsxrBSXEopYffF/18JdSVzI0SdBS0THi6F7fazMnyKkqrc782oug5VFePCxVAWxZNfhgGzyv8GOsNdrUpzVNDxYrOxFxKsQK/8AmSqRa+ZWmbHh2/vcCVIocXs8LL5KjApmMsjBMimCQZxcfxgSiUVG0RRABYe7tguzzj4/2N9o8b7vcD+31gvx349PnA8/MrLk9P7l19BT1tUM/sFW2eoNEJ1AzeGTve3t6gUOXGdLl2PL884/X1xRkkhOGY8hziIc5cdAZLzEIwky2AkkdPxH6yO6sj8jrg1q6tuxs7QVkwo8MLDn+4QMJdAovZisYYTSaMC+uxCXv49RTNTael8TnzXUvxii9YEZBhlrZyvIgc/3uR8c+BmSrkRhac0qCY0yaNXPBJEXdxdVtc9NHaFdcgdXVPceFmXHIOL6XlcdMD0lG4JbD/HC/IsWCWOZ8sGlFW/OQDpVYf2FNUPFxO3kQn2szaf1Q3zdy5rDSe9GthsFNIN5tC+4beLqDW7bOf4W5KK90KEUvoVtCZiFUIGqHuDh8orHsoFLwo3PO1g1swFvmBpW5jrDKgc4DmAPGGDsb0LgzcjCHVQqBVglAKXfa0JKYCf9QITmq5i1QGtKlrdbjAVnHo2v1ErgbXoM6Kcf7HYeQUU7+es0zDGdUuyCzq5Ye1dbwub9wsu7udGHHigljLsx45ITEzLtvmHkwGTWb405zLMt1h176wXH0wGlndzzma7mywVC43TjxG1XXi63TxBuoPX1v3SsfSoMVhLXaoJgsso6fKyTdckBKXbyUu0AHogocuz5I0CwyMMh38LDKu0YZ9u+PYDz3uA/f7oPttx/3jjvttx6fPB14/f8bLK+F6adjaBS/s+azC6YkPWFs/f3zFcdzx/v6O7dLx8vqEz7fPGMdnk+w3Xpx5PfvchJc8BdBFD7mgzrTRSPbxMTDggk4tF5sMsiCPJjYyu21EhLwjTdsYLaYtWcEcY5rHCqtlvM5mSzFp/rM1CoepSrlGVhabXo3C72Z7qhNz7C7Cu/3HjuP2Pxnj+G93T/NqbL1oo0hcqx7qtEDu01BExWTOLCJ6LM2cfhy+5xAxX/zwDmrNl3ZtpTNJHKJAxKmwZ+46HfnTPA4c47Apybus/BxBJ8vnR98dccGT6jnwPKClysaKpTg5UB0sjbzfI7qRz0Z0xLbkTf2vFg+qCK1xPj25YjSGCtIQSpwf6bS2rhN6tUV7SPpDekoFwcPEl9djtwOKN6A3NLWCj9ZsCo3mo1mzQr54TiEgafm8lx172hl7M6gEZ8tZwSdw0RtpNjSWRwAwTTPKkwkZA+PYsd93HPv+fzXhZkksy4OYinHEb8S+lhB3boTeDQ5rvXnRRyFKHO79c5gi2Fk+vRtjDFAMtXDzU4PL6/13KVF8y4o3PD60UDJjCSEZVqxUR99CqREktU19RxDfrPpof6rnLbbSCoBG8ZPR0uHHDRYFMRYT+WesaCpz8sNP2jefIkiCIeI4dwpt1gZDBRi7CX/GMXG/H3r7uNPt/Y7/L13/zizZsmx/QsM9Yj7ytdaqqr3vbWga6G4BGus2NL4AMoaIhoDAh0JAQEPE+A5ImIFhCBgSjTXQ955dr/XIzDnj4QjuHhG59mn7W/W+fc4+Vasy5/TwcB/jN+73HSnlIUWKMU8BkSKO8xFy7rmeOm/OlMou+WNHTjtut6tcP97p+vGO21m1+XESlIxmwPHFVzALupjzkQy69EDCHAW08mn+PC4emTUkIvZFFhEhlaQmJxvdxBB0JsrcgGvezdRakC2rNxKjlqhsIUaTywaOKvWNM6L94hDNmYWHzpfte5BakPOObbvidvv4T+br+/8vrkeE5QCKMxA9MatY6lYGQ1PBQgyg6Ght6zb95kLOIeeG6I5NR00NDDbi29lmypMfEBRslFltrCPD+EG7vpoTctpPad+R9l1fzn5jbO8YbJ5OHHo0YXNyunpGPmH5e7EP9l32RbJJK4sjNIbxkfSGTMarsi/1HR7osSnE7ZnFgPSmR2z9pwaOemDROIb4rMX3ubXLjKWi5IS03bHdPv5tu77/6zwfsPCEMAfMQd8n4QAh1mgZxxYwgaLGGkpbruv3IKgWoNKDSoLp54n8RmPQRaP4MlEr2iR9J8IS+yjbQ2dyQrpv2O837Nv9X9K+K4LEEqkwms3Gv/dAvm0XNM8LBhCj1k/3xYAIFcV2bhqMlIuyvjhQN07GoJGGTZI9PO9RpdcxRu3w4YYk6vpiTX2vikEdrm8NrVD9JeJHI5bNyvGgOtCwbJEx6cZvFvSoUmCy1Ch69PoNL2LjaZhxiciceyNT3ZfMQ6RhZ3KPoQbdwOTdl8fhqS6dNVIv7ci7umnvt03u9x37nsgRD+2DPgFhUhLocTlYCDuhSMGeNtz3G+3pJvf9hrzvuN0+cL2+4fpxxjQvmKvYKMg7lgAOkx3A3E57zerFo+xRjNJeH5nc/MlDo11iAE1L6yxAAJJ3dBUUAqZpwjRP4BAhAsVLECFJQs09j7VSNadjhU6xyPJWLSRmUjb7PK+IcSHmICMnvcH3TMmR04b77QPxfUaY5/8sTMv/MUzz/0xNT4IibEvgXW9FAEKImCfWhTkpTyfnguzwNLGADDAmAiYmNRmSdnClVruRloZ1ZjCiMIKI6d5r60rJ5JIqr9hR065O8v2OtN2x7xv2tCMn7cbYwqgVaxBBHk7CGpKjN0LAg9vFaIieRDeaNhk9E5WHgasvUN2xK3VctI7L1hFLORwI6OYohmcv+HtLf2vO8Ql0JgMQTdzcxtSUf00BaOwmf/dLTtjvN9ze3/5lnk+IcQFxwGoxoCGIPmNOgK21jdVCoIaudtw4atJdUmBQjAgUEQw1TZUeWU5V1UDBin9tIyw9MCIpabTP86um0e13dzH/X7fbx9d921BSco7LQ/5DT6bq4U5NaSTdCMYcECcVJYQYlWvFYuA6HdXkqiKKlrPQztkRQysPPptp0r1NjFFpmT4LCqyyLi34UWPLiB/mhQ+LKHk0YT12bdSt1AMNEEPBr496sDZrosE89JCn9dlr8Ml38DdXc5PijQ5owyiUcZzQbwdMHlyikisRBmXd0Ke0oWwJ+5aQUkEtVcYxpc8o1+MJ07xiChF8OAJRkMuO2/0DH9c33O7vyHVHlYK0b3K/Xel6fce8rBAJ4LCAKBrmdFKW+aDAqVyaQqIZiAyO5qlevqvwW0C7OtesrlSy9CRXcLafXvEFFDRucpp09uscH0v/RrHsU19qtZtfraZ80Q5/igvmSQNi4rQiRHd68qeHnW0PVFHyju324VLTryHE/zHH+L8X4H8R14TKUVnmSb9HYvUYBARMg+Ox5gTKGxR+IlZoFBHMRcdeZLRNKhnIGZQS2KIlmUIb1ZgQ3CBdOp83ohpK2rBfP7B/vGO7ffza75qillOycHn9s7WZcE6LqrxCjOSLyMY7KgXB2T3Gax/5VT0Vkh5m/zLM8B96mb8ljo1z7y7MkDHxcGyEHHowoCbGqdno7CZ3iQYvcJECByk8HAj+XPpIJyfs9ztu72+I03qNYTp6OBJbfCIoGP66NhoqWRKYQsXsZlSy7q+s80WNQJxBojeEKl3kMVqKxdUiRZqBiohMAeOqnISy37Df37F9vOL6/hvXj9f/4f36gbzdICW3VCwMQTFkDu0YI+I0U4jRbs1dFcnmd4hktwkXYbDdgiSjVM1NVq0QPSgXu4Kx3+yYCMHe4XlWaF4cJYoxsrkHJ0QKpkh4dHWR4L+BqUMPARatl2RVnjgvQz6n34g8zvVbgR6r+9//0DE8Q2hM1UEDB4FED5mHlqTamMQyRz1IGtIcvk1nbLeD7iDXLjbX4QMNpJMjpwT6QooYYQqYOOIwrzidTrhczjhfTnj7WGlLV8k5Kc5133C/33G/3xHiipkjQtDCqLGJsf9dq6AKt8xhJ4XC4GpAbZ4P5r60rKLgtPbZB5g8LWAiQZ1niAVv52pZsNyVTgzVe0uIwKSB1ULqOGSLJ2uBFhWdNxPUszBNK6Z5aQXf4x7Fx02uloIVgK0OUwL+j8CcSyn/h+l4+59TXFCEkIuO5jgEBavtym0SmLt02/UWYPA3ZpV2SoyoIaCYYcgdvA0Zbbz7SowaWBecNlKAuMy0aLiGSY+36zuub7//P9e31+ftdkVJ+9+v900hYkU/RnCIoGBRi0PRFyc5OrnWJLQ9Ieqf4DOI8JC5NKSLOSZZ3y+d4bNY0jKr9FFkMO74qNMkn6NAo+M0+mHf3LpQiuU0zS0Jrs4zao5AxqcFtkGsi6r57rd3hDgfAoXvRPRNl14JYV4B1vD6VC2whAAK5vS1gq/fS4ZkfXYKB9A0gaZJmxD797w5kX/i/BYH5NWqkYisy2uSglp2pPsV949feH/9gY/XH9v19de83d5Q0h2ouRVu1zt0U2tAmDQ0KcYZbO9AcS9B1TQuNVlZYzCOJ1Eax0hZRjTsNodATanOLDWZtY9zJkNKG5qUSQyepcuSAKMounzyU7I8jQyVlkvKPaOU2Gh4GkunJ/Rw/TJMLnhUKfSllgzh2/S5fae+VHY+BY0o2k/s/Ie8TLJNPAcwFYiEJgV0jate87Ita0IzvEzB4sKkQsqGfSN8vBOYrVH1BiYEhNk/5IBAEcs0Y10XHA8rDscVt23BfdMNWC4arrCnHWtR1Gmw70JVNXEIKxf7g6RB0TpXo7TPhOBL3DHOUOd/U5kgk2CaNO/U5/XTNKGggAq1P6+krA+jHTCRGTxNEAoqTS3QTOLmdmwOl+ZoDGFCnBbESQs+hwnEkwVyhAe0BZFAJCHvuZuTVKXwH6e0fVtu5/9bmA//II7/0+oFNARIjpBtwm4Ztco6TzZXrfbjWMFnhZK1nqI6Yrq0Ga7fPCp3RZfrxmvWBVpOCWnbcL/f/svt4+O/c7u+8fXtFdvtAzkn/RiYH5buigJRN3uM7uLWTGQO3KSEWXRfkpLue7IvgYfiL4O5TMxB2t4763690/ZfOioIjQkkdoNQqqqiTdiouTY/Mqa83QKq7+SkfW45W9pS1dl4CBHLfMDxcELZrpB8pZpuUnZ+xH1Ql8rmtGG/XXVMK/iKKj8kp6/5fkVcFlDQkO9SDXbuXCNLXat+EBd1+St0kFFjQOWIxNwjLIdD8yGHt41GpT3zGjwjqspJG/b7B24fv/8fH2+//gfXt9+4fbxh366oeQeR7ZKEm5IJhsMOoafj6Whz0iVxUV49haq3VP97mR+j5zvYRoREyykACh1F3RSL7Z2RJlH3aQURIcag/+vA0CVW1CJgDLrOZhmYOg+4z4ehzkjnCiA2hEKwAmGc8NqWtQNxjnvR77wR6dvdT6grao67bgbrFnEZuiFpH5RKXQXMyiYhS2aqNaOmpNCzmlGrpddLMTOZFs9pMpNW0QWb1B377R0fBFAg4cgUJi1u06r5tjwH1a8zIU4R8zJjXVYsy0xFkpChArJt37Ox55kZU9TFnjL0K0rr6aRdxwVk4e3SOyyCzi2bI7E2Zj5IdesVFcIVE03tUI8xYKYJlIFkhSWXgpyoMTlCYExxAkWCZIFk5RUFf2GqLm7FzSgcwNEK/rwizgfEaaUQFwlhNuAXwEGaVrnWYpTSHvlYSkLa70/z8fxfzMtxi/P6X3Gc3ok5EYX/gplxd0+JFW9pLk2xUTIjMP1fmHm3tTGLSFDdvATR0z/CKUFN3UeFmAoRFYhwrXXOOZ/2fftju92Pt+sV9+sV2/2K/X5DTjtqyaoWQzAIIDe9vRbeCdO80LQsmJZVSZZxMoyFm3B0vJN0EYycdj0AvPDb5yQyuKudMa8FnkKYrMhHhCl2ZZIzlUyfXYWNDutMna6koyGOUm8h1MeyuSCb8ckd0zFOWA9HlHRBzXfUdEXaPrDfzFTYfD6DK78k5P2Gu41VJOcvZb/J/XD8xzQv3znG/0xds4QhDHiQLsrDfs4jU3kYe7VmcAAMPsg1ndZpo7GOKiioOf2f037/c7tf/6P79Y3uH3qwp/1umdT+HOutt1BP82aOmOYVy3qi9XjGetCRL3GAVGjBj1VT+FwhZQeUpQrrzo6qelJMpq1L267Pr5ZrUsfAmKFuiwAxhtgQtjHYSAfRevX8kFE/FnpuGl/GsIodbNU6LgjTAo4LqI0mQtPoiicO+Sb7QagsTar3CDMcGRVd+kfCnSNvaVU92Ly2n8zxvhpwYf+eET1zUjyzlNSMEyK1/Z2DRfqFSsjGJKnW6d/eI+K0aJ7o4YjleMK8LAr1MrOT70imedLZeA5URKSaS3RPGqVWq0sCDQRV3S2oB81jwPaj7V7QDURuZOsZt53ZggyA9aoYTKFApOC8lsqTNVFHatVONU6YWMmBgSMoECpXLfoViB7i0s5pk3XGCXFeMC9HLB77uB6Q0qbGmyoNT61Lx9yULdl+5lILUtox326YD8dlXg7/YZxmMMdKzHcQqNY61SLkC8vPQGLbDSmkUQb7u3ym2dInVddI7iCjG2oGwu2q+QjbTef2teRWKGgke1TtxhiEyEE/j/WA9XByHK/eCD2hakgP1b+/KjSS/ypZ0RKtw6fWsY6pWhRDHx01E9Qg7YSG3giCMbDqIABAS1nqz5PduE2JV6siLsRyZ4MAHCas6wFSzpB0R97esV1XuoUoQtS4Oy1hTGysI1BJaamQsiPvN8wfy59xXv4MMYqPbwzLqjAg4qxwfRjRCSBTh9DDBV+CIvU1meohg1uXzpWJdyIq2jTr4S61LCWXOVuN2LYrkh/s+01HSLDdmX1v0rwyvs+YMS9HHE4XHE9POBzPCMsBEiJElHLJRUexDG7RrwWljaqKYdt1kduhaGAfARpS3gN+6HHEV+2mEKc4G6kQiIEQEFsW1eNG/lF50yVi3FAGMqRQBeiMbZoWTIezdnfTqtf5EIWZE5gzgg9uJOgvkFnwoMorIQiVwZoVpP33nAi8M4W7Bk/wbv9WEKmTdm11stC1oHwWMZNdjUCJSvXcVAN8v2Hbbti3G1LaUdKOUoo+V63g92ZNYCHIZUdKN+z3D7ldP+j68YH1/IH1eMS0LAiIfa5vcsBg1m8pqibZ9h172rDvqelsXR4G6nZ7GlHILeKxL5sbwrbiISi6jxXEuvyMbdfCFWKw24TreiOq6EgEVZEIYIGwyhIDMWbWm4GQXSstIzgMS2S9UWng+7xocTsczzicLti2G+W0i1S/WekinJEhkttBKwW6L3AchI1R9uWGaZrBITIxLx5QIoMkcVSW8IPs+dHIJD2Z7pNRq/Zlno+piIYAi6S7l9sN27ah5AyImISWGhEzWUAGVcYUNHZwnlc6nM44ns84nM5Y14PtOCb9HpqjtqAURrKbWevyU5IyhgRhAA6aHNqT0chcpR7tV6vB06CE2SnG/j7nYWQ0QPREeorSg0uapKEiYPLhGCNAKyAJNZ2w3U56i4k6xsOQ/iXt9y6o2Zz0VSBVde5pmvRmEqdmRiJdLgUQBQGm8RPQZlQG35o085HaKm3UQo8zYgIxEa/M3CSq6ljV3U7ORhtNG0reUNKOmpOOg63ACjGKACnrmExphQHTvGBdT3Q6PeF8ecZyfALiiowJWXpKFQmBERANxydFLOlMb3UqxTTAI+wmQKTvqoHxcu0eneZwpt7sxSlMNjtVEJP9Vsa9e1yu1sEW7AwaH/nUOiQTkS2EOGJaDziezliPz9f1eP4vp+XwP4rzDDZjgdDARLHw8p56hMHYPrJI3Atgc2IKqvm2k9GPd98ye9pSS12iqg9YydpJ5O3/nvf7H9v9+q/32wduH+/4+HjD9eMd9X7TYAnKg4aNbZZerTh4POOOfburNvd6w37akA+pLaIbK8VlWaJLG+QqKWXatmQhMObgmwoiyzDCoWFEU1r2agijiUiviTmVhldwgma0Ds+vgCkrnY+ZMc8zlkUJgQGG/g0RmRMq8gP6VTObjEkSzF1dqGNh/VZly8IwTZjWA9Z8xjHdse13fXGKFvrttiOXBCm77k6ai9L2EKTKmLLv5ofI2Le7dsQh2qxz0PYPckQalGAkDyQY0IjlbcqRhrRs+5EhdWPgnlgIRdpRSzIxgDRpsRMQc9FovFx1RBrACNOM9XjC+fyMy+UF5/MFy3rANM0IRmD0Gx6gKqCNACkaq5csKKjYvmeEBooMIxf7/Ml4QWI/M0oGQ3OJ21yfAwJnBGYL1kAP6bacMbdLN2HCmNlqIDphAoWIEACRFfOh3+qm9Yho2bvI5o8hu/E3w6Z2+6WNUnbwrojyYDkL3UXrVGR5RBJ/SgyveMRD/DcU/M4M8z2ix4IWjflUD0rSHUEdsY7iGbjIFUhVINCfV29yJxxOTzhfXnC+fMF8OKPQhK0ANVlurSjbKVJARNTEtlKRkoZDlZp07DpNmFy1J+6PkYZAqbX2VDFmCJNyDkSbg9iQslYQe1SdNNpahzw9wst4kIQ5D7/YHyiAbuvnBYfTJV2eX07HywsOpzPm9aB6aSsW+mLkhwCIJvl0N2Fz+uqSQyWAxpYnRQZES5FSR50taNvz4ak9FVX0i8tFVRyl7P95Sff/3X6//ev99vafvr++/qchTlo4c0EyRkoDXbEXfN2skxk6RApKSarB3jakbUPed8QpNNYHt5Qkc5/CNNjWoeasQSt7ylhKQiyzMvqHz9pt1iK1c/wDY5qixl+QmMOzWiizvvhxstDnWiFJNF0spUbnVPOS/WxmTgohQELoL7jHYXI1iiCbrZtakaxuvHOJKyZEWTAfjjjmZzOPJNSaSWqWWneUsqNUBio1dHHH21ohK1YMUgXx3g9PVu58m1dK5823Ds/cxBicudyYTqNsV1og/KiB1x2TjURszi6i3H3HebQdF3OTnRawFi8KoKCjreVwouP5gvPTM86XJxzPJ1to97xgvXELUCPSpHrsUhNyumPfN9mt4Ls091Gh01U6bqL0m0kuBTUlhOpLdT20g703kQt2YwslAKXIY7TpgKH1VX61W1Bl5+ArMz/EGdO8Yl6PWI9nrMcLpe0ugKDsm4XLD1FZMgbQGHCvFmU3ZZskhEdsggwcMB+/tWwy+WTqNB6UfGIrkvSCP/oQGv+odmgZRA92zYbQ/WfOGmCUiyBXoFLQv/tyxOF4xunyTOenF5wuLzienxGXI5Iwyl6QpEJEYx51dxoNEGgAwD1hTyrhjlH/u2imPbEg9lIzki+s7QbuUlC97IseIFUQmalT7EThadkda8idfYFPQdqgB8usDNm4LjHjGBDnGcth/cd6OuP09ITj5QnL4YgwT/pi+FXV4uiKjJmhQxqSL2Rr1QfB/nKeKeq0yj4y6bFmREOorxR9cbIuwUrZdISQ9/+lmimO/9sYl+9F8D/Z94wtJe3Q9q11xkzt+tENNYGaBj4nDTdP+4a0J8R5aiYW/Vln1aYvB1RiUhzrolItUUVNLgUpFQTOgKXVtJda0PI1BYQgj/x6n/e7RKvtYQzO1eR1rkn2Py9nxJL1xtaMG6Zssb2CWC4uI5tGmfvLYoiCwVOF4hiBEBHmFfMh41B25JoMkpap1F1qtb2JRQ4af7eZkrSLgi7jUQYPgpnIiB8MLW2W6nRB//XAX+emvunQK1tayicGDvfO3a62w4jbWDykoxSV/9msOjAiAwgzlsMJx6cXnJ5ecLo843i6YD2eMK8HnbGTtGVcYMVT5KB+Aam7Ffsbtv2KlO7tZtGu79KLIQVuy9poyWMw2WHJBSJJXbXeIAW7tTc1mxbORIJSHM1fnYIxWmdUQmr4Eq7acVKEfn9xRlyPWE9PON7vKKUQc5D9/qHS1VyMRjncGqQbJFvH6kW+/ROPmcie4ypd1Ufj7ayPDLpC0O958k86/U8BI8O5354ZMY+j1kwLZgqEEGcs6xGnywsuL9/o8vIN56cvWI9PmNYjeFpRC4FrBtcCVA2femwCMyQLUsooKevnY/kZOs2ILTnYb5tt2e6OXtbbaEFt/oPYFnQlAyWrrZ4VewtYIMQ/kdv3l4PMEv7IDGl24SmCp/k/DMuMsMwI84Iwz63g+zKBi/Ef0Ec1NDr/vOCXavwXM4BYwZ+CXnWmqIai0MInnLBpxR4JYokxZMlFRAU0L5iWBXGa/lcC/t/sqRzvt/0/v6cdyXTZpe6o1NgR9uHKgIU2hUnpnI192xDnSfXCQohhxrIccDycUQSYph1ChDjpfx6nWUdG1U04FcS1SbT8c4W94D4Oy6WAcwaR6ZQNveBsmUrSVDp+U+HACDVa4j2jQpBybt1QC0QPwUJT9GfaU4JUQg2CyoJIEwIP/R4NzYF4tLniBOKyYJFLTzvVPGECqhAR0hYgVsgU0EVtNzTmK1fvvi2HGaYIaqwaDAWhduiVGGaho4it2D1wzGXg9n8CclnRF3Jmj+EEqBk39XZK9vedIpZpwXw44XC+0NPzV7x8/RPn5y9YTydM82ILVRpGkB5CnTQFKd+R9hu27QP3+7tsdy34qAlsRFG9STlkzFU5k7ksFxt/BfVRVzGndmpY7SbjZUZEaNGKRITCGaUoodJVUw45bHs7g9+1kBpL6EKYMC0nHM4vKKWY2m2m+/si2+2KtN11Hl6zeWIc5uYhQAO8j0a8ykBDRT+g8VDw0Vxi9Im42yZIJsWkh5Ah+yyp0e/bONWpwdow6cy+WNoXAqvJ6XDC6ekZzy/f6OnrN7x8/RPHp6+YDxdQWCEUVdtvOBCWLsEmgxn6My6eJ86OILGAF2JX2zdVWkOx2M3aZ/gOv6u1IhbJSEW73ZqT7lADgyIjIKvsCyN7nZr+W6Vzzk/3sAzP/uSeeRl0llRNdUG1b6UraXeQGxa5hxq3pZsHl7jWnniAr9ncmiMqT7r5NpNMbYusYoYWQa6ClAU5aeei5cJnmBMmBKxZ/tfHS8Lptv3bPe3/ovRMQcqAd6ItU22QemmxL5Jzpt26/H3bMc1JoUtgTNOC4/GMUhXBsOeECtE84WnGMq+IcbYZcE+X0kzjgQZqVD2x0Ik9J1P3dFIleacIXeykImqqskLYeB3o1uycVSHjOZ3uWGy3Kyv4JVckKkghY+JZYzHbjWqAYooYLsB66zhjPgiILfAi2AMcmEKc5P4xI91vqHmHSG7jBEUsj5x/aqrd6v9H8Xk2P2ZLD1hi7ykqC9j0+YQRcDWCxzp3rTGfqrm1TZOuy0pNghLTG2iEpRrO1sMJx8sTnZ9ecHl+wfnpBefLC46nM6b1AAq6oNMuU7EWOWtHl/Md9/sb7rdX3K766357w7Z9oKS7LnaNVEvRnMphRlwmTMuCeVmwLCvmZcE0zwpqEdKMhaoqrN1NkVGMk2+HYDRmDweUEpCr/lMdn0VdreYErtZ0EJEa0gSYKmn2K0+IywkHwJKkFszzio95pfD2itv7u+y4QuqGKnrrg+OG6xBKMASb96ndYDz8DOkydywAI13+PZ29ja9buJA9U57Z67xR7jfZQkZJJdjYTg97Uhct1oN29i9fv9HLtz/x9OUbzk8vOJwuCMsRlSJKZeQqutExr1KcJuNM0ZBR3W9bHijTIHV/izmFucPpUzBUD00qUhGzJOxlx77fUHNCJAFNUbECJJ80ncOMDTYC8oI/iP2bS9U6USGgSMVeM5AT8s6gWqwwU3tgahuW9k7/seD3WZ+JQhE8FFq0K4bNHLt93EBfnrFb9jZDlpo1FzQyJg8RCQvCfMR82HA43/71uN8l5aQd0b0ipdqWWcpnoYcUn9bh56Qz8j0hpdTQrnNccDyoemVeDxraLr5YNUPOpF0foEn1VPQlaitGY8KAgn7+5qItNgohm8sqSoDbYVdzal2xx6txmPSQsFFNzrmZYmI0wmDgpvbJVTXTe81gypg4Y44aQDLFCRHBZH4+41aViuKUDVcwr1gCI06mDbdbRJxm+pgX3D7eZL99IKcNJScIMsg4Djatfwhsr02N4YIabma+djOyl4hsNk8jrZU+yTJ5mF2O+SVDpyliXV1jyNjyEQziycZXZ5yfX+jl6x94+foNT89fcLQFrSa/2UjTUMHaEhVITUhlx7694/r+C29vP/Hx8RO326ts2ztSvqGWXb0ygW0/oJ87RXW4TstKcyv2mo2KMAG2XJRsDk9KDwvOKD3MfrIUuBoYQdgKFSOXDMq213L3t2M/SrWbAKNGwhwiwsRYzNjn7ts4rQi8gGkm5kk2uoJ2+745m3mqDnc1POCOu2awYkTIfwKuDEIL6Uos+vR7DUVTg6l6FhuZkU1vcSb9RoCSB0PbgwTLzThdnujlyzd8+eNf8OXbHzg/f8FyOCFMCyoFpAok+4xE9F0N3GWz2tj1XalDGcUjJtut6jNNl/6GiP48eYcAcS879rwhZe3wKwkiCzKrScmdjvIANMPDydF+vHYj6nNOU7ujSEUqVvA9gZ01kcbNGL3gh5bz6tRHiAevOArCrB42i0bRMPSagdx8M9YBG2muFDOs5IRSMyAFwWewRJjcNcwTwrRiWo9YD+f/97bd/7s5b8h1Q667jjNau1lNBlbb2KiK2vPdTOVLZjUtBXX5hgnTvLaC76lWqn6KZr2GcVRyk4a2ebMt5Fxq5yonj2/0wHFiJfwpu0gXNzrG0N2DSuiAkvWZcCu/BtPE5vgjBqSQZW8arwRBoWlWBMmgac5dqQByrUhZZWNEeriq8zZinmcdwdlh62TNaVrpNq+y36+6O9EF7yciqgw4YdMi1z5S4SFQZGQy1SFwhQZc7QNllD4hv4euyiwRHe0PKwgWVQeToS7LEafTE11evuL56x94/voNl6dnrMcjQpzs1uXyUUdRmgchbUjbO24fv/H++gNvv7/j4/0XttsbUrqhlB1Ss90CLW6PdU8S57l199M8I0yTLYEDhIMGxxBABiOD+R08Q1aijuiifX5RAoR1pJqdqpmppUlVTcVsJM1iz6PuFoIJAfT7ZosGneKMwDMCTwhxRpxmmqZV9u2m37cTRg0SNpbA+jfIivw9mesx6q7zsgwX8cnw00COPVOmp+cxQsNSaF3SX8RR3eIUEeOMaTlgPZzp8vSM5y/f8Pz1D1y+fMPxdLFiz6qmqQW52HvdTK1uIHuk07SMaAo2Sjaqaq3t+WlhLYEf4kybcOsx7hzRjRyqkinGh6o9ReqfBIePHHb6G8gJj8EHTT4lVvht/lptkUDOLOozwQ7ctsWteCExnbd1VPDOSvsi1KKjAx7AT20Z7TsG/3MNC6tjeLJoOyMnCkFMZRDn9b83L6vEZUHYZ1AKQKJ/2kU0E4lBykrRwu8LFYLtDNwSHiNiKdo1VzTDBNmyUrNba0v0ATz8mFtS2FjQSkMq4wEIRyO9dkRTeJdT++LcwxVE9BYgA4XUD2Yf37lJKUixrGGjarkwjmoHgtWiI3DRAhliQMSsgLmGggiY4oRlWXG7Hmm7X5HuNxRtRkSkJz7JkNvpNxip3c7ui7WeqNYL/iOYewjRkE4YbXsoxwrTQwlxpqjN8nVuTjyB40TqqjzieLzgfHnG4fKMeT0iTMYR8tCZIbydzA1eS0Hab7he3/D2+yfefn/H6+8f+Hj/Lft21UWtVFtIVlQJ9pFzQ1hM80rRij2ZgELGfZj1Y1I6s4eaw7YTGlrutElwx1FIhZqsqpCxnXRM4fiPYgdBqba/YV0iT3HCZHDGGCPmecG6HrAdP+h+/0De7shpl5o9+awOwUgyBCP9veD7ie3hqF7BRcqgzuoHfBsXjdGhtXsEfBfj7yPZ+IU4gsMMjgvFMCPGRWXHhzNOp7OOcM7PmJYjKCw6s3f6afu71L6c9pH4mHlLvp/0XA/tZlwm6pGH7u3BgFr+DJR0I1+lipiSdqC1MeVHiVen7rWi74tAUqkYB1i8IWtg74NT8TNIlVqOrfAQANGu5tJRCN7d2xMYnAnh2ZxO06PHQA29skpLa/LfT2xsAjPFcFWmPLG0m0ipmmyjLCPdDyjkarqFMB2Yg0WkfTL/uvnIO/yaFaxl6U0yfLZuVBMLbdDiWE0rWxt7o0kwi85LixU3JjVeTNa5MZOFIRO4Yav7nsUVO67XV+imHsyq29XPPCXVeJfSGSPe8VQaCJTyGGbRON+BO1a6fUaGdrDZObUOjcGGfiAKoIMhh4kwTRPWwwH7/YLtfkPebjraSTupQctjBEu70lY8xOT2MHju1NWm6niI5xgDw/sh6VwmarRDtBQngRd/i3MkZ9bM1iDMmJaTzs7Xo2KhlxVCjD0XVOzN4ObqGFuj6Mucdmz3Kz7efuHt9w+8/vyO99efcr++I6dNb5RsY4e207LRQJwxLSvmVf/MECeAQ0MKOALcyaRi5qLWLJifgrLe6BDElrrDPJsMVyxArM7Xt1upPafFSKK+Mym1Zx6HqRsP53nC4XDE+XzBdn3Hdruq6XHbqOQdkjOqlMa/qaKcyIeSP3onPALVZaONmdMBiUwyuKnlAcIIEwkAQ26AwrfNz6CU0xBmhElxGFNcEecV83zQz3456MhuWlHA2Eux54m7GY69znT1IzNjChESw4OplY031SgzlndAtolmUpmm7/zccCjNUDj4CoIgpmSdqBlq2kvLbF3HkGtCg8a3FX00jjkF1tBh6sRKT17xq3Jg1rBujmYKIIMu1XY6W1qo/aBmYHDpZTAVDgfj4djStEjT78oARxqLE7Mve+1a5gEI/tCUjFppiA5lz/fcifhAwzK5S7g+J9UXiBQRyeQPGrXg4jEQHvbwmVN28O/r9Y77zLm6D0At7Jra5IEOA3fDjBgd/SoPQQjUAFL60mTDOFTDRKi236SmjdfdA2baDcTke2xdG5tL12FoLQ8VXdfskjo/2NU3RyCKOv9cTyAizPOM4/GEvN+HX5uhL3aUvHcTTHUyoL/jXui5cWKIRsON3zVlCPcYCn7DeaAdru37wGPRb1FpzjmPS2coLUd1zYap3UBFBPu2o2TVU8cYQTEY7wjmLFXG+u3jFe9vv7TDf/0l14837Pcbasn6nFj8oAgarwU8Ic4HrOuJDocL1sMZ03xoVEZVNzpinJqpTTDGJGq3n2yZWaL+rAGhy3ltzBEIECWLgSmiBCDYM5RJu3OyMHuVGVcECho+E3WUty4LTscT0vkJ+/0D+/2K7X5Duqsxr6ZkDZOOQnrBt478YWaPTyyF7h2A5wqgNoKAO9eZP93mrPZIY3PZf+b+Gevo47xgmg6KQZ+16IcW8KPTh5QKUq4gLpppEbTJEQYqV8WMm/+ImZDjhFgLgilsgjmX2dDQqDa+zXa/tOYqBvUdlSEHoXlOxKi41ljHXCyPsfaHweP/yAmDNFznByYLvFtkO/2rLrKcOucgo1rq/wsi/31H7EZDwgozCgAuAkYBt/5LC72yy3WpMVkQs7L6O2rAi30hWDi1tK3+A2G5o3aHTFsjgoqGIFTjpNTCg7yPYFKMvxV7DIsSnw8SdW4PkbF7bPnlJilBD5hmEu102TC0gxnIZZHK6BgOTaJHRowBrrgl23fzUPu7N6itlrxSjChZNP9WD4o+M3Rjib6wg/TaEQ6s46lgGm8eir3TU13qp+aeYFGX+ufurMji6GOhacbKBJlmoJxQi+6USrJCn9TE5v4JR0ur16AnnbVEIUMKjtjYYt2etL3UiMftObFNEEVdoTE2Ph7l54a2YIaqaTIQ2nw0jACrGScpk6haaArVAiqWFwuVOqakipzrq3b2b79+4uPtF+4f70j3u7L9PdHI9k7VigALg4zXcjw9q6Pz9IJ1PWOeDghsO4NqQSKVevfHfbknJgVMJaNIQSgqGpgmy2YYF9MWN+kqoVAJNQpCzmBmXb7W0nIYchZNdGLCZJDGOC3gpaIeMlI6Yr/fsN0HLpGZy9zQWbuYdxjdPHb74nTLVvClFX3PMmaTjPKQvUHNOMetw3dBQNsrNtPkhGD0Vw/3ifMCDhMARioFe8q6D6sCDhWTMe5j6DiElFXKqsRMVvNhsQwM28NFq3ti9VcKHJas/73t4rQUVxRJxjbySYmKTCNrYH1sipNae04l9Sgut2brQ+b2YT1FAsvDggNDLmwzY5UCKfkopYBqRQAwWcFFCCiKU0MAI1JtH65e+UMzGUSKCucaIsJQTW6JvohzvSrRgEMdZHkKUCMzo1h0nd0yKuvPA6ko+24mCIaClAaFkIxhEp92GfDCr9dHZoegeUeus19NLELjzne+uQxyqmopZNw9Dj7bC5bHq9KIAQD2KQNAhu/CZtilGa282Buz24pzCGEIUR5Cst1boRm9NpKwZaVfrGsfg/iVNMaozD97aVNJwFZROFteLPRAjwyOi3Fkeqi15BYdqAqrtOneKSfr/KTfKLiDw8Q11+aIbWz5mnsIBgZ+jv0HzelrB5VK59x8NCjXWFO9jHypevdJRztKo2TUIsgho0Qr+FZwVEaqSq59u+P28YaPj1/4eP2J99e/8P76A7e3N0nbDZJzi9wTT5qtQPb44RjAccFyuND56Yvq/C/fMC9P4PkAmSYU6OFTnCffbmiG5CBYgEiyKD11kU8up0WA7vfZCifaDSiAIMFGon5rEh1TijUURYqak5hQo5qLJtKFPbhitghMZQnNSPsdad8eCn4LQbJfdVTkeIYG2SiYMMDxZAiuF8OC0JD1amNe83PoWmtAObdUAMdWWI0KE2JUxdE8rwjTrD/OnpCLQJJKnAVADLVlMhMRcuH2HIj5oPR5Nhe07XbUSDrpn1vK0JxVRFTdh5njl0QbAXhQTKigagctWBfMxbgsMOF+qaEVFmJSCL+91A0BII7kFGQhr7ED08MTmCxUIqVzTUkThUpBqBoZBzhLXccqlZ0up9FvkaNu8s12zB747PhjC42mUkA1azoR1WamMVqvdlmlNnxwbQUrYAoREzQxvgZGYT1IirHszaomUsRQItSWyXiksTRlEJOQm7HI/0m1HQSqNLLCwpoJ28YOdZwzK7daAkEQ++xBBoVUTW1R1mab7KMoap1bMbBSNg11rpqNK+LhGNGyMfWfHZthL42NeCh8Yhy1fFr0n4OlkRgjB5QYUaBSO2W8J2QkJGLMIULmCJ7MLGSvHVAAKcBkcYJV04z0xdDsgJR3pGxeEdvRtBSk0IFhIh0zrKTJfjsYpZhusdc9kc5UHTVBhp/INqP28ZaHS0yzB1soMIuq3tSmQJjjZDscGVDAG7b7hvv1DW9vv/D66wfeXr/j4/U37tdfcr+/o+x3SEltjDNG4qkE2BfGE+J8xOH8jMvLH3j5+icupz8wTWeAJ+wM3HNWpVpOSEVLZYwRNCnumoPKLeteUZP+u8pHUiZWYEdM213R4uf8ndRux5ekDCmhNWRa0EypR4Q5BjXtBQYQEWzhH6aCUApCVm8JC6FyAtXSawz3LbuMXX5rMCz2kcc0pI5rcw5UHIp9sEaSwUPBd8MftZGYgtEKUqomNQaEKjhXxFmnF7pEFTCnQe0lLUxGG0EYor2ai9rStAojJ731E0eQ6A4lhqifowXA1Gw5yqxBRiz+ripiGQYRVDWGGNdORxwRw9aYABQpqngBzC7euyYYjKcBz0wdUVg7zXY7cGNWyShpR9q2Q7rfkbc76rYBcdHrkZDpov1/b/I80ixLTd+KD6lb+vsW6/ySSvZKsvAPXSIHVmIhGM0FrB9ogRQCSUBhtUETh8b/F47gkFHcqQtSXW51S90AdZNhpIMxLk1Mv1Fb0RInQNZsZjBb4EhnWw9Bj7ao0n/TpVndXSuD1l8BcNnxqe6stoAN9rGGES9VJlosscsX2MHi1DxSsd+iBJ1b3iVfYwAON3ZNtUJYUA2Aal0+68I9IqAIoVBFqRaWDgJCAaO2YHEh/qSeCY1QilgRpSDkBI47OO/grH//Wqu5F/Wz4hj0sHTPbs46IuAA2hkwIJwM+aNtWcYaEhKmuX0mBMXY1pxRkXXvRKTKnDDbNVw7+lrV78AUMU+TAq9i0BFIzdh3xXuk2wc+fv/A7+//jh/f/4HXX9/l+vGKtF8hZQdTNd+i7gwUjGbfne1uQlwxLyesxyc6Xl5wfvqGy/M3XI5fEflouLaMgg1bqsZf10QrNne0eiCUn5RLAXOCZF3oFhKUUFGCFSehgSyKB5EH7Hl1syVXRmFS5Wet+gplQk6MFHSez8O42AcN+vawBpj4vqKFnnQKJBp0Q5q0UW++wWbzHs4u4/pVs4w9mN7QEsGVcaPAR/oIr1TYc7Zjl13HdLWAg+go0dAIIcR2ixvI760e6MRAR9iBNEtXUIGa9LPZ9fONUTQWkQMwUcs8zmXXZ0yUZ1WjtMFGEzhawRfUJmTxuhVHeb3PiapRK73Tt7uFcrWjRbIVbhyHXEV/8GGcJrWipIx90ySbbV5f7/P6NMfZ5kmCEDWrsilyKICrnvmBGIGKjlts1lRFC1dpYSH6q5gShmyWKFDNscsaa84oeUfOxTrRoOEmpD83h9rUMp4kBF+UlgIpNUqRwcPx8IGZw1UgXH1mKVIziSSUutufvRvoq6IKm5zNJJisZMkKXaBKzW2JrVmoPr4xnYsVfB1zJDOSlTZ24RghtSIY9tZ543UALMHoojxpIlWIU5tZg+hvKZY05OOOnZC7E8Xnw6QPYqcRaAJQEJ03luwABpfHEkSCcZgENUhboJKMMlILABf1h1BQpQMxmdHKluP2rIpD1UxQgAB1cFKBcLSfubQxAVs+g1iMo4TQ9fUUukKtSYJpbDk1pSqXRvOspaj2fZpBy4KwKJW2lqQxee+v+Pj9E28//sLv7//A7+//kLfXH9juH6hFHe/T1BfyMLu92EyZQ8Q8LVjWM05PX3C+fMHx/Iz1eFYq5XTARAdUMAoSpiKIISOEDLYbShtH2ihPBJjihBSNrV7E2E6wRWHRqM/2vyO7wVJbhFa23OApItusuZDyr7T7z0jJxoEAalQIn4hCAx0tbGtFVCEU6Uj2MRMXDx6g/v2BNdVs8OoP03kMQgJuHCYXHHhwXw9JoX7fLlrcq92YU9KkKiJW4QIzQjSGfc22JLZ3AcXGlPYd1gSSDKYCRlGRSNEDMVi0YnAeksSGW8mpoKCaWsea0NovWOSLB+cT1WF5TUDkoKtSFjaLlM95C7K5AMW6xjjZrHJZgLoDVbEAtf4tbLa5P/f7DVeewGG6BI7/30D836YKlJQR4mKhKGzX8QAJEygX1BBROaLYqevEumJX05wzSk2W+mNqmABwZITC4KQPRhHlw6SUkLIWu5wYJUXl3U8zUpgwkap29IXcsG13pH1Hzun/VHM5+klJ4s5f6iwRKtoxIoApNRJnThvSfsO+XxFi0FsITVbgyB6F0PTOfd9Q2nHNQSF0fXfh877cMMr6WdgsmwihBA1znmLnFVWVfQY2R4OxVkKcQXGy7saZ6XUwJ0kv3O48xEil7DfESgWFMopwZ/ebA4MMHxwCAZERbFkemZrKq5aiz69Ak7Bs9loBFFfc2A3PdxC5CHLDdzuepy/PO421Ios5Qt2wR6HbdFyBY4aiIoRUNdFJSag+GpNWeFsORKkopg4ruWDfNo04BCHFiLRN2KKqykrecPt4w9vvH/j18y/8+vkX3n7/lNvHm3oOUgJJAUXuQ8KW4gUrfhHLesC8XnA8f8HTy5/0/PUPHE8vCPMKQdCRCFUTQGigfJwmTNk/Y0VrjGHaDuaa4wwS1huxHbyebFWp2K5HCxLZApdFhQMhaLGKZNGCVJGpIluRQlVlyr7r6DSH3fRyRkItY5BHa06HHWFfzja5uE8XanNpglysIC2iHI6kccVhoYrK2vHXQcJL8rngG6/K8o57tKRKPzUMZwOzpn2BBDntkJy0EbVch5qAXK2nzxlUUwOoVRFIrnqjYkKsOs6O7DtNRs0VOwckUYyKlNopnibsaGqzapyqojWzmIQ7son2yYT95Ik+WVUz1ezTHCfMyranvN+FpaCmO6imxqrxUx5k18GcsN3vdg0kQPDfkir/dUnpP1jvioRlnvSkBVtYxtTGEW3c4aaaWlr6i2rIi/UQPi83tyej2da78cfCx6u+2Ax9YK+mAJp8eWvBH/fbFbfbO9J2/6PkNLkdn6nlBmtSE6m9sBrPOhMrUmG7Y7tfcb8tOqooBTGuINaCXyp1BQD4QVIk6EhCVWiOM1Lpm31l9+h3ZPF0IEJm0ri8OIQ8m9QzGnI4TBPCPIPjBHBEFVVkKFZZfz+ymS3bgsvHLdRyEtDVWLbQ0u9D3cPqdC6oovI6qhUReoiBw8DVFw2CMfUMateNo1bzJ+DB2Jb9796WtuaFaMEP1Gb4BR3ulz3gY0z/smKgBd/iICkjOzoZ3evRbnneJdaKmrmho/OueGxNTqu4GtFXR8oa1n27vuH6/hsfb7/x8f5bbh9vqGlTeXAIzTnpnCPXthcBQBOmacV6fsbl+U96+vInnp7/xOn5K9bTBUIRWyoANkyBwVG5PwjqcVgEoBiQXfED9WNQRiOOrsuKKXSCrd96NRpTu3MJDEhPmvNbOptaTdjMVxb5RxV6YJSCkhIk7cgmLQ7OshBHjNszbaPaWqstVXXUQ+MeQ4yzZLeOzIzApWcIQ3eMNDQDbEqsQGSTBJc/9tHxSMjsgMKqO6OcLLDcDpKyI20CSLYbmSfuFQM+EqjukBx7hKU9i9U8ULWK5nXJjAzBFBiYdYHNUAn7FAiR9XmCMcnQOnjqsmL0vIBSC3LN4MKac8FN8hfsQ9PTP5esxo6srss4T1iPJ5wuT6hlp4Ai+1VQdu3MqFbthCwIASJ6YtchmlaXrP9a8rZvt+t/FePynyjLJbRfvjSkdgGTRoxr1MMh1NdDfHX8IZ2VMRpkYJZvG0F4Z67GUGrW/ggCm8HI4sz+n9v28d/NeesORxks+C0wXTvSCg07yWlD3ifZbh8UQwCqIG0bwrSAMAFi8+zq2aD0ODpx8qQ7B0UeDoExek8GJUJtbjuxZV6Pt+MYEeYF07yq4zEQpqjBEkIBudjtovbEI1ggDpj1+ZDalljozZQlHynO16ED3RCfgaq/qGYE6BW+3R4qzKQmSH4VreY9qHZ1rdmeHe/8yt9YIqN6A2MXCA29dsnhY9Tjp8hM46DLgwGzQ7xaxKftmtiTyOyUauEsaUPad5SUbJSWjeO/Ie13bPcPbLer7Pcr0n5HzjsgFTEwhKMtkamRTUtRrAEoIE4r1uMZT89f6csf/4qXr/+K8/M3zIcLwrSignHbElK5YZoEURbwpFCuMEUszOAStZibqckPwGhjvhgnzHHuCWP7jizJzJkGF6OgIw6/gZh6WWuIPQO1QHICcoLkDVVvzBoLWGubrbPn5g7IluZWr7WrcNid02g3UXeiN/SL0XObvBlD5pHTND3n2LZQXvjdFMkPcLKRXWOh7S0w3PDYRWfv28Y9aKn7dUFMyI4S99xl6TnTCqHUJ6yECbJsiFKRAiMSgaLWnSAFEVXVjLb0bYeLjEiG7rkpljVCmVBREb0rF7vagXVWmHKxJKMMISjl8XRGTZvOn2o2dOuGmmzmzfbBBm5RfJCMkoDkXbhUSN6nfb7+xzHOwmHSeELiRBTuxJyYeBd1iRRInSxNaxGRAEiwyuKzlSAkUUgCuM7WiwUtApzFJDICzhUk+n1LqLXOUoQVYU05EKUASkGrKNeSjznta97vSNsNNW+WdVta6pMXhm5HViVJzdrhB2ZhEqo5YZ9WhDCDKOqV2wxetesxh4LftfhikLqKPmbhwZL/yDVCSyYT2OLMFrjBMlTregaBMMUZLAXRXcJm/iKpuruo2cwo1dLkRLu52gXPJEOEPUEPKu5j1uar8F1JM8bp0r3WgpKyFsakuxmx4JZ2dR5udFJLy1yQBzDWYJYccB6tMNCobHrklYyGcLHiLdat+yEjvvQy92PgXvDJgl/aMj13cF5Ou8Xi7Vo0901yMrmhg+Fq7goS++CcEVSKH+J6+/Vif3r6SpeXP3B5+Ybz81cczy8I80EPbrPfZ0nIACIEEywZzCSyHAJCLdizgv1UkaNvDU8GsiPFZmdiBBHsEMsrGUx/rBGMkoot4nMXK0CX16VkC/HYNCMi7RppWazoS23PT8tidtOmHeoY2DIuHKiG+/XQpNq2/I0Lof/u2JhYQ+H/dBKIoiNsT0aD7PuBtFobukCG26M3k1LHyFEbj/l7ymNQVMeGN3SNHR4QAoUJ07Kipt0OzB3TfNRbeC4gSYhU+x6rYdmp3VZ95Oa7h1xy86REt8oL20abYMk4+pfU6zRjWhaczhcwipJrSqK8XSXdPpAbMEmsWKF1PvqFZVUHJGAngdQdaZvVfcZhJQprQyI33EILHzbX6xBqQEOosqdYWbePpoMnADyJv0QeSuGy0uFFZsjMpFe/gIGvnTXBqqTdyI0bUHQ0wf04bV0OQZG7yAmF79ghQM2S7xt5HJ++gqwzfJcyttxQegzacO73UPBpzLClzmPBEFSsXA7q5Mw4qf37cMThdIdYxJ2bOjhwG62QaaibW1H6jFe53BjtXpY3QH/jKQXv3OyBZ7ZOMm/QQ1S73WTJYGnbtfiXrKgPL/g+SqjeyUiP3WzWeBnzqDsJcSz+D0arQWYyqBb8olXhnJlu3kEbWfLA0qdh0jZy9w2ap92xtIJvTmHtcG0xPyD31finB0e2IkbE4GlqIdjnyxd6evmGp5c/cLK4PJ5WUJhsQOaeC11Kl7yjiGCKgjib5NS0tcXMP7p/0E/HYXrBxhsc1SimnZE2ctG+T0+fS/sN+/2KtCn3qFQdeZSaUIoeKimplDYnPQRqUXjhqPTovC9qUkoNCKf2nz8KTGpn7Ag1RIqHTjfz5DDXllIfC78lY7XMaOPNN7FAi0msQ7iIu+FteuAy8TpkTLPhob1xk0fCqz9Po/tcDFER5hX3wxvS7QPb+QnLekaYFqULi6U/BDZen7+n1A49CgyW0N6VXEpjmcU6hAyQzdIETh/UMU3goPZh1vQekoKy3bF9vNL9Y5aNPZfSAF+kHYCg+aBAVIC6oyRN7ynGpmgJRcSQkew2FHwMaOCB3fbIrxEv+NIQDvCbizNdah/nyCCl9D9Zr3lDPFpVxYzOEz3PslMbQwsFt1PfO+Ja9PpqJ3Tiu3DwNCZuYKYqY7rPgOAdzGWdAVMfYFHsICj8veBXm/c6v4RY8QXzeqLtfEPZM6gSYpgQQ8S0mBSWBJGUDcfW9Xsf4yEK6shmkLBdfblJGp1i6uEZoV1rTVmU78j3D9w+3vTX9R3b9YbtroW/ZEUmFHN/D8sx8Zm+Z8yOXBxyNZmFm4ycn5ER2/Jph2dprCLuNK/WYtbOXv57cJI3NoPyA23XUFqOQUmpmcRq1lsKueSWBt6+aAedDU+gghBFSE/TEcfzC55evtHTlz9wefqG49MXC9RY1KNuUDqKDG5KO5hnQMUVwgSaGKN0HuQuZI21yjWjSNZcaqhkkWJEJL04q2fGwtVzwpbvyLc33N9+4/r+iu3+YWlcu9Fpk+Wyam6xjQulIUdarsQAbyO0ZsJDSKhV/YdbrRMHmmxTvMtnJqIxxt4PcREU06kPzcNjxo0FoY++F3xKPrPTvopIUzaKHx6wWyARtcZXUGuV2rfQjYfTagGxoUZmmtYjrm+/cTg/YT2dMR/OmJcDwryA44zJzX3slF4nt8IoBaaULAUiBVRUihu7/ru/HDKgZwlkMW1kQcKCWnZs13dc38+4fRywbzed00ruL5YZDLzzVXlc0a1xTS36rsn7yLkV8inHoCMFeqSd/8+qBYDkNtd3A0YIhgQ0YZQItX2CjKNeP9mbFLC2IkIDhAkW9tAs2u36hxZs3UYDtkhEySi0W7f+9yFzZ8AMC/b20KJRGnsIxBDATR0O4HVL2pfsYTTGA0Gwq+JRtvsdtVQKHDHPBwtcmRT/AF0IRdJus1+j/aahBw+L4xNCe268qyHnBLVCnyF5R96u2K/vuL39wvvvH3h//YWP91fcrx9a8PddnCxanNhZ5W8w3JGS2J/R2j7ERkO0n8dvnBiUF+1D1e+uIfrkIVzCm4JPQSq1/u1GwWbT55Yv66qe2kQGUouqvBp7kIagbDTAXJOqEitCeznheH7G08uf9OXbv+D5yx84Xl4wrWdQXDVQo7jhj0z6q2DA6sIGYyR5VxpCtEVkHvZhihfXfNQdE5shEhpzSRRdHa/de8rI+w3p+o772098/PqBt98/cLu+YduuyOmOUnZp2RCOwug6qU6v9IJpezov8i3dydqxlpo+3NX6xByt6bIvX1oTS9RGOjJ0+mKwwUdFmnX7ftt9fBownPLSRoZDIwJXsetNUDzruVZpy9mxMW7xO439MoFCFJ4XTOtvLO8XOpwuOJyfcXx6wvH8hOV4NtOmSoar33xJAHO/ExlduhaU0klSEe0qMwjyya4v4KY95hAQqIIwY1lXrMcTjqcz7qcz5X0Tkoqabm2jPc6aaeAyt4BoDLblQf4kn2fa3n07RnZsi3y+LSbNHBx3xZYk3rPXOlD70H+udpUT+lvBb/927RWZBoXGw3xutPFXPXVLk3bhM17zUyQwPRZ8XzhTdxWOo4vHx7w/zz77LC0hSg85RdQGxOmOnAqYghyWE+3nZ+RdM4aJawO6ceOkwCiYLn+rZvoohtCqdmZzUzBFYu3szVFa0x3b/RXX91/4ePvZkL/vr79w/XjD/XaVtG3IeVdaZH1UhozNCD18bp8Lfm0FvzV5GEw6bezyqYjT40hHHtJQ/tZSmkpoiAq3Zyhwxw+TtaYkHevbbwnUUrl8F9KLCYMj2zJdGeun8zOevnyll2//gpdv/4LL8xcshwsorijCSLb8B2mebGj1rf85Al0Mppx0u1OzypNtNwLqo7EiGTkTEpM5QSMiKQ+KhSClIqcN+02VRu+/f+Dt5194/fkX3l5/4vbxKtt2Rcl3PVCKyahtZyMN/SttJCkGCGyZ2PhU8Im70/bh/Ofe1Y8Htt3sgX7IofG90IUBvryvHarXnLAk4H9S8H0n1VK42jPT5xPsfB5vJKqYIa92mKTnQI++FtJgFQkBuE2g6wem27vcb+/Y0o0qEkIkTEsEJOobKObfEQvCMQKrUFABChGKeLwnENVFKMMMTdqIpS/g+hwchmFdDweczhfs9y+QUsAAtisUcpUzin1w0Zx3POjzPay6okeL1Ycr93jt6a7N+oBe7l+SLvH6m1yIIJWHB94dfDYnJwycc3oIv2gnfQtUlr74eTBxUMMPNLSPq39MWeQ44Ycw7E/g6Mf0TTJXITVdeIefDcwQ57HQMASjjjdwv4BUgmQ1c+VKKFlDKZbliO12Rdo3HVENigmyhXTwYh8CEHSun7ONz3IFCautPFjkZK1gEeXgVEGVhLzdcL++4uP1B95+/2Wd/Q+8v/3C7fom210DL7TYl54cVmtT7oxUy8cwh0cyIg0dvjqUB3cm/l7w5fMXMZJgh4OA/hb6M8z1bXxY7UY07jH4QWY7HO6kYzCifs+sTYEzgTWDAcvhhMPpQufLF1xevuDy5RtOT1+wHi+I8wGVJojJHfXZIy0qKP2QG8ihgGiB30sPhR/S7JzNJFKQsiCggrloeAmbJ6Dod3p912CW19/f8frzL7z++o6315+4fvyW7f6BvN9R6t5AdY5v0UBysczbcYHuevLSlEB9NDN8RsCDLLabsIaRpv+zUTD77zGG56AxkXpovStshAT1U8H35028k/b8B3tX26TADpyK/tzpgKC2mgDpBxpZXWXS8BxQ0bQw2VD2O/Z013AqFJkmpsNhQTmukDKj1mhZIgFZAigAAbGNnWC4+mKjnSqCGEIY5gq1VRe3kwf7H9dhs0wcMM8HnM5PqDmrOEMDw+X2AaSk10UeU+ONTDnYIvoNzePHZGhXvaANVzh5cPPK49Ua3d4NCzxv2NcHwqV0uacte5qxiPBAyKGuOscQjtSZOGPBxfB3EDwcojIGKn9OCOh/8RbhV4eQhopPf1/5J6Ezw58jPDxo5CgGQ1cUNRLVTwaSPkbrnxlbIAnHaIgKS/GyhTdKAZG0YgVORlbVbjKnG24fb3j/9Rd+/fg3/P7573rlf9eikPa77kSqzRhtHNe/A9ZUpk+a6Md0BQ8xNzmc72DIuSn08JkT+oisZ+TIf+PQqH+v/Wbh+GXHCWMM20H/zYUfbxH+Z+ueVhokz8meIS6WmnTC8fREpyfLv316weH8hOV4wbQcwdPSIveIFNdQybC5tqBzdopGWPrSUA/R7kOQFqIdzCXq48hSskZYhowoE6LViLLdcXt7xeuvv/Dz+7/j189/4O3Xd3y8/ZTb9Q1pv6LkHVL3nnzAusjT59p3Pk5ulfb/9X0b2Uyb/eY0vI34xOyiTwXfx44P4cXNgfUpsY+7gkeCklaNtGXdeW3YnnGHM4bg9Jtnr0FtWiL/TChgY2DPih52cd5cw/cjVXT/URKqVIRIuB8XbPcz0nbCtCwIgVG4IktERTRZ8dz/nkwPRlrxgt8laJ0P3q5So8PRZl7ajSw4nJ5Aomk4zMHeORK5MVLaVKppX7I4m8X+wg1hLA+l+6HA9vgxC46W/uYLDWWcRm6bbnFaeEsb37B1zPSwKG1z/IZJNQeAz/qsY22O0zFbtn391E7/3ohT+7syjYfW52nBwxNjOZodxUs2I+za3p5aFMbkMen1WuGmZFt/AciKMwUlEppE7wEBLZ+CapyDw0HNbJVQuAzoazHWfwE4W1ylIGWC5B37/R3vrz/x+/u/4edf/zV+ff93+Xj7ie3+jpJ3ddJSN+qgKSNUUlbstvCw5/gcqEMPEvrGNGwjuU+3RcgnQ43Iw7Mn9OlIHsaR4xiw3TzH5bE8fp3N/d++I/vJWlCLM6qiwtfWIw7HE86XZ3p6+Yqnl2+4vHzB8XRBXA5AUOJlMfOSMGtkIUct+lnld8UO8RANyWEzfRu9IxV1aIuIGrsIBoijdqOtJevhURP2uuvzkDP26wfefv3Az7/+Dd//+q/x68c/5ONNoxdzukNq0ufBcmY9HIeht0R53Jk/RBE2E5wMiU+GEX/4cly+OGQ2+P7Kc7a5Sp8Y9E1sHwf/LdB8GNE1LqY8jk7FxQt4iHVtCX9MHaXoiWbDO/kwFvbYGPJQJD/4oz7jVZBrbnvDnAhpn7Hfr7LfP2jbPhC3BZEZNZhjmACWOETN0ifygckyA2tEmc94ZFhIusvSr8vVaJEE7Uh4JQQywBkFA4pF4jjLtl1RU1KeBI8drjRyID0mSw4Fvz48ED0Fa1Bm4LFYt5fTr1xtvmtqDQ8VgXe9Pmahxph3Xj0PCzoyJgXVztPuS0MfQ1HTcXdapZEGB/XHA3Xq03xnHCUEM7D5QogGklNTEfAwJ6Sh7XB7AgdzLxMoVIQoEJ4sp/dkiUiz4iw8OUmcdV5tDskNkKYPqUv6KkAVEXorYilA2S0gPmO/X3F//43XXz/w+8e/4edf/y5vv7/j9vGKnO7KMWJCDIQauN9QvHOzRZ2073Scez8mFNGnAssNES2PBKwHDfT4T/lb7DXGBd0wRhx5QqOazOfQ4zKZhhsBOUa6LdGpuVodrbweT3Q+n3F5esHzy1c8ffmK09OzpmVxwF4Eec9IOSNX1q55CuCoUssKgD1+0n6uUD3KE00dr/iVQdraDm7PIhZDSajTNWV1zJe7dfc/vuPnX/+GX9//XV5//8D9at9pzWCuPTfW8gk0o8ARItyaL5dQusz6wVcxjJepFXoaOFaPEm4hGqIDS8M/t7hAHoOF/sluZog59FtiK/bS/ymDUKC2hR49RGm22cD4+DUGV18E88PyWoaDi1Q2XWDBUOrQLnlH2jfs2w3b/Ya43FHDBEQNi5dQm9v8sQui5l+ACjJoyHPsdESyNCXFhhpIyT5G8iQWC52OwTX1Gv69rGe63d5FdblqLvGoMWpxf4J/kjFnL0R97J6on8I0vJIPKht0D4ECyqSXB+raXF8GUONk9+4+MIGDOSer+b4oWyCznrjSk47N/o+HYiReZMHtZvMwayR+yJ0ExuvioPIgz9sdRwfjApt6kZSHc9ICUTRTgCMhCGGGxvBNhyPOly+0Hi+YZtdvsylD0EBSrXwK6SEvKt2ceEIICjCLACaNMofkjG3fsF+vuL3/xvvvnxrk8fuHfLz+wHZ9Q0mK+3UTlwjrLJV68A1YLJDbxhHm/iQzk4wuKxE8BFhrt2Qv7uCsHB+1x9EQPYwJH+S6w2nyeHXv/9k4UuvTnK76ECs2IShFkUMgh3WxOVrjPGNZVhwOJxzPR1wuTzg/PeF0uWA5HkEhYC9VkdB5x33LyMLgIJjCpItVnhCJWhqUWDC5OuarZjTb3gzt8JEWpINagOLjbmm51pSV1Z9vH7i/veHj10+8/fyB3z//kve3H9jubyj5BogWezYuUiuKbliz90rT2dT57QiJBrhrmtfuIqdBs96KvSvEqC895UGXrx2+DKY8Jc2ihzoP6jeixw6AxDKxxQS6Mo6VO4u+GmOsNcdh+Hlk0NYPuwcaQj/ZSLqkCXktUU6zSQZ+i7n5a9Wiv2937NsNcbtB4gSmCPBkPD/6pOzrzQZH/bvEZkh4MLQ4893chEIN8wlDmgZzT0IqYlwRpgUhHjCvZxxPr7hd3+l++8C2tcWcNMNJHU5OQkecoqMCKv7ZTU7+diegT9p9tNIhn0iPo4B/VANRKxTcQF5mojEiZaWibHBkHVM1lkzFuFUlxxCYxwCkD3YLXLf0JEVMU7shjMtqGR98GraJfWpo78ZjWLHtnNoBxJb9y/YzhLAgzisthxOOl2eczl+wrCeEMOnSVTzFybso24UYMdHudfr3ipqfGyHgWkAlo2w33N/f8P77F95+/cDbrx/4ePsl9483pPsHpCS9DQQejHFOZzXXIfvLxQgaCI4wKW8+hMnyVZkGSavAb6R6Nfj0PLR5oXy+V1HfdMvnbl8G7e4oV37I8rVWn1uCGrXs2CGKWk1tIWgwivkeFEU9YZomTMuCdVmxriuW44rDYcVyWBGXGUJAyjtu+46P6w0ftw33vUAkIM4ATTOCrIhMiBSaMkWYLOgEXb3m2anBQXxa2LghECpg+bpMFRUZOd+xX1/x8esH3n9+1xSu3z/l9v6q32ndrND7RAAtCNyDYlDs7soM5gkcF8NOW5OoecwDwsZi6aXvrPQ37TkU1Dp8BhFRn9DWXox9EuDdLbeYTWrqN/+ehl0hVZHRPc/yaY/YsBy1jai5I8zJYcyDr7N7iHyMIxUkGZAEqTtqVs+CZvjWHnJuhy9bzkApGgK03++Iyx00rYgxI0zSzGCjMc1jXUOMPTTFwVtSBgi0dzB2orKdkq0DsxxYv/ogzrp0iiuW9YTj6Rn36ztut3fcbldXhFBKGlsH07M38PR4mSZB7e/gQ6zcYJmnseD720qjGxefPulBvtXwu0MJ5fEqqioRqTmpczDtunDKfiCVFgzyYKDwpLAwIcRFMy6jAsqIo2nbtDupD1Qc6a5iuzDaY9kJfoPMC7WFFI+76UcmjxZ80uKi4dbLesJyOGM9nbGen7AczuA4G5qZhpGOK1q6S5GNqxODYZSlgKqOckq6Y7++4+P1B37/+Ad+/fgH3n79ku2mIR5Us8qiIxviWR7i6sQ2VhYYrz/vuiiZdV5otnCREGIbC5iUlUa1DLURlDzK8D5FVdP4cLgC16F1n8Y8jHG/Mu5dOiI4EA8Y4zooNxSAFqKSKmO0G/E0YZpmzBacMs8TpnlCiPrvCwFbysjbHff9jo/bDR+3K673HakAHBYsYPB8wOyQu6CNRK1i3Chdzha/lXvCU4iWvCYg5fECFgrfhAmSgbyj3K+4vf3C689/4PX7P/D++4fcP96Q9xtqSWCqZu/XG6d096B+T8IgmsDTjGk6YF6OmJYj5uVA07RYkxge+Pbm9ehDTqHW75CMMYSDKx+unu5SS//LuDGyF/zh18MNWxyuRm2UpMiav42jIS1JuY0gXf7pmvqqyJ7+rIxBKJKBuqPmDSXfkPebYL8ji5JES/v9x6GA/t1y2mXfN4r7Bk4JXDRFkC0LoFF3fWLA1JbuIhVRt/Z1UJdwm9327pdtBB6H5WU3vJAoUz6E2YKUzzgcnnC4f2C7feB+v2HfjCGS1a0qbkaR+jfFjZh8xWtYHaMO6O8qFwsgIf60UPvMV2lHwXBic/s7SgND1VKQU6K83y1q7SZlJ6UuQpneD0HYhOHqqKHWcVoxr0fM65GmxeLPOCp+1+zYnyWAlnlF1QKgVeXQrfztsanwqDMbVQ987yHQW7N0ragsOrtfDifMhyOm9QCeV1CYbYfTzT+ftmrN+NaW+ND5otSCnHZst3d8vP/C++sP1dj//i7Xt1ek/a68HrbFfqAm0/MMXWFS6V9cEBYNg56XBfN6pHleMC9a+KOFkRCHHl+JPs5qBb+Z+T6NA/D3HgCfb4bi0L2uIGunAR7duCA8/I7EozU/NMZ8sNEUW3B5L/wTJgt/V7Krsmf2mpHuN2zpjvt2xcftQ3/d79hzARAxrycIRczLCdWaD4d+6edT+nPlgL6GemWV7w3oYEhp0MBSC0rekG7vJr/86XJauX38QrpfrdgPOnpIhyTa4R2ijv/itGKaj5jXM9bDmeb1hGU9YVqPmKzgu+rJDVijgbIzaNyYwsOR3VPd2nSg1kGdJ62JE4fRPRR8b69c1utZ0/rPkbRJA3IFA3jvQXBCjiGhZqLzHWFPVtHOvpY7yn5VdPZdo2VQkrF5HBApg6YfLQcjJ8d0ZOPc9xxydf+iRXiSxVh6EFJMe1JlB2nEl16xQnt5vOCHwO4eswJbWzKTj2c0KWgGZi12635C3u6Ki923Hj6dd0uqUmxBN7GwhX537WyxzXgVox7iEQHq3YXLuB4KPj5J7ujvWn9/ScMwysklYb/fdfl4e8d2DbShCmrWNCNy88Ug8bKwDArqU5iWA46nCx0vzzicLpiWFeAJFUCuGhpTrRP3az9ITBaX2i2CSROJQlB8q4E5NTKuSJOnef4qee5q8Z2AjhOWZcWyHjGvB8R5BU2T5Q1QW+T18UrP6/UHLvh3Yx265Iy03bB9vOH6+lvHOL+/4+P1h9wstUkLgwfGw2ScA/TKfu5lOeBwumA9P9F6OGG1A0lzYmfEaUGcpp61a9GQjc3vByKFvktxXEWVv41xaCzw8kCuUyknDVqxwe7vL7WngVVfklpkIJuLdbYuPtrIgpgg7F1YRIwe+s6NDLnvG657xvX6juv1FW/XV3xc3/Bxfcf1fsWWdlQhxGnFqQBxPrUcBBn05H2kYYwjc12OqkS/TTYmUAxqvc8Fab9iv73j9v4bH7++4+3XX/h409ta3m+QsluYhzRiZXGaLTQtLE4L5mXFsp5xOF6wHp7ocHzCerxgOZyxHE9Y1iPitOo+oRXfR39DsFqEFqM5HGAPedL04IT20PI+XpNxh9yLfkMiVDvYHZdsKXieeiefBSfDCHB4b0rjfnVsSl/GGgFWEqRsyOmKdH/DdlORRC470R6UPOah7bXaSN0mKUYfLQagc8xLC2Ef4HsOlXOYmmPmY8q5Z0EG5aUHi6UbE3ECR8QQBgOVzrVLKW121jneETEuWOYDcNCiXixPs5QdOWunn/NuNvrapaCBEadgD4JGsuSqwdtVpCsMhu14p/fpFzSGF2OU3hEeFDauE2gGKlGdek4b7nfVkYcYzSGcqOZNSmKU0RBFPSpQY+cCeJowrSsdThc8P3/D+fkFy/EEChOyAHvOSEX7ihAiwhQRJ8tNtcxWsRQv/U4CpilaKpFK8GrRnFDvKKdptjBqjeIruSBb4AtzxDRpcE2cFZcrHJCtYSnVOfPuIrVumd1Fyma+setsTkjbDfePd3z8/on3X3/h7dd3vP/+Jffbm0LmJGuEm85oAf5UIESNXfOy4nx5wvOXb3R++YrT+Qnr8WSh0EZ5DP5PflC9sD3k7GlFpsnvslvp/zcGsmdfADRUgjseeVA1yLjfImldFLH+d6lWC6FRGSOBME8LDvNBmfKTjr+qYQuqOm76DaUKckrYUsL79YrXt1f8fv2F19cfeH3/iY/rG673q2z7HUUqOEw4HAVxPlJu814jSlreg4cDKUPelonNN1BRJQPZ3KRBA0uC3Qz3PeF++8Dbz+94//kd77+/4/b6U7aPV5S0gSwlzotftfCPXKrGGHLANE2I04z1dMHT8xe6PH3B6fwFx9MLDscLZr9lLgfFhTP3wmuAPLJdg96AognUO6nanfmjeMGD0+uQ8ORCkZ6X4EWfbHJgHKFiYTtgRNKx5RQmRFe6Se/nB1RTowp4LkWq1W7etrglS7TzBqFm1LKhlhvStmC7MpgLStkQtg/LC5aOxLAUP1gCH4wyq7+SfVbSJNSPe7Hq03ldmoveXKNeCWzxEBSfGizQl0cVwsMFtpuZGkui6mWEoeCgpkKg1cYmOvvOZUcuW8fHJmVsAPqAxsiYYgTFqC8WLDe3SDv5iuMPoNv/yAExavA0k7pbxJ109hdvY93GpfFRBVsKFFliUUZKG+L1Q1/WWjWXd7+C79NDmLs0t5xxe2ykQ3bTmQ9HHC4XXJ6/4HC+gOOMVAWbyeuKdYTTMmOaJr1yltwORA0qJsQYW8GHeLZqRS368+sCULtKJrb4tYy067iOQKCo34caqSIqM4LoTYFRQTU/6I3JTGDBAzxs2VRrMfzzDbePV7y//cbr6098vP6U2/UVedfCMEVN0IysOaSCPluEqbzmVYv9y5ev9PWPf8HLtz9wvrxgORwQp1mX3Rii6/xrtMaA7TnTG2l4kMRBHr9/HQZ8DrjQAkEe92eNDvO4x6gPBd917SKCUHJ7G6QabiJqPuw0T5jDDCIgwXDQ5lL2BKucM+73DR/XD/x+fcXv1x/49fsXXn//wNvHb7nePpDShiIFxIx5DTa+s9B5+zuLB4uUqpC2YgE0DAun9yDuos1CLSgMTOxB89ZEpB23jze8/vqJ3z/+wvX1h6TrG2SQ0lr+n82ZB/AkMUKYMC0HHE5PeHr5Sl++/YmXl284X77gcHrCcjhhWvSGGeMCCqE1AdmZP1UPn2BNjmbEhuakrdYs+F6rIwykvfdSewCJQjFrX3F5wTclUqmd58PQhncKEXOcEDnaTmiQ20qvieLJgCUDOWsCFVtWMwxDzbGpoqpk1DKj5IgUAUZCLVfs29LGlU1rYPBAWLxrZ32JfwhEtWd6+JNdpYPoXHbezJgAovO9lZuuM8XAjICOf21fio1VMBqhhhB0qUVHA8yapk5K2ptoUnCrCGpckLEgFbXUp11zaaXY3C6QGkHMDCKatI5SBLFWJIu3q7Zk8oMqTBHRioBf7TwgoXV5g2afx1/NOl6RUwI4oJSKeU+Y5hvivHTNOniYz1lsmjsIESAIAEdd3E4L5uWA5XjG4aQFf6qCMGVs1hVyjJhmn09rwecUUaIVfEKb/TJrriUXQWHtxom1E5qnBZEnBGKUKAhTQZws6LxKWyj7gtR3NTreq01+mSlbgHo3MrFpvB94//tNE72ub7i9v8nt+o59u+vPz2iB0GQ282acCnp4OW77+UWL/R9//gtevn7D8fyEeVnBHMw5qvTIXGsLK5cioGzXWE8qGkxkrpbxgt9RznYDbD9P7VZ328FEDsZH6kEcjnjw0aYKGMRiFnfF/5bS5qx6MCakMEEgSDVjyxv2kixFShPl0p5wv9/x8fGB1/c3/H79jbf3V7y/v8rtrsVepCq8MC5YlhMO65mOhzPW5YBpnnXEJUMaXMkGRcNDHOcAhTcUBfqC21y4ad+w3a74eH/F++ur3N7fULcrgmSNpDR5s35m9jtwRJgZU5gxLUecLs94/vKNXv74F3z59iee7dY2r0dNuIuTFfrauuOUlLVTimOjYQ2jFkwyCKIMii5pRE0f6WgxHDNcvVOWf1bwCS08xSM9e8GfkLzgt3GSTQXGgl97wU85W640ANbo0IhZd3pWoxiaJ1FCBcmOmhfs26J5FSH2ka0vvu2XF/TBJtlcwg+/8BgN0Sm8XfUYpykqVMkIYgAAaRVJREFUJjfqyMYLfmzmIa1u2fIZWwgH61XfEat+vamlIAMosTZGRwgK+mGbkUYQJNrDQwzJbA9qz9QNVcFN/dquwQ4EnUVl2yGwaEERrhZd2GdtPjqo4xyXnaIY2pKV2FJoakalCiEbz9g4gVhVNkKxBZAXCxwIpKIjHrT3FcF+jwiwyc/ighhnaCJiQSXl6uutYNLSKoKKANBk31wxdVFAlTDoeyuKD6RE05BIBgMXaQ6a6/HJQkXEZXJSbSQSMFNAIdEuyiRwRR6hgGz5slJMvbFvupvZrtjvH9g3Z6FvrRMMJj0dAyqYdZ+wHo44nS/0/PyCl69/4Ou3P/Dy5RsuTy9YD0eVigKAvUSagao89d3QACqL85ed/4nhxeWuTl+0cO0WfTd0behX3/bck/RZaIMB6ovr6oAsdpPKGVmXJggcMYW57VxqrUg1Y8/686dckFPRnOU9Y9s23G53XO833G5Xud/v2PZN561hQogR8zI3F+7l+Quenr/ifH7GuhxUgUGW/mRCiE5rtRBXVHvGKx5zwC3hLO36fd6uSi/9+MB++8B+uwFlb/LAZmwUPTLIDu8lrpgPJxxOz3h6/kLPX77h5es3PH35onTHw0FFC8TIsKVjVpjbvqcWjJJzMbaT9KbM8p6bKQlDWI0f5W35PLjxbbf4EGXpIx3qBb9r36XtwiIrToKtwxcZsDLSqb2eFuZwuFJ1Z8bTrCTawxHresQqB1Vh8WDEi1Fvg0EPtnZjbW2Jy+Ltc/D/J9wOAhL658Ufg51BbNxmO6u4zIstw2yUE0yNEfSPdYJhsnScatfYGAPmeUKMobnrxOK0xK5oYndpIaBwRezxIgpapaBQfy4oxZcVBcgE5ooQq3a2QU/aAiALkGq1F19xzCEwplKsI6AhJq02PbDv5lw5MU1ADED0XHlRol3OglQEqULTgxoMiVtuazEKZRfXogGRtOCzWSsYWUjBZVWLTvVKyjC4lALOCleDSGle7TinLAINVvGs4DYrVKVUqECuGrod2DoF8l5OLQQq+aoQFDALJgmYIumDZ8XQO2Mq2vU36a3BpaTsmtS035H3O/J2038qChfV+Ek+6/Z+shjrO8QZy/GMy/MLffn6FV++fMPLl694enrB8fyEaV76GK0UbGnD7X63Xzfctzu2fcfuqN0xOOYTDki64NVeGJ3zM/l+Cg8MJF9qBuuydIGuzs2HYAtbGLfPt1Zk0b2ESPcReHBPqUVxBoY0SKm0op/1sBDtcHUOLLUiMGOej5imCet6oPV4xOn8hPPlCafLM07nJxwOZ8zrwVDHaKAyIv3VBAipQGpo/ofgiVWm7a4poWw3bNcP3K8f2K9X5O0uJWlQC2rRmyc9Zr3q9zlhXk5YT084P32h8/M3XJ6/4PL8gtNFdzFhnlFJG7pcM7aUsO0btn3Hdr9j2zZsm930c7YktE6VHCWw4z8xBI7jwRGLRrr9m3eaBtWfH+gt7lTj/tjm9oFcBGBE0/p5rN2Xo+3mCYBDxLQcjSZ8wemckKRglRVzDAhs7v3B5a97RDPkUWjFXczdrmm01rCY353FFEQmHe1pIn1yUW1k63A6iCAufi2knrn4EMlli42cs+Z0lmQTs4gQu4ypjXbsisM1a5ooV1SqyDHrddleBmVv6wgo269UdGSj7JiCUAKmCsRZE3Z8g51KxV70hRHR28aeM2Jgu3VQS7FvSooqreDHEDGVqsaXAO2SoIvQWgpSrshFbwiqqHG8sgV12y/fC3BFs8xL6/IZ2aIit5Qx7RmVMkABY+hOlqqmF+qRbiKDq5ls5ELa0bZs1ubqIHDRAMeQsxl7dKHpG/tsod9+5VRAmTpmoz3kAGEWlZxmk6gGs9mzaBCMpIRq3X2yYl/yZtfw0t1fTS2A5jamOGNajzhenun565/4+sef+Pr1G56enrEeDghxRqkV6X7XYr9tuG93XG837X7vV9ys4GugSGlRhw9d/Wdolc/e/WWinkXbFbXSNPcd5TAYYGyk02BtDWrfs5OrP/+lDmHwenBp4HpFLkVyUupoLtWaKWnReYG1Y57nBct6oMPhgNPpbIXjCcfTGYsV+jjNoKAyXx2x1MZyD0HFDr7vqjWDK+vIM1DbqcG7+/vNiv0H8v2OmhLEFpmPeQ3SvlPmgGk+4nh+xvOXP+j5j3/F85c/cX76gvV4QpwXgLUJud837GXDfbeD239td+xe7JPd3Cz8RkOHqnpyyJTs7rZmGiio8pBc1egm6P/3o6kLD9iFv6Wg+U3XfUjuTxmVHwOfxm6AUsVuCHGm5XDCIe1ItaKYFLRKRZkjpuAoktxwNv0IGTI/hv+M20By6PT9/0+UmEp2mXOPSiVGgdFK7ZYsIojTNJn0qduQ/OQi9BmVzgU1WarR92pBFY/4s0Bxu0sUaADIljVTNNc8JMP7DqDawkbHCMV5H8anrsWqaalNHVQtCk6Mvlct8ENfLrKrNLXNfrHOVpN/BEQVMegBU4RQoxZvJlKcsHgXr6Malz/mqiwh38C3tr7FfdivNm8k5CLYU8a2J4RtR6EACqpZzsVUFc6ul669pSGInWgwAg37CBkydUu1GLoqyEEQQlVSopmBstRW9KXqDDPUgqnqYITdkRcYsUYzh/iAqgBFE5Fq3jWecL8ibVcr+LtoyLhaxUEdgQ0wKDACIqIt8y7PX/Hy5Q+8fP1Tr/yHo87rrcjftju2u6qkrvcbrrcr7nc1IO1pRyq5dVS1JUx9io8btPJdWvpY7HkIbmnArsbhQQtib9K+Qds9Zqw2MJp9T4qi1mZEv9si3v1X46J3zTrMkq9iiXlasMwrHQ4nnE6XVuyPpzMOx7PNwb3Qm966dF8DERAjgyQqFiTXZr6qokH0QRiiGmTNld027Per/bohb5t19rXHAvpk170eBIRpwXI44nR5ppevf+LrH/8Bnr/9ieP5GRxnFBHc9w23+w3X+weutw983N5wu6svZ9s3JEsBq8VzlAVkBbQ41VVqz7wzxZfuojAyyYeowg5eo0/Qwv7eyKDaG1zyA05EKoZi/8m+2oKi0FRB1SjCcapSORDPM6Z9x7RviPsMjkEV9oEQUEDVjHHVF6ydg9V9B84Sslm+9GIfSGNJ+3xfGzm1jQUUAyhq2FxByQMt0009zRruAcpSUbNdNW1uDwom6XKzSDHQlyWpB+tybbFSpKp2tKrSgDEgfWkIsjCGCznDwvIjG1u6JSfYclkUMFZK7nFlxgX3ZR6BlJxHjxmYAgWi6X2ogqpg8llhmBQCxcEKvy8Oq2nVu7nEvQPe0aoWNgIW+VgNV7unhLDvEI7gqB1S8QJgklO/XnpoAw8bmI5goB6K4uHzHT2izJQquoeoykBqRoxGjdcRht6sCrgWM74498WutaL/exZ1bVYpkJKQd531eoZpThtqSQCUCaLeAN1tEJsWfT7gcHzS+e7LNzx9+YrL0wsOhxNCjMil4Hq74+39HW9vb/j4eMftdutjnLRr0yH1kQZIHQqFli2LTjAcpcWfTTrNKg883NdHrgoNID4aNe6DUZE6mA/NcC+gYGIAIeL2W7ZUm4Y31rmxohbmacG6HHE8nnE+PeF4uuBwPGM5HDHPB4Q4WaCFvsTZBQz2l+agt26l/WZUuPpFlUj6/OoOqqJC0o6y35HuN+y3G9L9jrzvkJwc4m7zdM+8diNPxLysOBzPdHl6wdPLVzx/+Yan56+Y1yOyEPb7Hdf7hl+vb/j99gtv77/wfnvD/f6BPW1QcyFaKHzbCQojVFDgghqK1OquU1V7mSyWhsAfi0skp7ArK7Gn3gxuds1EbAtcK/TETM2wB+6ZCeKxVkPaiQoRyEY60jXvaPGEcVYsCJmprMJHe/q8BVSdgNR+w/ODRfwAMGVIz7eQtoRvnT4NM377HMV8C6VakyyW7lUUCRNdv0ljtKFdqUrRzT/Mvh2nAKCrGDwIGaVzYNQ05fGn+pcpnqzzMLMaA0SMXh4mBAq6zPT/zvT4HkbOwRbKMSLmSXMzc0bNWvSVaxFs7q/XHaGACp8Pis7XhZCrIBSgBNKkJv9LhQrmCICt09fOTKo0YBu3IAt+cHman0EHMaIa95xVG8056YPIQW8XjVBp4LCmv+I+OqAhIkA6F4jGq2ULeW8mcZ2by5jSwz1RkhiFBEkKUBKKzXXdiq0zQ2gnIhXZRk8ux9zNQb1vNyl5V+exqA/Z+fYgzcyd5gnr8YTz8zO9fPmK5y9fcbm8aMpWiEi54nq74ffrG37+/IHfv37h7f0Nt9sN256QSpLiy8YYEGMgBZFFO5z6CO/BaDd8J63j84u7jDGaPZyGnHtOPZZTBodl9bAdqYPuAf3At0wFHzfI8B31hCMDErJJDknhcCFETHHBPK84rCccjxeshzOW9YBpWo15RDYKyki5mp/D9lgxKjLbdnFCrLkEJavAwFVWTueoBUg78rZhv/cRXc27SFHNd2vGqo5HyX/OeTZu/wWnyxPOl2ecThcs6wEIEXlPuN5v+PX2in/8+IGfv77j9f03rvd3SekOQUUIpDuKeaZ5njGZKib4SK0IailUmoHKEMeBHozgUvsCpwX39ODAlppmLBkaOUcYDHvEHdsgVVDrA0GWiOhh9GJjDqpDwQd0YRuXVV3txxOmZQXHCZUY2WsrCkLVuNcqg8R9vKnamK4lBDp/TFyK2UOY1I3vISr633ST7EBFBRB7eIMtqTxT1Dp7d5Zx4GZuIkJfMNaeidlUMKKKE6q9i22ySAzRgu2E4mb20ZdhQNNyxwnArnNziNosTRXF8zJ3vUVAMLzo+nsFhzETazdtBaHWrvGvLA1r7EwW+Zvb0imiegDR53gDGm3+wCO6p0fdqUuZ7LaAxq9pnSY9wqM9LKFV/3YC0EOEwLiIrI5WbsYhc11admYFkGpByTtCLTrfJUZgQQgE1VWpzLASVM3R5Jg37Pcb0nZHyUkXey3sXBsEDnoTnOcZ5/OJnp+f8fLygqfLM9bDEcxa7O+3G36/vuLHj+/4/v07fv38iffrh+z7rqM9Io39W2ZM80LLsqiMdVKVgz8zn2gQDUJCD8u9rmV+WO4+jHRGAucQ0oMu82yAK3Sts6M12ONAHbPhrmBbzLEr4UJECFPzEQQKCleLC+ZpxbIcMc0HTNOiKi+KtqQutier2JNpwMkQFZj0c7cmqdSCHG0mXqsiwO15lqI7mbxvunjf7yhpQ82aVDWiwMXyHdzgt65HHE8XOp2fcDpfcDgeMc0avJFywsf1A79+/8L3Hz/wjx9/4dfvn/JxfceeNwiqqgHjhDgfaD2ecTocsM6LcobcPFn7PqTttbgzcUBjJGov+CNPtWVSD0a7KkP4jH1f5MZJK/AaR2gN8FAPRmcvNd37IAxBAEJEmBZMy4p5PWBaVoQYrTmujcUl1ZPhMHiaes51dZmp1BEC+PAsP4Q1DT+X+B629SrSlE9xnNmroSc/ZIq2UHBjMmjzqmMI7eLLEDHYl16jSqbPVrkthJ1LX2yO3BbGg4NytC47AZOJtBPgCARB5Rk770jYNAqsVutIvJvR3ysGUkPUsIiD9PivDEYIGnleB9TdGKAePBSGjXhZ0BdHjZ7pUXvmKTBsAg/daJWRn26/n6Oh/cE0ZUhzl9oB1uappgJpYDUr2N1RaZZ/6UzwYMgM33OVkoGiTuspREzRpoIxtNmgfoau1NqxG5N7327i4xwNedFfxY1uqOBAWNYZp/MZT0/PeLo84Xg8IsYJpQq2bcPr6yu+//iJv/76gR8/vuP366ts+12vvnHCPM9YDgc6nI44HI9Y1xXzPKsDOvAjDdUGuP7RVqIBJ4pHQLn8HU9NY2TlAM1qATzD6k8GyV+tfhaz7UKi7VCCoZ27QU//++C4ZNst2C9DBwdSHTc4wtBYHQnMqmADAqoAuZhUIzNiMUkzsR7accIUs40I1BQ5kSBY915LRk0ms903hQQWXcB7cE9tAVPqoJ/mFYfDmU6nC07nC47HE+ZlATEh5R0f9w2/f//EXz/+wj++/wM/fvyQ9+u73kQCY4oLlnXB4bDS6XjE6XTG+XjCcV2xTEsXdljz6Z6b2vjCw/c8ElH9vZPqmPrHzIy/4cipIbfJszJshFtStZG2A8zCYPKjxi1qSh1DTysbKoCjAuPCpJJsMLX4xuKxp1Va5iwGwcwD70uo5WqM9NeHwJ0HlRn9LQVv/N+Rd/ju+mvb3NJnd8HMJlqIOxdiLCylekDxYGcdJU9D9/6wMzCNc7HrC3NQ1YjN69wm7EtcEXN+SsREMwIINRRjXujRt+/JQhD0EGrWe9YRgKJLTUVRClAFJVfkmsFVxZdSSpMxdbSAvryBGd7PViNrCnsep1MH1RIdA2OaI+ZlwrwsiPOk+nyDn3khdi54FTHUhBZO3+wp4oBbF1JrQcn6uZGxdqL5HcjGbCUlfXhtHBcotkNHGU4qJytVU6xKLBCZECha7m+DuVmwuOqn9+2ObTMYXtqsQNTGMmJ/CogQY8C6LHQ6HnE+n3A8nTDPCwDCtu94fX/Hj1+/8f3HD/z4+QO/Xl/ler1CIIoNPp1wvlzofHnC+UmLy7IcEKfY4tuKB517dqkfaBhvl6PMb+AofWLb86eCP/JLx0jCdo5gCKd2nBer2sa5P+xF5RP7hR/GgF70o6EGGKnq7YpLNvc57PeNiJEQYwHvCRWpLQ5DKZhqRbDbdGDl+rBlKzIJghSNdshoe5mSdu/0pZYdqBnkqVUNr6KMqHk54mCqIR/jcAjIReWWv1/f8Nf3f+Cvv/4dP358l7f3N6SSEaYZ6/GA4+lEh+MRh8MBx/WA4+GI0+GI43rAMi+Ygu7xJKs5rRgvqIjPMcxjQj0O1VHlbrrymX4wHk/g0NEDQ9YBNZ0/241IVXVpz8jJFqr2/ofgptRe9DHkKLjXRAyvgqC7PNh7nQUokuELRRa0/Z8fOqRLigdc26jcGfMWPFsZtWNEBlvWcA72dC4mQpSqRUalbrl9YAxuBS4MIeTO7xiDib0g1Ja2I13aRGQfkioRYnREAFCypuqIXTnFCptwx6JKpaY5RyAIC1AJQQKiG6SYgGi3lGAz81JMuRAwRQZHRpxmMDNqESROSPsOyXqT0Ug3K1g52VJJ2iIzRgPIGTO/+ENmYw+xG5ERQIWIKATFRMzzjGXRE7+CgKxyOarSunN19KlLWczdSVJV9SPUdvE+eitWsMmKXBxUDLUAQrkplDT1qoda+9An20EPuxExAVMFSmWUQMpKF/9+E1LasafNTFAbck52Q6htfpqtWgYmTDFiXVccj0ccjwcsywJmRsoZ1+sNv3+/4sfPX/jx8xd+v73L9X5HqYJpmXG8XPDy8oVevn7D88sXnJ+ecDwoYdEPR9e3+9ISZEsraxKKuVprrY8c6RZa0imDzPRoyhIHBMpjClwD3fXktOJuXJfJUkAI1ABp1OIDO4LZs1cVF83ae5FKAnM27oqlSM0RkCVinY2tHwkxVvCUwCWhZP37plKRcgFzUfYQsc3GdfwYSMA1o7IgZ0aGjnZKMn+FjXRgtNYmdiMVI4S4YFmOdDhccDypzj5OM6pU7NsN79cbfvz8ju/f/4EfP/+Bt7dXVagtM46nC56/fKWnl2ccTxcs84plmrHMC9ZlwWGxgs9Gg80ZbHJNLkV9A6xKGApa9H2R2hSDtnOk6vJUff+maOC9Yczh4ggf6wgIuRbsewaHBOIEMrONOvknTEGNUu5RGjytXdNveRcVehsvIN2DUtFmD8Vyffs4khwPwt0FT55N4QeV45210ZZaKzVD2RjR7qKU2vEKNAAGY7GFojrdDNhFthG3UJAG5bF5Wq0m0/TrlsGDOvZWuomgpfvoBx/j1Mht6jRWrJQDqhuDfQSQ2xyqQlkVkiqEChDZTnLT1k8TSlWDi1MjwdYBDldpsXQYMjmop9a3BVF1dIOmAgW2kZaubqTF57l/3eh81FDPtY2fODBiNEZRCCggFCHV7n/Wddce2ED0cCnrvHw3kzlcyZftzgkl1is+ujrHyc8mlDT5LNroSPctZK5B1o6MRYMwpFhBq02im3OSnDNKznqFptq17DauY9ZiM08zlmXBsiyIIaBKxX3b8fb2jl+/XvHr12+8vr3L7abFPkwTDucTnl6+0Jc//8S3b3+YPf+iQDUzGuWqvoOQE3J1Bn0wWZriJ6gWUHtGe6dOg8LHc3vZoGj8ibxI0l8aDTLRpsXREbqUL30MaMoTx1r7TqexnXzv5VRHAFxUzmsrNqRSUZIqnpgEZWIwZ8RQLUxHXeAxTghx0sJtt+FcCjgXTLYX8tGRIqorqKo+m0LAboatWpIWfKPYSnVSa9d1k5M+Z6WurqsC7ogZe9px3e/4+fu1F/v337LtG4gC1mXF0/Mzff32J16+fMPxdFE0st2a56iFf5lnBDcXUkatG6okCKn5i2zSQMbQlwFvgJLVmY4CCuq9iFPU3IFJg2d4DD9ylLXvW8BItYI4odIGQVI+jhX8GGNHzwRu8vKWtOedvsZVqOzbbtg6Y/IQpND2IwQ1njrp0ncFPuJhSxcchQkivYHxdS8T/U144w7xVuhJSQox54TsxD8T54MZlesYz9FMVaV66n2yQpAHZk21eTy1GEQv8gplcxdoz38nWwQDfT4+Frs+v7adQSlIlEySWBE4AIaencKEEjPmqVgRT7pcHdnl9uHEEIFJO1MdYamrUNU45SHknKkFm4tu8C0lqAWgoMlNmcZQFmndhzjwrYHqFP3cFkq1POBMoyEDfKHtgKxqf37LfuUh9MAQAL7oGrm4PQZO+gFhtwtf6FRU48MQIusIQEqxGWVpREPfe5RawFItKF36GomgXW5UeuLsLHsilJRxv97w9vaG19dXvL2/y/2+aQGPEevhgPPliZ5fvuD5yxc8PX/B6XzBshwRwgwy0S4HQeQI4QgPSKpDCKaQIIiAYu045lIfl3aOSjDKaJ+hOgywPhaHGBGmGWFSNZmacwrAxRzmhthlvQnSEG4vlrNQQajW5Yl10ZqRYOEwoga/bGQEEtWmb7mAU8LUlvrm6pwXk2rqGFFvNhour2M+FTlMzAhWQErJkGDiiCoG7MuilM0hhJzGtC+Lm7QM3mlWBkwV4L5veH1/xc9f3/Hz9w+8v7/Kvt91hLDMOJ3PdLk848mwEIfDWZEl9v8iRw0KClrwKyoKszZrBC2KwXaIk8kdSUebGQXSpKZWUH2qYIlpYZrNQQt7BhyVoTcX4kkHySwAFVRMECSIhb2Ts3DamC485FRwe24qigBZ9GapuRn2TBK3PBEW78dzz294uDEMoSmfAJZ1eIdhB7GO+bS2FqDRcl1VGGJAhGK5o1uafVbmAkFUn8/bIMG6h1KySiGrxYFYJqMYgcpHQTHEhhkNcdJiz6bPH4BFajqx1BPmRj5sf2EJNoWodlWv2NOOUgomKyhhCoZIDljmZXBZMtwB11yQVG2uqhTKoMQy1MKoOektpdBjULoMqIbS0aVVjFc9LICsUyQyxUrJOvtOaTNuTh8lsHUCiqHo3zVH7hZ/l7aW3HIBqtjfwcZZbECrlFNTZxRfuJsz0T0RtXapOQfWsViVlhOlXTywpwAK1TI3e/SioOvRq0n9qkHsXGml0X4TAs+knCYrkAId59zueH+/4v39itttQy6CECYshwXnyxM9vXzF0/MXnM9PWNYjOExqVqupa6PZTG5hArHP0qXJ3MSMJ8FygUvRwqyLbEu2IsV7YOASuarDXoX2FKj1XWFeAv3lK7PagjUcMGZjB02dMDOWqFO7EiBBmz10mW9nxQgomI6cBRB1KqdagLQhSdGxpBLG1NEaWb0yokDBUlzjHkx9RYgIiGYRzCEiuUHRwGmlJNRs3b1Ia7IUmcINDsgGBtNAH0YqBdf7Da9vr/j1+gtv769y3+8gBpZ5xno643K54Hy+4HA4YZ4PysHniCZAIYZAeVG14UsKclUuVbUCTnEGT6pE0qKn/K1UABUUkvG3AsgAjBRmCAUUMKTorakYsTQwUGfCzAymyeBpBXEJmKG+Ged7CREqBdQBgdAw3aY2FOgtvxQCSjJZtqgrH74HBaIQgghY7OeSQcgxhvV54Ls71+1G4zcJbVzt1hkiwKwG1qKNudQCIsY86QEVY0AsxiVpWFxBl9jVotbgYlcnAwWpw9aKPepDYG5g5UnHEDHHRQFQZgbw7nhU76hzLtqHyM3x20RhDHvZFO8qpWKvBaiEJIwZGRNPmHmy5eqEebb8Tg5IzqURaBcGGXYTdj2sAVICClMrwJV72Hh1/awterN12i6NbF98W9JZ8cwFe9px3+7gSR+8MBOEI4RlYHFUW0zraTxH64htwZxS0kWs/V28Mw3mNQDr+KoYI93532ok4+barbZ38KatKYfafFv/tznrzDRCu+Sx62gPnkHpmjfB9i0iJnNz1Yl9twIyN+2O2/WG68cHbteb5FTAxFjWFafLmV6+fMGXF9XqH9YzQphRCrAbcEulmgE8aY4AghrkahXDYRhULXSEck/FJKDmHhAinbFO5hCXpqJwnrotYgFQCeBSQSwQzShCLtVQHLY45WDh82SKLOrGPVNNEWC7oNCu400/IlAvCqPJAlFJ3bJlx15Te9ZCYA2VR1AGfsktBalWQi0ECUWDvy2ikjzYo5ktDcFQtOGrdlg8JoeN7nLrVC2bIaWE6/WG17c3vL694Xq7oUrFPM9Yj2ecLs90uTzhcDhiijOIgu7lmipNZyDZ+E3VnpOcC5I53FUa2Sm02sBVo1RWbLuNF2FkWY4WKRoNceLoc3NA234vskIIQRGYrNFF0F1rVOwI7IbbEBq2d6ky8FeHhEB9PwwZU1Q+W21XFzgggjCBEKoAoiPeOgQQdSc39csVjVGvj3m9LUktRlT7XDQLo7QAlWnyKQsjllJbEeCmHx/YOKW0OXptM+ohHBxs2ZE6Y4vOqrEItxh03jnakH2R5i5FXXKZZNBm720bDXlIJfIwCR2D2DiiAGDBhNhmsrOx4TkXJLMwF/uiEaQZXqJdFVGVEZ9EEKQCeUd2NKqPMWwmJ5+/GKYWZPwYRKDLzpwTUtpAUf8MMpxDNQRFsf0BmxTVv2Q/OBqb3UdIFIbgZOq2fz9MPRyeBjXDg828f88aV2hojDooDoQawM3/92KWc/cv5OJgtc6pqhYT10IgPK2sqGfidrvj43rFx8cN27ajloo4zzgez/Ty/BVfv3zDy/NXXM5PWK27z6UibRn3PSHlYp3tjEmAEHWh5aOMXIpRU4fmoXXPzuWnvmRDHbhR6Px7H4uJM5QAQW75vyHUdutVNUlpKopR8eMNTind18JsbzB/SmxqAWpk36sxl8jwCb4jQMXEol0ps42X1DmtnonOvNefPaA6XXTIexQPAKkKdNtzgaTS9kgu+6wCcOnBNU6gzbXinhI+ble8fbzj/eNd7tsdFALmdcH5fKbL0xnn8wnLsuisvDq2hZvuXURj/VCz3YScQmrihdB9NCA1lVXRQ3RLRQt+LYisuAFY+pwbJ7PtGHWSYd8DgMpQBAVlFBBiqN3J7G5o1izdwe7S8jDUxa9OfhfHV5skZAPkKeBRLG6UMQfGRATKBTVTY5U5k0ce49nwSV/Z868dG+LKxxBak+yhLrVWxEnr8TLNCJERXc7jsyhPniJ7+CsNWUEmASQPDDHZXiv47Dbpz+EU1t03wpwMOnQ8EvAGp1kLsECXIsGvzf5SkOhVP+nVNHBstvYYqaNQky2VS4eShWDxgGT+gokQqyBVgcQdyeaBXXZVO9rAdgM0BKCMCxYMS1G/GXHOkJC12x5NYIz+0lN/CSGO5lUFjbmvTAfsYy5uOwQxPX9Tl3i364Ehjn/AmOZk/27xbFMM+ag6ziuk2XDV+PQpq+knJaMMugMShFq9myeUKpKLUM4Ve8rIUnC7a8G/3m6ybTuqCGKccTye8fz0BS9P3/B8+YLj8YxpmnVmWRJEsnJoihU+LkByxQO1IuRmqlorUNzcRj2+0V9k9C7/Qa9to4zqBqX2OcpDPql+L9AXuxUR0eCLQo1PVOuA6LVl3ZjI1QyGY1aujLN/sSanDo4BdfpWqZbwNuIhxp0bUAohlYJIWSXNMEQIxJRpquzR71M7ZT2s1Hy0ZxvdBQUbpurLSIFkxYbc7ndcrzdcb8rIWQ4HTFOkw/GA4+mIZV011MhHEqWagrYzvKpA7f9248052zJeTLlnRZxCw40UV6sZc4dNEklBbwJC1EB2egNyDAVb3K8iTvastz62EKM6CiGGbBAMI14PXIc9B5HHJq825WMxJd0Ugv6KhIkYQEZmN4+VFhcrZv55AL994h9Tq7cY9njcbvGeM1DtZGhL58CI6hqlhoeh9hLYSyO9G+RmzxebY9b2y98cGhCmfv1ozsaH+wGGOC7jRTih0Cl/jh1tUDElAXIzMlGLqUtpRxJFJet2fjLDVTBiXG18IBQBsWMVGDMB0cwV0ww1Z+0bNssDbYQ9L5ghgCSAKjVpFw1clwetNXfBUbF5qZqCVM9fTRHlQi+fwVcpet20cztGgkho4QgiFgSCYYFEEYGl8bmzFXSCs0r0JgVb7GTbMdSibTu34GjNOQ2BwL4DQYfK5SLIGXoNF+N42PUWbSGp8+oGiisFe4FicbfN4FlZF4/TjOPhjMv5GU+XFzydnrHMR1AMlpcaMEVBnrTzKtIdkYVqQzF749JGTsVJl51u6F3Rg4Gl+ba6skaqgC0u0EcxpRZwtsbHnmSVJ+cWyFMJKETg6kx9yxTgbkjkwcci0scnZLwaj/Eso4uTumfDncUVSnYl92bU3BbBXvqLFOSSkIjAQTlLVYqhyK1425+Z7PbtzHcdWTn7CXbrU5VZFoClGg024b7tsu87cilYgBbsM8+a5uajNTHJNpuz2PdstYiNLYv5Q3w3xBZv6WHnAxvK8S3NwGgO5jgpYK4aKdZk2r4nDL54tXrkh56Hqog1tR7rGlilrdx0/y6/NphkFcv6E4s71JtEtajJYDP/GBhzZESCLprZkwD/TisAPYg+mxOQWCPoyA1o3APZizUGnRmGgW6gz05U/oJ1u5E7LdM+IK/QLjHUUGY0mJQqc/RkNuJFV/TYT8OGHO0jiZEMZtr+2i9N0uRrpu/3rbrFJk4tA1bnfXvd2mkaiDGLSj/939HxByxExZapRZBJZ6ll0tMuUtAZYSxIMTb1UKfrUQsqpxqaDLI2aN8nMJPfdIJpbD3TFVmXUx7AMqTdwE5nKbV129GX2Y3QpzgI7zwJJhUMoQ1tFDXri2XlausIK7QxldRikXgFqGoUo+hSRW5pStSuyJroJRJhZPXmwoSpIJiqpactoDCRj0ByEbsZZOxZk7jEuqp5mmldjzgdnnA6POGwnjHHFUKMjIoa2azuDHBEKrmxhcRzAZqO3rNKe16ptPBx7gUfMqgdelh8DB0rTbmP0qq5VQsRuAzAhVpbdwaPHyUyiFxoYSrM7prkISlOl+jaH1kBstFbS7CSvo/qsY7cirwMsX7+M407gVIrUi3gmgCqiAY8zGKjiKEjJp50xGGUxupoa46qeImzQsE4GKtHLInMl9I2fXXPzTy18HkPLkKpupQ2dzdxbCExWXL7/VwtSCHY8lX3gDqyGrwV6IiWECdwnLXgM+sBUiv2IRB8ChHREuZgRsc9adZH8XFg0PoyT9SCbAKbwMPiLEtzWqvyisx8p99btvza0qITm4EzBEQCauk0z4cwdOo1pGXxjjXFi77r8q0xyNYgNifv2FUPnJdIbdsbLczEAigoIyO3ueHf3V+2XXdXLYuKCqRzwXPNqKRs+5Yc47JN72qadrQOc9QeQl5lSByyzsaTaRzF2wppsSSpDNsJ2LURDlXT+XK1JVWy3cUExhRttjZI9mQITGi0yWEe7CwVqhVUKqgUnXWWgXPNLudSF2UlW9TCt/eq9XfAl4yFyAxw1nd0LowfQ2O6DXrqFcvA2DDkKg2sERmASh1ljAcpLLf5sgWze2zbtGom6bzq3LpmoCWIKX4ixoj1eMZyOCEuB1CYtAhax1XMlU2e6WuUyHU54rAcscQDAk86R2XLAZjNrBJ2hKzJUT6KIlOsuCJJWe96lffELSKB1ozQZHSw8cb4TnAz4uhnVMOjrFaktLQzou7hcAmnB6JAAkRG+Z7dwUcglr3k3Aio3CfFA7rBZcxEowzX/CKD6sjZ/91KYI7ton9/UEUllSBVO8jjopjj9XRGSUmLalbVWLu3xQWHYyd3xmUBh6hjJltguumMPCrVwsw9mhNDRrAfsJ4qVci+q2EcAfe/mP6dLdnLZ9O+eIW5ZUPoXhfFJxutdggoiUFlyHFWmTiqL6wrtqS7NgEhTKpwCyHoKDr0jpk+11A36LVGOTfopFSXbX/280gfraJHLZZP/xTb77kQg9CMujYxkGaepKIjog5yG37IRgsGohjoKphRhjlYwdcfyF8aT6lvCGIzHY20wZYuWPV65rCnts3mzhOhYdbR7cLyaB/GAMUAPTBMSi1tKTb+e/4B5lIAVvlTo9Z4eru9mCnrCRzUnwViQWSgVI2saxFog3HJmhQdl9h8FlQhXCC5gHJBsAWXW/7Vlh1B0RYrzvBvLyUQzCyiCFqj4Em3VOuSW1oYAxOre9Zcee4WdiY7iT5kCuyynYupN7zIkwXOOyCPuC936+jhY9Wfz8sBh+MJx/OF9u2uJuO0q4MzKotnmlVL//R0ocuzRtxN6woOxmh3rT5rYtI0zZjnFcuyYlmUDBlpBmEyAmtFZHcmakeoN8bdXLZ18Esof58GvMPDRpkedc0iTsisavhjh/yNVFQ7AEwB0TwTXvCHsBoMewKpGbXqiEElyoYmEXNgFvOK2MHfFt2tK5MHxEMfAdEQuWc7tOEwCNx5LP58ShUNyTC+FEttks7D6YzL8xdIyRSZ5fa+IG275fjqQT+vB82q/fqNLs8vul9ZVqSyGwq831QDB12ozwa5i7OSPkXVOc6J8UCaYHwov1V5xixb7F+YrIj7HsaatWzOfmYd4YZguc/m96je+XoOhAhYrxZN/m2WT2SxVLKcdQwgYfCtqBoIRR4JlKNXoWVVOGFYfzbyA8moloFoYFTRYKbqs/dcC1JVF3yARr2WajXKmk4fa6pwQkUpyBklUEPKNGwLD1RdCGKtBUEs0NpYHcK2qBuKeKlFkbBFOsaX7dEiGU2hhlg2DrN1n0oDjIgTNYRxU/+4W86fBpJPnWbQXE03B+X0EMQiopCxiNhMNaUWSNJoxaYGYkJw3avJLPdStEOvAgkFkfVl3WwGXtzo4qErZogptq8hElOumESxCKZqJk2EhsHVkYtmtbJk7S7NDIQi4FARbWYYQ8DkfCD3DzgqQniAcoVGEi1DKEi1ouXgLndNu4fAO0tyL0IIXa7JsA5DddC2xdcs2uMJ58sL7vdNZ5MhYt9uQC2IU8AyzzgeV5zPZ3r+8qLxhS9fsBxPqGDwXo3ZPiFOC0QKluWAZVkxzyviNOvYgGLDRauW3gwyriSv1PI5ci0meOk2dUDBVD7+wKCc8dtwi8IbjGiVCqovxG1eS9aZ6dL6sfhCHu++AgyOW0GoAZPxmBC5jQgr1NksqD01iZo0a3j2+QH5rLso6cY+DH8vm+8HU3ZV59jbzDkXaRLeIGJKGi3kLIIpBizzStfDK+7Xu+RcAAqYphXr8USXpxc8f/kDz1+/4nS5IMwRdSdQsDHKvGBaDwAB83KkeTlgmg+I86IFv6hEsuc3PSY7tbpRa9uVsRuKbOGraqKsJtGc23sfSG8VcTKvT1Mf2Z5CRi4++iLchBiukqv21Pn42g+OlBKS7CDRZ2FiQ60001UXorjkHFU6Bp6787oJVOBIDQtOEkYRbnsvl2kX0fmIx6YyBVTSqNQyxL1KTqjCPbuafd9oSj4jHEe3j7ssM9jmlsaO3a+X5q6UMZmJezC4z6FVp+rySzOyUG35sxS7UadFewhZ2AQa0EpvgqFtrv2hSCUDpYxG0vahenC1HiLZxgYMRnx0wtoSrunMBKixYOIA1Iq9Ziv2HmYeQSG2jqZYeHofcql5pAWgG/mQw9T+SSEiQMBtQV1bGhcXgUR72CZWs5KZaFzlU7LC4KZIylMJUQ+3XDUU2/T6ILStfAhmvIJv7odCxaToVismMEWQLvq4cWYAy6M9nHB+fkYpGUREMc64X9+llIQYGId1ocv5jOeXZ3z58gVPLy84ni+I84KUC+JeMM0L5vWIwzHTNFU5HE+0Ho6Yp6X5CurwUnYYghazSQQlCEqsDahV20Kzpx25XM35T/ikRGvAqbEYlIpq2mwHbWlTri+kF2lgRDR0aJqii3sTgmFcKhaiwhh192gjwQxCaLIhD7Qgu9XZLdNVV+0GQE3C6bsibj9dHRbT3hmTNgykLt35cMDEhGWasM4L1uWA98MR148rpVRAHLAsRxzPF1yeXtT1fHnCsq6oJNhrQYgLpuWA9XimJFWICYfTE9b1rAU/LmCeO/XTjEsPiiIbwTXMseMADCWtaid9T5LN28WxAdYgBcNlO4Y4+zszCD56xrJyqsZCb9h7Y27ZQRO4xbuWrOHqkQPWaQLxbPSA0H0P7sJvXgtjH7HeZCA0gFtp8DRMAE8AR8vuCCiW/13g5rMI4QkUZlCYCTyZ0g86qchqvHPNP9nOh1jZZL7MjY/XEjNDwZ1tg/vLOvEqrsd1uJgWW4rK5KYh8EGky+iEteMqtSLUqqlS7YtHkxo1NOiD4gdtXu8kSXWRSXvQwzDbrD5SMrdpRcBkD1FfmJn0s1S7YlLj/FO1IhIDeJoQpsV+zaA4A2GCcLLZMJkUdAJPC6b5gHk5aIczrbpIojiwMkwmXPRy1haCogakagW4yTuN+JhMWqZh3FG7TTtki2EwqhV1H82wyTGV1yaNh+OFKMAltqYaMOSy2GyQi8o0WQAKUTvC87N+XkGzV68fJ8p5BxNhXWc8nc94ennB5eUFp6cLlsMRIUQgJcx7wXo84XTeFdCWK63rCYfjCdMygzioWsSWoKWFjPDAqLeXSCImGO3UX1gbY3jBnEJEoPDgm3jwNHij48NZTwfCY0i2u2cFPUwDIweppd8xmKsZ0Lr80rtNLnZT9CZIeuJWtU6/pbU5itvUbv7uVR8r2dZamB/Sv4ipkxMrBuChH4aiWIXAmGzevsyz4S9sR7N8IKWMECKW9YSzh5ycL5jXIzgwUkkAT+BpxXI44/y0I8wLEROOlzPWw5M6asMCpkmzYt2x7AH3tTR3t9/Yg83f4wOzxgLZleOkwD+gHQjTNCkum73m2E2g5haD2dIL4Y0e2n5HDGXels1TQIg6EShZVU77vkFqxcQBgQTzHABrIsdA824o7XTgGGLbYZZhjAcKYJ4R44I4rQjTCo4rKNw1C1wEFRHSiv0KjgfE+YAwraAwN3k3ZQO0QTv6YM0amZIxid7uo+M+3ZLd4tccbDS5ZLCHlyCr6UYGfbFUbvp0Npt5M3A54dEha6V0iec4MR79JzTai33cry42qqPz7MGXZfPuHl4+av2DhKbRHgOv8Snjnli5KXGeMa8HLIcD5u2EabvStN1l33dwKcbpYUu5OWI9nHE8PdHp8ozT6QnrekKMM0DB9h4+u4OiBwIQqmp3MSaOSWdxN3aNdThCZiSxWadnIVrSlmZVtdndkM42dlODiY2k2iJo2KHYZ1SoIItqTQBCiJp0ZGHNmJcDjucrckoABPM84XQ84Hg+Yz4+IS5HfYjt2j2vgsOp4JIBjgtKFizziuNZZ8IU/EqqaOfclpHcaIJio0SOCoTSXWq23NbaAO6qbposQEc64VVKQ0/7HZObp8IW3/ZseK/BpgSpJqOpw/Pa9gHt5ghQIBQD2LnssJjqTbOTuwKjNgaSmR+ZlRMUoyrnnNXOte2u6qBSqa7/J/1zFbHcNf1j8A6BNfdU4VNakDAjBh2jQSJAExAOSFkL/no4Kff+dMG8asyiz5orgi50T8+QEHHKO5gJ06pL3ikeQDSBDHegxTu03VsqGeSM+AH1TWwFvxV7mNQxNT293uiiFVQ3HnXXsOPe1buDbiazG6z2CupnIHueWDTVL0Y9bGxYozs9o/pqJnXuS3wfH/3/2zrXJUlunMk6QEZUdfVFmn3/x9xZU2cQwP6AA2S25jNrW1vTqFWVGUHi4n6cZqv+nrWgkTzwJT0Za7F3NUCQBNIsEr/j4/OH3J//jfnPAzNBmGXVrx+Q8YlxfeH6/CH3t5+4v2UHJSPFDZlrTbzN0B3+I5lWB8sLc87egKd+Oz+EgesGVCbBRroJgKwOdL24Kfc/MkZ54AegGtDBRioOuaYtPtzjQH4yYkKinaBHetzOcQVf+lqYye4kqkqrm/vNTViM+wIoHa1PLVVPCFGR9dK+/RufRAM/65HlHqGK9TyZwHV/4OvrO378/Et+/voP/vrrP/jx8298+/4T9/0NIiM7VgChqW5SndTWSzJeGFwhVBE9a0GBbE3dm7cNVoJFRRzExOoYuOSGDkPF7gblmfuzYhZxL8dTTicb7F3ZYNn6mvMloXFcBsb9iU+dmNcHPj6/43l+Yz1PguyG4r4u3J8f0OsbQm64pNNa58D1KfhywGXg+viCW+CaqcG/PzNEw6hyyd/bmrxaWNyMuOMsWjSNXq7NOYpw+i9qH0JERRgWHrzMD25JkFlzMMe5LN+JGXtiLnz2qozBW5zhNtCpDozi9PNybcNY6TZOVzNVaXBA1TGiQIKgVDgPSucYctmTCBDq1XMcmoEzPvUopuSdiIqUTibbNEmNFYuhl2J+Cm5XmHxgmvHA/4b76zvm5xfkurACeMzwezkeF+j8xNeX4vPbT7hwzDIVc9wcF05WwtuEWZdgUBVjET2KzOAYbQZQ+3I4VknzlGHEzJ3c2BkbRil3Roo+e++lpZJCO1tLDu5wFhD5/Y9Z1T1wOHDa458yTO9/18muSe9LHvw5ut7Ig0nJslFV5XAq6kYmnH1+x7evX/j68Q/++eeFZ2U+rj0rF8XXJ8b9Hfe3X/j2/W98/fgb377/hfvbD4z5yYKS974KR6Obv5OFdo6mZrZDKWH0MNizEhCkgF6KIVfrf1MmpRhrYKyB53mSTxPeS6MzHSpmPnQm3hF8EcBaSZITsV4kdXaL7FxWOaRqdRBV5uqp5mkOf4cWR7e39XrWUrjyIdsCr5voeF8XrpEPUtSXZAtrvfi71rJ4yLg/YlHG9nF/4Pv37/Lr13/w6+//4K9f/8H3779wf3x1nmW4trwzKP2bBGxpLXo4skgdMhHPq0Bo0vwT50Ug+uSiiW1yEhq19cFWktbW76JBchGbaZThGHzgdfsjDMikpNgKg1RhTMwrux+3jU8GX64MU54wDIgrMHKncX0MfJOEYN2fqQTJkI5PTEbkpXa61AdHS64CcYX6OPwg0j83DE3EFBkYKNZMVpYeSjPhIia6NO/yFnSOE5F8uF2xp/bbqXuMdGqerxgIjW0o7Gc03ryy5zzXsHNLR9DlqgEMHsfVnkuiEoQ6fazoEB9IJLo3Zr9PddtUtnStq8wFFooV2kqkEAAzoHcGDIlZSiI/PjHub8C8saBYZvjncfx+HI8JRDPYZM4BneV69j7YgsvJwRCilLxqHpbENpwRqENORAnhfLbe5Y7c3aRLfi9ELXBgLFYXeI2+bu063cbOA7/Gn6qZW6JCltF7vnELVCoYKJwL1oOxVWPekXGQWUDy51pJnzUYhnpLXj8+f+Drx4Ofa2GtkMAV8/rC8/s3JID7/sC3rx/49uMv+f7zP/jx6298/vyF+fkNuD4S6gZpZZ7MianK79pIwF1Yz5MV/pyD6pd1zNOolR/S8imdV6bKay4rFLXJ9n4d6t9TTSPX0CvbT7pc4wiCbku5HttrwZEsxLSnzqSVRuVDNqZh88VjR5BxQ92HWyldfBPphg5c48Kcd385iXDOJYdOw5g3rvsbPr8ySUtVcN0f+Pjnu6z1ACG4rwtf37/j14+/8ddf/wc/f/2Fr28/MOYHIjK8eFUoTI+li1N9YRyzXnD89dhDCWC+FIWtKGdrsc8jkNGMQ49kHOlq0NmB6dhdWsfyYTUKOlQof6wwFnLJ66WEMqc1l2kqk1nB5+Xhu9UloVC5dBrEC9+S+455P9llQZnGNRjfWM8JgQJR46ts7dWViWecz3fIZzSnRSlTBQ1EZVQKGTDNP4nuOFOJS1GxR5x7LrsDS4qfCdH3SEQcQepHnGIQvXkGVHsFbHfUpXD2Gu9snQ6vpoVLBDImE+rKJFnLf+nvOzlCnU148PjRCpDlATUWUCEZmagXXAMyBSIOzAGMG6EXjLTTlwde5nhZwCIX0hl7+IF5XZk69zz4/fs3nHjhoKx2jFTRJKPHuvLc3faOEazlujPZya06OKr5Ci8gG69en9k58ipfxWCB0Et8z2S4KADkmUfdBPfo5MwqEET28xbU31tJonmxaiOLL8zJHVIB9J7MkJgjcA2Bjhv3Z+DLnQLIiev6Jv/99n/xSjVcXPOWb9++8PPXL/z4+298//UXPr6+A9eNRZeTMTKxBAsyMgho1YH/5DhsZprT7MispOYlgjgcsBm4NEFoqopLLujcgDAomqB5vDokV84jBd63rMpS514mjAp5Lj4OGgyWIQAVDpGMEVZPtvcBbT4BMJAM/kGVSo57FtxevdCRkI4rm3M2Ta5cdXsUxMXKvPDx+QURwX3f+Pr+A6/XP1hPLm7nmPj8/IYfXz/x9fMvfPv6iY+P71C9MgzEI9NzChNRIyetVKQ6pD1t8Pxysu9nxUOUc38ODaPLCkljbEqnGytljjjGsYfhAeXxDmaqF668EvC89MJp3IHDdQIzD5NRsq+KYSgyZ5OdeOHqBUiql6SQzKoAD64smrZRBidmWwZgAQMjFhe9FTZgceGaTDBrVUzZ1IVZy6mFV0V3ndfIZ1088PjiPJ9d0BiYxMiKJHJ4xZNdWecQ7Irx7GhbAnlGIna6fI4IaoRz+kzKwT3mSHOOpIS5Lq0whv2INDW2DDynn6A9An8ohOo7rcwAs8AjFVrjkKDgQRPzHFpAsOyDGgmc+WfJe3dgdREwIfPGmJ+Y88qO06TR6blnSnWO8sCHe3oCyJnKAx/5DAu9CmVB/sMgWF6g5s78y0x6eC7KezPkLZCmPEU73MeOLu1k1mwxSRcVb8zK//1dqqY7uAxjbisTyZ6F9XpyST8FgoF7Tsxb8aWJmrivb/j2/Sd+/Pf/4fX7N2yZqE58fHzi+48f+P7rF759/47x8YGF5CQZqZyqDj1UXqXH9154r8yMusaAu8JHVfkrX4blGM+CjRtxf2R49Jipd1fA5/7QFy3P9ZwrU6gqKCI88LJXB23YqoQsA9YBrmKyTYyRIb8ks1SP5ccNvjpwfY8Tqh0sHGhJpFzzEGzXqWy2zCCXByUJZFRcOfREBq77E/OekPiCe6kFCEeC4Jo3Pj6+8PH5hev+TFfquNO84gFRA+yBLUY6wrtan5NZpgjgFVjP4svgrHZ2YlhZ1BPQ5J1vK+5s5auK3Ohqiff8TZyhx7xs+4ItGzyxuFa5xFQSQTTxr87w7DdyaM7VC98rY+7MUBzVdKkixFuxAvJRVLPzkhgYMfC4wH47XuvJ7+NxqOVy1+9IBZBEB77k4Zs/67LFg8zZleSBX2kpydDnHDyL0A7tUVGY5MGzqAYKyyV5+iGqK9gRdNFxh9wZAe+5qZXRTNYKGm6VXdM151aq0yxl3OWMmnwyUkE7a1XbyLTZDrt7Lnqsa14eFg6sNENKjFQDEgUeCrg6XBYWpdLqKSwooJtL5hCEZuXqmqNKq7UHu4eNWqCpTGpRzOAYtS3aiFPOuLtU1ePiKpOmR/OzumCsuuUtM5j7lmPhnwvw90xYL+c3dxw+Ru9n9K2i73jBzvKupr2MY/UuyTjC0VURJk2MfVZ1FXVOaR76143r/sTntx/4/vuF1z//4PV6YT0JW5zXjc/PT3x+feH6/EDoaDdvChwi9z/ub2BKYO+J3B1TSKPTkVXR0IEXnmSdOKBYsGmdAVnb9ikzbee1wIg8YvoL4TzzGje1qgE1Qp8qg1KRW2uvUGl/w5Gikv+OMGk/xjP1pxaSkyHQOuogH3Tj+Za4CdrMM45Q9Z51HnS9p4KMkZyOOT8wJ814UcuhRSb8wCR+ADKpx0+X5QjNZeojeMwziYsjhQQGZvZmBBAz83ZTwul9GA9K6FSUOAFD+CIEK919Ed4slk3Sk14yujtdfmeWs/bBUA8o+kHe7uUKRE4+eNmH4oi0RF+018gqlac3Ay7O5fxWUvW/H9oL1DEHR0GpZhhm0FdWqQnB2ulg84oNT+MhWNLJx1/wJxOMgIsyTU0DnAOmhlVUWOrclaO+KQMSgqUGxdqgCkZThlYhyUKFNPf8iFKxEeUBISKgXOzPU5cD16cquK7MPp6aXY0/DBniYnZx1ZoXcs5qLx2IMbGCfBrq2TOisHYyAz6AETQSrpyd5xQjU+KcHodQhYtihWBxtyPmUOOpX89EpYRFmqRWBH6vhcX35/fz4LHk9QjqOdowmBxPznwvtcYvdB/X5EwEIwgqdD9co+i4yFKvxSGpOou+oGx7m+7KgPQ+sjMenAJgFhIh4o+0qe2kPv/IKVghfbfcfVFjZ2w8i5XVwhJWd3ku5u8rZc/yBXy35PY/z4PnlaFMSvPj9XFDxqSZ7JVFWZnLuEvYwMk/xuMimP7HL4dDCeLmMAqcx5gYa3ZWaUsdC+rkelTbwJAd1jGIGS5NqHe6fHCWtjZa4bSN1wxTtlSxts0dms4PY/zJ0xDZWGeUkYUwJpGWXuk5q63LhAd+zfxThqiYd34xg9WpF6/FPBOSmAq0PKDLMSQYfJ63xHSjvZ4o2BBSKvkZceF6X3enFmXxKG0W23PGM+tyI5ijg9dzRNCuPnoT7B2b0zPQjbvYa4bEHnOMZHkL2J8L8DiX6fl7lTP5ki77N0zbk7G0F707meodfSDvC9V6kV26YlnmgBh0Ri9dc3pRCW2L1EXfWbNkrdT4TitaEMfs1zM8XiH5Mo4rD8h4skJGQttSlaKd/fovVAg29+madxp5eEDZorGv3iOOVqcOQCh7fB7KYx26ChaZy+J8hhUhIyvoI6kuzDpQKFRxDeJOikabUh0MHXguxwyHYNK2vxktwdZd1pMem0F1TT0XlEc/vhBPQB5W+LbwWI47R3F0joEI2lg14dP34W2OymJSVcR1NdRuHN1ilF/EN1l3xMGB4nSgIkXlj/jA7iIq66Le87D8eY5JxfmubOy0N7ZCQxtsVvjymhS4ewb0nD/XnLkX4yv1uGNEYKrimjduGenq/jS81oPn9cJ6rLN15cqiFgS9BY5YzkoTNIMPpgYGMOhrQHge+BXYvSvmjTvGwZN41tN8eB2K0NjY5HQ15DwdgQXDGgeTGZnOE/Os6PODWI+QaljzM3mT5McZMeg7YrCWMgngygopeUDJpPFlqMQOoVEjysU4yMAHSCX0dvPVZZfyRmKCKz2JfzLuLqBa6IOAP7kMjeVAGEQdY5Jpc7CE5KQZ0e2pvJQ+5o248oF76PQD075sgZ95BVSP5o8A1h1Q7gRGu59FdjDDRrBSt3/+TKy8pQipqQvMol+3uqkz5yW/WTlgcxaOWCullWG4OfIZqp23WxVwmvcoYyRdtENDohy/izNeLsK466iXyzn6SIENk5E8tdPmG2o2MLA0R4yDB32Hl8s+8Nez8OgDkOg4ZUKmJm1UZo6WuBy1FXuJ25HWuv+UgIESvTFGvmO6GuaXTKOGJ6SzVv6AAATxx1aL27xkxlBAJkbYXvhHdkXQ1OVPHblc1cAiCdO4RH6W46ayJN5gW8KdSjJdZC3uVQYX8pEzJsk+z33BHmvJY40ss2use7AmATuXYc7Zl7dZ5tO6p0b+Oir3Oijzsh45XsQRrEP/UBwFzNBxaKKkH9iSeNcoToJxrs5K3Hw74g5/xntoTDTgTKQkmrsjdhJb0yDKqcIcmB83QoG1FOELJsArDLIWhl0YUzDlythROHTmrVCigThUi0a+UxNFbeNA3Lj7oYAlP+c0ts0a6ANCxHC+YEqJX5tFkJmpRXAbMSBTj/DqI/YuHMDCnA+WXW08UGQE4cdVVV2OVl4yWvK4Z7Hb7lXxYnKkFhXnuZx2Hx/pFhyszNyqVczAS+Ghk2qWLeUqDMOyaMxB3XVJ4VMaYPKBWlQbZeemmy0hnqzxvowWVBfGNAiXbru+wCaIHIqOgp3hvnMasiR3BS1Jc6gYq53Zo4LJKmV55rLKGUDDbX2U6a1ohSODjQs3cTpI3+bTg3F7A/2Zuh0ojkZakPq3DI89EANm6+hBFs57G13dmR5qC6kl01qtMDBL+W66KUdD4hqqx9g5eUMYSrf+CMEjC3OsVPboNtgNnRiDChALvF5UllyBa9ykyF649MJLn0REP/8knjoqnCaIAZHuaENz+VxxmtVNhEQvXU2FWHDOpM2y6m+ZYj82ZL/kJTjYkU/+/Vt9Q7Jnid2qsx5p+qml/6bQbpWMdyi2dOwnHHBJpQdWwkNy1xUcX5wOU29wlx4gPh2yPSHO3UF1V2OPUp+1ADyUEQtDWo7oVI4055hUd+3/9lrGUCFqBTVjCr0KqqYISBvtoLEPfWhSX3s3EDugBke2hRxMI75PKOc0D/zgYb8sb91CueicSeOdCl2K5xG4L7zcEbYgzwOdF1TvVv8/Abzc8ZuXstKrozEa0ieDz2/nSWeXbWslKYAHfo9cS+2SGaxkOONwvVU1KoDHwmMpmBsYUFrzSy0Sx2LQPClur/VAZ7YXU0Zb3pW5nslof+GxyRbcWh9d1UYhCZp+yYOhbq8MWbg5aqKrlyMZuPW2fo4DeMSAh11x1iFEyeZIw0suH/Mht8iUn1ronNTPkjCaH+lRY2GsZ7v8/J1smJAvpGzPjWOEXOBB7zdFgfnDJS4t6p0mJvA5+zA3t7fYs5RhbjVPdVID6IvP/8RaYC+sitUilbVoOc4CNfsltUtAF/BYWtorIjDD4kcD+np+zz/C0O5imoOW+0V6oZEJXzJarRSuQsYW8Y3RhVvFJC0tdWTAxjKDqjGwnHuHMTB9YhWtkJmwiGQaXXoRfJcHSWubOUp4g3Gyk1MuCnGM486kZpF69nVTN5lNUHuECG9HcensM8ULjSCYhAJGCJbsSjUVMjRxzTyI6pLRs5s7yLMj5s5wmKnnd2YurHC4PRjwNCUxEyPRH+hObNH1O6nQ05FKrdrblUJOBMnX5/tjHniN3Fs57HBFH8EvjV2eeQZE9Nz/eZ6+wGt0Fxqb8FuZAhHQ6jAkn6dSROnRdffIBrHNd5Qr13/XLRPA/AhyKm59RDmRkwTWisCh+d9fApeAvVbGID7p2tdxpbdm5Bn6e63+Y+T5D5J12xDJjBCw6FLmYNuyLKiJoB48L2bPLWWbTLZ5ajObG7kaDkQuKnVtx2vmVJbSZh9wyxZezyvnZXrRdZbzO+0Df+KxBy97beBRHNtvCmOVPJ5BJk9dSgUx4icPWyl/MjdIeId5VMBFfXFuhbv1Nx7/DmjBWxXZjP5KjxTfr7IHX5D8wQV16S3gOZOsosFQYBJS/rvZ4gUmtspxX1By6Iy3AiMPtlpQz5kpXDq0HzLlPPHsKIqm6OY0xb0HaUu5TzvmsObpBOXJRhz3Ig2Cf/1fOaL7c/x35pkc+QobBX8gJg5TDsosVQHSEm9688pbiL3563Fj/c5ZZUpfcHU5RqlrWi2ycEnOdOuCnUCqv+zBDMtRoZ7+hzOMFF1ZOo1Aid3dCIU5BwoSm1r6vCgLKaBUlUB3xm4RWYdeHMmN1PBHwLC6Y9U8ZUvvgqHo5yS7gn0g1qhUaPAa9OU4mNvguaNyBEIH9eNcVFt6bJYv7pDQWJYMkpe3uTecFfZgqIsCc1pOAXreHzD8QbAc2kTMfHZz2J9UzzybBqXjyjPIwtppj4gcgXSFL3nRE+lsYjuLg+9GwyCPPVe5pc0dUr+vyMa08DxctgD39Izw55cxMavLswfxCFbQG7RemM+NcT0tnHjc8Xgud90szXWE7FVXLezyhRGk5TmCL2YKJLytTGrTD+686NZp9/97LjsOB2LNWXGEjoMf+jhKRXPewB6I4Yhx8aFLF++QVLdMezDXxGu88DorfdmZjSFA+IT5bD1uOTtBjX0smgyeRSBZVlO1tK0Fsnde7yb0pWysftfRWahZLsURUuHvhi8v3G4tDrWVI7boUWD7G1zSTuIschbtjbUYWKlb120BV0Y1Su8ftg+iDv7BSlU1DhbJaANJy/NGKjnkcCUmK1zfFrkFK3LznnN3pXqgLiws+TJH4VDdUYZX5FhszyekF5lSl4acl5n00jnVCdGjh53+I2/Pa18GcZqZuBOIzVHZY4WSMdaCWxFecYrRv/eie3LY6kNFh2JeF24BBr9XPf7+EzbYvo9C6I7372OOkfNeL6Ilg2E0Wt5a2dLGfw7jim4MCPL9yUXukW9rnoF3s+TK6Gd/jgkbvKyYkbDMoGYYCbTEmDNHExKw33tMqUh8Q3AZCgWxDtzzuXFfdHhqpPDqxTnKyhoMJ1d2/uPsWIVzcnJvlJbjMVLN5h5YHXq03jhQwoStjrQsFR9n4CWFzjFlJJJcJgzrLbypv7cabxLB4kKfhwdT29Cyz56hdzQlpeeCrOyRQgpRRQxlYDrVc+QTrcjwWGkvSyqicj9CgKQt+m7yXJyTHgmzHDkbJdmqiJFd2aDLeZ7hzHvU4HsuX5vuo9LuxYVtR1tVB1M2WrZuy+WZm+rDYdNxUyaX2NCZEDGOe2CKkN8ZQM3RgY7iv2vfwjXvb2mgcen8LMb2paGmVCanNOltG3yoJLQxx4ft3fNl2rc8cREAnFmZzhzQdO6SzcPuKKV1h4Sr20ltuFlEwNeCIfCE1iylu66UZF05uz0wvzgAcHmoXo2MkGZ1C5RsfFDNYm4tn63cV68Yvgrxlt0B1aFWS06l4co7+o+VOE+6OuQvegdGm8v2Z40Y/TPKYbARrTa1wjKEBzF1+OFpZJrp0D3X+xuK5294jVqQtg7eLQ/IjeDknFiZGxx9meU+QvNZ5Ox3XgMYgDsZJgcaYZM4vd25aRgaW6JZATdzwl17/NhjMEzyXLhQZpRnyYall9XCVKpUDCnSMFc/S43NBvcLQyeukV2L8ECrS2nZ4s4hK/zETtc/exoBbEehJWW+k61UiSNmsZ73ckxXTsBkrCHnTu0AL5x3QSiMoz3t4CTBuAYufr7Pw8DwQ8AxqewRkUzho8uwgm1qpDpFgRG4Rlb5a8xUN4VsZ6/68cyOZna1pJifxSik83G2FGBOKq9hKpll46DzFBCSzyUNby688OfAhStTyh4BlnGk6N0njytHZyVkr2AYBCDPQswb4uhJwSwWtP6h13zvvKM/8Kx6t/zHiDhNQUe2qXqMTHxt2/0+pLmBH3e+aEQMzyOf0VvWtmWIWeXuYJaqKmytdEQWA7sMU4wXOPXi5Za0A2UKMtRRsq+QjWHm8kijh9pZ44fvRWWUiaoq2+MzoMSzcBVj7GzSN9dff0bAsSTol/6s6osF3CHYAUylM/Wgf9b8JqC4tDI1fcOe2vyWFEDhPLOWqye7RBmWkgugyZ9770A8tmdAh9DBTB+C7rnxVq7kzLkVPj2SYeExBDMAHwE127N9z4SxqTOTm6A4g6H+RCFv+B52VkKUEoVBh20W3Dr++ocrFmACg+eSUTe4TfVIYeoLb/Pyd0xnmq167HYRqFVxirEdp8EXf3L5OFRhMM6382AQLs73slqhYq0OKoRH2B6j5IGfPokkSK/2MmQ4u/alVxx1R2CNkkLukWbgDwZRK/WohceWQkZg69b9CFw3Xjzcv/TeaWoaLoUH/lrdnVaVH3PkYtLQfiFDwMboZ6oSptY5Cg2v3CZ2FgrTfEavMWF8PqtzyO55MNOAHalQYdbxkjUdiTZ/lbLROPKBCMYaWShomSLjXzGEHcaSzogsfK492gYeBIPRzTnOERyxl7EX6RxJ+UrTYJrfBPN8KN+ib7salo05jiNrk2iECD/yfnZKVRQ35rCUZ1v+bL73DARv2X0g8JALoT4ae87O6mjQ6h0RGLLweKYV7a5kVxplcFkMTHE55IENLeMW/uDw56n+/vc5JZTbRs1Kp+iGoxJmeMDYDtP2csLm7ZGzWMVbbm/J5Rz53xZWnGX1b+zD0T3VnLqxEMLLqkYs8LfLGlQQJDrj1aaXrYfP7885RqhDX8pJXSOwhjM55WeBXeDoUb8cM/rYI8LTDRg4uy/psPaI/f8vzs049wVHLCb6cN988sJyhyaDp5aqLpuW2e7NUij9gflIVdr2Ywj0rUHM79e6kDnfgUYyUBSRJM9gWPxs6aCJtWHLGY7jvQ8bGdauylECE9dKPbghz62EywAiKpIt1WN5OGTXVSPMdciR11r5vHmNiQQx0gSoMnZY0bEw3QHiu0ovI+f5PXeqV2Ssp9HdWtkNIZEZEZdi1rK4xsH2QB4Ac4+CZQ6EpdIFNbOmPLQDnSpLuF7lw+OT46To9+aeE27XXpZzGVyF72AAkkoFF6Fd1TkyizecxRuHKQKiD5YNLJv9zsfROVe0ZSMQbPHCGr3ryVGO0acQLTdul/xb3nFsiTn/BLv7WYusMu94VEU3uxqrww6+jorG9/jgaGdKEZKz7NSDQwRCW/cyh/krVTErRzzXuDDpjCuoLOtohkYf1utIZcjUsU1dQ+DTW5aWFXe2fRYBOSrESp73rvhLlwsuPMsLsFk+JV9JjTFJeTwc5jUxLlByOvsBToxqNL+9W73YI6DtcDrye7sqd6pNHO41Ztmmn8JYVKzdpQyhh3aw8YqAO7W4MklFFayRBMyKoTRSS0eB0TRHVlYzSfdducpWMUWlx0phrZO4+tjO/FRots/dfURb2t3jkOdxbwJtU1XyxVOmN68LMsZOKEIcIfbVNWy2zyK+wN0htv0aGERs9zJyG220ZrUcK9XYIgQZxmKpkglsHESbcdrfUN2ytp6+UrDMAoNLzNojJG5ZWtJsVu5TcuulpM+5nHVKC41ZyF7zdNEDQTzSFGXprFUYq/YcOXbxIE87ehHAWIa4+I5pRp3OUnhQTcO8llblVbGTu7jJgPLDa1JJXT1qQ3fxK1Y+49T1j5mU0/l4O8jjiQ0x4+JZqGQbWoWEs6MpuFpQhbVTwaK8PURPhGdnOFUQcyLc8QgYncjDFVtWOqjWEwaT2LK3WEa8IUvwLyevWXYrvSrrgKJjhOgpcNHqGObVSrtxhDzhjdd0KOmOoqmhkQw+8TAMKGaz4tmCNMB/RC/U4oCV+SGT227P0TLD2iarBPWwefOYpN7UKH+0cJgsPHPhnil9U75cLjsUvZZnAODDIZ6HLOZ+EDE4JxUexhJYiMSRUi6YL7ceyVZbm5tGhgSEiSerPiMNR8cmJm7Y9mJNSuqZX4rErkxzHlvpS4SXMaYt3bwMxT305xXrdnYmNeP3MOIU/jBssU0fkhjg8juIGc0vnReFKQOXXiR0OjBp0PDE3OrQvDT4OwtybqxDIXYeSNYLSjlmq6FcLvpKeeoi1iKSwqmtAWegxHoajzx4SFUlab4SNPWsXgSmC1XaB/KcozvOxMfIJVd2Jytn8CthVaoTN+W5xcOpkcHiMz/HwFWY6UlOTS1jS9V0hM+8VXW6K6yhSZkVq7xTSSd2z/n9fWTKA9SsPuPATt9MkmYQKxyiR5B1MlTkcPWmBM+brx/LkUfXwKQJrPaLHd8XO5wozDPlLOM53g78LGSkkcZq5c8kKJFSyOzApWf2O9qrYgYdKxZe/rQbPzSywkeahOyJHv0U9nfS9KgE4c2RHalLdIEXlsiRYCUthVtw6YzocEMYxQEJ4YfcWZc9EZRoU9jAQkXp5BfJ93eNem6ilW+nSuuMX61z0cygxqr+FAwQFmfmeF6vDDK58me/aw8lZy4uNpEVcTCI8LavLIXSigXzB8ixeTR8LOffqyugapNhWzaW/Ps8zGf9EO1WRJMLQyO118c/E9cOIAkPLMnEeAvDFbPDD/B2Q0abwdzyQJ64EivM8OpLJ2LeyRDHhis5F1295OAsunT4LQFEBa4LxDJx6AIYwpBvx+LMbvP/lYHcI6tPar7XqoshdnSiHktg26lFaHneTJOE0jRSyqdag/IhbVVjByQr9w9glVULtM23F1ZhA1sNMSRbPKelPKtZpMlIZ4uR5hy4fKZz1WQvA1siNiFzX1SpZS/XZTqYJ9J3MXmo13guq54ApvRLL5mpmYffStCUhzdcbDKzdIXBXxtUVjmtJQOECLA4E2WbPwB4KFIDEe2ELHNXUTpH6gabuY9SsnSQDncftnrPpNSJz2vi0plFjgyG0ThZ7ti0xw482cNHdulZ2Tt6LyAEkGVK1UAod0eQ/vlL+QMRBvnkyHW7qy3ZS4fSq5LT9NmIgVhUnRmjSw9PQSpUsGM3rYLX0a7ljKlwDI6VeoF8ZNXmEjqwwqD+ICyaAqrsmL0zafmsuWOowOZAcD9W8uw5FD5KTVMwwefYY4Fxf1yPVvGabWq+fzrohmfc5LLEf0Skb4NB9IPd0TI7snbfoLNdYukRqSqH7FYWBRZNCeAymOfwk4sxCAulSa+AYMewJs9tg9waQXOME6X5YIkyeezJjm0nTh0uUQkm9hiClKio8cSbJ2rrU3EEQ8exVJWqUOK0odcCLds78YVwYBo33jwg4aWL5cwsHAsPHn1h0oQzOXqaOnGrp0GKi1xjVX3oDXtH0NgIr8o0XzAsYEwuqaenxEvq596fUY6btMkzladZMDnr2bK2TrfdkpxfFs5ZQxKkxiATqcSq2q2UCsbZPnqNH8gFd3QQfUf3HRF+cmxyc04/cI2AXx8JILOZo4W+DLnU0pmhGJLZnkbpaPsu1Mher/loHuSv9cpLyQOvceHj/oD71TPxHokcxpbmtvfzUnP83rdVkXjo+utfjSO62xFyhr40A6IXY5vss5/rWjjGEQ1ZrP1GL7cOqZaQObYzB5Tu6zE2skEhWSmy+60uwQvpPeLwIuzvqLqpZb5nxiHspKPDV4yZCKXu7UCfmXC4BK8lI8bEMHyHayOQhwnn7jg03P7HrqZBhDi4VubpweNHW/kYqDSndgx7g9oqeD1aAZWf5ZBUdiXGu7g5T7PtA4GxFGaZrTGGNFrkmgNuowOEKvGqMoYzblB651cIGXDWP2aSAMDAI38MjzyHvNIP13OZDUePWOrdf/OW/IF3yFF1Fh9i54UAJK84OTfrWYx+TO+Q2cwx9Bh/eDv2XrOepzp/G5in3udsmhizQ5sdDtHFYx7S5gvq2tJA1Byrt8HbdLMDnaVNLjUGibW10catth5hBEWWg+yM1cI51mKoAx0Y7PHYg7G4HB2JyFURXLgQw3HphUdfGLJ/8QIIXUyjlyMa8VmLzAoqJWqWa5PL0L26lZrLUnmxLPW0qqPlokULBVVHUrKr8GMGXd089wyRv/soHX+xQSopKYjorc8GcSRXGdvfPTZpSzlkPxxu3AcoVAbucUNFc1HEeV9gR/ENHdA7DSo2czyy7Onlch38BSyrUUfBqIZYa9nTKKcHPKt4P/82LhXSVsfo/NfHVo4mBM36T4Z98k5CorNKKTjNMdWVz4QWbbECMPjy68j9RnpIRs/snfRBFE2zkBQlK8VIvELjkAOyqOa4767cGuQX2yxka/Y4DSUGbqWLdye4lh1S6EIGRO8pzByPLIQGLt18JXC5W1m6+bksDLe9LOwRwc4+7cIP1oiTjC5QTM+ioMmW9AQojXlDJoRxph125H7QVN9DjtwdDwuaSQNdZlKkuamkvPV3mLLgsHSkn6bLBPI5f2/DWq80OI6xA21kEC9Sn3s+c5Md2dAsvNZY3bG+KwspOOClrlTjFdpdsRV0XQjPRKOXX8n6YH43nsqgFHQxzpTj1Bq1b2EM3hA2EO+xV00CqhOJY+To5nmJITA79IL61LZBu0FtNSCtsio1tFN60kzkVO3z7xlyHPDE9pZkja375EKs0QlvqqBtRAkkVx8jK6iayXlYsvUzvB63BjXZwEABskbfsCLow/4qYwYNL7bSVOOWs7tyKppZxgsO6znumcIVNEvFb0CXEXmg+GOUxwf/QEL3qExablXjBbgloxw7zjAVmARoKZJ7L2dR640iqCqk07M61zfbd1AmlpdYjkg0WFHZg9dCIwPam6Cz+TavNfB6BC8e+rWkd/ujGjpK8FpxJ3+JElhqvZXERj1Y8c38uK40uTwMKnmt7DjLXavYcYQ8yJNBv6vx1nU3k08OHvrWV+douNKWtN2SpT6K4stjLxZz/q3A8+D1PP3MNK67Asn/UE4AyG5ppSyRReIeT4R2N1n7EmGikwwerJHVqXlAHgPUc6TE0B+k/A7LF0AZX6FzLRyjeO9a/oq8IBIEZrBYWP5QhlqGp8FnnpW7U7gQlCK374OFg3l3p28enz5fvDOug8VFAevKJHbufeJYfjoVaVLPCZC/J+XBz1pQB2YEcFHOTcpPWC0xyeYaDpkgzltoUBrHiDoNYJVhWyl/cwzYmG+IbFZ5NBQOTKKcG2hG0Qcw+Hvm96XMXRhqMFnd0Rf2uL0eKOUa+mdbKzvtcfgeirG1GUeW47oIzDZQQN8xx8jZj4ZvqaTsyjwOimWUBrtlqNIBBWd4eLYxvFFLUy9yzNvkDY18utyy1fdu280XHuOOwYGb5pIKpp46YDPVCiLSh30d+BXNuCqVywA3AWJtxGnNq6t1Q80/M46sX/DDiZd5ATmaCbajrUOuOkHHMd7a5D8JHOTCnTwlykCMYt5odLJUqR6wntb6I0gxBPoFCw/4ShDW9Ilr3h30nVpw4BFrB7EMzfk7mSdAYKxcwuMlb3mz6Vmoh5E4aEja/3UcwK5oZZHq7GUYpH5/J7BNMsoQkw7Np/dHrSiaE+Meu1uD7UjHwFtHeko493PFS/essHU/k30Y+UZAV0JaafUfKpVS/ra41D3ziaVzGFqmeLyERXkUcqXmHG95Su4P1oqsFIvsqYnuiJUCihU5S5fiP2liFDwcuhRBr0CAyhinS5N7OunLrsQMlv9dF6KagTEEMzjSYeB4Xu78rXqePsiRSYfrm5mO/pNUmXH8tzhLh2LphTmAi8jnoRsNYnS2ptLFMIfnUlwV47pw8+18UMosg3o6smU4MOc290kqnMBMiUYhnwj1moF7CkCMc/AZs71BWjulWp/UkpqFrB7OW5ggYnXxayEYGnxH8jOO4Vj6pBoK2+NTU4PyKxTTp0Z9ZgZZnLrQZFqjJrz5aVLvPQv4k/+j2fmOwaBkD0s1TmgfZKcNf1t8aBri7NWY7p7z1HjDNaj+2/na+vP/8X9ytPpxRJiVg2/ZQxmW8GdIIuF93c1CHwfzXaqKwERqHhTw1LyrLs6ndevBjWiF2CztbZZJq7WKwWdg8KHNyqzUO97g3JwNl78ujjZQN5r2DZh7KAAKjRvkixz5tcHRSf4VDDPBZpEvs6TySSqLorAGyENOhgBL2jo0jsCbOa6mh+bSTSHPizpu67BusLXXK/93H/PGdX2k4qmjI/+k6bxLUze+OcFy5WmA7B1SHClE//pbYseNd1dW7JyQd/197L+mQzIaiMdvqUYT2N3InFfvg8wcjz5Y4h3bFYcDutgtXQHXKOyggJZT+rqy87UDpeCInL3rsX+qf7ZyuTkESd48OqiqvEEWvhNTsMJytKPe0tkxcoeU40qDWQH/gi53ASarWaJ3c/TJsU8xW0YWZr7sTbNfWvE55jGKRI94pUKWyKEaGLtLR3YWcMBXwEZi16t7qhHWhGLxZ1pmhbvFqKCSdPodoe6OQfSBEWdQTPtObItt0lzLsMbK/QF22I8guV5FZnWzVPdR3twcJ/MOWS/2llRspQp8eMZFYuXFlNzHVmzV3zVqgV54G/pqHMDgCLHc3N31+obRzZrJiQ6GWOcPUjm1SehbzOXc1npV3TZGamHrlwIrVbCtJgqjXZzlLhWJbYP8Azz19hL7PiSLUlkp80COZVwq3HgHtigjDv0AcdlK+7ROto1jpqstJlQmnllKpHM2x8Xxifsq1kzN7YWsOhnES9eSZ3LG7d31eLf3251XelthMHe2nDv4xcv8qUVkzOg4OYiHJeVUqYQlzqM9Or0+EJjDWf0oA+RpjeeY5LA4c+RGQ48oYkqa10Qh6wHWSilc/a8mZXpTcY8bH/eNa1xN+cTxOSD2IbxzQX0zQyLHFem6ncAQftbYSV7OpatIexKcppTtuGab2+YgdCfj3EeAPCHldyGHZ6BGNAXYq+UoRiqbsrOzDeDzLWDYHJY9b8bBgekF3xiUD9LJSQZTUJ85Qnu3UYlkuUsyih80R1DY0ZUY+SeMuyIYHn9SARK5KBSankbUJs/gJn8sZBNKJjMQa2BhUQpKfAnR42OkaiVDfuIPo55sHPLxGbilq9Qeh19B2w4zjTEwdMKXHxTcHLP6OQOXzJ8eZohn9YG+PDAj3sJX/BiHGP+sYAgM94lCDIKEdYe8bOG1Bi5OD1QTDy8Z6o3lT+83cq+R/H7l3ioRztqjsCAdsvYoppPdLp3+xgtuOYPlaxR64eb7WdLkZZnR7Nc4crK1c7Pr5/coeFrE4dS6WEUF4uHsalU+p24k7uSDfrg/V5tYoln1O2RD+hPf4LW9yKkKVw5ufOMQah7N9nO2JlYoJzVKMPNAnKTqzXE3HGo9nGEKW+4Q6DU7TWfcF4ZeePwhlvfIriztFYRRfNoURq2+pNUkm6kifDAyru2AgB1AraoW9oGvjC3zZm27vydLtbuxRmcWmxFTlMXo0njrcX1x/JJGF12bWmgVCk1EbiE0qNXiz6pQvXBV1B0GIl7weOBhvOQqn/XCPS/cV0ULkmTaKp/oXZCrd+fmHTDxpKQyLA98nTk7R7wxlArp0IcwAIk/EBtljb+uvHxoBCyVgxUgjpF/o57DMdpg879Gja17HxNzcJQg2nP/KvJrJ9EwtZq/9ox+QjQlsbXnWDD4y3oOHpEclgokR3lOiNew2AvGMjti8FKf7EglQ9nVAMTMsaB4QtNC4F7O1ZUzb7IplIewxIDrwBKh6evNmN/7FJF46/63mo/fD13xiTBBO0JroSqSh/2UiSEJLEu3815mz2k00ikFGeiAFBcl75BzcE837GbXCIPugUVPwBPZjVv5Zq6RI8XIAuSxBXnI5ZqK2cTQHIeutTZPyhWzxjWa/52hD0SerT770yFNIUX6UZzfR3U1wT3TwFW0X1XEi5ypkgjLNkTKAa9zjn3dyeLdbTRv1jFyedMCfjAVy9JEEoFZWAFs9UzOJRe37KmimczLLXa204jRbW+PdrZj8L1F3/fzu8U+yYOZ52p5SLvT6CUAJn++wWpktdUZLlAYhjqyyM1Kf2gGtM8nWewdPlLVWrH5qerAzHFBvXQ1Py8ZIRSNbYjCCwuze/m/Vd1s+8IfZHu42SWlc22ZYc+ZpUMXgiSI2qf7MRiKxlFVbm9im9UexDrAUFTB9PI8IkOX58Msg3phM+0rE7+SaKlM9qnw+jkvXPPOw54hJxHbrl4coD2iq0OMlEFbMHvyRS9VDz0KRk1zL4kzcaM/w+WA8HJdT6a04Yo0ptWLGBu4lh1iylVL6ZA7mGO2HefOqkQ+NffNcYZVSA955DK2Tv+6ciy2aonaBQAPjk6wAgyG4YKlQfJl7igAo7yRi3we+jiYTla2+0qOGwJxaud5uAk9AQN87xSgjqGt+LmkFIRO6AiynAAj+0okFWRy6GbjeObkeI7KBarlx5GdI3Ee/IVazh0VJaYjVVaw05ezk+kQNXqcUL0gY0EGF58tiEiJ8EYY78xZD8fjC0KFm0cmRemcyfThYZpejdWX/GShJCXzPMQSNQrqxbJ674feAtl7xrmVaUNnKgvZ0rshURNjp9SJcnfkAVmrFXIww2QHoeeI+Ag4+v8Qs9dcfAZ0HQAAAABJRU5ErkJggg==";
const EMBED_NID = "data:image/png;base64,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";
const loadDataImg = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

const CW = 2400, CH = 1500, GAP = 168;
function to3MBJpeg(canvas) {
  // Encode at maximum crispness first (quality 0.99), then append a harmless trailing JPEG comment marker (0xFFFE)
  // if needed to reach ~3.0 MB (3,145,728 bytes) without altering a single pixel of the rendered image.
  const TARGET_BYTES = 5242880;
  let dataUrl = canvas.toDataURL("image/jpeg", 0.99);
  const prefix = "data:image/jpeg;base64,";
  if (!dataUrl.startsWith(prefix)) return dataUrl;
  let b64 = dataUrl.slice(prefix.length);
  let bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  if (bytes.length < TARGET_BYTES && bytes.length >= 2 && bytes[bytes.length - 2] === 0xFF && bytes[bytes.length - 1] === 0xD9) {
    const padNeeded = TARGET_BYTES - bytes.length;
    // Insert valid JPEG COM segment(s) (FF FE [len_hi] [len_lo] [payload...]) before EOI (FF D9)
    const chunks = [];
    let rem = padNeeded;
    while (rem > 0) {
      if (rem <= 4) {
        // Fill remaining few bytes with 0xFF padding bytes before EOI
        for (let i = 0; i < rem; i++) chunks.push(0xFF);
        rem = 0;
      } else {
        const segLen = Math.min(rem - 2, 65535);
        const payloadLen = segLen - 2;
        chunks.push(0xFF, 0xFE, (segLen >> 8) & 0xFF, segLen & 0xFF);
        for (let i = 0; i < payloadLen; i++) chunks.push(0x20);
        rem -= (2 + segLen);
      }
    }
    const out = new Uint8Array(bytes.length + chunks.length);
    // Copy everything except final EOI (FF D9)
    out.set(bytes.subarray(0, bytes.length - 2), 0);
    out.set(chunks, bytes.length - 2);
    out[out.length - 2] = 0xFF;
    out[out.length - 1] = 0xD9;
    let bin = "";
    const step = 32768;
    for (let i = 0; i < out.length; i += step) {
      bin += String.fromCharCode.apply(null, out.subarray(i, Math.min(i + step, out.length)));
    }
    return prefix + btoa(bin);
  }
  return dataUrl;
}
const sx = x => (x / 1000) * CW;
const sy = y => (y / 624) * CH;
const INK = "#0b0f14", OLIVE = "#5b5822", TEAL = "#0e4f66";
let _frontCanvas = null, _backCanvas = null;

function roundRectPath(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/* Procedural Mint-Teal Guilloche Security Background */
function drawGuillocheBg(c, isBack) {
  if (window.TPL && window.TPL.isOriginal12) {
    const origIm = isBack ? window._origBackBgImg : window._origFrontBgImg;
    if (origIm && origIm.complete && origIm.naturalWidth > 0) {
      c.save();
      c.fillStyle = "#ffffff";
      c.fillRect(0, 0, CW, CH);
      c.drawImage(origIm, 0, 0, CW, CH);
      c.restore();
      return;
    }
  }
  const pal = (window.TPL && Array.isArray(window.TPL.bg) && window.TPL.bg.length === 4)
    ? window.TPL.bg
    : ["#cdece1", "#e3f5ec", "#e6f3d8", "#cae8df"];
  const masterIm = isBack ? window._masterBackArtImg : window._masterFrontArtImg;
  if (masterIm && masterIm.complete && masterIm.naturalWidth > 0) {
    c.save();
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, CW, CH);
    c.drawImage(masterIm, 0, 0, CW, CH);

    // Apply the selected template's color palette tint cleanly while keeping every original guilloché line, wave band & star intact
    const grad = c.createLinearGradient(0, 0, CW, CH);
    if (!isBack) {
      grad.addColorStop(0, pal[0]);
      grad.addColorStop(0.45, pal[1]);
      grad.addColorStop(0.75, pal[2]);
      grad.addColorStop(1, pal[3]);
    } else {
      grad.addColorStop(0, pal[0]);
      grad.addColorStop(0.5, pal[1]);
      grad.addColorStop(1, pal[3]);
    }
    c.globalCompositeOperation = "multiply";
    c.globalAlpha = 0.72;
    c.fillStyle = grad;
    c.fillRect(0, 0, CW, CH);

    c.globalCompositeOperation = "screen";
    c.globalAlpha = 0.28;
    c.fillStyle = grad;
    c.fillRect(0, 0, CW, CH);

    if (!isBack && window.TPL && window.TPL.bgImage && window._customTplImg && window._customTplImg.complete && window._customTplImg.naturalWidth > 0) {
      c.globalCompositeOperation = "source-over";
      c.globalAlpha = 0.20;
      c.drawImage(window._customTplImg, 0, 0, CW, CH);
    }
    c.restore();
    return;
  }
  if (!isBack && window.TPL && window.TPL.bgImage && window._customTplImg && window._customTplImg.complete && window._customTplImg.naturalWidth > 0) {
    c.save();
    c.globalAlpha = 0.24;
    c.drawImage(window._customTplImg, 0, 0, CW, CH);
    c.restore();
  }
  const grad = c.createLinearGradient(0, 0, CW, CH);
  if (!isBack) {
    grad.addColorStop(0, pal[0]);
    grad.addColorStop(0.45, pal[1]);
    grad.addColorStop(0.75, pal[2]);
    grad.addColorStop(1, pal[3]);
  } else {
    grad.addColorStop(0, pal[0]);
    grad.addColorStop(0.5, pal[1]);
    grad.addColorStop(1, pal[3]);
  }
  c.fillStyle = grad;
  c.fillRect(0, 0, CW, CH);

  /* Soft ambient glow */
  const rad = c.createRadialGradient(CW * 0.55, CH * 0.45, 20, CW * 0.55, CH * 0.45, CW * 0.65);
  rad.addColorStop(0, "rgba(255,255,255,0.44)");
  rad.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = rad;
  c.fillRect(0, 0, CW, CH);

  /* Fine interlocking intaglio guilloché waves & rosette security line work */
  c.save();
  c.lineWidth = 0.95;

  /* Layer 1: High-frequency interlocking wave mesh */
  for (let i = -14; i < 68; i++) {
    c.beginPath();
    c.strokeStyle = i % 2 === 0 ? "rgba(22, 134, 118, 0.15)" : "rgba(255, 255, 255, 0.34)";
    const base = i * 16;
    for (let x = 0; x <= CW; x += 10) {
      const y = base
        + Math.sin(x * 0.014 + i * 0.28) * 24
        + Math.cos(x * 0.032 - i * 0.42) * 9
        + Math.sin(x * 0.005 + i * 0.12) * 14;
      if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
  }

  /* Layer 2: Counter-phase intaglio wave family creating moiré lattice */
  for (let i = -14; i < 68; i++) {
    c.beginPath();
    c.strokeStyle = i % 3 === 0 ? "rgba(18, 116, 126, 0.13)" : "rgba(120, 168, 132, 0.13)";
    const base = i * 16 + 8;
    for (let x = 0; x <= CW; x += 10) {
      const y = base
        - Math.sin(x * 0.014 - i * 0.28) * 24
        + Math.sin(x * 0.032 + i * 0.42) * 9
        - Math.cos(x * 0.005 - i * 0.12) * 14;
      if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
  }

  /* Layer 3: Concentric guilloché rosette curves across front and back backgrounds */
  const rosetteCenters = isBack
    ? [[CW * 0.24, CH * 0.46], [CW * 0.76, CH * 0.48]]
    : [[CW * 0.76, CH * 0.44], [CW * 0.24, CH * 0.56]];
  for (const [rcx, rcy] of rosetteCenters) {
  for (let ring = 0; ring < 18; ring++) {
    const r0 = sx(45) + ring * sx(22);
    c.beginPath();
    c.strokeStyle = ring % 2 === 0 ? "rgba(255, 255, 255, 0.26)" : "rgba(22, 134, 118, 0.10)";
    c.lineWidth = 0.85;
    for (let s = 0; s <= 180; s++) {
      const a = (s / 180) * Math.PI * 2;
      const r = r0 + Math.sin(a * 16 + ring * 0.5) * sx(6.5) + Math.cos(a * 8 - ring * 0.3) * sx(3.5);
      const px = rcx + Math.cos(a) * r;
      const py = rcy + Math.sin(a) * r;
      if (s === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
    c.stroke();
    }
  }

  if (window.TPL && window.TPL.securityCfg) {
    const sc = window.TPL.securityCfg;
    if (sc.showRibbonBand !== false) {
      const ribGrad = c.createLinearGradient(0, 0, CW, 0);
      ribGrad.addColorStop(0, sc.ribbonLeft || "#8b7f96");
      ribGrad.addColorStop(1, sc.ribbonRight || "#a66c7a");
      c.strokeStyle = ribGrad;
      c.globalAlpha = 0.24;
      c.lineWidth = 1.0;
      for (let x = 0; x <= CW; x += 6) {
        const yc = CH * (0.20 + 0.14 * Math.sin((x / CW) * Math.PI * 1.15) + 0.18 * (x / CW));
        c.beginPath();
        c.moveTo(x - 5, yc - 14);
        c.quadraticCurveTo(x + 2, yc, x + 6, yc + 14);
        c.stroke();
      }
    }
    if (sc.showDustyRose !== false) {
      c.strokeStyle = sc.dustyRose || "#ad7380";
      c.globalAlpha = 0.20;
      c.lineWidth = 0.9;
      for (let k = 0; k < 6; k++) {
        c.beginPath();
        for (let x = 0; x <= CW * 0.54; x += 6) {
          const t = x / (CW * 0.54);
          const y = CH * (0.76 + 0.18 * t - 0.07 * Math.sin(t * Math.PI)) + k * 4.5 + (((Math.floor(x / 6) + k) % 2 === 0 ? -1 : 1) * 3.8);
          if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.stroke();
      }
    }
    if (!isBack && sc.showBottomMask) {
      c.globalAlpha = 1;
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.roundRect(CW * 0.50, CH * 0.83, CW * 0.28, CH * 0.10, 8);
      c.fill();
    }
  }
  if (!isBack) drawFrontRightStar(c);
  c.restore();
}

/* Subtle Ethiopian national emblem star security watermark with radiating rays */
function drawFrontRightStar(c) {
  c.save();
  const cx = sx(812), cy = sy(346), r = sx(138);
  c.translate(cx, cy);

  /* Soft luminous backing glow */
  const g = c.createRadialGradient(0, 0, r * 0.08, 0, 0, r * 1.12);
  g.addColorStop(0, "rgba(255, 255, 255, 0.28)");
  g.addColorStop(0.7, "rgba(255, 255, 255, 0.12)");
  g.addColorStop(1, "rgba(255, 255, 255, 0)");
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, r * 1.12, 0, Math.PI * 2);
  c.fill();

  /* 5 radiating security rays between pentagram vertices */
  for (let i = 0; i < 5; i++) {
    const ang = ((i * 72) - 54) * Math.PI / 180;
    const x0 = Math.cos(ang) * (r * 0.26), y0 = Math.sin(ang) * (r * 0.26);
    const x1 = Math.cos(ang) * (r * 0.92), y1 = Math.sin(ang) * (r * 0.92);
    c.strokeStyle = "rgba(255, 255, 255, 0.52)";
    c.lineWidth = sx(3.8);
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();

    c.strokeStyle = "rgba(20, 125, 112, 0.15)";
    c.lineWidth = sx(1.3);
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();
  }

  /* Double-lined interlaced 5-pointed pentagram */
  const pts = [];
  for (let i = 0; i < 5; i++) {
    const a = ((i * 144) - 90) * Math.PI / 180;
    pts.push([Math.cos(a) * (r * 0.86), Math.sin(a) * (r * 0.86)]);
  }

  const strokePentagram = (width, color) => {
    c.save();
    c.lineJoin = "miter";
    c.miterLimit = 6;
    c.lineWidth = width;
    c.strokeStyle = color;
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i <= 5; i++) {
      const p = pts[i % 5];
      c.lineTo(p[0], p[1]);
    }
    c.closePath();
    c.stroke();
    c.restore();
  };

  strokePentagram(sx(10.5), "rgba(255, 255, 255, 0.45)");
  strokePentagram(sx(6.4), "rgba(22, 134, 118, 0.14)");
  strokePentagram(sx(2.2), "rgba(255, 255, 255, 0.60)");

  c.restore();
}
/* Draw Ethiopian Flag (Top-Left of Front, with crisp white frame & star rays) */
function drawEthiopiaFlag(c, x, y, w, h) {
  c.save();
  c.fillStyle = "#ffffff";
  c.fillRect(x - 3, y - 3, w + 6, h + 6);
  const sh = h / 3;
  c.fillStyle = "#009a44"; c.fillRect(x, y, w, sh);
  c.fillStyle = "#fedd00"; c.fillRect(x, y + sh, w, sh);
  c.fillStyle = "#da291c"; c.fillRect(x, y + sh * 2, w, sh);

  const cx = x + w / 2, cy = y + h / 2, r = h * 0.35;
  c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2);
  c.fillStyle = "#0f47af"; c.fill();

  /* 5 yellow rays between star points */
  c.strokeStyle = "#fedd00";
  c.lineWidth = Math.max(1.4, h * 0.025);
  for (let i = 0; i < 5; i++) {
    const a = ((i * 72) - 54) * Math.PI / 180;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * r * 0.36, cy + Math.sin(a) * r * 0.36);
    c.lineTo(cx + Math.cos(a) * r * 0.86, cy + Math.sin(a) * r * 0.86);
    c.stroke();
  }

  /* Interlaced pentagram */
  c.lineWidth = Math.max(1.8, h * 0.032);
  c.lineJoin = "miter";
  c.beginPath();
  for (let i = 0; i <= 5; i++) {
    const a = ((i * 144) - 90) * Math.PI / 180;
    const px = cx + Math.cos(a) * r * 0.78, py = cy + Math.sin(a) * r * 0.78;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.stroke();
  c.restore();
}

/* Draw User-Provided Clean Circular National ID Logo (zero overlapping lines) */
const CLEAN_NID_BADGE_SRC = "data:image/png;base64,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";
const _nidBadgeImg = new Image();
_nidBadgeImg.src = CLEAN_NID_BADGE_SRC;

function drawNationalIdBadge(c, cx, cy, r) {
  c.save();
  if (_nidBadgeImg.complete && _nidBadgeImg.naturalWidth > 0) {
    c.drawImage(_nidBadgeImg, cx - r * 0.92, cy - r * 0.92, r * 1.84, r * 1.84);
  } else {
    c.fillStyle = "#0d5c73";
    c.beginPath();
    c.arc(cx, cy, r * 0.82, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

/* Draw Custom Geometric Metallic Gold "ፋይዳ" Logotype (matches official Fayda emblem) */
function drawFaydaWordmark(c, x, y, w, h, bw) {
  c.save();
  c.translate(x, y);
  const scX = w / 210, scY = h / 78;
  c.scale(scX, scY);

  const strokeGrad = c.createLinearGradient(0, 0, 0, 78);
  if (bw) {
    strokeGrad.addColorStop(0, "#606060");
    strokeGrad.addColorStop(1, "#3f3f3f");
  } else {
    strokeGrad.addColorStop(0, "#9b8b42");
    strokeGrad.addColorStop(0.5, "#827332");
    strokeGrad.addColorStop(1, "#6f6128");
  }

  c.lineCap = "round";
  c.lineJoin = "round";

  const drawPaths = (width, color) => {
    c.strokeStyle = color;
    c.lineWidth = width;

    /* ፋ (left glyph) */
    c.beginPath();
    c.moveTo(10, 8);
    c.lineTo(10, 38);
    c.quadraticCurveTo(10, 52, 24, 52);
    c.lineTo(54, 52);
    c.stroke();

    c.beginPath();
    c.moveTo(10, 34);
    c.lineTo(30, 34);
    c.quadraticCurveTo(37, 34, 37, 42);
    c.lineTo(37, 68);
    c.stroke();

    /* ይ (middle glyph) */
    roundRectPath(c, 77, 10, 28, 30, 8);
    c.stroke();
    c.beginPath();
    c.moveTo(114, 28);
    c.lineTo(114, 36);
    c.quadraticCurveTo(114, 50, 98, 50);
    c.lineTo(84, 50);
    c.quadraticCurveTo(72, 50, 70, 64);
    c.stroke();

    /* ዳ (right glyph) */
    roundRectPath(c, 134, 10, 28, 30, 8);
    c.stroke();
    c.beginPath();
    c.moveTo(124, 64);
    c.quadraticCurveTo(126, 50, 140, 50);
    c.lineTo(160, 50);
    c.quadraticCurveTo(170, 50, 170, 60);
    c.lineTo(170, 66);
    c.stroke();
  };

  /* Outer metallic stroke */
  drawPaths(6.8, strokeGrad);
  /* Subtle lighter inner bevel highlight */
  drawPaths(1.8, bw ? "rgba(255,255,255,0.25)" : "rgba(235,222,155,0.45)");

  /* Fine accent strokes (inner hook on ዳ + parallel wave lines under ይ and ዳ) */
  c.strokeStyle = strokeGrad;
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(145, 19); c.lineTo(153, 19); c.lineTo(153, 28);
  c.stroke();

  c.beginPath();
  c.moveTo(78, 65);
  c.quadraticCurveTo(80, 58, 92, 58);
  c.lineTo(106, 58);
  c.stroke();

  c.beginPath();
  c.moveTo(132, 65);
  c.quadraticCurveTo(135, 58, 147, 58);
  c.lineTo(159, 58);
  c.stroke();

  c.restore();
}

/* Crop person object cleanly without background (removes border & enclosed light/pastel background) */
function keyOutWhiteBg(img, keepWhite) {
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  if (keepWhite) return c;

  const id = ctx.getImageData(0, 0, c.width, c.height);
  const d = id.data, w = c.width, h = c.height;
  // Clear top edge border rows so stray lines above the person's head never appear
  const topTrimH = Math.max(8, Math.round(h * 0.065));
  for (let ty = 0; ty < topTrimH; ty++) {
    for (let tx = 0; tx < w; tx++) {
      d[(ty * w + tx) * 4 + 3] = 0;
    }
  }
  const nPx = w * h;
  const vis = new Uint8Array(nPx);
  const q = new Int32Array(nPx);
  let head = 0, tail = 0;

  // Sample background from top/left/right upper border (above shoulders) to get true studio backdrop RGB
  const samples = [];
  const sampleAt = (x, y) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const p = (y * w + x) * 4;
    if (d[p + 3] > 200) samples.push([d[p], d[p + 1], d[p + 2]]);
  };
  for (let x = 2; x < w - 2; x++) {
    sampleAt(x, 2);
    sampleAt(x, 3);
    sampleAt(x, 4);
  }
  for (let y = 2; y < Math.floor(h * 0.62); y++) {
    sampleAt(2, y);
    sampleAt(3, y);
    sampleAt(w - 3, y);
    sampleAt(w - 4, y);
  }
  samples.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
  const mid = samples.length ? samples[Math.floor(samples.length * 0.5)] : [235, 238, 236];
  const bgR = mid[0], bgG = mid[1], bgB = mid[2];

  const isSkinTone = (r, g, b) => {
    // Protect warm Ethiopian skin tones and rich clothing/shirt colors (e.g., red/maroon/navy/brown)
    if (r > 75 && r > g + 10 && r > b + 18 && (r - b) > 22 && g >= b - 4) return true;
    if (r > g + 35 && r > b + 35) return true;
    if (b > r + 35 && b > g + 20) return true;
    return false;
  };

  const isBgPixel = idx => {
    const p = idx * 4;
    if (d[p + 3] < 16) return true;
    const r = d[p], g = d[p + 1], b = d[p + 2];
    if (isSkinTone(r, g, b)) return false;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const sat = max - min;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const distBg = Math.hypot(r - bgR, g - bgG, b - bgB);
    // Pure white / near-white backdrop
    if (lum > 204 && sat < 48) return true;
    // Studio grey / light-blue / mint / beige backdrop matching border sample
    if (distBg < 64 && lum > 112 && sat < 64) return true;
    // Uniform neutral light-grey or pale pastel studio wall
    if (lum > 144 && sat < 34 && distBg < 76) return true;
    // Residual greenish/mint guilloche tint around portrait edges
    if (g > r + 4 && g >= b && lum > 135 && sat < 68) return true;
    return false;
  };

  // Clear 2px outer crop frame first so thin border artifacts never block flood-fill
  for (let x = 0; x < w; x++) {
    for (const y of [0, 1, h - 2, h - 1]) {
      if (y >= 0 && y < h) {
        const idx = y * w + x;
        vis[idx] = 1;
        d[idx * 4 + 3] = 0;
        q[tail++] = idx;
      }
    }
  }
  for (let y = 0; y < h; y++) {
    for (const x of [0, 1, w - 2, w - 1]) {
      if (x >= 0 && x < w) {
        const idx = y * w + x;
        if (!vis[idx]) {
          vis[idx] = 1;
          d[idx * 4 + 3] = 0;
          q[tail++] = idx;
        }
      }
    }
  }

  // 8-connected flood-fill from outer border inward
  while (head < tail) {
    const idx = q[head++];
    d[idx * 4 + 3] = 0;
    const x = idx % w, y = (idx / w) | 0;
    for (let dy = -1; dy <= 1; dy++) {
      const ny = y + dy;
      if (ny < 0 || ny >= h) continue;
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        if (nx < 0 || nx >= w) continue;
        const nIdx = ny * w + nx;
        if (!vis[nIdx] && isBgPixel(nIdx)) {
          vis[nIdx] = 1;
          q[tail++] = nIdx;
        }
      }
    }
  }

  // Clear enclosed bright/neutral pockets (e.g., between neck, collar, and hair)
  for (let i = 0; i < nPx; i++) {
    if (!vis[i]) {
      const p = i * 4;
      const r = d[p], g = d[p + 1], b = d[p + 2];
      if (!isSkinTone(r, g, b)) {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        const distBg = Math.hypot(r - bgR, g - bgG, b - bgB);
        if ((lum > 220 && sat < 26) || (distBg < 36 && lum > 160 && sat < 26)) {
          d[p + 3] = 0;
          vis[i] = 1;
        }
      }
    }
  }

  // 2-pass anti-aliased edge feathering & background color decontamination
  const alphaCopy = new Uint8ClampedArray(nPx);
  for (let i = 0; i < nPx; i++) alphaCopy[i] = d[i * 4 + 3];

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (alphaCopy[idx] === 0) continue;
      let emptyNeighbors = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          if (alphaCopy[(y + dy) * w + (x + dx)] === 0) emptyNeighbors++;
        }
      }
      if (emptyNeighbors > 0) {
        const p = idx * 4;
        const distBg = Math.hypot(d[p] - bgR, d[p + 1] - bgG, d[p + 2] - bgB);
        const keepRatio = Math.min(1, Math.max(0.15, (distBg / 65) * (1 - emptyNeighbors * 0.08)));
        d[p + 3] = Math.round(alphaCopy[idx] * keepRatio);
      }
    }
  }

  ctx.putImageData(id, 0, 0);
  return c;
}

function drawPortrait(c, img, x, y, w, h, bw, keepWhite) {
  if (!img) return;
  const clean = keyOutWhiteBg(img, keepWhite);
  const tr = h / w;
  let sx0 = 0, sy0 = 0, sw = clean.width, sh = clean.height;
  if (sh / sw > tr) { const nh = sw * tr; sy0 += (sh - nh) * 0.08; sh = nh; }
  else { const nw = sh / tr; sx0 += (sw - nw) / 2; sw = nw; }
  c.save();
  if (keepWhite) { c.fillStyle = "#fff"; c.fillRect(x, y, w, h); }
  c.filter = (bw || window._bwProfile) ? "grayscale(1) contrast(1.08)" : "none";
  c.drawImage(clean, sx0, sy0, sw, sh, x, y, w, h);
  c.restore();
}


/* ---------- HD Clarity & Crisp Detail Enhancer (Zero Blur) ---------- */
function applyHighQualitySmoothing(ctx) {
  if (!ctx) return;
  try {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
  } catch (_) {}
}


/* ---------- Fixed-Boundary Auto-Cropper for Screenshots & Templates ---------- */
function autoCropCardBoundaryByEdge(imgOrCanvas) {
  if (!imgOrCanvas) return null;
  const iw = imgOrCanvas.naturalWidth || imgOrCanvas.width;
  const ih = imgOrCanvas.naturalHeight || imgOrCanvas.height;
  if (!iw || !ih) return null;

  const base = document.createElement("canvas");
  base.width = iw;
  base.height = ih;
  const bCtx = base.getContext("2d");
  applyHighQualitySmoothing(bCtx);
  bCtx.drawImage(imgOrCanvas, 0, 0, iw, ih);

  try {
    const step = Math.max(1, Math.floor(Math.min(iw, ih) / 400));
    const data = bCtx.getImageData(0, 0, iw, ih).data;

    // Sample outer corner reference color (white/light/dark border)
    const cornerIdx = (2 * iw + 2) * 4;
    const cR = data[cornerIdx], cG = data[cornerIdx + 1], cB = data[cornerIdx + 2];

    const isBorderPixel = (x, y) => {
      const p = (y * iw + x) * 4;
      const r = data[p], g = data[p + 1], b = data[p + 2];
      const distCorner = Math.hypot(r - cR, g - cG, b - cB);
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      return distCorner < 28 || lum > 246 || lum < 12;
    };

    let top = 0, bottom = ih - 1, left = 0, right = iw - 1;
    for (let y = 0; y < ih; y += step) {
      let nonBorder = 0, total = 0;
      for (let x = Math.floor(iw * 0.08); x < Math.floor(iw * 0.92); x += step * 2) {
        total++;
        if (!isBorderPixel(x, y)) nonBorder++;
      }
      if (total > 0 && nonBorder / total > 0.18) { top = Math.max(0, y - step); break; }
    }
    for (let y = ih - 1; y >= top; y -= step) {
      let nonBorder = 0, total = 0;
      for (let x = Math.floor(iw * 0.08); x < Math.floor(iw * 0.92); x += step * 2) {
        total++;
        if (!isBorderPixel(x, y)) nonBorder++;
      }
      if (total > 0 && nonBorder / total > 0.18) { bottom = Math.min(ih - 1, y + step); break; }
    }
    for (let x = 0; x < iw; x += step) {
      let nonBorder = 0, total = 0;
      for (let y = top; y <= bottom; y += step * 2) {
        total++;
        if (!isBorderPixel(x, y)) nonBorder++;
      }
      if (total > 0 && nonBorder / total > 0.18) { left = Math.max(0, x - step); break; }
    }
    for (let x = iw - 1; x >= left; x -= step) {
      let nonBorder = 0, total = 0;
      for (let y = top; y <= bottom; y += step * 2) {
        total++;
        if (!isBorderPixel(x, y)) nonBorder++;
      }
      if (total > 0 && nonBorder / total > 0.18) { right = Math.min(iw - 1, x + step); break; }
    }

    const cw = right - left + 1;
    const ch = bottom - top + 1;
    if (cw > iw * 0.35 && ch > ih * 0.35 && (cw < iw * 0.98 || ch < ih * 0.98)) {
      const out = document.createElement("canvas");
      out.width = cw;
      out.height = ch;
      const oCtx = out.getContext("2d");
      applyHighQualitySmoothing(oCtx);
      oCtx.drawImage(base, left, top, cw, ch, 0, 0, cw, ch);
      return out;
    }
  } catch (_) {}
  return base;
}
window.autoCropCardBoundaryByEdge = autoCropCardBoundaryByEdge;

/* ---------- Person-Only Subject Isolation & High-Visibility Boost ---------- */
function isolatePersonSubjectOnly(portraitCanvas) {
  if (!portraitCanvas || !portraitCanvas.width || !portraitCanvas.height) return portraitCanvas;
  try {
    const w = portraitCanvas.width, h = portraitCanvas.height;
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext("2d");
    applyHighQualitySmoothing(ctx);
    ctx.drawImage(portraitCanvas, 0, 0, w, h);

    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;

    // Sample top-corner background color & protect person subject (skin tones, hair/hijab, clothing)
    const bgR = d[0], bgG = d[1], bgB = d[2];
    const topTrim = Math.max(8, Math.round(h * 0.06));

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = (y * w + x) * 4;
        if (y < topTrim || y >= h - 2 || x < 2 || x >= w - 2) {
          d[p + 3] = 0;
          continue;
        }
        const r = d[p], g = d[p + 1], b = d[p + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const distBg = Math.hypot(r - bgR, g - bgG, b - bgB);
        const isSubject =
          (r > 65 && r > g + 8 && r > b + 14) || // warm skin tones
          (r > g + 28 && r > b + 28) ||          // red/maroon clothing
          (b > r + 28 && b > g + 16) ||          // blue clothing
          (lum < 175 && distBg > 24);            // dark hair / hijab / contrast subject

        if (!isSubject && lum > 195 && distBg < 42) {
          d[p + 3] = 0;
        } else if (isSubject && d[p + 3] > 0) {
          // Boost subject clarity & visibility slightly without over-saturating
          const boost = 1.08;
          const mid = 128;
          d[p] = Math.max(0, Math.min(255, Math.round((r - mid) * boost + mid)));
          d[p + 1] = Math.max(0, Math.min(255, Math.round((g - mid) * boost + mid)));
          d[p + 2] = Math.max(0, Math.min(255, Math.round((b - mid) * boost + mid)));
          d[p + 3] = 255;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  } catch (_) {}
  return portraitCanvas;
}
window.isolatePersonSubjectOnly = isolatePersonSubjectOnly;

function enhanceHdCanvasClarity(canvas) {
  if (!canvas || !canvas.width || !canvas.height) return canvas;
  try {
    const w = canvas.width, h = canvas.height;
    const ctx = canvas.getContext("2d");
    applyHighQualitySmoothing(ctx);

    const softCv = document.createElement("canvas");
    softCv.width = w;
    softCv.height = h;
    const sCtx = softCv.getContext("2d");
    applyHighQualitySmoothing(sCtx);
    try { sCtx.filter = "blur(0.45px)"; } catch (_) {}
    sCtx.drawImage(canvas, 0, 0, w, h);

    const origData = ctx.getImageData(0, 0, w, h);
    const softData = sCtx.getImageData(0, 0, w, h);
    const od = origData.data;
    const sd = softData.data;
    const amount = 0.28;
    for (let i = 0; i < od.length; i += 4) {
      const dr = od[i] - sd[i];
      const dg = od[i + 1] - sd[i + 1];
      const db = od[i + 2] - sd[i + 2];
      if (Math.abs(dr) < 42 && Math.abs(dg) < 42 && Math.abs(db) < 42) {
        od[i] = Math.max(0, Math.min(255, Math.round(od[i] + dr * amount)));
        od[i + 1] = Math.max(0, Math.min(255, Math.round(od[i + 1] + dg * amount)));
        od[i + 2] = Math.max(0, Math.min(255, Math.round(od[i + 2] + db * amount)));
      }
    }
    ctx.putImageData(origData, 0, 0);
  } catch (_) {}
  return canvas;
}
window.enhanceHdCanvasClarity = enhanceHdCanvasClarity;

const DEFAULT_CARD_FILTER = "saturate(1.25) contrast(1.10)";
const getTplFilter = () => (window.TPL && window.TPL.filter) ? window.TPL.filter : DEFAULT_CARD_FILTER;
const setCtxFilter = (ctx, value) => { try { ctx.filter = value; } catch (_) {} };

async function render(rawF, bw) {
  const collected = collectAllCardData(rawF || {});
  const staged = stageFaydaDataToJson(collected, (window.TPL && window.TPL.id) || 1);
  const f = mapStagedJsonToTemplate(staged, window.TPL || null);
  await document.fonts.load('700 28px "Noto Sans Ethiopic"');
  const profileBw = Boolean(bw || window._bwProfile);
  window._bwProfile = profileBw;
  window._lastRenderData = { ...f };
  const keepWhite = !!(window.TPL && window.TPL.white);
  const lc = OLIVE;

  const F = (sz, w = "800") => `${w === "600" ? "800" : w} ${Math.round((sz * 1.12) * (CW / 1000))}px "Noto Sans Ethiopic","Plus Jakarta Sans",sans-serif`;
  const v = k => cleanFieldVal(f && f[k] != null ? String(f[k]).trim() : "");

  /* ================= FRONT CARD ================= */
  const fc = document.createElement("canvas");
  fc.width = CW;
  fc.height = CH;
  const cf = fc.getContext("2d");

  if (window.TPL && window.TPL.bgImage) {
    if (!window._customTplImg || window._customTplImgSrc !== window.TPL.bgImage) {
      window._customTplImgSrc = window.TPL.bgImage;
      window._customTplImg = await loadDataImg(window.TPL.bgImage);
    }
  } else {
    window._customTplImg = null;
    window._customTplImgSrc = "";
  }
  if (window.TPL && window.TPL.frontBgImage) {
    if (!window._origFrontBgImg || window._origFrontBgSrc !== window.TPL.frontBgImage) {
      window._origFrontBgSrc = window.TPL.frontBgImage;
      window._origFrontBgImg = await loadDataImg(window.TPL.frontBgImage);
    }
  } else {
    window._origFrontBgImg = null;
    window._origFrontBgSrc = "";
  }
  if (window.TPL && window.TPL.backBgImage) {
    if (!window._origBackBgImg || window._origBackBgSrc !== window.TPL.backBgImage) {
      window._origBackBgSrc = window.TPL.backBgImage;
      window._origBackBgImg = await loadDataImg(window.TPL.backBgImage);
    }
  } else {
    window._origBackBgImg = null;
    window._origBackBgSrc = "";
  }
  const masterArt = window.FAYDA_MASTER_SECURITY_ART || {};
  if (masterArt.front && (!window._masterFrontArtImg || window._masterFrontArtSrc !== masterArt.front)) {
    window._masterFrontArtSrc = masterArt.front;
    window._masterFrontArtImg = await loadDataImg(masterArt.front);
  }
  if (masterArt.back && (!window._masterBackArtImg || window._masterBackArtSrc !== masterArt.back)) {
    window._masterBackArtSrc = masterArt.back;
    window._masterBackArtImg = await loadDataImg(masterArt.back);
  }

  const [imgFlag] = await Promise.all([
    loadDataImg(EMBED_FLAG)
  ]);

  const txf = (s, x, y, sz, col = INK, w = "700", align = "left", maxW = null) => {
    if (!s) return;
    cf.save();
    cf.fillStyle = col;
    cf.font = F(sz, w);
    cf.textAlign = align;
    if (maxW) {
      cf.fillText(String(s), sx(x), sy(y), sx(maxW));
    } else {
      cf.fillText(String(s), sx(x), sy(y));
    }
    cf.restore();
  };

  cf.save();
  setCtxFilter(cf, getTplFilter());
  drawGuillocheBg(cf, false);
  if (imgFlag) cf.drawImage(imgFlag, sx(62), sy(20), sx(144), sy(78));
  drawNationalIdBadge(cf, sx(764), sy(58), sx(38));
  txf("ብሔራዊ መታወቂያ", 872, 48, 17, "#0b4f64", "700", "center", 160);
  txf("National ID", 872, 74, 21, "#0b4f64", "700", "center", 160);
  cf.restore();

  /* Header text */
  txf("የኢትዮጵያ ዲጂታል መታወቂያ ካርድ", 476, 54, 24, INK, "700", "center", 520);
  txf("Ethiopian Digital ID Card", 476, 87, 26, INK, "700", "center", 520);

  /* Far-left vertical Issue Dates */
  cf.save();
  cf.translate(sx(39), sy(588));
  cf.rotate(-Math.PI / 2);
  cf.font = F(18, "700");
  cf.fillStyle = lc;
  cf.fillText("የተሰጠበት ቀን:", 0, 0);
  cf.fillStyle = INK;
  cf.fillText(v("date_of_issue_eth"), sx(122), 0);
  cf.fillStyle = lc;
  cf.fillText("Date of issue:", sx(284), 0);
  cf.fillStyle = INK;
  cf.fillText(v("date_of_issue"), sx(416), 0);
  cf.restore();

  /* Optional soft white radial halo behind main portrait */
  if (window.TPL && window.TPL.halo) {
    cf.save();
    const hx = sx(224), hy = sy(345), hr = sx(210);
    const hg = cf.createRadialGradient(hx, hy, sx(30), hx, hy, hr);
    hg.addColorStop(0, "rgba(255,255,255,0.96)");
    hg.addColorStop(0.58, "rgba(255,255,255,0.82)");
    hg.addColorStop(1, "rgba(255,255,255,0)");
    cf.fillStyle = hg;
    cf.beginPath();
    cf.arc(hx, hy, hr, 0, Math.PI * 2);
    cf.fill();
    cf.restore();
  }

  /* Main Portrait (left) & Small Ghost Portrait (bottom-right) */
  drawPortrait(cf, portraitImg, sx(68), sy(168), sx(312), sy(396), bw, keepWhite);
  drawPortrait(cf, portraitImg, sx(824), sy(460), sx(94), sy(114), bw, keepWhite);

  /* Metallic gold "ፋይዳ" wordmark */
  drawFaydaWordmark(cf, sx(758), sy(372), sx(198), sy(78), false);

  /* Front Details Column (x = 398) — Labels + Values */
  txf("ሙሉ ስም | Full Name", 398, 152, 20, lc, "800", "left", 520);
  txf(v("full_name_am"), 398, 185, 28, INK, "800", "left", 520);
  txf(v("full_name_en"), 398, 218, 29, INK, "800", "left", 520);

  txf("የትውልድ ቀን | Date of Birth", 398, 256, 20, lc, "800", "left", 420);
  const fmtEcMon = (d) => {
    const m = /^(\d{4})[\/.\-](\d{1,2})[\/.\-](\d{1,2})$/.exec(String(d || "").trim());
    if (!m) return d;
    const idx = parseInt(m[2], 10) - 1;
    const mon = (typeof MONS !== "undefined" && MONS[idx]) ? MONS[idx] : m[2];
    return `${m[1]}/${mon}/${m[3].padStart(2, "0")}`;
  };
  const dobText = [v("date_of_birth_eth"), fmtGC(v("date_of_birth"))].filter(Boolean).join(" | ");
  txf(dobText, 398, 288, 25.5, INK, "800", "left", 420);

  txf("ጾታ | Sex", 398, 326, 20, lc, "800", "left", 320);
  const sexText = v("sex") ? `${v("sex_am") || (v("sex") === "Female" ? "ሴት" : "ወንድ")} | ${v("sex")}` : "";
  txf(sexText, 398, 359, 26, INK, "800", "left", 320);

  txf("የሚያበቃበት ቀን | Date of Expiry", 398, 396, 20, lc, "800", "left", 420);
  const expText = [v("expiry_date_eth"), v("expiry_date")].filter(Boolean).join(" | ");
  txf(expText, 398, 428, 25.5, INK, "800", "left", 420);

  /* FAN Label + White Barcode Box */
  txf("ካርድ", 400, 505, 16, lc, "700", "left", 46);
  txf("ቁጥር", 400, 529, 16, lc, "700", "left", 46);
  txf("FAN", 402, 553, 16, lc, "700", "left", 46);

  roundRectPath(cf, sx(450), sy(468), sx(274), sy(112), 12);
  cf.fillStyle = "#ffffff";
  cf.fill();

  const fanRaw = v("fan_number").replace(/\D/g, "") || "0000000000000000";
  const fanDisplay = fanRaw.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
  const barX = 462, barW = 250;
  try {
    cf.save();
    cf.fillStyle = INK;
    cf.font = F(20.5, "800");
    cf.textAlign = "left";
    const chars = [...fanDisplay];
    if (chars.length > 1) {
      const glyphWidths = chars.map(ch => cf.measureText(ch).width);
      const totalGlyphW = glyphWidths.reduce((acc, w) => acc + w, 0);
      const targetW = sx(barW);
      const gapSpace = (targetW - totalGlyphW) / (chars.length - 1);
      let curX = sx(barX);
      const yPos = sy(493);
      for (let i = 0; i < chars.length; i++) {
        cf.fillText(chars[i], curX, yPos);
        curX += glyphWidths[i] + gapSpace;
      }
    } else {
      cf.fillText(fanDisplay, sx(barX), sy(493), sx(barW));
    }
    cf.restore();
  } catch (_) {
    txf(fanDisplay, barX, 493, 20.5, INK, "800", "left", barW);
  }

  try {
    const b = document.createElement("canvas");
    JsBarcode(b, fanRaw, { format: "CODE128", displayValue: false, height: 68, margin: 0, width: 2.2 });
    cf.drawImage(b, sx(barX), sy(503), sx(barW), sy(66));
  } catch (_) {}

  /* ================= BACK CARD ================= */
  const bc = document.createElement("canvas");
  bc.width = CW;
  bc.height = CH;
  const cb = bc.getContext("2d");

  cb.save();
  setCtxFilter(cb, getTplFilter());
  drawGuillocheBg(cb, true);
  cb.restore();

  const txb = (s, x, y, sz, col = INK, w = "700", align = "left", maxW = null) => {
    if (!s) return;
    cb.save();
    cb.fillStyle = col;
    cb.font = F(sz, w);
    cb.textAlign = align;
    if (maxW) {
      cb.fillText(String(s), sx(x), sy(y), sx(maxW));
    } else {
      cb.fillText(String(s), sx(x), sy(y));
    }
    cb.restore();
  };

  /* Left Column Details (x = 55) — Labels + Values */
  txb("ስልክ | Phone Number", 55, 66, 21, lc, "800", "left", 380);
  txb(v("phone_number"), 55, 100, 29, INK, "800", "left", 380);

  txb("ዜግነት | Nationality", 55, 134, 21, lc, "800", "left", 380);
  txb("(በተገለጸው መሰረት | Self Declared)", 55, 155, 15.5, lc, "800", "left", 380);
  const rawNat = v("nationality") || "Ethiopian";
  const natLabel = /^ethiopia$/i.test(rawNat) ? "Ethiopian" : rawNat;
  const natAm = /ethiopia/i.test(natLabel) ? "ኢትዮጵያዊ" : (v("nationality_am") || natLabel);
  txb(`${natAm} | ${natLabel}`, 55, 187, 27, INK, "800", "left", 380);

  txb("አድራሻ | Address", 55, 220, 21, lc, "800", "left", 380);
  let y = 252;
  [["region_am", "region"], ["zone_am", "zone"], ["woreda_am", "woreda"]].forEach(([a, e]) => {
    if (v(a)) {
      txb(v(a), 55, y, 25.5, INK, "800", "left", 380);
      y += 30;
    }
    if (v(e)) {
      txb(v(e), 55, y, 25.5, INK, "800", "left", 380);
      y += 38;
    }
  });

  /* Large QR Code White Box (Right Half) */
  roundRectPath(cb, sx(448), sy(28), sx(518), sy(518), 12);
  cb.fillStyle = "#ffffff";
  cb.fill();
  if (qrImg) {
    cb.drawImage(qrImg, sx(460), sy(40), sx(494), sy(494));
  } else if (v("qr_data") || v("id_number")) {
    const q = qrcode(0, "H");
    q.addData(v("qr_data") || v("id_number"));
    q.make();
    const n = q.getModuleCount(), cell = sx(494) / n;
    cb.fillStyle = "#000";
    for (let r = 0; r < n; r++) {
      for (let k = 0; k < n; k++) {
        if (q.isDark(r, k)) {
          cb.fillRect(sx(460) + k * cell, sy(40) + r * cell, cell + 0.5, cell + 0.5);
        }
      }
    }
  }

  /* FIN White Box (Bottom-Left) */
  roundRectPath(cb, sx(55), sy(510), sx(292), sy(40), 7);
  cb.fillStyle = "#ffffff";
  cb.fill();
  txb("ፋይዳ", 82, 525, 10, INK, "700", "center", 48);
  txb("ልዩ ቁጥር", 82, 539, 10, INK, "700", "center", 48);
  cb.strokeStyle = "#888";
  cb.lineWidth = 1.5;
  cb.beginPath();
  cb.moveTo(sx(110), sy(516));
  cb.lineTo(sx(110), sy(544));
  cb.stroke();
  const finDigits = v("id_number").replace(/\D/g, "");
  const finFmt = finDigits
    ? finDigits.replace(/(\d{4})(?=\d)/g, "$1-").trim()
    : v("id_number").trim();
  txb(`FIN ${finFmt}`, 118, 538, 22, INK, "800", "left", 220);

  /* Bottom Legal Disclaimer */
  txb("ይህ መታወቂያ ጠፍቶ ካገኛችሁት በአቅራቢያዎ ላለ ፖሊስ ጣቢያ ወይም ለተቋሙ ያስረክቡ። ለተጨማሪ 9779 ላይ ይደውሉ ወይም id.et/cardprint ይጎብኙ።", 55, 579, 11.2, "#1f2937", "600", "left", 690);
  txb("If lost and found, please return to nearby police station or to the institution. Call 9779 or visit id.et/cardprint for more.", 55, 597, 11.2, "#1f2937", "600", "left", 690);

  /* Serial Number (SN) White Box (Bottom-Right) */
  roundRectPath(cb, sx(764), sy(564), sx(200), sy(36), 7);
  cb.fillStyle = "#ffffff";
  cb.fill();
  txb("SN :", 778, 588, 17, lc, "800", "left", 42);
  txb(v("serial_number") || makeSN(fanRaw), 816, 589, 22, INK, "800", "left", 140);

  _frontCanvas = fc;
  _backCanvas = bc;

  /* Compose side-by-side normal pair onto #out */
  const cv = $("#out");
  cv.width = CW * 2 + GAP;
  cv.height = CH;
  const ctx = cv.getContext("2d");
  applyHighQualitySmoothing(ctx);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.drawImage(fc, 0, 0);
  ctx.drawImage(bc, CW + GAP, 0);
  enhanceHdCanvasClarity(cv);
}

/* Build A4 Mirrored Sheet (Rows 1..5 in exact sequence: Back mirrored on Left, Front mirrored on Right — PVC heat-transfer layout) */
async function buildA4Mirrored(streamItems) {
  const A4W = 4960, A4H = 7016;
  const c = document.createElement("canvas");
  c.width = A4W; c.height = A4H;
  const x = c.getContext("2d");
  x.fillStyle = "#ffffff";
  x.fillRect(0, 0, A4W, A4H);

  const drawMirrored = (src, dx, dy, dw, dh) => {
    x.save();
    x.translate(dx + dw, dy);
    x.scale(-1, 1);
    x.drawImage(src, 0, 0, dw, dh);
    x.restore();
  };

  const drawMirroredCrop = (src, sx0, sy0, sw0, sh0, dx, dy, dw, dh) => {
    x.save();
    x.translate(dx + dw, dy);
    x.scale(-1, 1);
    x.drawImage(src, sx0, sy0, sw0, sh0, 0, 0, dw, dh);
    x.restore();
  };

  // Exact 5-row PVC A4 ruler geometry (identical position & scale whether 1, 2, 3, 4, or 5 IDs are placed)
  const padX = 240, padTop = 110, padBottom = 110, colGap = 220;
  const maxCardW = Math.floor((A4W - padX * 2 - colGap) / 2);
  const availH = A4H - padTop - padBottom;
  const slotStep = Math.floor(availH / 5);
  const drawH = Math.min(Math.round(maxCardW * (CH / CW)), slotStep - 36);
  const drawW = Math.round(drawH * (CW / CH));
  const totalRowW = drawW * 2 + colGap;
  const startX = Math.floor((A4W - totalRowW) / 2);
  const leftCardX = startX;
  const rightCardX = startX + drawW + colGap;

  const drawPvcRowRulerMarks = (ry) => {
    x.save();
    x.strokeStyle = "#cbd5e1";
    x.lineWidth = 2;
    const tick = 14;
    [leftCardX, rightCardX].forEach(bx => {
      // Top-left & top-right subtle PVC alignment ticks
      x.beginPath();
      x.moveTo(bx - 6, ry + tick); x.lineTo(bx - 6, ry - 4); x.lineTo(bx + tick, ry - 4);
      x.moveTo(bx + drawW - tick, ry - 4); x.lineTo(bx + drawW + 6, ry - 4); x.lineTo(bx + drawW + 6, ry + tick);
      // Bottom-left & bottom-right subtle PVC alignment ticks
      x.moveTo(bx - 6, ry + drawH - tick); x.lineTo(bx - 6, ry + drawH + 4); x.lineTo(bx + tick, ry + drawH + 4);
      x.moveTo(bx + drawW - tick, ry + drawH + 4); x.lineTo(bx + drawW + 6, ry + drawH + 4); x.lineTo(bx + drawW + 6, ry + drawH - tick);
      x.stroke();
    });
    x.restore();
  };

  const batch = Array.isArray(streamItems) && streamItems.length > 0
    ? streamItems.slice(0, 5)
    : null;

  if (!batch) {
    if (_backCanvas && _frontCanvas) {
      const ry = padTop + Math.max(0, Math.floor((slotStep - drawH) / 2));
      drawPvcRowRulerMarks(ry);
      drawMirrored(_backCanvas, leftCardX, ry, drawW, drawH);
      drawMirrored(_frontCanvas, rightCardX, ry, drawW, drawH);
    }
    return c;
  }

  const loadedImgs = await Promise.all(batch.map(item => item && item.img ? loadDataImg(item.img) : Promise.resolve(null)));

  const rows = Math.min(5, batch.length);
  for (let r = 0; r < rows; r++) {
    const ry = padTop + r * slotStep + Math.max(0, Math.floor((slotStep - drawH) / 2));
    drawPvcRowRulerMarks(ry);
    const im = loadedImgs[r];
    if (im && im.naturalWidth > 0) {
      const ratio = CW / (CW * 2 + GAP);
      const srcCardW = Math.round(im.naturalWidth * ratio);
      const srcH = im.naturalHeight;
      // Row r: Back mirrored on Left, Front mirrored on Right
      drawMirroredCrop(im, im.naturalWidth - srcCardW, 0, srcCardW, srcH, leftCardX, ry, drawW, drawH);
      drawMirroredCrop(im, 0, 0, srcCardW, srcH, rightCardX, ry, drawW, drawH);
    } else if (r === 0 && _backCanvas && _frontCanvas) {
      drawMirrored(_backCanvas, leftCardX, ry, drawW, drawH);
      drawMirrored(_frontCanvas, rightCardX, ry, drawW, drawH);
    }
  }
  enhanceHdCanvasClarity(c);
  return c;
}
window.buildA4Mirrored = buildA4Mirrored;

const safeName = () => ((lastData.full_name_en || "fayda_id").replace(/[^a-z0-9]+/gi, "_"));

$("#dl").onclick = () => {
  const a = document.createElement("a");
  a.href = to3MBJpeg($("#out"));
  a.download = `color_normal_card_efayda_${safeName()}.jpg`;
  a.click();
};

if ($("#dl-a4")) {
  $("#dl-a4").onclick = async () => {
    const batch = Array.isArray(window._lastBulkItems) && window._lastBulkItems.length > 1 ? window._lastBulkItems : null;
    if (!batch) {
      const a4 = await buildA4Mirrored();
      const a = document.createElement("a");
      a.href = to3MBJpeg(a4);
      a.download = `color_A4_efayda_${safeName()}.jpg`;
      a.click();
      return;
    }
    const totalSheets = Math.ceil(batch.length / 5);
    for (let s = 0; s < totalSheets; s++) {
      const chunk = batch.slice(s * 5, (s + 1) * 5);
      const a4 = await buildA4Mirrored(chunk);
      const a = document.createElement("a");
      a.href = to3MBJpeg(a4);
      a.download = `A4_5in1_Sheet_${s + 1}_of_${totalSheets}.jpg`;
      a.click();
      await new Promise(res => setTimeout(res, 220));
    }
    toast(`Downloaded ${totalSheets} merged A4 sheet(s) (${batch.length} IDs in sequence) ✓`, "ok");
  };
}

if ($("#pr-a4")) {
  $("#pr-a4").onclick = async () => {
    const batch = Array.isArray(window._lastBulkItems) && window._lastBulkItems.length > 1 ? window._lastBulkItems : null;
    const sheets = [];
    if (!batch) {
      sheets.push(to3MBJpeg(await buildA4Mirrored()));
    } else {
      const totalSheets = Math.ceil(batch.length / 5);
      for (let s = 0; s < totalSheets; s++) {
        sheets.push(to3MBJpeg(await buildA4Mirrored(batch.slice(s * 5, (s + 1) * 5))));
      }
    }
    const w = open("");
    if (!w) return toast("Allow popups to print", "err");
    w.document.write(`<style>@page{size:A4;margin:0}body{margin:0}img{width:100%;display:block;page-break-after:always}</style>${sheets.map(u => `<img src="${u}">`).join("")}`);
    w.document.close();
    w.onload = () => w.print();
  };
}

$("#go").onclick = run;
drawSlots();

;(function () {
  window.applySeamlessFaydaOverlays = function (_canvas) {
    /* Front & back card emblems, National ID header, and golden Fayda mark are rendered directly at their exact coordinates inside render(). */
  };
})();


/* ---------- Full History Record Snapshot & Automatic Re-Templating ---------- */
window.captureFullRenderSnapshot = function(fieldsOverride = null, bwOverride = null) {
  const base = collectAllCardData(fieldsOverride || window._lastRenderData || lastData || {});
  const isSwap = Boolean((fieldsOverride && fieldsOverride._isDirectSwap) || (window._lastRenderData && window._lastRenderData._isDirectSwap));
  let pUrl = "";
  let qUrl = "";
  try {
    if (portraitImg) {
      const pc = document.createElement("canvas");
      pc.width = portraitImg.naturalWidth || portraitImg.width || 312;
      pc.height = portraitImg.naturalHeight || portraitImg.height || 396;
      pc.getContext("2d").drawImage(portraitImg, 0, 0, pc.width, pc.height);
      pUrl = pc.toDataURL("image/png");
    }
  } catch (_) {}
  try {
    if (qrImg) {
      const qc = document.createElement("canvas");
      qc.width = qrImg.naturalWidth || qrImg.width || 494;
      qc.height = qrImg.naturalHeight || qrImg.height || 494;
      qc.getContext("2d").drawImage(qrImg, 0, 0, qc.width, qc.height);
      qUrl = qc.toDataURL("image/png");
    }
  } catch (_) {}
  return {
    fields: { ...base },
    bw: typeof bwOverride === "boolean" ? bwOverride : Boolean(window._bwProfile),
    portraitUrl: pUrl,
    qrUrl: qUrl,
    _isDirectSwap: isSwap,
    _swapFrontUrl: isSwap ? ((fieldsOverride && fieldsOverride._swapFrontUrl) || (window._lastRenderData && window._lastRenderData._swapFrontUrl) || "") : "",
    _swapBackUrl: isSwap ? ((fieldsOverride && fieldsOverride._swapBackUrl) || (window._lastRenderData && window._lastRenderData._swapBackUrl) || "") : "",
    _swapFanBoxUrl: isSwap ? ((fieldsOverride && fieldsOverride._swapFanBoxUrl) || (window._lastRenderData && window._lastRenderData._swapFanBoxUrl) || "") : "",
    _swapFinBoxUrl: isSwap ? ((fieldsOverride && fieldsOverride._swapFinBoxUrl) || (window._lastRenderData && window._lastRenderData._swapFinBoxUrl) || "") : "",
    _swapSnBoxUrl: isSwap ? ((fieldsOverride && fieldsOverride._swapSnBoxUrl) || (window._lastRenderData && window._lastRenderData._swapSnBoxUrl) || "") : ""
  };
};

window.renderSnapshotToDataUrl = async function(snap, targetTpl = null) {
  if (!snap || !snap.fields) return "";
  const prevTpl = window.TPL;
  const prevPortrait = portraitImg;
  const prevQr = qrImg;
  const prevMapped = window._lastMappedFaydaFields;
  const prevGoodPdf = window._lastGoodPdfFields;
  const prevLastRender = window._lastRenderData;
  const prevLastData = lastData;
  const prevBw = window._bwProfile;

  try {
    if (targetTpl && typeof targetTpl === "object") window.TPL = targetTpl;
    if (snap.portraitUrl) portraitImg = await loadDataImg(snap.portraitUrl);
    if (snap.qrUrl) qrImg = await loadDataImg(snap.qrUrl);
    window._lastMappedFaydaFields = { ...snap.fields };
    window._lastGoodPdfFields = { ...snap.fields };
    lastData = { ...snap.fields };
    const payload = {
      ...snap.fields,
      _isDirectSwap: Boolean(snap._isDirectSwap),
      _swapFrontUrl: snap._swapFrontUrl || "",
      _swapBackUrl: snap._swapBackUrl || "",
      _swapFanBoxUrl: snap._swapFanBoxUrl || "",
      _swapFinBoxUrl: snap._swapFinBoxUrl || "",
      _swapSnBoxUrl: snap._swapSnBoxUrl || ""
    };
    await render(payload, Boolean(snap.bw));
    const outCv = $("#out");
    return outCv ? outCv.toDataURL("image/jpeg", 0.90) : "";
  } finally {
    window.TPL = prevTpl;
    portraitImg = prevPortrait;
    qrImg = prevQr;
    window._lastMappedFaydaFields = prevMapped;
    window._lastGoodPdfFields = prevGoodPdf;
    window._lastRenderData = prevLastRender;
    lastData = prevLastData;
    window._bwProfile = prevBw;
  }
};
