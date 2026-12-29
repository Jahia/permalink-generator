import {createUser} from '@jahia/cypress';
import {
    adminUrl,
    createPage,
    getVanityUrls,
    grantSitePermalinkAdmin,
    makeVanityManual,
    openSettings,
    setPageTitle,
    SITE_A_ADMIN,
    SITE_A_ADMIN_PW,
    SITE_KEY,
    SITE_KEY_AUDIT,
    waitForVanityUrl,
    waitForVanityUrlContaining
} from '../support/permalinkgen';

/**
 * The settings page of the site administration: what it saves, the audit and the regeneration, through
 * the page itself. The other specs call the same action and check its rules in detail.
 */
const PAGE = `/sites/${SITE_KEY}/home/page-legacy`;
const AUDIT = '[data-testid="pl-audit"]';
const REGEN = '[data-testid="pl-regen"]';

const MENU_ENTRY = '[data-registry-key="adminRoute:permalinkGeneratorSettings"]';

const save = () => {
    cy.contains('button', 'Save').click();
    cy.get('[data-testid="pl-save-status"]').should('have.text', 'Settings saved');
};

const setExcludedPaths = (paths: string[]) => {
    cy.get('#excludedPaths').scrollIntoView();
    cy.get('#excludedPaths').clear();
    paths.forEach(path => cy.get('#excludedPaths').type(`${path}{enter}`));
};

const scanPage = (panel: string, button: string) => {
    cy.get(panel).contains('button', button).scrollIntoView();
    cy.get(panel).contains('button', button).click();
    cy.get(panel).contains('[role="status"]', /pages scanned/).should('exist');
};

const rowOf = (panel: string, path: string) => cy.get(`${panel} tr[data-path="${path}"]`);

describe('Site settings page', () => {
    before(() => {
        cy.login();
        createUser(SITE_A_ADMIN, SITE_A_ADMIN_PW);
        grantSitePermalinkAdmin(SITE_A_ADMIN, SITE_KEY);
    });

    beforeEach(() => {
        cy.login();
        cy.intercept('POST', '**.generatePermalinks.do').as('action');
    });

    after(() => {
        cy.login();
        openSettings();
        cy.get('#permalinkMode').select('SMART');
        setExcludedPaths([]);
        save();
    });

    it('is an entry of the site administration, without an iframe', () => {
        openSettings();
        cy.get(MENU_ENTRY).should('be.visible').and('contain', 'Permalink Generator');
        cy.get('h1:visible').should('have.text', 'Permalink Generator');
        cy.get('iframe[src*="permalinkGeneratorSettings"]').should('not.exist');
    });

    it('is not in the menu of a site without the module', () => {
        cy.visit(adminUrl('systemsite'));
        cy.get('[data-registry-key^="adminRoute:"]').should('be.visible');
        cy.get(MENU_ENTRY).should('not.exist');
    });

    it('goes back to the saved settings on cancel', () => {
        openSettings();
        cy.get('#permalinkMode').should('have.value', 'SMART').select('FORCE');
        cy.contains('The module always applies its rules').should('be.visible');
        setExcludedPaths(['/sites/unsaved']);
        cy.contains('button', 'Cancel').click();
        cy.get('#permalinkMode').should('have.value', 'SMART');
        cy.get('#excludedPaths').should('have.value', '');
    });

    it('saves the mode and the excluded paths', () => {
        openSettings();
        cy.get('#permalinkMode').select('FORCE');
        setExcludedPaths([PAGE, '/sites/other']);
        save();
        openSettings();
        cy.get('#permalinkMode').should('have.value', 'FORCE');
        cy.get('#excludedPaths').should('have.value', `${PAGE}\n/sites/other`);

        cy.get('#permalinkMode').select('SMART');
        setExcludedPaths([PAGE]);
        save();
    });

    it('audits the site and generates the missing vanity URLs', () => {
        // The previous test excluded this page, so the module gave it no vanity URL
        createPage(`/sites/${SITE_KEY}/home`, 'page-legacy', 'Legacy', 'Ancienne');
        openSettings();
        scanPage(AUDIT, 'Scan');
        rowOf(AUDIT, PAGE).should('not.exist');

        setExcludedPaths([]);
        save();
        scanPage(AUDIT, 'Scan');
        rowOf(AUDIT, PAGE).find('[data-state="missing"]').should('have.length', 2);
        // The page scrolls inside the administration, never the administration itself
        cy.document().its('documentElement').should(root => expect(root.scrollHeight).to.eq(root.clientHeight));
        rowOf(AUDIT, PAGE).find('input[type="checkbox"]').check();
        cy.get(AUDIT).contains('button', 'Generate permalinks (2)').click();
        cy.wait('@action').its('response.statusCode').should('eq', 200);
        cy.get(AUDIT).contains('[role="status"]', '✓ 2 permalink(s) generated').should('exist');
        rowOf(AUDIT, PAGE).find('[data-state="generated"]').should('have.length', 2);
        waitForVanityUrl(PAGE, 'en').should('include', 'legacy');
        waitForVanityUrl(PAGE, 'fr').should('include', 'ancienne');
    });

    it('replaces a manual vanity URL after a confirmation only, and reports it', () => {
        makeVanityManual(PAGE, 'en');
        setPageTitle(PAGE, 'en', 'Renewed');
        openSettings();
        scanPage(REGEN, 'Scan All Pages');
        cy.wait('@action').its('request.body').should('include', 'preview=true');

        // Every page that would change is selected: keep the English URL of this one only
        cy.get(`${REGEN} thead th:first-child input`).should('be.checked').uncheck();
        rowOf(REGEN, PAGE).find('[data-state="stale"]').first().click();
        cy.get(REGEN).contains('button', 'Regenerate selected (1)').click();
        cy.get('dialog[open]').should('contain', 'Confirm regeneration').contains('button', 'Cancel').click();
        cy.get('dialog').should('not.exist');
        cy.get('@action.all').should('have.length', 1);

        cy.get(REGEN).contains('button', 'Regenerate selected (1)').click();
        cy.get('dialog[open]').contains('button', 'Regenerate').click();
        cy.wait('@action').its('request.body').should('include', 'force=true');
        cy.get('[data-testid="pl-report"] tbody tr').should('have.length', 1)
            .and('contain', PAGE)
            .and('contain', 'Created')
            .and('contain', 'renewed');
        waitForVanityUrlContaining(PAGE, 'en', 'renewed');
        // The French URL was not selected
        getVanityUrls(PAGE).its('data.jcr.nodeByPath.vanityUrls').then((vanityUrls: {language: string; url: string}[]) => {
            const french = vanityUrls.filter(({language}) => language === 'fr');
            expect(french).to.have.length(1);
            expect(french[0].url).to.include('ancienne');
        });
    });

    it('works for an administrator of the site, and on that site only', () => {
        cy.logout();
        cy.login(SITE_A_ADMIN, SITE_A_ADMIN_PW);
        openSettings();
        save();
        scanPage(REGEN, 'Scan All Pages');
        cy.wait('@action').its('response.statusCode').should('eq', 200);

        // The module is enabled on this other site too, where the user has no role
        cy.visit(adminUrl(SITE_KEY_AUDIT), {failOnStatusCode: false});
        cy.get('body').should('not.be.empty');
        cy.get('#permalinkMode').should('not.exist');
        cy.get(AUDIT).should('not.exist');
    });
});
