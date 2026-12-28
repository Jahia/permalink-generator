package org.jahiacommunity.modules.permalinkgenerator.view;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Jahia gives each view the texts of its module in the user's UI language (jmix:useUILocale on the
 * settings template). A {@code fmt:setBundle} in the view replaces them with a bundle that JSTL
 * resolves from the browser's Accept-Language, so the page ignored the user's language.
 */
class SiteSettingsViewLanguageTest {

    private static final Path VIEW = Path.of(
            "src/main/resources/jnt_permalinkGeneratorSiteSettings/html/permalinkGeneratorSiteSettings.jsp");
    private static final Path IMPORT = Path.of("src/main/import/repository.xml");

    @Test
    @DisplayName("the view uses the texts that Jahia prepares, not a bundle of its own")
    void viewDoesNotReplaceTheJahiaBundle() throws IOException {
        String jsp = Files.readString(VIEW, StandardCharsets.UTF_8);
        assertThat(jsp).contains("<fmt:message key=").doesNotContain("<fmt:setBundle").doesNotContain("<fmt:setLocale");
    }

    @Test
    @DisplayName("the settings template asks Jahia for the user's UI language")
    void templateUsesTheUiLocale() throws IOException {
        assertThat(Files.readString(IMPORT, StandardCharsets.UTF_8)).contains("jcr:mixinTypes=\"jmix:useUILocale\"");
    }
}
