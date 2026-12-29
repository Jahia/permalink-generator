import {vi} from 'vitest';
import {CHUNK_SIZE, generate} from './generate';
import {ACTION_URL, createAll, mockAction} from '../testing/server';

const select = (count, langs) => Object.fromEntries(Array.from({length: count}, (_, index) => [`uuid-${index}`, langs]));

describe('generate', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
    });
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    test('sends the pages in chunks, one language at a time', async () => {
        const calls = mockAction(createAll);
        const outcome = await generate({actionUrl: ACTION_URL, selections: select(CHUNK_SIZE + 1, ['en', 'fr']), onChunk: () => {}});
        expect(calls.map(({params}) => [params.getAll('languages[]'), params.getAll('nodeIds[]').length]))
            .toEqual([[['en'], CHUNK_SIZE], [['en'], 1], [['fr'], CHUNK_SIZE], [['fr'], 1]]);
        expect(calls[0]).toMatchObject({method: 'POST', url: ACTION_URL});
        expect(calls[0].params.has('force')).toBe(false);
        expect(outcome.results).toHaveLength(2 * (CHUNK_SIZE + 1));
    });

    test('goes on after a refused request and keeps its status', async () => {
        mockAction(params => params.get('languages[]') === 'en' ? {status: 403, body: {error: 'no'}} : createAll(params));
        const outcome = await generate({actionUrl: ACTION_URL, selections: select(2, ['en', 'fr']), onChunk: () => {}});
        expect(outcome).toMatchObject({failed: 2, error: {status: 403, lang: 'en'}});
        expect(outcome.results).toHaveLength(2);
    });

    test('counts only what the server did', async () => {
        mockAction(() => ({body: {results: [{uuid: 'uuid-0', action: 'skipped'}]}}));
        const onChunk = vi.fn();
        const outcome = await generate({actionUrl: ACTION_URL, selections: select(2, ['en']), onChunk});
        expect(outcome).toEqual({results: [], failed: 0, error: null});
        expect(onChunk).toHaveBeenCalledWith({lang: 'en', uuids: ['uuid-0', 'uuid-1'], generated: []});
    });

    test('takes an answer that is not the JSON of the action as a failure', async () => {
        mockAction(() => ({body: '<html>Login</html>'}));
        const outcome = await generate({actionUrl: ACTION_URL, selections: select(1, ['en']), onChunk: () => {}});
        expect(outcome.failed).toBe(1);
    });
});
