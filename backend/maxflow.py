"""
Edmonds-Karp Max Flow Algorithm (BFS-based Ford-Fulkerson)
Time Complexity: O(V * E²)
Used for: Maximum goods flow from source warehouse to sink city
"""
from collections import deque


def edmonds_karp(source: int, sink: int, adj: dict) -> dict:
    """
    Compute maximum flow from source to sink using Edmonds-Karp.

    Args:
        source: source node (warehouse)
        sink:   sink node (delivery destination)
        adj:    adjacency list {node: [(neighbor, weight, dist, cap), ...]}

    Returns:
        {
            "max_flow": maximum flow value (tons/day),
            "flow_edges": [(u, v, flow, capacity), ...],
            "augmenting_paths": list of paths found,
            "bottleneck_edges": [(u, v, cap), ...],
        }
    """
    n = max(adj.keys()) + 1

    # Build capacity matrix from adjacency list
    capacity = [[0] * n for _ in range(n)]
    graph = [[] for _ in range(n)]    # adjacency list for residual graph

    for u in adj:
        for (v, w, dist, cap) in adj[u]:
            if capacity[u][v] == 0 and capacity[v][u] == 0:
                capacity[u][v] = cap
                graph[u].append(v)
                graph[v].append(u)
            else:
                capacity[u][v] = max(capacity[u][v], cap)

    flow = [[0] * n for _ in range(n)]
    max_flow_val = 0
    augmenting_paths = []

    while True:
        # BFS to find augmenting path
        parent = [-1] * n
        parent[source] = source
        queue = deque([source])

        while queue and parent[sink] == -1:
            u = queue.popleft()
            for v in graph[u]:
                if parent[v] == -1 and capacity[u][v] - flow[u][v] > 0:
                    parent[v] = u
                    queue.append(v)

        if parent[sink] == -1:
            break   # No augmenting path found

        # Find bottleneck
        path_flow = float('inf')
        path = []
        v = sink
        while v != source:
            u = parent[v]
            path.append(v)
            path_flow = min(path_flow, capacity[u][v] - flow[u][v])
            v = u
        path.append(source)
        path.reverse()
        augmenting_paths.append({"path": path, "flow": path_flow})

        # Update flow along path
        v = sink
        while v != source:
            u = parent[v]
            flow[u][v] += path_flow
            flow[v][u] -= path_flow
            v = u

        max_flow_val += path_flow

    # Collect flow edges and bottleneck edges
    flow_edges = []
    bottleneck_edges = []
    for u in range(n):
        for v in range(n):
            if flow[u][v] > 0:
                flow_edges.append({
                    "from": u, "to": v,
                    "flow": flow[u][v],
                    "capacity": capacity[u][v],
                    "utilization": round(flow[u][v] / capacity[u][v] * 100, 1)
                })
                if flow[u][v] == capacity[u][v]:
                    bottleneck_edges.append({
                        "from": u, "to": v, "capacity": capacity[u][v]
                    })

    return {
        "max_flow": max_flow_val,
        "flow_edges": flow_edges,
        "augmenting_paths": augmenting_paths,
        "bottleneck_edges": bottleneck_edges,
        "num_paths": len(augmenting_paths),
    }
