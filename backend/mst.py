"""
Prim's Algorithm — Minimum Spanning Tree (MST)
Time Complexity: O(E log V) using min-heap
Used for: Minimum infrastructure / network design
"""
import heapq


def prims_mst(adj: dict) -> dict:
    """
    Compute the Minimum Spanning Tree using Prim's algorithm.

    Args:
        adj: adjacency list {node: [(neighbor, weight, dist, cap), ...]}

    Returns:
        {
            "mst_edges": [(u, v, distance), ...],
            "total_cost": total distance of MST,
            "total_capacity": sum of capacities in MST,
        }
    """
    n = max(adj.keys()) + 1
    in_mst = [False] * n
    # min-heap: (edge_weight, u, v, dist, cap)
    heap = [(0, 0, -1, 0, 0)]   # start from node 0
    mst_edges = []
    total_cost = 0
    total_capacity = 0

    while heap and len(mst_edges) < n - 1:
        weight, u, parent, road_dist, cap = heapq.heappop(heap)
        if in_mst[u]:
            continue
        in_mst[u] = True
        if parent != -1:
            mst_edges.append((parent, u, road_dist, cap))
            total_cost += road_dist
            total_capacity += cap

        for (v, w, dist, capacity) in adj[u]:
            if not in_mst[v]:
                heapq.heappush(heap, (dist, v, u, dist, capacity))

    return {
        "mst_edges": mst_edges,        # list of (u, v, distance, capacity)
        "total_cost": total_cost,       # total km of MST roads
        "total_capacity": total_capacity,
        "num_edges": len(mst_edges),
    }
