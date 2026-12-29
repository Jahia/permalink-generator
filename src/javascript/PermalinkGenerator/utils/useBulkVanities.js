import {useRef, useState} from 'react';
import {useApolloClient} from '@apollo/client';
import {useTranslation} from 'react-i18next';
import {createScan, readBatch} from './scan';
import {generate} from './generate';
import {cellsOf, countSelected, markGenerated, setSelected} from './permalink';

const NO_STATUS = {tone: 'info', text: ''};

/**
 * Scan, selection and generation of the audit and the regeneration panels.
 *
 * @param actionUrl     URL of the generatePermalinks action
 * @param toRows        async (nodes) => rows to list for these nodes
 * @param isPreselected true to select every new row
 * @param isForced      true to replace the manual vanity URLs too
 * @param describeScan  ({total, listed, hasMore}) => status of a finished scan
 * @param messages      translation keys of the results of the generation
 */
export const useBulkVanities = ({actionUrl, toRows, isPreselected, isForced, describeScan, messages}) => {
    const {t} = useTranslation('permalink-generator');
    const client = useApolloClient();
    const scanRef = useRef(null);
    const [rows, setRows] = useState([]);
    const [total, setTotal] = useState(0);
    const [hasMore, setHasMore] = useState(false);
    const [selections, setSelections] = useState({});
    const [scanStatus, setScanStatus] = useState(NO_STATUS);
    const [isScanning, setIsScanning] = useState(false);
    const [generationStatus, setGenerationStatus] = useState(NO_STATUS);
    const [progress, setProgress] = useState(null);
    const [results, setResults] = useState([]);

    const readNext = async (scan, previousRows, previousSelections) => {
        setIsScanning(true);
        setScanStatus({tone: 'info', text: t('label.scanRunning')});
        try {
            const batch = await readBatch(client, scan);
            const newRows = await toRows(batch.nodes);
            const allRows = [...previousRows, ...newRows];
            // Kept only now: after a failure, "load more" reads the same batch again
            scanRef.current = batch.scan;
            setRows(allRows);
            setTotal(batch.scan.seen.length);
            setHasMore(batch.hasMore);
            setSelections(isPreselected ? setSelected(previousSelections, cellsOf(newRows), true) : previousSelections);
            setScanStatus(batch.errors.length > 0 ?
                {tone: 'error', text: t('label.errorGraphql', {message: batch.errors.join('; ')})} :
                describeScan({total: batch.scan.seen.length, listed: allRows.length, hasMore: batch.hasMore}));
        } catch (error) {
            console.error('Permalink scan failed', error);
            setScanStatus({tone: 'error', text: t('label.errorNetwork', {message: error.message || '?'})});
        } finally {
            setIsScanning(false);
        }
    };

    const start = path => {
        setRows([]);
        setSelections({});
        setHasMore(false);
        setGenerationStatus(NO_STATUS);
        setResults([]);
        return readNext(createScan(path), [], {});
    };

    const loadMore = () => readNext(scanRef.current, rows, selections);

    const describeOutcome = ({generated, failed, error}) => {
        if (failed > 0) {
            return generated > 0 ?
                {tone: 'warning', text: t(messages.partial, {generated, failed})} :
                {tone: 'error', text: t(messages.error, error)};
        }

        return generated > 0 ?
            {tone: 'success', text: t(messages.success, {generated})} :
            {tone: 'warning', text: t(messages.zero)};
    };

    const run = async () => {
        const selectedCount = countSelected(selections);
        let sentCount = 0;
        setProgress(0);
        setGenerationStatus(NO_STATUS);
        setResults([]);
        const outcome = await generate({
            actionUrl,
            selections,
            isForced,
            onChunk: ({lang, uuids, generated}) => {
                const sentCells = uuids.map(uuid => ({uuid, lang}));
                sentCount += uuids.length;
                setProgress(sentCount / selectedCount);
                setRows(previous => markGenerated(previous, generated, lang));
                setSelections(previous => setSelected(previous, sentCells, false));
            }
        });
        setProgress(null);
        setResults(outcome.results);
        setGenerationStatus(describeOutcome({...outcome, generated: outcome.results.length}));
    };

    return {
        rows,
        total,
        hasMore,
        selections,
        scanStatus,
        generationStatus,
        progress,
        results,
        selectedCount: countSelected(selections),
        isScanning,
        isGenerating: progress !== null,
        hasResults: rows.length > 0 || hasMore,
        select: (cells, selected) => setSelections(previous => setSelected(previous, cells, selected)),
        start,
        loadMore,
        run,
        fail: text => setScanStatus({tone: 'error', text})
    };
};
