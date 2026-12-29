import React from 'react';
import {vi} from 'vitest';
import {screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {PermalinkGenerator} from './PermalinkGenerator';
import {answerNodes, node, renderWithServer} from './testing/server';

const SITE = {
    uuid: 'uuid-site',
    workspace: 'EDIT',
    path: '/sites/testsite',
    languages: {values: ['fr', 'en']},
    defaultLanguage: {value: 'en'},
    mode: null,
    excludedPaths: null
};

const setup = ({site = SITE, save = () => ({jcr: {mutateNode: {addMixins: [], modeProperty: null, excludedPaths: null}}}), nodes = []} = {}) => {
    const saved = [];
    const answers = {
        PermalinkGeneratorSettings: () => site.errors ? site : {jcr: {nodeByPath: site}},
        SavePermalinkGeneratorSettings: variables => {
            saved.push(variables);
            return save();
        },
        PermalinkGeneratorNodes: () => answerNodes(nodes)
    };
    renderWithServer(<PermalinkGenerator siteKey="testsite"/>, (operation, variables) => answers[operation](variables));
    return {user: userEvent.setup(), saved};
};

const modeSelect = () => screen.findByLabelText('Vanity URL mode');
const pathsField = () => screen.getByLabelText('Excluded paths');
const click = (user, name) => user.click(screen.getByRole('button', {name}));

describe('PermalinkGenerator', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
    });
    afterEach(() => {
        vi.restoreAllMocks();
    });

    test('has one page title and a title for each panel', async () => {
        setup();
        await modeSelect();
        expect(screen.getByRole('heading', {level: 1, name: 'Permalink Generator'})).toBeInTheDocument();
        expect(screen.getByRole('heading', {level: 2, name: 'Missing Permalink Audit'})).toBeInTheDocument();
        expect(screen.getByRole('heading', {level: 2, name: 'Force Regeneration'})).toBeInTheDocument();
        expect(screen.getByLabelText('Start path')).toHaveValue('/sites/testsite');
    });

    test('starts in smart mode on a site without settings', async () => {
        setup();
        expect(await modeSelect()).toHaveValue('SMART');
        expect(pathsField()).toHaveValue('');
        expect(screen.getByText(/^The module creates vanity URLs for new and renamed pages/)).toBeInTheDocument();
    });

    test('shows the saved settings, and explains the mode that is picked', async () => {
        const {user} = setup({site: {...SITE, mode: {value: 'FORCE'}, excludedPaths: {values: ['/sites/testsite/a', '/sites/testsite/b']}}});
        expect(await modeSelect()).toHaveValue('FORCE');
        expect(pathsField()).toHaveValue('/sites/testsite/a\n/sites/testsite/b');
        expect(screen.getByText(/^The module always applies its rules/)).toBeInTheDocument();
        await user.selectOptions(await modeSelect(), 'SMART');
        expect(screen.queryByText(/^The module always applies its rules/)).not.toBeInTheDocument();
    });

    test('saves the mode and the excluded paths, which the next scan follows', async () => {
        const {user, saved} = setup({nodes: [node('/sites/testsite/old/page')]});
        await user.selectOptions(await modeSelect(), 'FORCE');
        await user.type(pathsField(), ' /sites/testsite/old {enter}{enter}');
        await click(user, 'Save');
        expect(await screen.findByText('Settings saved')).toBeInTheDocument();
        expect(saved).toEqual([{path: '/sites/testsite', mode: 'FORCE', paths: ['/sites/testsite/old']}]);
        expect(pathsField()).toHaveValue('/sites/testsite/old');
        await click(user, 'Scan');
        expect(await screen.findByText('✓ 1 pages scanned — all permalinks up to date')).toBeInTheDocument();
    });

    test('goes back to the saved settings on cancel', async () => {
        const {user, saved} = setup();
        await user.selectOptions(await modeSelect(), 'FORCE');
        await user.type(pathsField(), '/sites/testsite/old');
        await click(user, 'Cancel');
        expect(await modeSelect()).toHaveValue('SMART');
        expect(pathsField()).toHaveValue('');
        expect(saved).toEqual([]);
    });

    test('keeps the form and shows the reason when the save is refused', async () => {
        const {user} = setup({save: () => ({errors: [{message: 'Permission denied'}]})});
        await user.selectOptions(await modeSelect(), 'FORCE');
        await click(user, 'Save');
        expect(await screen.findByText('Permission denied')).toBeInTheDocument();
        expect(await modeSelect()).toHaveValue('FORCE');
    });

    test('shows the reason when the settings cannot be read', async () => {
        setup({site: {errors: [{message: 'Access denied'}]}});
        expect(await screen.findByRole('alert')).toHaveTextContent('GraphQL error: Access denied');
        expect(screen.queryByRole('button', {name: 'Save'})).not.toBeInTheDocument();
    });
});
