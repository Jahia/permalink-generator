import React from 'react';
import PropTypes from 'prop-types';
import {useTranslation} from 'react-i18next';
import {Button, Reload, Typography} from '@jahia/moonstone';
import styles from '../PermalinkGenerator.module.scss';
import {Status} from './shared';
import {VanityTable} from './VanityTable';

// What a scan found, with the button that generates the selected vanity URLs
export const BulkResults = ({bulk, title, summary, langs, labels, generateLabel, generateColor, onGenerate, children}) => {
    const {t} = useTranslation('permalink-generator');
    const {rows, total, hasMore, selections, selectedCount, generationStatus, progress, isScanning, isGenerating} = bulk;
    return (
        <div className={styles.pl_results}>
            <div className={styles.pl_row}>
                <Typography weight="bold">{summary}</Typography>
                <Button
                    size="big"
                    color={generateColor}
                    icon={<Reload/>}
                    label={`${generateLabel} (${selectedCount})`}
                    isDisabled={selectedCount === 0 || isGenerating || isScanning}
                    aria-busy={isGenerating}
                    onClick={onGenerate}
                />
                <Status tone={generationStatus.tone}>{generationStatus.text}</Status>
            </div>
            {isGenerating && (
                <progress className={styles.pl_progress} max={1} value={progress} aria-label={t('label.generating')}/>
            )}
            <VanityTable
                caption={title}
                rows={rows}
                langs={langs}
                labels={labels}
                selections={selections}
                isDisabled={isGenerating}
                onSelect={bulk.select}
            />
            {hasMore && (
                <div className={styles.pl_row}>
                    <Button
                        size="big"
                        label={t('label.auditLoadMore')}
                        isDisabled={isScanning || isGenerating}
                        aria-busy={isScanning}
                        onClick={bulk.loadMore}
                    />
                    <Typography variant="caption">{t('label.loadMoreSt', {total, listed: rows.length})}</Typography>
                </div>
            )}
            {children}
        </div>
    );
};

BulkResults.propTypes = {
    bulk: PropTypes.object.isRequired,
    title: PropTypes.string.isRequired,
    summary: PropTypes.string.isRequired,
    langs: PropTypes.arrayOf(PropTypes.string).isRequired,
    labels: PropTypes.object.isRequired,
    generateLabel: PropTypes.string.isRequired,
    generateColor: PropTypes.string,
    onGenerate: PropTypes.func.isRequired,
    children: PropTypes.node
};
