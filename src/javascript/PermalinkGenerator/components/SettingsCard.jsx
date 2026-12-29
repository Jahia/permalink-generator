import React from 'react';
import PropTypes from 'prop-types';
import {useTranslation} from 'react-i18next';
import {Paper, Textarea, Typography} from '@jahia/moonstone';
import styles from '../PermalinkGenerator.module.scss';

export const MODES = {SMART: 'SMART', FORCE: 'FORCE'};

const MODE_TEXTS = {
    [MODES.SMART]: {title: 'label.modeSmart', help: 'label.modeSmartHelp'},
    [MODES.FORCE]: {title: 'label.modeForce', help: 'label.modeForceHelp'}
};

const EXCLUDED_PATHS_ROWS = 5;

export const SettingsCard = ({mode, excludedPaths, onModeChange, onExcludedPathsChange}) => {
    const {t} = useTranslation('permalink-generator');
    return (
        <Paper className={styles.pl_card} data-testid="pl-settings">
            <Typography className={styles.pl_description}>{t('label.desc')}</Typography>
            <div className={styles.pl_form}>
                <div className={styles.pl_field}>
                    <label className={styles.pl_label} htmlFor="permalinkMode">{t('label.modeLabel')}</label>
                    <select
                        id="permalinkMode"
                        className={styles.pl_select}
                        value={mode}
                        aria-describedby="permalinkModeHelp"
                        onChange={event => onModeChange(event.target.value)}
                    >
                        {Object.entries(MODE_TEXTS).map(([value, {title}]) => (
                            <option key={value} value={value}>{t(title)}</option>
                        ))}
                    </select>
                    <p id="permalinkModeHelp" className={styles.pl_modeHelp} data-mode={mode}>
                        {t(MODE_TEXTS[mode].help)}
                    </p>
                </div>
                <div className={styles.pl_field}>
                    <label className={styles.pl_label} htmlFor="excludedPaths">{t('label.exclLabel')}</label>
                    <Textarea
                        id="excludedPaths"
                        className={styles.pl_textarea}
                        rows={EXCLUDED_PATHS_ROWS}
                        placeholder={t('label.exclPlaceholder')}
                        value={excludedPaths}
                        aria-describedby="excludedPathsHelp"
                        onChange={event => onExcludedPathsChange(event.target.value)}
                    />
                    <p id="excludedPathsHelp" className={styles.pl_hint}>{t('label.exclHelp')}</p>
                </div>
            </div>
        </Paper>
    );
};

SettingsCard.propTypes = {
    mode: PropTypes.oneOf(Object.values(MODES)).isRequired,
    excludedPaths: PropTypes.string.isRequired,
    onModeChange: PropTypes.func.isRequired,
    onExcludedPathsChange: PropTypes.func.isRequired
};
