import React from 'react';
import PropTypes from 'prop-types';
import {useTranslation} from 'react-i18next';
import {Typography} from '@jahia/moonstone';
import styles from '../PermalinkGenerator.module.scss';
import {Pill} from './shared';

// The actions of the server and their labels
const ACTIONS = new Map([
    ['created', 'label.reportCreated'],
    ['promoted', 'label.reportPromoted'],
    ['already_correct', 'label.reportCorrect']
]);

export const RegenReport = ({results}) => {
    const {t} = useTranslation('permalink-generator');
    const hasOldUrls = results.some(({oldUrl}) => oldUrl);
    return (
        <section aria-labelledby="plReportTitle">
            <Typography component="h3" variant="subheading" id="plReportTitle">{t('label.reportTitle')}</Typography>
            <div className={styles.pl_tableWrapper}>
                <table className={styles.pl_table} data-testid="pl-report" aria-labelledby="plReportTitle">
                    <thead>
                        <tr>
                            <th scope="col">{t('label.reportColLang')}</th>
                            <th scope="col">{t('label.reportColPath')}</th>
                            <th scope="col">{t('label.reportColAction')}</th>
                            {hasOldUrls && <th scope="col">{t('label.reportColOldUrl')}</th>}
                            <th scope="col">{t('label.reportColNewUrl')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {results.map(({uuid, path, language, action, url, oldUrl}) => (
                            <tr key={`${uuid}-${language}`}>
                                <td><Pill>{language}</Pill></td>
                                <td className={styles.pl_path} title={path}>{path}</td>
                                <td>{ACTIONS.has(action) ? t(ACTIONS.get(action)) : action}</td>
                                {hasOldUrls && <td className={styles.pl_path}>{oldUrl || '—'}</td>}
                                <td className={styles.pl_path}>{url}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
};

RegenReport.propTypes = {
    results: PropTypes.arrayOf(PropTypes.shape({
        uuid: PropTypes.string.isRequired,
        path: PropTypes.string,
        language: PropTypes.string.isRequired,
        action: PropTypes.string,
        url: PropTypes.string,
        oldUrl: PropTypes.string
    })).isRequired
};
