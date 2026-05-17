package com.jvmora.ingestion;

/**
 * Ingestion module — Week 5 implementation.
 * Will contain: JmxProbe, GcLogTailer, BytecodeAgent,
 * JFR integration, WatchService for gc.log.
 */
public final class IngestionModule {
    private IngestionModule() {}

    public static String name() {
        return "jvmora-ingestion";
    }
}
