import React from 'react';
import {vi} from 'vitest';
import {screen, waitFor, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {AuditPanel} from './AuditPanel';
import {ACTION_URL, answerNodes, createAll, mockAction, node, NODES, renderWithServer} from '../testing/server';

const setup = ({nodes = NODES, excludedPaths = [], graphql = () => answerNodes(nodes)} = {}) => {
    const user = userEvent.setup();
    renderWithServer(
        <AuditPanel sitePath="/sites/testsite" langs={['en', 'fr']} excludedPaths={excludedPaths} actionUrl={ACTION_URL}/>,
        graphql
    );
    return user;
};

const scan = user => user.click(screen.getByRole('button', {name: 'Scan'}));
const generateButton = () => screen.getByRole('button', {name: /^Generate permalinks/});
const rowOf = path => screen.getByTitle(path).closest('tr');

describe('AuditPanel', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
    });
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    test('shows and hides the legend of its four states', async () => {
        const user = setup();
        const button = screen.getByRole('button', {name: 'Show/hide colour legend'});
        expect(button).toHaveAttribute('aria-expanded', 'false');
        await user.click(button);
        expect(button).toHaveAttribute('aria-expanded', 'true');
        expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(4);
    });

    test('refuses a path outside of the sites', async () => {
        const user = setup();
        await user.clear(screen.getByLabelText('Start path'));
        await user.type(screen.getByLabelText('Start path'), 'invalid');
        await scan(user);
        expect(screen.getByText('Path must start with /sites/')).toBeInTheDocument();
        expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    test('lists the pages with a missing vanity URL and leaves the homepage out of the selection', async () => {
        const user = setup();
        await scan(user);
        expect(await screen.findByText('3 pages scanned — 3 with at least one missing permalink')).toBeInTheDocument();
        await user.click(screen.getByRole('checkbox', {name: 'Select / deselect all missing'}));
        expect(generateButton()).toHaveTextContent('(3)');
        expect(within(rowOf('/sites/testsite/home')).queryAllByRole('button')).toHaveLength(0);
        expect(within(rowOf('/sites/testsite/home')).getByRole('checkbox')).toBeDisabled();
        expect(within(rowOf('/sites/testsite/home/contact')).getAllByRole('button')).toHaveLength(1);
    });

    test('scans with the Enter key', async () => {
        const user = setup();
        await user.type(screen.getByLabelText('Start path'), '{enter}');
        expect(await screen.findByRole('table')).toBeInTheDocument();
    });

    test('selects one language, a row or a column', async () => {
        const user = setup();
        await scan(user);
        await screen.findByRole('table');
        await user.click(screen.getByRole('checkbox', {name: 'FR — click to select/deselect all'}));
        expect(generateButton()).toHaveTextContent('(2)');
        const about = rowOf('/sites/testsite/home/about');
        await user.click(within(about).getByRole('button', {name: 'FR — Selected — click to deselect'}));
        expect(generateButton()).toHaveTextContent('(1)');
        await user.click(within(about).getByRole('checkbox'));
        expect(generateButton()).toHaveTextContent('(3)');
    });

    test('generates the selection without force and marks it', async () => {
        const calls = mockAction(createAll);
        const user = setup();
        await scan(user);
        await screen.findByRole('table');
        await user.click(screen.getByRole('checkbox', {name: 'Select / deselect all missing'}));
        await user.click(generateButton());
        expect(await screen.findByText('✓ 3 permalink(s) generated')).toBeInTheDocument();
        expect(calls.every(({params}) => !params.has('force'))).toBe(true);
        expect(within(rowOf('/sites/testsite/home/about')).getAllByText(/Generated/)).toHaveLength(2);
        expect(generateButton()).toBeDisabled();
    });

    test('leaves a page as missing when the server did nothing for it', async () => {
        mockAction(() => ({body: {results: []}}));
        const user = setup();
        await scan(user);
        await screen.findByRole('table');
        await user.click(screen.getByRole('checkbox', {name: 'Select / deselect all missing'}));
        await user.click(generateButton());
        expect(await screen.findByText('0 permalinks generated — check server logs')).toBeInTheDocument();
        expect(within(rowOf('/sites/testsite/home/about')).getAllByRole('button', {name: /Missing/})).toHaveLength(2);
    });

    test('shows the status of a refused generation', async () => {
        mockAction(() => ({status: 403, body: {error: 'no'}}));
        const user = setup({nodes: [node('/sites/testsite/home/contact', {langs: ['en']})]});
        await scan(user);
        await screen.findByRole('table');
        await user.click(screen.getByRole('checkbox', {name: 'Select / deselect all missing'}));
        await user.click(generateButton());
        expect(await screen.findByText('HTTP 403 (fr) — check server logs')).toBeInTheDocument();
    });

    test('says that all is good when nothing is missing, excluded paths aside', async () => {
        const user = setup({
            nodes: [node('/sites/testsite/home/ok', {langs: ['en', 'fr']}), node('/sites/testsite/old/page')],
            excludedPaths: ['/sites/testsite/old']
        });
        await scan(user);
        expect(await screen.findByText('✓ 2 pages scanned — all permalinks up to date')).toBeInTheDocument();
        expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    test('shows a GraphQL error', async () => {
        const user = setup({graphql: () => ({errors: [{message: 'refused'}]})});
        await scan(user);
        await waitFor(() => expect(screen.getByText(/^GraphQL error: refused/)).toBeInTheDocument());
    });
});
