package de.agilecoders.wicket.core.util;

import static org.hamcrest.CoreMatchers.containsString;
import static org.hamcrest.CoreMatchers.equalTo;
import static org.hamcrest.CoreMatchers.is;
import static org.hamcrest.CoreMatchers.not;
import static org.hamcrest.CoreMatchers.notNullValue;
import static org.hamcrest.CoreMatchers.startsWith;
import static org.hamcrest.MatcherAssert.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import de.agilecoders.wicket.core.settings.IBootstrapSettings;

public class WebJarVersionsTest {
    @Test
    void returnsBootstrapVersion() {
        String version = WebJarVersions.of("bootstrap.version");

        assertThat(version, is(notNullValue()));
        assertThat(version.isEmpty(), is(false));
        assertThat(version.matches("\\d+\\.\\d+\\.\\d+.*"), is(true));
    }

    @Test
    void versionIsFilteredAtBuildTime() {
        // an unfiltered placeholder would still start with "${"
        assertThat(WebJarVersions.of("bootstrap.version"), is(not(startsWith("${"))));
    }

    @ParameterizedTest
    @ValueSource(strings = {"bootstrap.version", "popper.version", "modernizr.version"})
    void allVersionsAreFiltered(String key) {
        String version = WebJarVersions.of(key);

        assertThat(version, is(notNullValue()));
        assertThat(version, is(not(startsWith("${"))));
        assertThat(version.matches("\\d+\\.\\d+.*"), is(true));
    }

    @Test
    void bootstrapVersionMatchesTheWebJarOnTheClasspath() {
        String version = WebJarVersions.of("bootstrap.version");
        String resource = "META-INF/resources/webjars/bootstrap/" + version + "/dist/js/bootstrap.js";

        // the pom property and the resolved dependency must agree
        assertThat("webjar resource not found: " + resource,
            Thread.currentThread().getContextClassLoader().getResource(resource),
            is(notNullValue()));
    }

    @Test
    void bootstrapSettingsUsesTheSameVersion() {
        assertThat(IBootstrapSettings.VERSION, is(equalTo(WebJarVersions.of("bootstrap.version"))));
    }

    @Test
    void throwsForUnknownKey() {
        IllegalStateException e = assertThrows(IllegalStateException.class,
            () -> WebJarVersions.of("notExist"));

        assertThat(e.getMessage(), containsString("notExist"));
    }

    @Test
    void throwsForNullKey() {
        assertThrows(NullPointerException.class, () -> WebJarVersions.of(null));
    }
}
