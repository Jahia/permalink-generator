import React, {useState} from 'react';
import PropTypes from 'prop-types';
import {useTranslation} from 'react-i18next';
import {Button, Paper, Search} from '@jahia/moonstone';
import styles from '../PermalinkGenerator.module.scss';
import {hasActiveDefault, isExcluded, STATE, toRow} from '../utils/permalink';
import {postAction} from '../utils/action';
import {useBulkVanities} from '../utils/useBulkVanities';
import {BulkResults} from './BulkResults';
import {ConfirmDialog} from './ConfirmDialog';
import {RegenReport} from './RegenReport';
import {PanelHeader, Status} from './shared';

const MESSAGES = {
    success: 'label.regenSuccess',
    partial: 'label.regenPartial',
    error: 'label.regenError',
    zero: 'label.regenZero'
};

const getState = (node, lang, previews) => {
    if (!hasActiveDefault(node.vanityUrls, lang)) {
        return STATE.MISSING;
    }

    const preview = previews.find(({uuid, language}) => uuid === node.uuid && language === lang);
    if (preview?.willChange) {
        return STATE.STALE;
    }

    return preview?.isManual ? STATE.MANUAL : STATE.EXISTING;
};

const byPath = (a, b) => {
    if (a.path === b.path) {
        return 0;
    }

    return a.path < b.path ? -1 : 1;
};

export const RegenPanel = ({sitePath, langs, excludedPaths, actionUrl}) => {
    const {t} = useTranslation('permalink-generator');
    const [isBypassingExcluded, setIsBypassingExcluded] = useState(false);
    const [isConfirming, setIsConfirming] = useState(false);

    // The server tells, for each page and language, whether its rules give another URL than the current one
    const toRows = async nodes => {
        const candidates = nodes.filter(node => isBypassingExcluded || !isExcluded(node.path, excludedPaths));
        if (candidates.length === 0) {
            return [];
        }

        const previews = await postAction(actionUrl, {
            uuids: candidates.map(({uuid}) => uuid),
            langs,
            preview: true,
            bypassExcluded: isBypassingExcluded
        });
        return [...candidates]
            .sort(byPath)
            .map(node => toRow(node, Object.fromEntries(langs.map(lang => [lang, getState(node, lang, previews)])), langs))
            .filter(({states}) => Object.values(states).some(state => state !== STATE.EXISTING));
    };

    const bulk = useBulkVanities({
        actionUrl,
        toRows,
        isPreselected: true,
        isForced: true,
        describeScan: ({total, listed}) => ({tone: 'info', text: t('label.regenScanned', {total, listed})}),
        messages: MESSAGES
    });
    const labels = {
        [STATE.MISSING]: t('label.pillMissing'),
        [STATE.STALE]: t('label.pillStale'),
        [STATE.MANUAL]: t('label.pillManual'),
        [STATE.EXISTING]: t('label.pillHasForce'),
        [STATE.SELECTED]: t('label.pillSelForce'),
        [STATE.GENERATED]: t('label.pillGenerated')
    };

    const handleConfirm = () => {
        setIsConfirming(false);
        bulk.run();
    };

    return (
        <Paper className={styles.pl_card} data-testid="pl-regen">
            <PanelHeader
                title={t('label.regenTitle')}
                description={t('label.regenDesc')}
                legendId="plRegenLegend"
                legend={Object.entries(labels).map(([state, label]) => ({state, label}))}
            />
            <div className={styles.pl_row}>
                <Button
                    size="big"
                    icon={<Search/>}
                    label={t('label.regenScan')}
                    isDisabled={bulk.isScanning || bulk.isGenerating}
                    aria-busy={bulk.isScanning}
                    onClick={() => bulk.start(sitePath)}
                />
                <label className={styles.pl_checkbox}>
                    <input
                        type="checkbox"
                        id="plRegenBypass"
                        checked={isBypassingExcluded}
                        onChange={event => setIsBypassingExcluded(event.target.checked)}
                    />
                    {t('label.regenBypass')}
                </label>
                <Status tone={bulk.scanStatus.tone}>{bulk.scanStatus.text}</Status>
            </div>
            {bulk.hasResults && (
                <BulkResults
                    bulk={bulk}
                    title={t('label.regenTitle')}
                    summary={t('label.regenSummary', {pages: bulk.rows.length})}
                    langs={langs}
                    labels={labels}
                    generateLabel={t('label.regenGenerate')}
                    generateColor="danger"
                    onGenerate={() => setIsConfirming(true)}
                >
                    {bulk.results.length > 0 && <RegenReport results={bulk.results}/>}
                </BulkResults>
            )}
            {isConfirming && <ConfirmDialog onCancel={() => setIsConfirming(false)} onConfirm={handleConfirm}/>}
        </Paper>
    );
};

RegenPanel.propTypes = {
    sitePath: PropTypes.string.isRequired,
    langs: PropTypes.arrayOf(PropTypes.string).isRequired,
    excludedPaths: PropTypes.arrayOf(PropTypes.string).isRequired,
    actionUrl: PropTypes.string.isRequired
};
