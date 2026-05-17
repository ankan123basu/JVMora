package com.jvmora.launcher;

import com.jvmora.core.Json;
import com.jvmora.core.MetricEvent;
import org.eclipse.jetty.websocket.api.Callback;
import org.eclipse.jetty.websocket.api.Session;
import org.eclipse.jetty.websocket.api.annotations.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.lang.management.ManagementFactory;
import java.lang.management.MemoryMXBean;
import java.lang.management.MemoryUsage;
import java.lang.management.ThreadMXBean;
import java.lang.management.GarbageCollectorMXBean;
import java.lang.management.RuntimeMXBean;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * WebSocket endpoint for live JVM metrics.
 * <p>
 * Handles ping/pong + sends real JMX data to the 3D frontend.
 * All connected sessions are tracked for future broadcast pushes.
 */
@WebSocket
public class MetricsWebSocket {

    private static final Logger log = LoggerFactory.getLogger(MetricsWebSocket.class);
    private static final List<Session> SESSIONS = new CopyOnWriteArrayList<>();

    private static final MemoryMXBean MEMORY_MX = ManagementFactory.getMemoryMXBean();
    private static final ThreadMXBean THREAD_MX = ManagementFactory.getThreadMXBean();
    private static final RuntimeMXBean RUNTIME_MX = ManagementFactory.getRuntimeMXBean();
    private static final List<GarbageCollectorMXBean> GC_MX_BEANS =
            ManagementFactory.getGarbageCollectorMXBeans();

    private Session session;

    @OnWebSocketOpen
    public void onOpen(Session session) {
        this.session = session;
        SESSIONS.add(session);
        log.info("WebSocket connected: {} (total: {})",
                session.getRemoteSocketAddress(), SESSIONS.size());

        // Send welcome message
        Map<String, Object> welcome = new LinkedHashMap<>();
        welcome.put("type", "welcome");
        welcome.put("message", "JVMora Observatory — connection established");
        welcome.put("java_version", System.getProperty("java.version"));
        welcome.put("jvm_name", System.getProperty("java.vm.name"));
        welcome.put("uptime_ms", RUNTIME_MX.getUptime());
        welcome.put("timestamp", System.currentTimeMillis());
        session.sendText(Json.toJson(welcome), Callback.NOOP);
    }

    @OnWebSocketMessage
    public void onMessage(String message) {
        log.debug("Received: {}", message);

        switch (message.trim().toLowerCase()) {
            case "ping" -> sendPong();
            case "metrics" -> sendFullMetrics();
            default -> {
                Map<String, Object> response = new LinkedHashMap<>();
                response.put("type", "error");
                response.put("message", "Unknown command: " + message);
                response.put("available_commands", List.of("ping", "metrics"));
                session.sendText(Json.toJson(response), Callback.NOOP);
            }
        }
    }

    @OnWebSocketClose
    public void onClose(int statusCode, String reason) {
        SESSIONS.remove(session);
        log.info("WebSocket closed: {} (reason: {}, remaining: {})",
                statusCode, reason, SESSIONS.size());
    }

    @OnWebSocketError
    public void onError(Throwable cause) {
        log.error("WebSocket error", cause);
        SESSIONS.remove(session);
    }

    /**
     * Responds to ping with live JVM heap data.
     */
    private void sendPong() {
        MemoryUsage heap = MEMORY_MX.getHeapMemoryUsage();

        Map<String, Object> pong = new LinkedHashMap<>();
        pong.put("type", "pong");
        pong.put("heap_used_mb", heap.getUsed() / (1024.0 * 1024.0));
        pong.put("heap_max_mb", heap.getMax() / (1024.0 * 1024.0));
        pong.put("heap_percent", (double) heap.getUsed() / heap.getMax() * 100.0);
        pong.put("thread_count", THREAD_MX.getThreadCount());
        pong.put("uptime_ms", RUNTIME_MX.getUptime());
        pong.put("timestamp", System.currentTimeMillis());

        session.sendText(Json.toJson(pong), Callback.NOOP);
    }

    /**
     * Sends comprehensive JVM metrics snapshot.
     */
    private void sendFullMetrics() {
        MemoryUsage heap = MEMORY_MX.getHeapMemoryUsage();
        MemoryUsage nonHeap = MEMORY_MX.getNonHeapMemoryUsage();

        Map<String, Object> metrics = new LinkedHashMap<>();
        metrics.put("type", "metrics");

        // Heap
        Map<String, Object> heapData = new LinkedHashMap<>();
        heapData.put("used", heap.getUsed());
        heapData.put("committed", heap.getCommitted());
        heapData.put("max", heap.getMax());
        heapData.put("init", heap.getInit());
        metrics.put("heap", heapData);

        // Non-Heap (Metaspace etc.)
        Map<String, Object> nonHeapData = new LinkedHashMap<>();
        nonHeapData.put("used", nonHeap.getUsed());
        nonHeapData.put("committed", nonHeap.getCommitted());
        metrics.put("non_heap", nonHeapData);

        // Threads
        Map<String, Object> threadData = new LinkedHashMap<>();
        threadData.put("live", THREAD_MX.getThreadCount());
        threadData.put("daemon", THREAD_MX.getDaemonThreadCount());
        threadData.put("peak", THREAD_MX.getPeakThreadCount());
        threadData.put("total_started", THREAD_MX.getTotalStartedThreadCount());
        metrics.put("threads", threadData);

        // GC
        List<Map<String, Object>> gcList = GC_MX_BEANS.stream().map(gc -> {
            Map<String, Object> gcData = new LinkedHashMap<>();
            gcData.put("name", gc.getName());
            gcData.put("collection_count", gc.getCollectionCount());
            gcData.put("collection_time_ms", gc.getCollectionTime());
            return gcData;
        }).toList();
        metrics.put("gc", gcList);

        // Runtime
        Map<String, Object> runtime = new LinkedHashMap<>();
        runtime.put("uptime_ms", RUNTIME_MX.getUptime());
        runtime.put("start_time", RUNTIME_MX.getStartTime());
        runtime.put("available_processors", Runtime.getRuntime().availableProcessors());
        runtime.put("java_version", System.getProperty("java.version"));
        runtime.put("vm_name", System.getProperty("java.vm.name"));
        metrics.put("runtime", runtime);

        metrics.put("timestamp", System.currentTimeMillis());

        session.sendText(Json.toJson(metrics), Callback.NOOP);
    }

    /**
     * Broadcast a metric event to ALL connected clients.
     * Used by other modules to push live data.
     */
    public static void broadcast(MetricEvent event) {
        String json = Json.toJson(event);
        for (Session s : SESSIONS) {
            if (s.isOpen()) {
                s.sendText(json, Callback.NOOP);
            }
        }
    }

    /**
     * Broadcast arbitrary JSON to all connected clients.
     */
    public static void broadcast(Map<String, Object> data) {
        String json = Json.toJson(data);
        for (Session s : SESSIONS) {
            if (s.isOpen()) {
                s.sendText(json, Callback.NOOP);
            }
        }
    }
}
