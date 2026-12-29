import {vi} from 'vitest';
import {BATCH_SIZE, createScan, readBatch} from './scan';

const many = (prefix, count) => Array.from({length: count}, (_, index) => ({uuid: `${prefix}-${index}`}));

// A client that pages through the nodes of each type
const clientFor = nodesByType => ({
    query: vi.fn(async ({variables: {query, limit, offset}}) => {
        const [, nodeType] = /\[(.+?)]/.exec(query);
        return {data: {jcr: {nodesByQuery: {nodes: nodesByType[nodeType].slice(offset, offset + limit)}}}};
    })
});

describe('readBatch', () => {
    test('lists each node once, although a page is found by both queries', async () => {
        const pages = many('page', 3);
        const batch = await readBatch(clientFor({'jnt:page': pages, 'jmix:mainResource': [...pages, ...many('news', 2)]}), createScan('/sites/a'));
        expect(batch.nodes).toHaveLength(5);
        expect(batch.hasMore).toBe(false);
    });

    test('pages each node type on its own and never lists a node twice', async () => {
        const pages = many('page', BATCH_SIZE + 20);
        const client = clientFor({'jnt:page': pages, 'jmix:mainResource': many('news', 30)});
        const first = await readBatch(client, createScan('/sites/a'));
        expect(first.nodes).toHaveLength(BATCH_SIZE + 30);
        expect(first.hasMore).toBe(true);

        const second = await readBatch(client, first.scan);
        expect(second.nodes.map(({uuid}) => uuid)).toEqual(pages.slice(BATCH_SIZE).map(({uuid}) => uuid));
        expect(second.hasMore).toBe(false);
        expect(second.scan.seen).toHaveLength(BATCH_SIZE + 50);
        // The type that ran out is not queried again
        expect(client.query).toHaveBeenCalledTimes(3);
    });

    test('doubles the quotes of the path in the query', async () => {
        const client = clientFor({'jnt:page': [], 'jmix:mainResource': []});
        await readBatch(client, createScan('/sites/a/l\'été'));
        expect(client.query.mock.calls[0][0].variables.query).toContain('ISDESCENDANTNODE(n, \'/sites/a/l\'\'été\')');
    });

    test('reports GraphQL errors', async () => {
        const client = {query: async () => ({data: null, errors: [{message: 'refused'}]})};
        const batch = await readBatch(client, createScan('/sites/a'));
        expect(batch.errors).toEqual(['refused', 'refused']);
        expect(batch.nodes).toEqual([]);
    });
});
