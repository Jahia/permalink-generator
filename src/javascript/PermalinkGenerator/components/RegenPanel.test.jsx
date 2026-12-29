import React from 'react';
import {vi} from 'vitest';
import {screen, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {RegenPanel} from './RegenPanel';
import {ACTION_URL, answerNodes, createAll, mockAction, node, renderWithServer} from '../testing/server';

const ABOUT = '/sites/testsite/home/about';
const CONTACT = '/sites/testsite/home/contact';
const NODES = [
    node(CONTACT, {langs: ['en', 'fr']}),
    node(ABOUT, {langs: ['en']}),
    node('/sites/testsite/home/same', {langs: ['en', 'fr']}),
    node('/sites/testsite/old/page')
];
const PREVIEWS = [
    {uuid: 'uuid-contact', language: 'en', willChange: true, isManual: false},
    {uuid: 'uuid-contact', language: 'fr', willChange: false, isManual: true}
];
const answer = params => params.get('preview') === 'true' ? {body: {results: PREVIEWS}} : createAll(params);

const setup = () => {
    const user = userEvent.setup();
    renderWithServer(
        <RegenPanel sitePath="/sites/testsite" langs={['en', 'fr']} excludedPaths={['/sites/testsite/old']} actionUrl={ACTION_URL}/>,
        () => answerNodes(NODES)
    );
    return user;
};

const scan = async user => {
    await user.click(screen.getByRole('button', {name: 'Scan All Pages'}));
    return screen.findByRole('table');
};

const regenerateButton = () => screen.getByRole('button', {name: /^Regenerate selected/});
const pathsOf = table => within(table).getAllByRole('row').slice(1).map(row => row.dataset.path);

describe('RegenPanel', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
    });
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    test('has a legend of six states', async () => {
        const user = setup();
        await user.click(screen.getByRole('button', {name: 'Show/hide colour legend'}));
        expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(6);
    });

    test('asks for a preview and lists, by path, the pages that would change', async () => {
        const calls = mockAction(answer);
        const user = setup();
        const table = await scan(user);
        expect(pathsOf(table)).toEqual([ABOUT, CONTACT]);
        expect(calls).toHaveLength(1);
        expect(calls[0].params.get('preview')).toBe('true');
        expect(calls[0].params.get('bypassExcluded')).toBe('false');
        expect(calls[0].params.getAll('nodeIds[]')).not.toContain('uuid-page');
    });

    test('selects every language of the listed pages, and gives their state back when deselected', async () => {
        mockAction(answer);
        const user = setup();
        const table = await scan(user);
        expect(regenerateButton()).toHaveTextContent('(4)');
        const contact = within(table).getByTitle(CONTACT).closest('tr');
        await user.click(within(contact).getByRole('checkbox'));
        expect(regenerateButton()).toHaveTextContent('(2)');
        expect(within(contact).getByRole('button', {name: /^EN — URL would change/})).toBeInTheDocument();
        expect(within(contact).getByRole('button', {name: /^FR — Manually set/})).toBeInTheDocument();
    });

    test('includes the excluded paths on demand', async () => {
        const calls = mockAction(answer);
        const user = setup();
        await user.click(screen.getByRole('checkbox', {name: 'Include excluded paths'}));
        const table = await scan(user);
        expect(calls[0].params.get('bypassExcluded')).toBe('true');
        expect(pathsOf(table)).toContain('/sites/testsite/old/page');
    });

    test('regenerates nothing when the confirmation is cancelled', async () => {
        const calls = mockAction(answer);
        const user = setup();
        await scan(user);
        await user.click(regenerateButton());
        const dialog = screen.getByRole('alertdialog', {name: 'Confirm regeneration'});
        await user.click(within(dialog).getByRole('button', {name: 'Cancel'}));
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
        expect(calls).toHaveLength(1);
    });

    test('regenerates with force after the confirmation and reports each URL', async () => {
        const calls = mockAction(answer);
        const user = setup();
        await scan(user);
        await user.click(regenerateButton());
        await user.click(screen.getByRole('button', {name: 'Regenerate'}));
        expect(await screen.findByText('✓ 4 vanity URL(s) regenerated')).toBeInTheDocument();
        expect(calls.slice(1).every(({params}) => params.get('force') === 'true')).toBe(true);
        const report = screen.getByRole('table', {name: 'Regeneration report'});
        expect(within(report).getAllByRole('row')).toHaveLength(5);
        expect(within(report).getAllByText('Created')).toHaveLength(4);
        expect(within(report).queryByText('Previous vanity')).not.toBeInTheDocument();
    });

    test('lists nothing when the preview fails: a page must not be selected on a guess', async () => {
        mockAction(() => ({status: 500, body: {error: 'no'}}));
        const user = setup();
        await user.click(screen.getByRole('button', {name: 'Scan All Pages'}));
        expect(await screen.findByText('Error: HTTP 500')).toBeInTheDocument();
        expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });
});
