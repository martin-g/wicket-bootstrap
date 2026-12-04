package de.agilecoders.wicket.core.util;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.io.InputStream;
import java.util.Properties;

public final class WebJarVersions {
    private static final Logger LOGGER = LoggerFactory.getLogger(WebJarVersions.class);
    private static final String VERSION = "version";
    private static final String[] GROUPS = {"org.webjars.npm", "org.webjars", "org.webjars.bower"};

    private WebJarVersions() {
    }

    public static String of(String artifactId) {
        for (ClassLoader loader : loaders()) {
            for (String group : GROUPS) {
                String path = "META-INF/maven/" + group + '/' + artifactId + "/pom.properties";
                try (InputStream in = loader.getResourceAsStream(path)) {
                    if (in != null) {
                        Properties p = new Properties();
                        p.load(in);
                        String version = p.getProperty(VERSION);
                        if (version != null) {
                            return version;
                        }
                    }
                } catch (IOException exception) {
                    LOGGER.error("Error occurred while getting the version", exception);
                }
            }
        }
        throw new IllegalStateException("Cannot determine version of webjar '" + artifactId + "'");
    }

    private static ClassLoader[] loaders() {
        ClassLoader context = Thread.currentThread().getContextClassLoader();
        ClassLoader own = WebJarVersions.class.getClassLoader();
        return context == null || context == own ? new ClassLoader[]{own} : new ClassLoader[]{own, context};
    }
}
