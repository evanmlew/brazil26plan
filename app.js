const fallbackData = {
  legs: [
    { id: "sao-paulo", number: "01", name: "São Paulo", dates: "Jul 10–11", coordinates: [-46.6333, -23.5505], image: "assets/sao-paulo-bridge.jpg", description: "Land, reset, and eat our way through the enormous, restless city.", link: "sao-paulo-walk.html" },
    { id: "amazon", number: "02", name: "Rio Cristalino", dates: "Jul 12–15", coordinates: [-55.918, -9.591], image: "assets/amazon-reflection.jpg", description: "Clear water, canopy trails, and three days without a cell signal.", link: "#" },
    { id: "pantanal", number: "03", name: "Caiman Pantanal", dates: "Jul 16–19", coordinates: [-56.633, -19.033], image: "assets/wildlife-jabiru.jpg", description: "Open wetland, cold dawns, and the long patient search for a jaguar.", link: "#" },
    { id: "rio", number: "04", name: "Rio de Janeiro", dates: "Jul 20–22", coordinates: [-43.1729, -22.9068], image: "assets/rio-sugarloaf-bay.jpg", description: "Sugarloaf, tiled stairways, beach light, and a soft landing home.", link: "#" }
  ],
  wildlife: [
    ["Jaguar", "Mammal", "Pantanal", "assets/wildlife-jaguar.jpg"], ["Hyacinth macaw", "Bird", "Pantanal", "assets/wildlife-hyacinth-macaw.jpg"], ["Giant river otter", "Mammal", "Amazon", "assets/wildlife-giant-otter.jpg"], ["Yacare caiman", "Reptile", "Pantanal", "assets/wildlife-yacare-caiman.jpg"], ["Jabiru", "Bird", "Pantanal", "assets/wildlife-jabiru.jpg"], ["Capybara", "Mammal", "Pantanal", "assets/wildlife-capybara.jpg"], ["Toco toucan", "Bird", "Amazon", "assets/wildlife-toco-toucan.jpg"], ["Red-and-green macaw", "Bird", "Amazon", "assets/wildlife-red-green-macaw.jpg"]
  ]
};

let data = fallbackData;
let map;
let journeyMarkers = [];
let wildlifeMarkers = [];

const $ = (selector) => document.querySelector(selector);
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[char]));

async function loadData() {
  try {
    const [tripResponse, catalogResponse, editsResponse] = await Promise.all([
      fetch("data/trip.json"),
      fetch("data/photo-catalog.json"),
      fetch("data/photo-edits.json")
    ]);
    if (!tripResponse.ok) throw new Error(`Could not load trip data (${tripResponse.status})`);
    data = await tripResponse.json();
    if (catalogResponse.ok) {
      const catalog = await catalogResponse.json();
      const edits = editsResponse.ok ? (await editsResponse.json()).photos || {} : {};
      data.photos = catalog.photos.map((photo) => ({ ...photo, ...(edits[photo.id] || {}) }));
    }
  } catch (error) {
    console.warn("Using embedded trip data.", error);
  }
  renderStories();
  renderWildlife();
  watchStories();
  initMap();
}

function renderStories() {
  $("#story-list").innerHTML = data.legs.map((leg, index) => `
    <article class="story${index === 0 ? " is-active" : ""}" data-leg="${escapeHtml(leg.id)}">
      <button type="button" aria-label="Show ${escapeHtml(leg.name)} on the map">
        <span class="story-number">${escapeHtml(leg.number)}</span>
        <span><h3>${escapeHtml(leg.name)}</h3><span class="story-meta">${escapeHtml(leg.dates)}</span><p>${escapeHtml(leg.description)}</p></span>
      </button>
    </article>`).join("");
  document.querySelectorAll(".story").forEach((story) => story.addEventListener("click", () => selectLeg(story.dataset.leg, true)));
}

function renderWildlife(filter = "all") {
  const sightings = data.wildlife.filter((animal) => filter === "all" || animal[1] === filter);
  $("#wildlife-grid").innerHTML = sightings.map(([name, taxon, place, image]) => `
    <article class="animal-card"><img src="${escapeHtml(image)}" alt="${escapeHtml(name)}" loading="lazy"><div class="animal-card-copy">
      <span class="taxon">${escapeHtml(taxon)} · ${escapeHtml(place)}</span><h3>${escapeHtml(name)}</h3><p>One to watch for on the ${escapeHtml(place.toLowerCase())} leg.</p>
    </div></article>`).join("");
}

function initMap() {
  if (!window.maplibregl) {
    $("#map-status").textContent = "Map unavailable — use the stories below.";
    return;
  }
  map = new maplibregl.Map({
    container: "map",
    style: "https://tiles.openfreemap.org/styles/bright",
    center: [-51, -15],
    zoom: 3.3,
    minZoom: 2.5,
    attributionControl: true
  });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
  map.on("load", () => {
    $("#map-status").textContent = "Tap a pin or scroll the stories.";
    const route = data.legs.map((leg) => leg.coordinates);
    map.addSource("route", { type: "geojson", data: { type: "Feature", geometry: { type: "LineString", coordinates: route } } });
    map.addLayer({ id: "route-line", type: "line", source: "route", paint: { "line-color": "#f04e45", "line-width": 3, "line-dasharray": [1, 1.5] } });
    data.legs.forEach(addJourneyMarker);
    data.wildlife.forEach((animal, index) => addWildlifeMarker(animal, index));
    selectLeg(data.legs[0].id, false);
  });
}

function addJourneyMarker(leg, index) {
  const element = document.createElement("button");
  element.className = "journey-pin";
  element.type = "button";
  element.textContent = leg.number;
  element.setAttribute("aria-label", leg.name);
  const marker = new maplibregl.Marker({ element }).setLngLat(leg.coordinates).addTo(map);
  marker.getElement().addEventListener("click", () => selectLeg(leg.id, true));
  journeyMarkers.push(marker);
}

function addWildlifeMarker(animal, index) {
  const [name, taxon, place, image] = animal;
  const element = document.createElement("button");
  element.className = `wildlife-pin taxon-${taxon.toLowerCase()}`;
  element.type = "button";
  element.setAttribute("aria-label", `${name} sighting`);
  const marker = new maplibregl.Marker({ element }).setLngLat(data.legs.find((leg) => leg.name.includes(place) || (place === "Amazon" && leg.id === "amazon") || (place === "Pantanal" && leg.id === "pantanal")).coordinates).addTo(map);
  marker.getElement().addEventListener("click", () => new maplibregl.Popup({ offset: 12 }).setLngLat(marker.getLngLat()).setHTML(`<div class="popup"><img src="${escapeHtml(image)}" alt=""><div class="popup-copy"><h3>${escapeHtml(name)}</h3><p>${escapeHtml(taxon)} · ${escapeHtml(place)}</p></div></div>`).addTo(map));
  wildlifeMarkers.push(marker);
}

function selectLeg(id, fly) {
  const leg = data.legs.find((item) => item.id === id);
  if (!leg || !map) return;
  document.querySelectorAll(".story").forEach((story) => story.classList.toggle("is-active", story.dataset.leg === id));
  journeyMarkers.forEach((marker, index) => marker.getElement().classList.toggle("is-active", data.legs[index].id === id));
  if (fly) map.flyTo({ center: leg.coordinates, zoom: 7, essential: true, duration: 1500 });
}

function watchStories() {
  const observer = new IntersectionObserver((entries) => {
    const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (visible && map) selectLeg(visible.target.dataset.leg, true);
  }, { threshold: [0.45, 0.7], rootMargin: "-18% 0px -38% 0px" });
  document.querySelectorAll(".story").forEach((story) => observer.observe(story));
}

function showLayer(layer) {
  document.querySelectorAll("[data-layer]").forEach((button) => button.classList.toggle("is-active", button.dataset.layer === layer));
  journeyMarkers.forEach((marker) => marker.getElement().classList.toggle("is-hidden", layer !== "journey"));
  wildlifeMarkers.forEach((marker) => marker.getElement().classList.toggle("is-hidden", layer !== "wildlife"));
}

document.querySelectorAll("[data-layer]").forEach((button) => button.addEventListener("click", () => showLayer(button.dataset.layer)));
document.querySelectorAll("[data-taxon]").forEach((button) => button.addEventListener("click", () => {
  document.querySelectorAll("[data-taxon]").forEach((item) => item.classList.toggle("is-active", item === button));
  renderWildlife(button.dataset.taxon);
}));
loadData();
