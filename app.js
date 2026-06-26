const STORAGE_KEY = "vorrat-app-v1";

const starterItems = [
  { name: "Milch", place: "Kühlschrank", unit: "Liter", min: 2, qty: 0, qr: "vorrat:milch" },
  { name: "Butter", place: "Kühlschrank", unit: "Stück", min: 1, qty: 0, qr: "vorrat:butter" },
  { name: "Käse", place: "Kühlschrank", unit: "Packung", min: 1, qty: 0, qr: "vorrat:kaese" },
  { name: "Joghurt", place: "Kühlschrank", unit: "Becher", min: 4, qty: 0, qr: "vorrat:joghurt" },
  { name: "Eier", place: "Kühlschrank", unit: "Stück", min: 6, qty: 0, qr: "vorrat:eier" },
  { name: "Pommes", place: "Tiefkühltruhe", unit: "Beutel", min: 2, qty: 0, qr: "vorrat:pommes" },
  { name: "Pizza", place: "Tiefkühltruhe", unit: "Stück", min: 2, qty: 0, qr: "vorrat:pizza" },
  { name: "TK-Gemüse", place: "Tiefkühltruhe", unit: "Beutel", min: 2, qty: 0, qr: "vorrat:tk_gemuese" },
  { name: "Eis", place: "Tiefkühltruhe", unit: "Packung", min: 1, qty: 0, qr: "vorrat:eis" },
  { name: "Nudeln", place: "Vorrat", unit: "Packung", min: 3, qty: 0, qr: "vorrat:nudeln" },
  { name: "Reis", place: "Vorrat", unit: "Packung", min: 2, qty: 0, qr: "vorrat:reis" },
  { name: "Mehl", place: "Vorrat", unit: "Packung", min: 1, qty: 0, qr: "vorrat:mehl" },
  { name: "Zucker", place: "Vorrat", unit: "Packung", min: 1, qty: 0, qr: "vorrat:zucker" },
  { name: "Kaffee", place: "Vorrat", unit: "Packung", min: 1, qty: 0, qr: "vorrat:kaffee" },
  { name: "Dosenmais", place: "Vorrat", unit: "Dose", min: 2, qty: 0, qr: "vorrat:dosenmais" }
];

let items = loadItems();
let currentItem = null;
let stream = null;
let scanLoop = null;
let lastQr = "";
let lastQrAt = 0;

const $ = (id) => document.getElementById(id);

function loadItems() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return starterItems;
  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : starterItems;
  } catch {
    return starterItems;
  }
}

function saveItems() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function setStatus(text, kind = "") {
  const badge = $("statusBadge");
  badge.textContent = text;
  badge.className = "badge" + (kind ? " " + kind : "");
}

function normalizeQr(value) {
  return String(value || "").trim().toLowerCase();
}

function findByQr(value) {
  const qr = normalizeQr(value);
  return items.find((item) => normalizeQr(item.qr) === qr);
}

function showView(viewName) {
  document.querySelectorAll(".tab").forEach((button) => {
    button.classList.toggle("active", button.dataset.view === viewName);
  });
  document.querySelectorAll(".view").forEach((section) => {
    section.classList.toggle("active", section.id === "view-" + viewName);
  });
  render();
}

async function startScan() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setStatus("keine Kamera", "bad");
    $("cameraHint").textContent = "Dieser Browser erlaubt hier keinen Kamera-Zugriff. Bitte HTTPS nutzen oder manuell testen.";
    return;
  }

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false
    });
    const video = $("video");
    video.srcObject = stream;
    await video.play();
    $("cameraHint").textContent = "QR-Code vor die Kamera halten";
    setStatus("scan läuft", "good");
    tick();
  } catch (error) {
    setStatus("Kamera Fehler", "bad");
    $("cameraHint").textContent = "Kamera konnte nicht gestartet werden. Kamera-Erlaubnis und HTTPS prüfen.";
  }
}

function stopScan() {
  if (scanLoop) cancelAnimationFrame(scanLoop);
  scanLoop = null;
  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
    stream = null;
  }
  $("video").srcObject = null;
  $("cameraHint").textContent = "Kamera gestoppt";
  setStatus("bereit");
}

function tick() {
  const video = $("video");
  const canvas = $("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  if (video.readyState === video.HAVE_ENOUGH_DATA) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

    if (window.jsQR) {
      const code = window.jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: "dontInvert" });
      if (code && code.data) handleQr(code.data);
    } else {
      $("cameraHint").textContent = "QR-Bibliothek nicht geladen. Internet prüfen oder manuell testen.";
    }
  }
  scanLoop = requestAnimationFrame(tick);
}

function handleQr(qrText) {
  const qr = normalizeQr(qrText);
  const now = Date.now();
  if (qr === lastQr && now - lastQrAt < 2500) return;
  lastQr = qr;
  lastQrAt = now;

  const item = findByQr(qr);
  if (!item) {
    stopScan();
    $("unknownText").textContent = "Gescannter Inhalt: " + qrText;
    $("unknownDialog").showModal();
    return;
  }

  currentItem = item;
  stopScan();
  openQuantityDialog(item);
}

function openQuantityDialog(item) {
  $("dialogTitle").textContent = item.name;
  $("dialogMeta").textContent = item.place + " · Mindestbestand: " + item.min + " " + item.unit + " · QR: " + item.qr;
  $("qtyInput").value = item.qty;
  $("decision").textContent = "";
  $("qtyDialog").showModal();
  $("qtyInput").focus();
  $("qtyInput").select();
}

function saveQuantity() {
  if (!currentItem) return;
  currentItem.qty = Math.max(0, Number($("qtyInput").value || 0));
  saveItems();
  const missing = Math.max(0, currentItem.min - currentItem.qty);
  if (missing > 0) {
    $("decision").textContent = currentItem.name + " kommt auf den Einkaufszettel. Es fehlen " + missing + " " + currentItem.unit + ".";
    setStatus("Einkauf nötig", "warn");
  } else {
    $("decision").textContent = currentItem.name + " ist ausreichend vorhanden.";
    setStatus("genug da", "good");
  }
  render();
  setTimeout(() => {
    if ($("qtyDialog").open) $("qtyDialog").close();
  }, 800);
}

function addItem() {
  const name = $("newName").value.trim();
  if (!name) return;

  const base = slugify(name);
  let qr = "vorrat:" + base;
  let counter = 2;
  while (items.some((item) => normalizeQr(item.qr) === normalizeQr(qr))) {
    qr = "vorrat:" + base + "_" + counter;
    counter += 1;
  }

  items.push({
    name,
    place: $("newPlace").value,
    unit: $("newUnit").value.trim() || "Stück",
    min: Math.max(0, Number($("newMin").value || 0)),
    qty: 0,
    qr
  });

  saveItems();
  $("newName").value = "";
  $("newUnit").value = "Stück";
  $("newMin").value = "1";
  setStatus("Artikel gespeichert", "good");
  render();
}

function slugify(value) {
  return value.toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "artikel";
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  }[char]));
}

function render() {
  renderShopping();
  renderStock();
  renderItems();
}

function renderShopping() {
  const shopping = items.filter((item) => item.qty < item.min);
  $("shoppingCount").textContent = shopping.length;
  if (!shopping.length) {
    $("shoppingList").innerHTML = `<div class="card"><strong>Alles da.</strong><p class="muted">Der Einkaufszettel ist leer.</p></div>`;
    return;
  }

  $("shoppingList").innerHTML = shopping.map((item) => {
    const missing = item.min - item.qty;
    return `<article class="row">
      <div class="row-header">
        <div>
          <div class="row-title">${escapeHtml(item.name)}</div>
          <div class="row-sub">${escapeHtml(item.place)} · ${missing} ${escapeHtml(item.unit)} nachkaufen</div>
        </div>
        <span class="badge warn">fehlt</span>
      </div>
    </article>`;
  }).join("");
}

function renderStock() {
  const filter = $("placeFilter").value;
  const visible = items.filter((item) => filter === "all" || item.place === filter);
  $("stockList").innerHTML = visible.map((item) => rowHtml(item, true)).join("");
}

function renderItems() {
  $("itemList").innerHTML = items.map((item) => rowHtml(item, false)).join("");
}

function rowHtml(item, withProgress) {
  const ratio = item.min === 0 ? 100 : Math.min(100, Math.round((item.qty / item.min) * 100));
  const isLow = item.qty < item.min;
  return `<article class="row">
    <div class="row-header">
      <div>
        <div class="row-title">${escapeHtml(item.name)}</div>
        <div class="row-sub">${escapeHtml(item.place)} · ${item.qty}/${item.min} ${escapeHtml(item.unit)}</div>
        <div class="row-sub">QR: ${escapeHtml(item.qr)}</div>
      </div>
      <span class="badge ${isLow ? "warn" : "good"}">${isLow ? "kaufen" : "OK"}</span>
    </div>
    ${withProgress ? `<div class="progress" aria-label="Bestand"><span style="width:${ratio}%"></span></div>` : ""}
  </article>`;
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("service-worker.js").catch(() => {});
  }
}

document.querySelectorAll(".tab").forEach((button) => {
  button.addEventListener("click", () => showView(button.dataset.view));
});

$("startScanBtn").addEventListener("click", startScan);
$("stopScanBtn").addEventListener("click", stopScan);
$("manualScanBtn").addEventListener("click", () => handleQr($("manualQr").value));
$("manualQr").addEventListener("keydown", (event) => {
  if (event.key === "Enter") handleQr($("manualQr").value);
});
$("saveQtyBtn").addEventListener("click", saveQuantity);
$("cancelDialogBtn").addEventListener("click", () => $("qtyDialog").close());
$("closeUnknownBtn").addEventListener("click", () => $("unknownDialog").close());
$("addItemBtn").addEventListener("click", addItem);
$("placeFilter").addEventListener("change", render);

registerServiceWorker();
render();
