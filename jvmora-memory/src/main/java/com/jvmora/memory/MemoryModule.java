package com.jvmora.memory;

/**
 * Memory module — Week 3 implementation.
 * Will contain: MetricRegistry with LazyConstant, CircularBuffer with MappedByteBuffer,
 * ObjectPool with flyweight pattern, off-heap ByteBuffer demos.
 */
public final class MemoryModule {
    private MemoryModule() {}

    public static String name() {
        return "jvmora-memory";
    }
}
