package de.agilecoders.wicket.core.util;

import de.agilecoders.wicket.core.settings.IBootstrapSettings;
import org.junit.jupiter.api.Test;

import static org.hamcrest.CoreMatchers.containsString;
import static org.hamcrest.CoreMatchers.equalTo;
import static org.hamcrest.CoreMatchers.is;
import static org.hamcrest.CoreMatchers.not;
import static org.hamcrest.CoreMatchers.notNullValue;
import static org.hamcrest.MatcherAssert.assertThat;
import static org.hamcrest.Matchers.emptyOrNullString;
import static org.hamcrest.Matchers.matchesPattern;
import static org.junit.jupiter.api.Assertions.assertThrows;

public class WebJarVersionsTest
{
    @Test
    void returnsVersionOfBootstrapWebJar() {
        String version = WebJarVersions.of("bootstrap");

        assertThat(version, is(notNullValue()));
        assertThat(version, is(not(emptyOrNullString())));

        assertThat(version, matchesPattern("\\d+\\.\\d+\\.\\d+.*"));
    }

    @Test
    void versionMatchesTheWebJarResourceFolder() {
        String version = WebJarVersions.of("bootstrap");

        String resource = "/META-INF/resources/webjars/bootstrap/" + version + "/dist/js/bootstrap.js";

        assertThat("resource not found: " + resource,
            WebJarVersions.class.getClassLoader().getResource(resource.substring(1)),
            is(notNullValue()));
    }

    @Test
    void bootstrapSettingsUsesTheSameVersion() {
        assertThat(IBootstrapSettings.VERSION, is(equalTo(WebJarVersions.of("bootstrap"))));
    }

    @Test
    void throwsForUnknownWebJar() {
        IllegalStateException e = assertThrows(IllegalStateException.class,
            () -> WebJarVersions.of("this-webjar-does-not-exist"));

        assertThat(e.getMessage(), containsString("this-webjar-does-not-exist"));
    }

    @Test
    void throwsForEmptyArtifactId() {
        assertThrows(IllegalStateException.class, () -> WebJarVersions.of(""));
    }
}
