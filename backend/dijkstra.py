"""
Dijkstra's Algorithm — Single Source Shortest Path
Time Complexity: O((V + E) log V) using min-heap
"""
import heapq


def dijkstra(source: int, target: int, adj: dict) -> dict:
    """
    Find shortest path from source to target.

    Args:
        source: start node ID
        target: destination node ID
        adj:    adjacency list {node: [(neighbor, weight, dist, cap), ...]}

    Returns:
        {
            "path": [node_ids],
            "distance": total_km,
            "visited_order": [nodes in order they were finalized],
            "distances": {node: min_dist},
        }
    """
    n = max(adj.keys()) + 1
    INF = float('inf')
    dist = [INF] * n
    prev = [-1] * n
    dist[source] = 0
    visited_order = []

    # min-heap: (distance, node)
    heap = [(0, source)]

    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        visited_order.append(u)
        if u == target:
            break
        for (v, w, road_dist, cap) in adj[u]:
            nd = dist[u] + road_dist   # always use km distance
            if nd < dist[v]:
                dist[v] = nd
                prev[v] = u
                heapq.heappush(heap, (nd, v))

    # Reconstruct path
    path = []
    cur = target
    while cur != -1:
        path.append(cur)
        cur = prev[cur]
    path.reverse()

    # Verify path is reachable
    if not path or path[0] != source:
        return {"path": [], "distance": -1,
                "visited_order": visited_order, "distances": {}}

    return {
        "path": path,
        "distance": dist[target] if dist[target] != INF else -1,
        "visited_order": visited_order,
        "distances": {i: (dist[i] if dist[i] != INF else -1) for i in range(n)},
    }
