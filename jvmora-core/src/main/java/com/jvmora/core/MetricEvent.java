package com.jvmora.core;

import java.time.Instant;

/**
 * Immutable metric event — the fundamental data unit flowing through JVMora.
 * Every scene in the 3D frontend consumes these events via WebSocket.
 */
public record MetricEvent(
    String type,        // "heap", "gc", "thread", "lock", "stream", "memory"
    String name,        // e.g. "Eden Space", "G1 Young Generation", "main-thread"
    double value,       // metric value (bytes, count, ms, etc.)
    String unit,        // "bytes", "ms", "count", "percent"
    long timestamp      // epoch millis
) {
    /**
     * Factory — create a metric event with current timestamp.
     */
    public static MetricEvent now(String type, String name, double value, String unit) {
        return new MetricEvent(type, name, value, unit, Instant.now().toEpochMilli());
    }

    /**
     * Convenience — create a heap metric.
     */
    public static MetricEvent heap(String name, double bytes) {
        return now("heap", name, bytes, "bytes");
    }

    /**
     * Convenience — create a GC metric.
     */
    public static MetricEvent gc(String name, double pauseMs) {
        return now("gc", name, pauseMs, "ms");
    }

    /**
     * Convenience — create a thread metric.
     */
    public static MetricEvent thread(String name, double count) {
        return now("thread", name, count, "count");
    }
}
