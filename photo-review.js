const state = { catalog: [], edits: {}, files: new Map(), objectUrls: [] };
const $ = (selector) => document.querySelector(selector);

async function load() {
  const response = await fetch("data/photo-catalog.json");
  if (!response.ok) throw new Error(`Could not load catalog (${response.status})`);
  const catalog = await response.json();
  state.catalog = catalog.photos;
  const editsResponse = await fetch("data/photo-edits.json");
  if (editsResponse.ok) state.edits = (await editsResponse.json()).photos || {};
  render();
}

function valueFor(photo, field) {
  const edit = state.edits[photo.id] || {};
  return edit[field] ?? photo[field] ?? (field === "tags" ? [] : field === "featured" ? false : "");
}

function render() {
  const grid = $("#photo-grid");
  grid.replaceChildren();
  const photos = [...state.catalog].sort((a, b) => {
    const orderA = state.edits[a.id]?.order ?? Number.MAX_SAFE_INTEGER;
    const orderB = state.edits[b.id]?.order ?? Number.MAX_SAFE_INTEGER;
    return orderA - orderB || a.filename.localeCompare(b.filename);
  });
  photos.forEach((photo) => {
    const card = document.querySelector("#photo-template").content.cloneNode(true);
    const root = card.querySelector(".photo-card");
    const edit = state.edits[photo.id] || {};
    root.dataset.id = photo.id;
    root.querySelector(".filename").textContent = photo.filename;
    root.querySelector(".technical").textContent = `${photo.width} × ${photo.height} · ${photo.latitude?.toFixed(4)}, ${photo.longitude?.toFixed(4)}`;
    const file = state.files.get(photo.filename);
    if (file) {
      const url = URL.createObjectURL(file);
      state.objectUrls.push(url);
      root.querySelector(".preview img").src = url;
      root.querySelector(".preview").classList.add("has-image");
    }
    root.querySelectorAll("[data-field]").forEach((input) => {
      const field = input.dataset.field;
      const value = valueFor(photo, field);
      input.value = field === "tags" ? value.join(", ") : value;
      if (input.type === "checkbox") input.checked = Boolean(value);
      input.addEventListener("input", () => update(photo, field, input));
      input.addEventListener("change", () => update(photo, field, input));
    });
    root.querySelectorAll("[data-move]").forEach((button) => {
      button.addEventListener("click", () => movePhoto(photo.id, Number(button.dataset.move)));
    });
    grid.append(root);
  });
  $("#status").textContent = `${state.catalog.length} photos · ${Object.keys(state.edits).length} with editorial edits`;
}

function movePhoto(photoId, direction) {
  const ordered = [...state.catalog].sort((a, b) => {
    const orderA = state.edits[a.id]?.order ?? Number.MAX_SAFE_INTEGER;
    const orderB = state.edits[b.id]?.order ?? Number.MAX_SAFE_INTEGER;
    return orderA - orderB || a.filename.localeCompare(b.filename);
  });
  const index = ordered.findIndex((photo) => photo.id === photoId);
  const nextIndex = index + direction;
  if (index < 0 || nextIndex < 0 || nextIndex >= ordered.length) return;
  [ordered[index], ordered[nextIndex]] = [ordered[nextIndex], ordered[index]];
  ordered.forEach((photo, position) => {
    state.edits[photo.id] = { ...(state.edits[photo.id] || {}), order: position };
  });
  render();
}

function update(photo, field, input) {
  const edit = state.edits[photo.id] || {};
  const value = input.type === "checkbox"
    ? input.checked
    : field === "tags"
      ? input.value.split(",").map((tag) => tag.trim()).filter(Boolean)
      : input.value;
  if (Array.isArray(value) ? value.length : value) edit[field] = value;
  else delete edit[field];
  if (!Object.keys(edit).length) delete state.edits[photo.id];
  else state.edits[photo.id] = edit;
  $("#status").textContent = `${state.catalog.length} photos · ${Object.keys(state.edits).length} with editorial edits`;
}

function downloadEdits() {
  const blob = new Blob([JSON.stringify({ schemaVersion: 1, photos: state.edits }, null, 2) + "\n"], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "photo-edits.json";
  link.click();
  URL.revokeObjectURL(link.href);
}

$("#folder-input").addEventListener("change", (event) => {
  state.files = new Map([...event.target.files].map((file) => [file.name, file]));
  state.objectUrls.forEach((url) => URL.revokeObjectURL(url));
  state.objectUrls = [];
  render();
});
$("#edits-input").addEventListener("change", async (event) => {
  const [file] = event.target.files;
  if (!file) return;
  const contents = await file.text();
  state.edits = JSON.parse(contents).photos || {};
  render();
});
$("#download-button").addEventListener("click", downloadEdits);
load().catch((error) => { $("#status").textContent = error.message; });
