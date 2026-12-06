package de.agilecoders.wicket.core.util;

import java.io.IOException;
import java.io.InputStream;
import java.util.Properties;

public class WebJarVersions {
    public static final String BOOTSTRAP = "bootstrap.version";
    public static final String POPPER = "popper.version";
    public static final String MODERNIZR = "modernizr.version";

    private static final Properties VERSIONS = load();

    private WebJarVersions() {
    }

    public static String of(String key) {
        String value = VERSIONS.getProperty(key);
        if (value == null || value.startsWith("${")) {
            throw new IllegalStateException("Version '" + key + "' was not filtered at build time");
        }
        return value;
    }

    private static Properties load() {
        try (InputStream in = WebJarVersions.class.getResourceAsStream("/webjar-versions.properties")) {
            if (in == null) {
                throw new IllegalStateException("webjar-versions.properties not found on the classpath");
            }
            Properties p = new Properties();
            p.load(in);
            return p;
        } catch (IOException e) {
            throw new IllegalStateException("Cannot read webjar-versions.properties", e);
        }
    }
}
