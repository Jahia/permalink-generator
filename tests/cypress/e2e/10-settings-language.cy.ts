import {openSettings, SITE_KEY} from '../support/permalinkgen';

const setRootLanguage = (language: string) =>
    cy.executeGroovy('groovy/permalinkgen/setUserLanguage.groovy', {USER_PATH: '/users/root', LANGUAGE: language});

const BROWSER_LANGUAGES = ['en', 'fr', 'de'];

describe('Site settings page — language', () => {
    after(() => {
        setRootLanguage('en');
    });

    const itFollowsTheUser = (language: string, title: string) => {
        it(`is in "${language}" for a user who works in "${language}", whatever the browser prefers`, () => {
            setRootLanguage(language);
            // The language applies from the next login, and cy.login() reuses its session
            cy.then(() => Cypress.session.clearAllSavedSessions());
            cy.login();
            BROWSER_LANGUAGES.forEach(browserLanguage => {
                openSettings(SITE_KEY, {headers: {'Accept-Language': browserLanguage}});
                cy.get('h1:visible').should('have.text', title);
            });
        });
    };

    itFollowsTheUser('en', 'Permalink Generator');
    itFollowsTheUser('fr', 'Générateur de permaliens');
});
