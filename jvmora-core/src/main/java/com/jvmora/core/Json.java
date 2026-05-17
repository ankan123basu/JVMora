package com.jvmora.core;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;

/**
 * Shared JSON serializer for the entire JVMora project.
 * Uses Gson with pretty-printing for WebSocket messages.
 */
public final class Json {

    private static final Gson GSON = new GsonBuilder()
            .setPrettyPrinting()
            .create();

    private Json() {}

    public static String toJson(Object obj) {
        return GSON.toJson(obj);
    }

    public static <T> T fromJson(String json, Class<T> clazz) {
        return GSON.fromJson(json, clazz);
    }

    public static Gson gson() {
        return GSON;
    }
}
