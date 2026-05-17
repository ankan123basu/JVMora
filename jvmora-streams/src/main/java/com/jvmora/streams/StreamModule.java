package com.jvmora.streams;

/**
 * Streams module — Week 4 implementation.
 * Will contain: AnomalyDetector with custom Collector, MetricAggregator with Collectors.teeing(),
 * parallel stream pitfall demos.
 */
public final class StreamModule {
    private StreamModule() {}

    public static String name() {
        return "jvmora-streams";
    }
}
