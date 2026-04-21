"""
Real-world inspired city graph dataset (Indian cities)
Nodes: 20 Indian cities with canvas positions
Edges: roads with distance (km) and capacity (tons/day)
"""

CITIES = {
    0:  {"name": "Mumbai",        "x": 120, "y": 420, "type": "warehouse"},
    1:  {"name": "Pune",          "x": 185, "y": 475, "type": "city"},
    2:  {"name": "Nashik",        "x": 200, "y": 345, "type": "city"},
    3:  {"name": "Surat",         "x": 155, "y": 295, "type": "city"},
    4:  {"name": "Ahmedabad",     "x": 165, "y": 210, "type": "city"},
    5:  {"name": "Rajkot",        "x": 95,  "y": 190, "type": "city"},
    6:  {"name": "Vadodara",      "x": 210, "y": 258, "type": "city"},
    7:  {"name": "Indore",        "x": 330, "y": 290, "type": "city"},
    8:  {"name": "Bhopal",        "x": 415, "y": 278, "type": "city"},
    9:  {"name": "Nagpur",        "x": 425, "y": 388, "type": "city"},
    10: {"name": "Hyderabad",     "x": 375, "y": 505, "type": "city"},
    11: {"name": "Bengaluru",     "x": 305, "y": 615, "type": "warehouse"},
    12: {"name": "Chennai",       "x": 430, "y": 618, "type": "city"},
    13: {"name": "Kolkata",       "x": 618, "y": 298, "type": "city"},
    14: {"name": "Delhi",         "x": 368, "y": 128, "type": "warehouse"},
    15: {"name": "Jaipur",        "x": 295, "y": 163, "type": "city"},
    16: {"name": "Lucknow",       "x": 468, "y": 178, "type": "city"},
    17: {"name": "Patna",         "x": 558, "y": 208, "type": "city"},
    18: {"name": "Varanasi",      "x": 508, "y": 238, "type": "city"},
    19: {"name": "Visakhapatnam", "x": 518, "y": 475, "type": "city"},
}

# Edges: (node1, node2, distance_km, capacity_tons_per_day)
EDGES = [
    (0,  1,  150, 800),
    (0,  2,  170, 600),
    (0,  3,  280, 500),
    (1,  2,  210, 400),
    (1,  10, 570, 300),
    (2,  6,  220, 450),
    (3,  6,  130, 700),
    (4,  5,  220, 350),
    (4,  6,  110, 600),
    (4,  15, 670, 400),
    (5,  3,  320, 200),
    (6,  7,  400, 500),
    (7,  8,  190, 600),
    (7,  15, 500, 300),
    (8,  9,  350, 400),
    (8,  16, 580, 350),
    (9,  10, 510, 450),
    (9,  18, 430, 300),
    (9,  19, 540, 250),
    (10, 11, 570, 500),
    (10, 12, 630, 400),
    (10, 19, 630, 300),
    (11, 12, 350, 600),
    (12, 19, 800, 200),
    (13, 17, 560, 400),
    (13, 19, 700, 250),
    (14, 15, 270, 700),
    (14, 16, 550, 600),
    (15, 7,  500, 300),
    (16, 17, 250, 500),
    (16, 18, 310, 450),
    (17, 13, 560, 400),
    (18, 13, 680, 300),
    (2,  7,  490, 250),
    (1,  11, 850, 200),
]


def get_adj(use_capacity=False):
    """Adjacency list. weight = distance or capacity."""
    n = len(CITIES)
    adj = {i: [] for i in range(n)}
    for u, v, dist, cap in EDGES:
        w = cap if use_capacity else dist
        adj[u].append((v, w, dist, cap))
        adj[v].append((u, w, dist, cap))
    return adj


def get_graph_data():
    """JSON-serializable graph for frontend canvas."""
    return {
        "nodes": [
            {"id": k, "name": v["name"],
             "x": v["x"], "y": v["y"], "type": v["type"]}
            for k, v in CITIES.items()
        ],
        "edges": [
            {"from": u, "to": v, "distance": d, "capacity": c,
             "fromName": CITIES[u]["name"], "toName": CITIES[v]["name"]}
            for u, v, d, c in EDGES
        ]
    }
