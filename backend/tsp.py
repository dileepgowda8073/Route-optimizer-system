"""
TSP Nearest Neighbor Heuristic — Multi-Stop Delivery Route
Time Complexity: O(V²)
Gives ~25% above optimal — fast and practical for delivery systems.
"""


def tsp_nearest_neighbor(start: int, stops: list, adj: dict, cities: dict) -> dict:
    """
    Compute a delivery tour visiting all stops using Nearest Neighbor heuristic.

    Args:
        start:  warehouse/start node ID
        stops:  list of delivery node IDs to visit
        adj:    adjacency list
        cities: city metadata dict

    Returns:
        {
            "tour": [node_ids in visit order],
            "tour_names": [city names in visit order],
            "edges": [(u, v), ...],
            "total_distance": total km,
            "segment_distances": [dist for each hop],
        }
    """
    # Build full distance matrix using BFS/Dijkstra for indirect paths
    all_nodes = [start] + [s for s in stops if s != start]
    dist_matrix = _build_distance_matrix(all_nodes, adj)

    unvisited = set(stops)
    if start in unvisited:
        unvisited.remove(start)

    tour = [start]
    current = start
    total_distance = 0
    segment_distances = []

    while unvisited:
        # Find nearest unvisited node
        nearest = None
        nearest_dist = float('inf')
        for node in unvisited:
            d = dist_matrix.get((current, node), float('inf'))
            if d < nearest_dist:
                nearest_dist = d
                nearest = node

        if nearest is None:
            break

        tour.append(nearest)
        segment_distances.append(nearest_dist)
        total_distance += nearest_dist
        unvisited.remove(nearest)
        current = nearest

    # Return to start (depot)
    return_dist = dist_matrix.get((current, start), 0)
    tour.append(start)
    segment_distances.append(return_dist)
    total_distance += return_dist

    edges = [(tour[i], tour[i + 1]) for i in range(len(tour) - 1)]

    return {
        "tour": tour,
        "tour_names": [cities[n]["name"] for n in tour],
        "edges": edges,
        "total_distance": round(total_distance, 1),
        "segment_distances": [round(d, 1) for d in segment_distances],
    }


def _build_distance_matrix(nodes: list, adj: dict) -> dict:
    """Run Dijkstra from each node to build pairwise distance matrix."""
    import heapq
    n_all = max(adj.keys()) + 1
    matrix = {}

    for src in nodes:
        dist = [float('inf')] * n_all
        dist[src] = 0
        heap = [(0, src)]
        while heap:
            d, u = heapq.heappop(heap)
            if d > dist[u]:
                continue
            for (v, w, road_dist, cap) in adj[u]:
                nd = dist[u] + road_dist
                if nd < dist[v]:
                    dist[v] = nd
                    heapq.heappush(heap, (nd, v))
        for dst in nodes:
            matrix[(src, dst)] = dist[dst]

    return matrix
