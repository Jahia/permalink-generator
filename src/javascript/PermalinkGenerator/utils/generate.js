import {groupByLang} from './permalink';
import {postAction} from './action';

export const CHUNK_SIZE = 20;

const toChunks = selections => Object.entries(groupByLang(selections)).flatMap(([lang, uuids]) =>
    Array.from({length: Math.ceil(uuids.length / CHUNK_SIZE)}, (_, index) => ({
        lang,
        uuids: uuids.slice(index * CHUNK_SIZE, (index + 1) * CHUNK_SIZE)
    })));

/**
 * Sends the selected cells to the action, one request at a time.
 * A failed request does not stop the next ones; `onChunk` is called after each request that succeeds.
 */
export const generate = async ({actionUrl, selections, isForced, onChunk}) => {
    const outcome = {results: [], failed: 0, error: null};
    for (const {lang, uuids} of toChunks(selections)) {
        try {
            // One at a time on purpose: the server computes a child URL from the saved URL of its parent
            // eslint-disable-next-line no-await-in-loop
            const answers = await postAction(actionUrl, {uuids, langs: [lang], ...(isForced && {force: true})});
            const results = answers.filter(({action}) => action !== 'skipped').map(result => ({...result, language: lang}));
            outcome.results = [...outcome.results, ...results];
            onChunk({lang, uuids, generated: results.map(({uuid}) => uuid)});
        } catch (error) {
            console.error('Permalink generation failed', error);
            outcome.failed += uuids.length;
            outcome.error = {status: error.status || '?', lang};
        }
    }

    return outcome;
};
