(function () {
  const cfg = FaydaStore.getTemplateConfig();
  FaydaStore.applyTemplateStyles(cfg);

  const ids = [
    ["nameAm", "pNameAm"],
    ["nameEn", "pNameEn"],
    ["dob", "pDob"],
    ["sex", "pSex"],
    ["expiry", "pExpiry"],
    ["phone", "pPhone"],
    ["fan", "pFan"],
    ["sn", "pSn"],
    ["regionAm", "pRegionAm"],
    ["regionEn", "pRegionEn"],
    ["zoneAm", "pZoneAm"],
    ["zoneEn", "pZoneEn"],
    ["woredaAm", "pWoredaAm"],
    ["woredaEn", "pWoredaEn"]
  ];

  function syncPreview() {
    ids.forEach(([inputId, targetId]) => {
      const inp = document.getElementById(inputId);
      const tgt = document.getElementById(targetId);
      if (inp && tgt) tgt.textContent = inp.value;
    });
    const finVal = document.getElementById("fin").value;
    document.getElementById("pFin").textContent = `FIN ${finVal}`;
  }

  ids.forEach(([inputId]) => {
    document.getElementById(inputId)?.addEventListener("input", syncPreview);
    document.getElementById(inputId)?.addEventListener("change", syncPreview);
  });
  document.getElementById("fin")?.addEventListener("input", syncPreview);

  const portraitCanvas = document.getElementById("portraitCanvas");
  const miniPortraitCanvas = document.getElementById("miniPortraitCanvas");
  const bgThreshold = document.getElementById("bgThreshold");
  const thresholdVal = document.getElementById("thresholdVal");
  bgThreshold.value = cfg.bgThreshold || 215;
  thresholdVal.textContent = bgThreshold.value;

  let currentPhotoImg = null;
  let currentPhotoDataUrl = "";
  let currentQrDataUrl = "";

  function renderPortraits() {
    if (!currentPhotoImg) return;
    const thr = parseInt(bgThreshold.value, 10) || 215;
    FaydaStore.removeBackgroundFromPortrait(currentPhotoImg, portraitCanvas, thr);
    FaydaStore.removeBackgroundFromPortrait(currentPhotoImg, miniPortraitCanvas, thr);
  }

  document.getElementById("photoUpload").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      currentPhotoDataUrl = reader.result;
      const img = new Image();
      img.onload = () => {
        currentPhotoImg = img;
        renderPortraits();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  bgThreshold.addEventListener("input", () => {
    thresholdVal.textContent = bgThreshold.value;
    renderPortraits();
  });

  document.getElementById("qrUpload").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      currentQrDataUrl = reader.result;
      document.getElementById("qrBox").innerHTML = `<img src="${reader.result}" alt="QR Code" />`;
    };
    reader.readAsDataURL(file);
  });

  document.getElementById("submitBtn").addEventListener("click", () => {
    const record = {
      id: "REQ-" + Date.now(),
      status: "pending",
      createdAt: new Date().toLocaleString(),
      nameAm: document.getElementById("nameAm").value.trim(),
      nameEn: document.getElementById("nameEn").value.trim(),
      dob: document.getElementById("dob").value.trim(),
      sex: document.getElementById("sex").value,
      expiry: document.getElementById("expiry").value.trim(),
      phone: document.getElementById("phone").value.trim(),
      fan: document.getElementById("fan").value.trim(),
      fin: document.getElementById("fin").value.trim(),
      sn: document.getElementById("sn").value.trim(),
      regionAm: document.getElementById("regionAm").value.trim(),
      regionEn: document.getElementById("regionEn").value.trim(),
      zoneAm: document.getElementById("zoneAm").value.trim(),
      zoneEn: document.getElementById("zoneEn").value.trim(),
      woredaAm: document.getElementById("woredaAm").value.trim(),
      woredaEn: document.getElementById("woredaEn").value.trim(),
      photoDataUrl: currentPhotoDataUrl,
      qrDataUrl: currentQrDataUrl
    };
    const records = FaydaStore.getRecords();
    records.unshift(record);
    FaydaStore.saveRecords(records);
    document.getElementById("statusMsg").textContent = `Submitted successfully (${record.id}). Open Admin Portal to approve or print.`;
  });

  document.getElementById("printBtn").addEventListener("click", () => {
    window.print();
  });

  syncPreview();
})();
