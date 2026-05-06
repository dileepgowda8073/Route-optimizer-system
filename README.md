
# 🚚 Route Optimization System (Multi-Algorithm DAA Project)

## 📌 Overview

The **Route Optimization System** is an advanced Data Structures and Algorithms (DAA) project designed to simulate a real-world delivery planning system. It integrates multiple graph algorithms to optimize routes, minimize cost, and maximize delivery efficiency.

This system acts like a **mini logistics planner**, combining shortest path, delivery routing, infrastructure design, and capacity analysis into a single platform.

---

## 🎯 Objectives

* Optimize delivery routes using efficient algorithms
* Analyze transportation networks
* Plan infrastructure with minimal cost
* Maximize goods flow across the network
* Provide a visual, map-based interface

---

## 🧠 Algorithms Implemented

### 🔵 1. Dijkstra’s Algorithm

* Finds the **shortest path** from a source to all nodes
* Uses a **priority queue (heap)**
* Time Complexity: `O(E log V)`

---

### 🟢 2. Travelling Salesman Problem (TSP - Approximation)

* Solves **multi-stop delivery routing**
* Uses:

  * Nearest Neighbor Heuristic
  * MST-based approximation (optional)
* Efficient for real-world large datasets

---

### 🟡 3. Minimum Spanning Tree (MST)

* Algorithms used:

  * **Prim’s Algorithm**
  * **Kruskal’s Algorithm**
* Helps design **minimum-cost infrastructure network**

---

### 🔴 4. Max Flow (Edmonds-Karp Algorithm)

* Computes **maximum delivery capacity**
* Based on BFS (improved Ford-Fulkerson)
* Used for **logistics and goods flow analysis**

---

## 🗺️ Features

* 📍 Interactive map-based node selection
* 🔵 Shortest route visualization
* 🟢 Multi-stop delivery optimization
* 🟡 Network design with minimum cost
* 🔴 Capacity flow analysis
* 📊 Combined cost & efficiency report
* 📦 Real-world dataset support

---

## 🛠️ Tech Stack

### Backend

* Python
* Flask / FastAPI

### Frontend

* HTML, CSS, JavaScript
* Leaflet.js (Map Interface)

### Data Sources

* OpenStreetMap (OSM)
* Custom JSON graph datasets

---

## 📁 Project Structure

```
route-optimizer/
│
├── backend/
│   ├── dijkstra.py
│   ├── tsp.py
│   ├── mst.py
│   ├── maxflow.py
│   └── app.py
│
├── frontend/
│   ├── index.html
│   ├── map.js
│   └── styles.css
│
├── dataset/
│   └── city_graph.json
│
└── README.md
```

---

## ⚙️ Installation & Setup

### 1. Clone Repository

```bash
git clone https://github.com/dileepgowda8073/route-optimizer.git
cd route-optimizer
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Run Backend Server

```bash
python app.py
```

### 4. Open Frontend

Open `index.html` in your browser

---

## ▶️ How It Works

1. User selects locations (nodes) on map
2. System constructs graph
3. Algorithms run:

   * Dijkstra → shortest path
   * TSP → delivery route
   * MST → network design
   * Max Flow → capacity
4. Final output:

   * Optimized route
   * Cost estimation
   * Efficiency report

---

## 📊 Sample Output

* Shortest Path Distance: 12 km
* Delivery Route: A → B → D → C → A
* MST Cost: ₹4500
* Max Flow Capacity: 200 units

---

## 🚀 Advanced Features (Optional Enhancements)

* 🔄 Real-time traffic simulation
* 🏭 Multiple warehouse support
* 📈 Graph comparison dashboards
* 🤖 AI-based route prediction
* 📡 Live updates & dynamic weights

---

## ⚠️ Limitations

* TSP uses approximation (not exact optimal)
* Real-time traffic not included (static weights)
* Dataset size may affect performance

---

## 📚 Learning Outcomes

* Graph algorithms implementation
* Algorithm optimization techniques
* Real-world problem modeling
* Backend + frontend integration
* Data visualization on maps

---

## 🤖 AI Tools Used

* ChatGPT → Algorithm design & debugging
* GitHub Copilot → Code assistance
* Figma → UI design
* OpenStreetMap → Map data

---

## 👨‍💻 Author

**Dileep**
DAA Project – Route Optimization System

---

## ⭐ Contribution

Feel free to fork, improve, and contribute!

---


