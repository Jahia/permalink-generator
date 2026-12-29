import React, {useState} from 'react';
import PropTypes from 'prop-types';
import {useTranslation} from 'react-i18next';
import {Button, Input, Paper, Search} from '@jahia/moonstone';
import styles from '../PermalinkGenerator.module.scss';
import {hasActiveDefault, isExcluded, STATE, toRow} from '../utils/permalink';
import {useBulkVanities} from '../utils/useBulkVanities';
import {BulkResults} from './BulkResults';
import {PanelHeader, Status} from './shared';

const MESSAGES = {
    success: 'label.genSuccess',
    partial: 'label.genPartial',
    error: 'label.genError',
    zero: 'label.genZero'
};

// The pages that have no vanity URL in one language at least
const toMissingRows = (nodes, langs, excludedPaths) => nodes
    .filter(node => !isExcluded(node.path, excludedPaths))
    .map(node => ({node, missing: langs.filter(lang => !hasActiveDefault(node.vanityUrls, lang))}))
    .filter(({missing}) => missing.length > 0)
    .map(({node, missing}) => {
        const states = langs.map(lang => [lang, missing.includes(lang) ? STATE.MISSING : STATE.EXISTING]);
        return toRow(node, Object.fromEntries(states), missing);
    });

export const AuditPanel = ({sitePath, langs, excludedPaths, actionUrl}) => {
    const {t} = useTranslation('permalink-generator');
    const [path, setPath] = useState(sitePath);
    const bulk = useBulkVanities({
        actionUrl,
        toRows: async nodes => toMissingRows(nodes, langs, excludedPaths),
        describeScan: ({total, listed, hasMore}) => listed === 0 && !hasMore ?
            {tone: 'success', text: t('label.allGood', {total})} :
            {tone: 'info', text: t('label.scanned', {total, listed})},
        messages: MESSAGES
    });
    const labels = {
        [STATE.MISSING]: t('label.pillMissing'),
        [STATE.SELECTED]: t('label.pillSelected'),
        [STATE.EXISTING]: t('label.pillExisting'),
        [STATE.GENERATED]: t('label.pillGenerated')
    };

    const isBusy = bulk.isScanning || bulk.isGenerating;

    const handleScan = event => {
        event.preventDefault();
        // The Enter key submits the form although the button is disabled
        if (isBusy) {
            return;
        }

        const trimmed = path.trim();
        if (trimmed.startsWith('/sites/')) {
            bulk.start(trimmed);
        } else {
            bulk.fail(t('label.pathRequired'));
        }
    };

    return (
        <Paper className={styles.pl_card} data-testid="pl-audit">
            <PanelHeader
                title={t('label.auditTitle')}
                description={t('label.auditDesc')}
                legendId="plAuditLegend"
                legend={Object.entries(labels).map(([state, label]) => ({state, label}))}
            />
            <form className={styles.pl_field} onSubmit={handleScan}>
                <label className={styles.pl_label} htmlFor="plAuditPath">{t('label.auditStartPath')}</label>
                <div className={styles.pl_row}>
                    <Input
                        id="plAuditPath"
                        size="big"
                        className={styles.pl_input}
                        value={path}
                        aria-describedby="plAuditStatus"
                        onChange={event => setPath(event.target.value)}
                    />
                    <Button
                        type="button"
                        size="big"
                        icon={<Search/>}
                        label={t('label.auditScan')}
                        isDisabled={isBusy}
                        aria-busy={bulk.isScanning}
                        onClick={handleScan}
                    />
                    <Status id="plAuditStatus" tone={bulk.scanStatus.tone}>{bulk.scanStatus.text}</Status>
                </div>
            </form>
            {bulk.hasResults && (
                <BulkResults
                    bulk={bulk}
                    title={t('label.auditTitle')}
                    summary={t('label.summary', {pages: bulk.rows.length})}
                    langs={langs}
                    labels={labels}
                    generateLabel={t('label.auditGenerate')}
                    onGenerate={bulk.run}
                />
            )}
        </Paper>
    );
};

AuditPanel.propTypes = {
    sitePath: PropTypes.string.isRequired,
    langs: PropTypes.arrayOf(PropTypes.string).isRequired,
    excludedPaths: PropTypes.arrayOf(PropTypes.string).isRequired,
    actionUrl: PropTypes.string.isRequired
};
