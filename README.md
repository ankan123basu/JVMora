# ☕ JVMora

### Java Virtual Machine · Observatory · Aura

> **A 3D immersive, self-monitoring Java runtime analytics engine.**  
> The JVM watches itself — and it looks unlike anything an interviewer has ever seen.
<img width="1445" height="846" alt="image" src="https://github.com/user-attachments/assets/452fe149-4120-4940-9e4b-eed2008a8233" />


---

## ⚡ What Is This?

JVMora is a **pure Java 26** application that monitors its own JVM in real time and renders the data as **7 immersive 3D scenes** in the browser. No React. No Vue. No Docker. Just `java -jar` and a browser.

The 3D frontend uses **Three.js** and **GSAP** via CDN, served as static files by an embedded **Jetty 12** server. The data flowing into those 3D scenes is **real** — live `GarbageCollectorMXBean` reads, real JMH benchmark numbers, actual thread states from `ThreadMXBean`.

```
┌─────────────────────────────────────────────────────────┐
│                   0 external installs                   │
│              6 Java modules · 7 3D scenes               │
│                 24+ Java 26 concepts                    │
└─────────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start

```bash
# Clone
git clone https://github.com/yourusername/JVMora.git
cd JVMora

# Build (requires JDK 26 + Maven 3.9+)
mvn clean package -DskipTests

# Run
java --enable-preview -jar jvmora-launcher/target/jvmora-launcher-1.0.0.jar

# Open browser
# → http://localhost:9090
```

That's it. No npm. No Docker. No configuration files.

---

## 🏗️ Architecture

```
JVMora/
├── pom.xml                     ← Parent POM (Java 26, Maven multi-module)
│
├── jvmora-core/                ← Shared types & utilities
│   └── MetricEvent.java        ← Record: the universal metric type
│   └── Json.java               ← Gson wrapper
│
├── jvmora-threads/             ← Thread orchestration module
│   └── (Week 2)                ← StructuredTaskScope, virtual threads, lock benchmarks
│
├── jvmora-memory/              ← Heap & memory analysis
│   └── (Week 3)                ← LazyConstant, WeakReference, off-heap
│
├── jvmora-streams/             ← Stream pipeline demos
│   └── (Week 4)                ← Custom Collector, Collectors.teeing()
│
├── jvmora-ingestion/           ← JVM data collection
│   └── (Week 5)                ← JMX probes, Java agent, GC log tailer
│
├── jvmora-launcher/            ← Application entry point
│   └── Launcher.java           ← Embedded Jetty 12 server
│   └── MetricsWebSocket.java   ← WebSocket endpoint (live JMX push)
│
└── jvmora-frontend/            ← 3D immersive UI (static files)
    ├── index.html              ← Landing page
    ├── css/main.css            ← "Java Forge" design system
    ├── js/landing.js           ← Three.js + GSAP + WebSocket
    └── scenes/                 ← Individual 3D scene pages
```

---

## ☕ The 7 Immersive 3D Scenes

| # | Scene | What You See | 3D Tech |
|---|-------|-------------|---------|
| 01 | **Heap Universe** | Floating spheres = Java objects. Size = memory. GC sweeps them away. | Parallax · mouse orbit · particle explosion |
| 02 | **Thread Galaxy** | Each thread = orbiting cylinder. Virtual threads = dense nebula. | 3D orbit · scroll stacking · state glow |
| 03 | **Lock Arena** | 4 lock types as pillars racing. Height = JMH throughput. | 3D bar race · live benchmark data |
| 04 | **Stream River** | Java stream pipeline as a flowing 3D tube with particles. | TubeGeometry · particle flow |
| 05 | **GC Storm** | GC pauses as lightning bolts. ZGC vs G1 side by side. | InstancedMesh · shockwave ring |
| 06 | **OOP Constellation** | Class hierarchy as a star map with inheritance light beams. | Star field · line connections |
| 07 | **Memory Layers** | Stack/heap/metaspace as glowing stacked 3D planes. | 3D stacking · parallax depth |

---

## 🔧 Tech Stack

### Backend — Pure Java 26
- Java 26 + Maven multi-module
- Embedded Jetty 12 (HTTP + WebSocket)
- JMX + `ManagementFactory` (live metrics)
- Java Flight Recorder (JFR)
- Java agent (`-javaagent`)
- JMH benchmarks + jcstress
- H2 embedded database
- `java -jar` to run everything

### Frontend — 3D Immersive UI
- Three.js r160 (3D engine via CDN)
- GSAP 3 + ScrollTrigger (animations)
- Vanilla JS (no React, no Vue)
- WebSocket client (live data)
- CSS `perspective` + `transform3d`
- Served by Jetty as static files

### 3D Effects
- `LatheGeometry` (Java coffee cup model)
- Custom GLSL shaders (Fresnel edge glow, coffee swirl)
- `InstancedMesh` (10k+ objects)
- `TubeGeometry` (stream river)
- `UnrealBloomPass` (neon post-processing)
- Canvas-based code rain (Java keywords)
- Keyword steam sprites (floating Java terms)

---

## ☕ Java 26 Concepts Covered

```
Virtual threads        StructuredTaskScope    LazyConstant
WeakReference          off-heap ByteBuffer    MappedByteBuffer
Cleaner API            ReentrantLock          StampedLock
ReadWriteLock          AtomicReference        Custom Collector
Collectors.teeing      parallel streams       JMX probes
Java agent             GC log tail            JMH benchmarks
jcstress               Sealed classes         Records
Pattern matching       ForkJoinPool           ZGC vs G1
```

---

## 📊 WebSocket API

The server exposes a WebSocket at `ws://localhost:9090/ws/metrics`.

| Command | Response |
|---------|----------|
| `ping` | Heap used/max/%, thread count, uptime |
| `metrics` | Full JMX snapshot: heap, non-heap, threads, GC, runtime |

---

## 🎨 Design System — "The Java Forge"

The UI uses a distinctive warm aesthetic inspired by coffee, copper circuits, and terminal screens:

| Token | Value | Purpose |
|-------|-------|---------|
| `--forge-black` | `#080604` | Background |
| `--ember` | `#ff6b00` | Primary accent |
| `--amber` | `#e8a317` | Secondary warm |
| `--copper` | `#b87333` | Metallic accents |
| `--terminal` | `#39ff14` | Live data / success |
| `--cream` | `#f5e6c8` | Body text |

Fonts: **Bebas Neue** (display) · **Chakra Petch** (headings) · **Azeret Mono** (body/code)

---

## 📅 Build Roadmap

| Week | Focus | Status |
|------|-------|--------|
| 1 | Project skeleton + 3D landing scene | ✅ Complete |
| 2 | Core module — threads, locks, virtual threads | ⏳ |
| 3 | Memory module + Heap Universe scene | ⏳ |
| 4 | Streams module + Stream River scene | ⏳ |
| 5 | Ingestion layer + JVM internals | ⏳ |
| 6 | OOP design + Thread Galaxy + Constellation | ⏳ |
| 7 | 3D scroll experience — stacking + parallax | ⏳ |
| 8 | Polish + benchmarks + GitHub showcase | ⏳ |

---

## 📜 License

MIT

---

<p align="center">
  <strong>JVMora</strong> — Your JVM has an aura. This is the tool to see it.<br>
  <code>0xCAFEBABE</code>
</p>
