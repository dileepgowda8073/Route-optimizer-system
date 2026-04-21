"""
Flask REST API — Route Optimization System
Open browser at: http://localhost:5000
"""
import os
import traceback
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

from city_data import CITIES, get_adj, get_graph_data
from dijkstra  import dijkstra
from mst       import prims_mst
from tsp       import tsp_nearest_neighbor
from maxflow   import edmonds_karp

FRONTEND = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'frontend'))

# NO static_folder — we serve files manually to avoid routing conflicts
app = Flask(__name__)
CORS(app)


# ── Helper ─────────────────────────────────────────────
def ok(data):
    return jsonify({"status": "success", "data": data})

def err(msg, code=400):
    return jsonify({"status": "error", "message": msg}), code


# ── Global error handlers (always return JSON) ─────────
@app.errorhandler(404)
def not_found(e):
    return jsonify({"status": "error", "message": "Not found"}), 404

@app.errorhandler(405)
def method_not_allowed(e):
    return jsonify({"status": "error", "message": "Method not allowed"}), 405

@app.errorhandler(500)
def server_error(e):
    return jsonify({"status": "error", "message": str(e)}), 500

@app.errorhandler(Exception)
def handle_exception(e):
    return jsonify({"status": "error", "message": str(e),
                    "trace": traceback.format_exc()}), 500


# ── Frontend static files ──────────────────────────────
@app.route("/")
def index():
    return send_from_directory(FRONTEND, "index.html")

@app.route("/styles.css")
def styles():
    return send_from_directory(FRONTEND, "styles.css")

@app.route("/app.js")
def appjs():
    return send_from_directory(FRONTEND, "app.js")


# ── API Routes ─────────────────────────────────────────
@app.route("/api/graph", methods=["GET"])
def graph():
    return ok(get_graph_data())


@app.route("/api/dijkstra", methods=["POST"])
def api_dijkstra():
    body   = request.get_json(force=True, silent=True) or {}
    source = body.get("source")
    target = body.get("target")

    if source is None or target is None:
        return err("source and target are required")
    source, target = int(source), int(target)
    if source not in CITIES or target not in CITIES:
        return err("Invalid node IDs")
    if source == target:
        return err("Source and target must be different")

    adj    = get_adj()
    result = dijkstra(source, target, adj)

    if result["distance"] == -1:
        return err(f"No path between {CITIES[source]['name']} and {CITIES[target]['name']}")

    result["sourceName"] = CITIES[source]["name"]
    result["targetName"] = CITIES[target]["name"]
    result["pathNames"]  = [CITIES[n]["name"] for n in result["path"]]
    return ok(result)


@app.route("/api/mst", methods=["POST"])
def api_mst():
    adj    = get_adj()
    result = prims_mst(adj)

    named = []
    for (u, v, dist, cap) in result["mst_edges"]:
        named.append({"from": u, "to": v, "distance": dist, "capacity": cap,
                       "fromName": CITIES[u]["name"], "toName": CITIES[v]["name"]})
    result["mst_edges_named"] = named
    return ok(result)


@app.route("/api/tsp", methods=["POST"])
def api_tsp():
    body  = request.get_json(force=True, silent=True) or {}
    start = body.get("start")
    stops = body.get("stops", [])

    if start is None:
        return err("start node is required")
    if not stops or len(stops) < 2:
        return err("At least 2 stops required")

    start = int(start)
    stops = [int(s) for s in stops]

    if start not in CITIES:
        return err("Invalid start node")

    adj    = get_adj()
    result = tsp_nearest_neighbor(start, stops, adj, CITIES)
    result["startName"] = CITIES[start]["name"]
    return ok(result)


@app.route("/api/maxflow", methods=["POST"])
def api_maxflow():
    body   = request.get_json(force=True, silent=True) or {}
    source = body.get("source")
    sink   = body.get("sink")

    if source is None or sink is None:
        return err("source and sink are required")
    source, sink = int(source), int(sink)
    if source not in CITIES or sink not in CITIES:
        return err("Invalid node IDs")
    if source == sink:
        return err("Source and sink must be different")

    adj    = get_adj()
    result = edmonds_karp(source, sink, adj)

    result["sourceName"] = CITIES[source]["name"]
    result["sinkName"]   = CITIES[sink]["name"]

    for fe in result["flow_edges"]:
        fe["fromName"] = CITIES[fe["from"]]["name"]
        fe["toName"]   = CITIES[fe["to"]]["name"]
    for be in result["bottleneck_edges"]:
        be["fromName"] = CITIES[be["from"]]["name"]
        be["toName"]   = CITIES[be["to"]]["name"]

    return ok(result)


@app.route("/api/optimize", methods=["POST"])
def api_optimize():
    body   = request.get_json(force=True, silent=True) or {}
    source = int(body.get("source", 0))
    target = int(body.get("target", 12))

    adj  = get_adj()
    dijk = dijkstra(source, target, adj)
    mst  = prims_mst(adj)
    tsp  = tsp_nearest_neighbor(source, list(CITIES.keys()), adj, CITIES)
    mf   = edmonds_karp(source, target, adj)

    # Add pathNames if path found
    if dijk["distance"] != -1:
        dijk["pathNames"] = [CITIES[n]["name"] for n in dijk["path"]]

    report = {
        "summary": {
            "shortestPath":    {"distance_km": dijk["distance"],
                                "algorithm": "Dijkstra O(E log V)"},
            "deliveryRoute":   {"total_km": tsp["total_distance"],
                                "algorithm": "TSP Nearest Neighbor O(V²)"},
            "networkDesign":   {"mst_cost_km": mst["total_cost"],
                                "roads_needed": mst["num_edges"],
                                "algorithm": "Prim's MST O(E log V)"},
            "capacityAnalysis":{"max_flow_tons_per_day": mf["max_flow"],
                                "bottlenecks": len(mf["bottleneck_edges"]),
                                "algorithm": "Edmonds-Karp O(VE²)"},
        },
        "costEstimate": {
            "road_construction_cost_cr":  round(mst["total_cost"] * 0.5, 1),
            "delivery_fuel_cost_rs":      round(tsp["total_distance"] * 12, 0),
            "daily_revenue_potential_cr": round(mf["max_flow"] * 0.002, 2),
        },
        "dijkstra": dijk,
        "mst":      mst,
        "tsp":      tsp,
        "maxflow":  mf,
    }
    return ok(report)


# ── Run ────────────────────────────────────────────────
if __name__ == "__main__":
    print("\n🚀  Route Optimization System")
    print("📍  Open browser at: http://localhost:5000\n")
    app.run(debug=True, port=5000, use_reloader=False)
