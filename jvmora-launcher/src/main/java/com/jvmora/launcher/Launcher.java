package com.jvmora.launcher;

import org.eclipse.jetty.server.Server;
import org.eclipse.jetty.server.handler.ContextHandler;
import org.eclipse.jetty.server.handler.ContextHandlerCollection;
import org.eclipse.jetty.server.handler.ResourceHandler;
import org.eclipse.jetty.util.resource.ResourceFactory;
import org.eclipse.jetty.websocket.server.WebSocketUpgradeHandler;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.net.URL;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * JVMora Launcher — the single entry point.
 * <p>
 * Starts an embedded Jetty 12 server that:
 * <ul>
 *   <li>Serves the 3D frontend as static files</li>
 *   <li>Exposes a WebSocket at /ws/metrics for live data push</li>
 * </ul>
 * <p>
 * Run: {@code java -jar jvmora-launcher-1.0.0.jar}
 */
public class Launcher {

    private static final Logger log = LoggerFactory.getLogger(Launcher.class);
    private static final int PORT = 9090;

    public static void main(String[] args) throws Exception {
        log.info("""
            
            ╔══════════════════════════════════════════════════════════╗
            ║                                                          ║
            ║        ██╗██╗   ██╗███╗   ███╗ ██████╗ ██████╗  █████╗  ║
            ║        ██║██║   ██║████╗ ████║██╔═══██╗██╔══██╗██╔══██╗ ║
            ║        ██║██║   ██║██╔████╔██║██║   ██║██████╔╝███████║ ║
            ║   ██   ██║╚██╗ ██╔╝██║╚██╔╝██║██║   ██║██╔══██╗██╔══██║ ║
            ║   ╚█████╔╝ ╚████╔╝ ██║ ╚═╝ ██║╚██████╔╝██║  ██║██║  ██║ ║
            ║    ╚════╝   ╚═══╝  ╚═╝     ╚═╝ ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝ ║
            ║                                                          ║
            ║   Java Virtual Machine · Observatory · Aura              ║
            ║   Your JVM has an aura. This is the tool to see it.      ║
            ║                                                          ║
            ╚══════════════════════════════════════════════════════════╝
            """);

        Server server = new Server(PORT);

        // --- Resolve frontend static files ---
        Path frontendPath = resolveFrontendPath();
        log.info("Serving frontend from: {}", frontendPath.toAbsolutePath());

        // --- Static file handler ---
        ResourceHandler resourceHandler = new ResourceHandler();
        resourceHandler.setBaseResource(
                ResourceFactory.of(resourceHandler).newResource(frontendPath));
        resourceHandler.setDirAllowed(false);
        resourceHandler.setWelcomeFiles("index.html");

        ContextHandler staticContext = new ContextHandler("/");
        staticContext.setHandler(resourceHandler);

        // --- WebSocket handler ---
        ContextHandler wsContext = new ContextHandler("/ws");
        WebSocketUpgradeHandler wsUpgradeHandler = WebSocketUpgradeHandler.from(
                server, wsContext, container -> {
                    container.setIdleTimeout(java.time.Duration.ofMinutes(10));
                    container.addMapping("/metrics", (req, res, cb) -> new MetricsWebSocket());
                });
        wsContext.setHandler(wsUpgradeHandler);

        // --- Combine handlers ---
        ContextHandlerCollection handlers = new ContextHandlerCollection();
        handlers.addHandler(wsContext);
        handlers.addHandler(staticContext);
        server.setHandler(handlers);

        // --- Start ---
        server.start();
        log.info("══════════════════════════════════════════════════════");
        log.info("  JVMora is LIVE on http://localhost:{}", PORT);
        log.info("  WebSocket endpoint: ws://localhost:{}/ws/metrics", PORT);
        log.info("  Java version: {}", System.getProperty("java.version"));
        log.info("  JVM: {} ({})", System.getProperty("java.vm.name"),
                System.getProperty("java.vm.vendor"));
        log.info("══════════════════════════════════════════════════════");
        server.join();
    }

    /**
     * Resolves the frontend directory — checks for development path first,
     * then falls back to classpath resources (inside the uber-jar).
     */
    private static Path resolveFrontendPath() {
        // Dev mode: frontend directory next to the module
        Path devPath = Path.of("jvmora-frontend");
        if (Files.isDirectory(devPath)) {
            return devPath;
        }

        // Also check parent directory (when running from jvmora-launcher/)
        Path parentDevPath = Path.of("../jvmora-frontend");
        if (Files.isDirectory(parentDevPath)) {
            return parentDevPath;
        }

        // Classpath fallback (uber-jar mode)
        URL resource = Launcher.class.getClassLoader().getResource("frontend");
        if (resource != null) {
            return Path.of(resource.getPath());
        }

        // Last resort: current directory
        log.warn("Could not find frontend directory! Falling back to current directory.");
        return Path.of(".");
    }
}
