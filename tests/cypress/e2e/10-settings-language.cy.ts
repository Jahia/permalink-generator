import {SITE_KEY} from '../support/permalinkgen';

const SETTINGS_PAGE = `/cms/editframe/default/en/sites/${SITE_KEY}.permalinkGeneratorSettings.html`;
const TITLE_KEY = /title:\s+'([^']*)'/;

const setRootLanguage = (language: string) =>
    cy.executeGroovy('groovy/permalinkgen/setUserLanguage.groovy', {USER_PATH: '/users/root', LANGUAGE: language});

// The page title, requested by a browser that prefers the given language
const titleFor = (browserLanguage: string) =>
    cy.request({url: SETTINGS_PAGE, headers: {'Accept-Language': browserLanguage}})
        .then((response: Cypress.Response<string>) => TITLE_KEY.exec(response.body)?.[1]);

describe('Site settings page — language', () => {
    after(() => {
        setRootLanguage('en');
    });

    it('is in English for an English user, whatever the browser prefers', () => {
        setRootLanguage('en');
        cy.login();
        ['en', 'fr', 'de'].forEach(browserLanguage => {
            titleFor(browserLanguage).should('eq', 'Permalink Generator');
        });
    });

    it('is in French for a French user, whatever the browser prefers', () => {
        setRootLanguage('fr');
        cy.login();
        ['en', 'fr', 'de'].forEach(browserLanguage => {
            titleFor(browserLanguage).should('eq', 'Générateur de permaliens');
        });
    });
});
