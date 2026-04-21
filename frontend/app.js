/* ═══════════════════════════════════════════════════════
   Route Optimization System — Main App (Part 1)
   Canvas rendering + Graph state
═══════════════════════════════════════════════════════ */

const API = "";   // endpoints already include /api/ prefix

// ── State ──────────────────────────────────────────────
const state = {
  nodes: [], edges: [],
  currentAlgo: "dijkstra",
  result: null,
  showAllEdges: true,
  animFrame: null,
  animProgress: 0,
  highlightEdges: [],   // [{from,to,color}]
  highlightNodes: [],   // [{id,color}]
  selectedStops: new Set(),
  activeSource: 0,      // currently selected source node
  activeTarget: 12,     // currently selected target node
};

// ── Canvas ─────────────────────────────────────────────
const canvas  = document.getElementById("graph-canvas");
const ctx     = canvas.getContext("2d");
let W = 0, H = 0;
const PAD = 70;   // padding from canvas edges

function resize() {
  const area = document.getElementById("canvas-area");
  W = canvas.width  = area.clientWidth;
  H = canvas.height = area.clientHeight;
  draw();
}
window.addEventListener("resize", resize);

// ── Color map ──────────────────────────────────────────
const COLORS = {
  dijkstra: "#4f9eff",
  tsp:      "#00e57a",
  mst:      "#ffd166",
  maxflow:  "#ff4f6e",
  optimize: "#c77dff",
};

// ── Dynamic auto-fit scaling ───────────────────────────
function getMapBounds() {
  if (!state.nodes.length) return { minX:0, maxX:1, minY:0, maxY:1 };
  const xs = state.nodes.map(n => n.x);
  const ys = state.nodes.map(n => n.y);
  return {
    minX: Math.min(...xs), maxX: Math.max(...xs),
    minY: Math.min(...ys), maxY: Math.max(...ys),
  };
}

function nx(node) {
  const { minX, maxX } = getMapBounds();
  const scale = Math.min(
    (W - PAD * 2) / (maxX - minX),
    (H - PAD * 2) / (getMapBounds().maxY - getMapBounds().minY)
  );
  const totalW = (maxX - minX) * scale;
  const offsetX = (W - totalW) / 2;
  return (node.x - minX) * scale + offsetX;
}

function ny(node) {
  const { minY, maxY } = getMapBounds();
  const { minX, maxX } = getMapBounds();
  const scale = Math.min(
    (W - PAD * 2) / (maxX - minX),
    (H - PAD * 2) / (maxY - minY)
  );
  const totalH = (maxY - minY) * scale;
  const offsetY = (H - totalH) / 2;
  return (node.y - minY) * scale + offsetY;
}


// ══════════════════════════════════════════════════════
//  DRAW
// ══════════════════════════════════════════════════════
function draw(animProg = 1) {
  ctx.clearRect(0, 0, W, H);

  // Background grid
  drawGrid();

  // All edges (dim when showing result)
  if (state.showAllEdges) {
    for (const e of state.edges) {
      const a = state.nodes[e.from], b = state.nodes[e.to];
      drawEdge(nx(a), ny(a), nx(b), ny(b), "rgba(255,255,255,0.06)", 1, false);
    }
  }

  // Highlighted (result) edges
  for (let i = 0; i < state.highlightEdges.length; i++) {
    const he = state.highlightEdges[i];
    const a  = state.nodes[he.from], b = state.nodes[he.to];
    if (!a || !b) continue;
    const prog = Math.min(1, animProg * state.highlightEdges.length - i);
    if (prog <= 0) continue;
    drawEdge(nx(a), ny(a), nx(b), ny(b), he.color, 3, true, prog);
  }

  // Nodes
  for (const node of state.nodes) {
    drawNode(node, animProg);
  }
}

function drawGrid() {
  ctx.strokeStyle = "rgba(255,255,255,0.03)";
  ctx.lineWidth = 1;
  const step = 50;
  for (let x = 0; x < W; x += step) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y < H; y += step) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
}

function drawEdge(x1, y1, x2, y2, color, width, glow, prog = 1) {
  const ex = x1 + (x2 - x1) * prog;
  const ey = y1 + (y2 - y1) * prog;
  ctx.save();
  if (glow) {
    ctx.shadowColor = color;
    ctx.shadowBlur  = 10;
  }
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(ex, ey);
  ctx.strokeStyle = color;
  ctx.lineWidth   = width;
  ctx.stroke();
  ctx.restore();

  // Arrowhead at end if animated edge
  if (glow && prog >= 1) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const len = 8;
    ctx.save();
    ctx.fillStyle = color;
    ctx.translate(x2, y2);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-len, -len / 2);
    ctx.lineTo(-len,  len / 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawNode(node, animProg) {
  const x = nx(node), y = ny(node);
  const isSource  = node.id === state.activeSource;
  const isTarget  = node.id === state.activeTarget;
  const isWarehouse = node.type === "warehouse" || isSource;
  const r = (isWarehouse || isSource || isTarget) ? 14 : 10;

  // Active SOURCE — glowing purple ring
  if (isSource) {
    ctx.save();
    ctx.shadowColor = "#c77dff";
    ctx.shadowBlur  = 30;
    ctx.beginPath();
    ctx.arc(x, y, r + 8, 0, Math.PI * 2);
    ctx.strokeStyle = "#c77dff";
    ctx.lineWidth   = 2.5;
    ctx.stroke();
    ctx.restore();
    // Pulsing label badge
    ctx.save();
    ctx.fillStyle = "#c77dff";
    ctx.font = "bold 9px Inter";
    ctx.textAlign = "center";
    ctx.fillText("WAREHOUSE", x, y - r - 14);
    ctx.restore();
  }

  // Active TARGET — glowing red ring
  if (isTarget && isTarget !== isSource) {
    ctx.save();
    ctx.shadowColor = "#ff4f6e";
    ctx.shadowBlur  = 25;
    ctx.beginPath();
    ctx.arc(x, y, r + 8, 0, Math.PI * 2);
    ctx.strokeStyle = "#ff4f6e";
    ctx.lineWidth   = 2.5;
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.fillStyle = "#ff4f6e";
    ctx.font = "bold 9px Inter";
    ctx.textAlign = "center";
    ctx.fillText("DESTINATION", x, y - r - 14);
    ctx.restore();
  }

  // Algorithm result highlight ring
  const hn = state.highlightNodes.find(h => h.id === node.id);
  if (hn && animProg >= 1) {
    ctx.save();
    ctx.shadowColor = hn.color;
    ctx.shadowBlur  = 20;
    ctx.beginPath();
    ctx.arc(x, y, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = hn.color;
    ctx.lineWidth   = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Node circle
  ctx.save();
  ctx.shadowColor = isSource ? "#c77dff" : isTarget ? "#ff4f6e" : "transparent";
  ctx.shadowBlur  = (isSource || isTarget) ? 18 : 0;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  const grad = ctx.createRadialGradient(x - r/3, y - r/3, 1, x, y, r);
  if (isSource) {
    grad.addColorStop(0, "#e9d5ff");
    grad.addColorStop(1, "#7c3aed");
  } else if (isTarget) {
    grad.addColorStop(0, "#fecdd3");
    grad.addColorStop(1, "#dc2626");
  } else if (isWarehouse) {
    grad.addColorStop(0, "#d8b4fe");
    grad.addColorStop(1, "#7c3aed");
  } else {
    grad.addColorStop(0, "#334155");
    grad.addColorStop(1, "#1e293b");
  }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = isSource ? "#c77dff" : isTarget ? "#ff4f6e" : isWarehouse ? "#c77dff" : "rgba(255,255,255,0.15)";
  ctx.lineWidth = (isSource || isTarget || isWarehouse) ? 2 : 1;
  ctx.stroke();
  ctx.restore();

  // TSP stop highlight
  if (state.selectedStops.has(node.id)) {
    ctx.save();
    ctx.shadowColor = "#00e57a";
    ctx.shadowBlur  = 12;
    ctx.beginPath();
    ctx.arc(x, y, r + 4, 0, Math.PI * 2);
    ctx.strokeStyle = "#00e57a";
    ctx.lineWidth   = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Label
  ctx.fillStyle    = (isSource || isTarget) ? "#ffffff" : "#c4cfe0";
  ctx.font         = `${(isSource || isTarget || isWarehouse) ? "bold " : ""}10px Inter`;
  ctx.textAlign    = "center";
  ctx.textBaseline = "top";
  ctx.fillText(node.name, x, y + r + 4);
}

// ══════════════════════════════════════════════════════
//  Animation
// ══════════════════════════════════════════════════════
function animateResult() {
  if (state.animFrame) cancelAnimationFrame(state.animFrame);
  const duration = 1800;
  const start    = performance.now();
  function step(now) {
    const t = Math.min(1, (now - start) / duration);
    draw(t);
    if (t < 1) state.animFrame = requestAnimationFrame(step);
  }
  state.animFrame = requestAnimationFrame(step);
}

// ══════════════════════════════════════════════════════
//  POPULATE SELECTS
// ══════════════════════════════════════════════════════
function populateSelects() {
  const selectors = ["sel-source", "sel-target", "sel-start"];
  selectors.forEach(id => {
    const sel = document.getElementById(id);
    sel.innerHTML = "";
    state.nodes.forEach(n => {
      const opt = document.createElement("option");
      opt.value = n.id;
      opt.textContent = `${n.name}${n.type === "warehouse" ? " 🏭" : ""}`;
      sel.appendChild(opt);
    });
  });

  // Set defaults
  document.getElementById("sel-source").value = 0;
  document.getElementById("sel-target").value = 12;
  document.getElementById("sel-start").value  = 0;

  // Live map highlight on dropdown change
  document.getElementById("sel-source").onchange = (e) => {
    state.activeSource = +e.target.value;
    draw();
  };
  document.getElementById("sel-target").onchange = (e) => {
    state.activeTarget = +e.target.value;
    draw();
  };
  document.getElementById("sel-start").onchange = (e) => {
    state.activeSource = +e.target.value;
    draw();
  };

  // Stops grid
  const grid = document.getElementById("stops-grid");
  grid.innerHTML = "";
  state.nodes.forEach(n => {
    if (n.type === "city") {
      const chip = document.createElement("button");
      chip.className = "stop-chip";
      chip.textContent = n.name;
      chip.dataset.id = n.id;
      chip.onclick = () => toggleStop(n.id, chip);
      grid.appendChild(chip);
    }
  });
}

function toggleStop(id, chip) {
  if (state.selectedStops.has(id)) {
    state.selectedStops.delete(id);
    chip.classList.remove("selected");
  } else {
    state.selectedStops.add(id);
    chip.classList.add("selected");
  }
  draw();
}

// ══════════════════════════════════════════════════════
//  ALGO SELECTION
// ══════════════════════════════════════════════════════
function selectAlgo(algo) {
  state.currentAlgo = algo;

  // Update tab styles
  ["dijkstra","tsp","mst","maxflow","optimize"].forEach(a => {
    const tab = document.getElementById(`tab-${a}`);
    tab.className = "algo-tab";
    if (a === algo) tab.classList.add(`active-${a}`);
  });

  // Show/hide controls
  const show = id => document.getElementById(id).style.display = "";
  const hide = id => document.getElementById(id).style.display = "none";

  // Reset
  ["source-group","target-group","start-group","stops-group"].forEach(hide);

  const btn = document.getElementById("btn-run");
  const icons = { dijkstra:"🔵", tsp:"🟢", mst:"🟡", maxflow:"🔴", optimize:"⚡" };
  const labels = { dijkstra:"Dijkstra", tsp:"TSP Route", mst:"Min Network (MST)", maxflow:"Max Flow", optimize:"Full Optimization Report" };
  btn.textContent = `${icons[algo]} Run ${labels[algo]}`;
  btn.className = `btn-run btn-${algo}`;

  if (algo === "dijkstra") { show("source-group"); show("target-group"); }
  if (algo === "tsp")      { show("start-group");  show("stops-group"); }
  if (algo === "mst")      { /* no params */ }
  if (algo === "maxflow")  { show("source-group"); show("target-group"); }
  if (algo === "optimize") { show("source-group"); show("target-group"); }
}

// ══════════════════════════════════════════════════════
//  VIEW CONTROLS
// ══════════════════════════════════════════════════════
function setView(mode) {
  state.showAllEdges = (mode === "all");
  document.getElementById("btn-show-all").className    = `toolbar-btn${mode==="all"    ? " active" : ""}`;
  document.getElementById("btn-show-result").className = `toolbar-btn${mode==="result" ? " active" : ""}`;
  draw();
}

function resetView() {
  state.highlightEdges = [];
  state.highlightNodes = [];
  state.result = null;
  document.getElementById("results-body").innerHTML =
    `<div class="results-empty"><div class="results-empty-icon">📊</div><div>Run an algorithm to see results.</div></div>`;
  draw();
}

// ══════════════════════════════════════════════════════
//  LOADING
// ══════════════════════════════════════════════════════
function showLoading(msg) {
  document.getElementById("loading-text").textContent = msg;
  document.getElementById("loading-overlay").classList.add("visible");
}
function hideLoading() {
  document.getElementById("loading-overlay").classList.remove("visible");
}

// ══════════════════════════════════════════════════════
//  RUN ALGORITHM — main dispatcher
// ══════════════════════════════════════════════════════
async function runAlgorithm() {
  const algo = state.currentAlgo;
  showLoading(`Running ${algo.toUpperCase()}…`);
  state.highlightEdges = [];
  state.highlightNodes = [];

  try {
    let data;
    if (algo === "dijkstra") {
      const src = +document.getElementById("sel-source").value;
      const tgt = +document.getElementById("sel-target").value;
      data = await post("/api/dijkstra", { source: src, target: tgt });
      renderDijkstra(data);
    } else if (algo === "mst") {
      data = await post("/api/mst", {});
      renderMST(data);
    } else if (algo === "tsp") {
      const start = +document.getElementById("sel-start").value;
      const stops = state.selectedStops.size >= 2
        ? [...state.selectedStops]
        : state.nodes.map(n => n.id);
      data = await post("/api/tsp", { start, stops });
      renderTSP(data);
    } else if (algo === "maxflow") {
      const src = +document.getElementById("sel-source").value;
      const snk = +document.getElementById("sel-target").value;
      data = await post("/api/maxflow", { source: src, sink: snk });
      renderMaxFlow(data);
    } else if (algo === "optimize") {
      const src = +document.getElementById("sel-source").value;
      const tgt = +document.getElementById("sel-target").value;
      data = await post("/api/optimize", { source: src, target: tgt });
      renderOptimize(data);
    }
    animateResult();
  } catch (e) {
    showError(e.message || "API error — is the Flask server running?");
  } finally {
    hideLoading();
  }
}

async function post(endpoint, body) {
  const res = await fetch(API + endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (json.status !== "success") throw new Error(json.message);
  return json.data;
}

// ══════════════════════════════════════════════════════
//  RESULT RENDERERS
// ══════════════════════════════════════════════════════

// ── Dijkstra ──────────────────────────────────────────
function renderDijkstra(data) {
  const color = COLORS.dijkstra;
  // Highlight path edges
  for (let i = 0; i < data.path.length - 1; i++) {
    state.highlightEdges.push({ from: data.path[i], to: data.path[i+1], color });
  }
  // Highlight nodes
  data.path.forEach((id, idx) => {
    const c = idx === 0 ? "#c77dff" : idx === data.path.length-1 ? "#ff4f6e" : color;
    state.highlightNodes.push({ id, color: c });
  });

  // Path HTML
  const pathHTML = data.pathNames.map((n, i) => {
    const isFirst = i === 0, isLast = i === data.pathNames.length - 1;
    const bg = isFirst ? "#7c3aed" : isLast ? "#dc2626" : "#1d4ed8";
    return `<span class="path-node" style="background:${bg}22;border:1px solid ${bg};color:${isFirst?"#c77dff":isLast?"#ff4f6e":color}">${n}</span>
      ${i < data.pathNames.length-1 ? '<span class="path-arrow">→</span>' : ''}`;
  }).join("");

  document.getElementById("results-body").innerHTML = `
    <div class="result-card">
      <div class="result-card-header">
        <div class="result-algo-icon" style="background:${color}22;color:${color}">🔵</div>
        <div>
          <div class="result-algo-label" style="color:${color}">Dijkstra's Algorithm</div>
          <div style="font-size:10px;color:var(--text-muted)">Single Source Shortest Path · O(E log V)</div>
        </div>
      </div>
      <div class="result-card-body">
        <div class="metric-row">
          <span class="metric-label">Shortest Distance</span>
          <span class="metric-value" style="color:${color}">${data.distance} km</span>
        </div>
        <div class="metric-row">
          <span class="metric-label">Hops (Cities)</span>
          <span class="metric-value" style="color:${color}">${data.path.length}</span>
        </div>
        <div class="metric-row">
          <span class="metric-label">From → To</span>
          <span class="metric-value" style="font-size:10px;color:var(--text-secondary)">${data.sourceName} → ${data.targetName}</span>
        </div>
        <div style="margin-top:10px;font-size:10px;color:var(--text-muted);margin-bottom:4px">Optimal Path</div>
        <div class="path-flow">${pathHTML}</div>
      </div>
    </div>`;
  draw();
}

// ── MST ───────────────────────────────────────────────
function renderMST(data) {
  const color = COLORS.mst;
  data.mst_edges.forEach(([u, v]) => {
    state.highlightEdges.push({ from: u, to: v, color });
  });
  state.nodes.forEach(n => state.highlightNodes.push({ id: n.id, color }));

  const edgeRows = data.mst_edges_named.slice(0,8).map(e =>
    `<div class="metric-row">
      <span class="metric-label" style="font-size:10px">${e.fromName} → ${e.toName}</span>
      <span class="metric-value" style="color:${color};font-size:11px">${e.distance} km</span>
    </div>`
  ).join("") + (data.mst_edges_named.length > 8 ? `<div style="font-size:10px;color:var(--text-muted);padding:4px 0">…and ${data.mst_edges_named.length-8} more edges</div>` : "");

  document.getElementById("results-body").innerHTML = `
    <div class="result-card">
      <div class="result-card-header">
        <div class="result-algo-icon" style="background:${color}22;color:${color}">🟡</div>
        <div>
          <div class="result-algo-label" style="color:${color}">Prim's MST Algorithm</div>
          <div style="font-size:10px;color:var(--text-muted)">Minimum Spanning Tree · O(E log V)</div>
        </div>
      </div>
      <div class="result-card-body">
        <div class="metric-row">
          <span class="metric-label">Total Road Cost</span>
          <span class="metric-value" style="color:${color}">${data.total_cost} km</span>
        </div>
        <div class="metric-row">
          <span class="metric-label">Roads in MST</span>
          <span class="metric-value" style="color:${color}">${data.num_edges}</span>
        </div>
        <div class="metric-row">
          <span class="metric-label">Construction Cost</span>
          <span class="metric-value" style="color:${color}">₹${(data.total_cost*0.5).toFixed(0)} Cr</span>
        </div>
        <div style="margin-top:10px;font-size:10px;color:var(--text-muted);margin-bottom:4px">MST Edges</div>
        ${edgeRows}
      </div>
    </div>`;
  draw();
}

// ── TSP ───────────────────────────────────────────────
function renderTSP(data) {
  const color = COLORS.tsp;
  data.edges.forEach(([u, v]) => {
    state.highlightEdges.push({ from: u, to: v, color });
  });
  data.tour.forEach(id => state.highlightNodes.push({ id, color }));

  const tourHTML = data.tour_names.map((n, i) =>
    `<span class="path-node" style="background:${color}22;border:1px solid ${color}44;color:${color}">${i+1}. ${n}</span>`
  ).join(' <span class="path-arrow">→</span> ');

  document.getElementById("results-body").innerHTML = `
    <div class="result-card">
      <div class="result-card-header">
        <div class="result-algo-icon" style="background:${color}22;color:${color}">🟢</div>
        <div>
          <div class="result-algo-label" style="color:${color}">TSP Nearest Neighbor</div>
          <div style="font-size:10px;color:var(--text-muted)">Multi-Stop Delivery · O(V²)</div>
        </div>
      </div>
      <div class="result-card-body">
        <div class="metric-row">
          <span class="metric-label">Total Tour Distance</span>
          <span class="metric-value" style="color:${color}">${data.total_distance} km</span>
        </div>
        <div class="metric-row">
          <span class="metric-label">Delivery Stops</span>
          <span class="metric-value" style="color:${color}">${data.tour.length - 1}</span>
        </div>
        <div class="metric-row">
          <span class="metric-label">Est. Fuel Cost</span>
          <span class="metric-value" style="color:${color}">₹${(data.total_distance * 12).toFixed(0)}</span>
        </div>
        <div style="margin-top:10px;font-size:10px;color:var(--text-muted);margin-bottom:6px">Delivery Order</div>
        <div class="path-flow" style="font-size:10px">${tourHTML}</div>
      </div>
    </div>`;
  draw();
}

// ── Max Flow ──────────────────────────────────────────
function renderMaxFlow(data) {
  const color = COLORS.maxflow;
  data.flow_edges.forEach(fe => {
    state.highlightEdges.push({ from: fe.from, to: fe.to, color });
  });

  const maxCap = Math.max(...data.flow_edges.map(f => f.capacity), 1);
  const barRows = data.flow_edges.slice(0, 8).map(fe => `
    <div class="mini-bar-row">
      <span class="mini-bar-label">${fe.fromName}→${fe.toName}</span>
      <div class="mini-bar-track">
        <div class="mini-bar-fill" style="width:${fe.utilization}%;background:${color}"></div>
      </div>
      <span class="mini-bar-val">${fe.flow}t</span>
    </div>`).join("");

  document.getElementById("results-body").innerHTML = `
    <div class="result-card">
      <div class="result-card-header">
        <div class="result-algo-icon" style="background:${color}22;color:${color}">🔴</div>
        <div>
          <div class="result-algo-label" style="color:${color}">Edmonds-Karp Max Flow</div>
          <div style="font-size:10px;color:var(--text-muted)">Capacity Analysis · O(VE²)</div>
        </div>
      </div>
      <div class="result-card-body">
        <div class="metric-row">
          <span class="metric-label">Max Flow (tons/day)</span>
          <span class="metric-value" style="color:${color}">${data.max_flow}</span>
        </div>
        <div class="metric-row">
          <span class="metric-label">From → To</span>
          <span class="metric-value" style="font-size:10px;color:var(--text-secondary)">${data.sourceName} → ${data.sinkName}</span>
        </div>
        <div class="metric-row">
          <span class="metric-label">Augmenting Paths</span>
          <span class="metric-value" style="color:${color}">${data.num_paths}</span>
        </div>
        <div class="metric-row">
          <span class="metric-label">Bottleneck Edges</span>
          <span class="metric-value" style="color:#ff4f6e">${data.bottleneck_edges.length}</span>
        </div>
        <div style="margin-top:10px;font-size:10px;color:var(--text-muted);margin-bottom:6px">Edge Utilization</div>
        <div class="mini-bar-chart">${barRows}</div>
      </div>
    </div>`;
  draw();
}

// ── Optimize (Full Report) ────────────────────────────
function renderOptimize(data) {
  const s = data.summary;
  // Overlay all 4 algorithm results
  if (data.dijkstra.path) {
    for (let i = 0; i < data.dijkstra.path.length - 1; i++)
      state.highlightEdges.push({ from: data.dijkstra.path[i], to: data.dijkstra.path[i+1], color: COLORS.dijkstra });
  }
  data.mst.mst_edges.forEach(([u,v]) =>
    state.highlightEdges.push({ from: u, to: v, color: COLORS.mst }));
  data.maxflow.flow_edges.forEach(fe =>
    state.highlightEdges.push({ from: fe.from, to: fe.to, color: COLORS.maxflow }));
  if (data.tsp.edges)
    data.tsp.edges.forEach(([u,v]) =>
      state.highlightEdges.push({ from: u, to: v, color: COLORS.tsp }));

  document.getElementById("results-body").innerHTML = `
    <div class="result-card">
      <div class="result-card-header">
        <div class="result-algo-icon" style="background:#c77dff22;color:#c77dff">⚡</div>
        <div>
          <div class="result-algo-label" style="color:#c77dff">Full Optimization Report</div>
          <div style="font-size:10px;color:var(--text-muted)">All 4 algorithms combined</div>
        </div>
      </div>
      <div class="result-card-body">
        <div class="metric-row">
          <span class="metric-label" style="color:${COLORS.dijkstra}">🔵 Shortest Path</span>
          <span class="metric-value" style="color:${COLORS.dijkstra}">${s.shortestPath.distance_km} km</span>
        </div>
        <div class="metric-row">
          <span class="metric-label" style="color:${COLORS.tsp}">🟢 TSP Tour</span>
          <span class="metric-value" style="color:${COLORS.tsp}">${s.deliveryRoute.total_km} km</span>
        </div>
        <div class="metric-row">
          <span class="metric-label" style="color:${COLORS.mst}">🟡 MST Cost</span>
          <span class="metric-value" style="color:${COLORS.mst}">${s.networkDesign.mst_cost_km} km</span>
        </div>
        <div class="metric-row">
          <span class="metric-label" style="color:${COLORS.maxflow}">🔴 Max Capacity</span>
          <span class="metric-value" style="color:${COLORS.maxflow}">${s.capacityAnalysis.max_flow_tons_per_day} t/d</span>
        </div>
      </div>
    </div>
    <div class="opt-report">
      <div class="opt-report-title">💰 Cost Optimization Report</div>
      <div class="opt-metric">
        <span>Road Construction</span>
        <span class="opt-metric-val">₹${data.costEstimate.road_construction_cost_cr} Cr</span>
      </div>
      <div class="opt-metric">
        <span>Daily Fuel Cost</span>
        <span class="opt-metric-val">₹${data.costEstimate.delivery_fuel_cost_rs}</span>
      </div>
      <div class="opt-metric">
        <span>Revenue Potential</span>
        <span class="opt-metric-val">₹${data.costEstimate.daily_revenue_potential_cr} Cr/day</span>
      </div>
      <div class="opt-metric">
        <span>Bottleneck Edges</span>
        <span class="opt-metric-val" style="color:#ff4f6e">${s.capacityAnalysis.bottlenecks}</span>
      </div>
      <div class="opt-metric">
        <span>MST Roads Needed</span>
        <span class="opt-metric-val">${s.networkDesign.roads_needed}</span>
      </div>
    </div>`;
  draw();
}

// ── Error display ────────────────────────────────────
function showError(msg) {
  document.getElementById("results-body").innerHTML = `
    <div class="result-card" style="border-color:#ff4f6e44;margin:12px">
      <div class="result-card-body">
        <div style="color:#ff4f6e;font-weight:700;margin-bottom:6px">⚠️ Error</div>
        <div style="color:var(--text-secondary);font-size:12px">${msg}</div>
        <div style="color:var(--text-muted);font-size:11px;margin-top:8px">Make sure Flask is running:<br><code style="color:#ffd166">cd backend && python app.py</code></div>
      </div>
    </div>`;
}

// ══════════════════════════════════════════════════════
//  INIT
// ══════════════════════════════════════════════════════
async function init() {
  resize();

  try {
    const res  = await fetch("/api/graph");
    const json = await res.json();
    state.nodes = json.data.nodes;
    state.edges = json.data.edges;

    populateSelects();
    selectAlgo("dijkstra");
    draw();

    document.getElementById("status-dot").style.background = "#00e57a";
    document.getElementById("status-text").textContent = "API Connected";
  } catch {
    document.getElementById("status-dot").style.background = "#ff4f6e";
    document.getElementById("status-dot").style.boxShadow = "0 0 8px #ff4f6e";
    document.getElementById("status-text").textContent = "API Offline";
    showError("Cannot reach Flask API. Run: cd backend &amp;&amp; python app.py");
  }
}

init();

