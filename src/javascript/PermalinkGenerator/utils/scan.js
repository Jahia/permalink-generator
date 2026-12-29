import {FIND_NODES} from '../PermalinkGenerator.gql';

export const BATCH_SIZE = 100;

const NODE_TYPES = ['jnt:page', 'jmix:mainResource'];

const toQuery = (nodeType, path) =>
    `SELECT * FROM [${nodeType}] AS n WHERE ISDESCENDANTNODE(n, '${path.replaceAll('\'', '\'\'')}')`;

export const createScan = path => ({
    path,
    seen: [],
    // Each node type is paged on its own, since one runs out before the other
    sources: NODE_TYPES.map(nodeType => ({nodeType, offset: 0, isDone: false}))
});

const fetchSource = async (client, path, source) => {
    if (source.isDone) {
        return {nodes: [], errors: [], source};
    }

    const {data, errors} = await client.query({
        query: FIND_NODES,
        variables: {query: toQuery(source.nodeType, path), limit: BATCH_SIZE, offset: source.offset},
        fetchPolicy: 'no-cache',
        errorPolicy: 'all'
    });
    const nodes = data?.jcr?.nodesByQuery?.nodes || [];
    const isFull = nodes.length === BATCH_SIZE;
    return {
        nodes,
        errors: (errors || []).map(error => error.message),
        source: {...source, offset: source.offset + nodes.length, isDone: !isFull}
    };
};

/**
 * Reads the next batch of pages and renderable content.
 * Returns the nodes that no earlier batch listed and the scan to continue from.
 */
export const readBatch = async (client, scan) => {
    const batches = await Promise.all(scan.sources.map(source => fetchSource(client, scan.path, source)));
    const known = new Set(scan.seen);
    const nodes = batches.flatMap(batch => batch.nodes).filter(node => {
        const isNew = !known.has(node.uuid);
        known.add(node.uuid);
        return isNew;
    });
    const sources = batches.map(batch => batch.source);
    return {
        nodes,
        errors: batches.flatMap(batch => batch.errors),
        hasMore: sources.some(source => !source.isDone),
        scan: {...scan, seen: [...known], sources}
    };
};
