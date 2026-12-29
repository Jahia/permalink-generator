import React, {useState} from 'react';
import PropTypes from 'prop-types';
import {useMutation, useQuery} from '@apollo/client';
import {useTranslation} from 'react-i18next';
import {Button, Header, LayoutContent, Loader, Paper} from '@jahia/moonstone';
import styles from './PermalinkGenerator.module.scss';
import {GET_SETTINGS, SAVE_SETTINGS} from './PermalinkGenerator.gql';
import {AuditPanel} from './components/AuditPanel';
import {RegenPanel} from './components/RegenPanel';
import {MODES, SettingsCard} from './components/SettingsCard';
import {Status} from './components/shared';
import {getActionUrl} from './utils/action';
import {parsePaths} from './utils/permalink';

const toSettings = site => ({
    mode: MODES[site.mode?.value] || MODES.SMART,
    excludedPaths: site.excludedPaths?.values || []
});

const toForm = ({mode, excludedPaths}) => ({mode, excludedPaths: excludedPaths.join('\n')});

const SettingsPage = ({siteKey, site}) => {
    const {t} = useTranslation('permalink-generator');
    // The scans follow the saved settings, as the server does, and not the form being edited
    const [saved, setSaved] = useState(() => toSettings(site));
    const [form, setForm] = useState(() => toForm(saved));
    const [status, setStatus] = useState({tone: 'info', text: ''});
    const [saveSettings, {loading: isSaving}] = useMutation(SAVE_SETTINGS);

    const langs = [...(site.languages?.values || [])].sort();
    const panel = {
        sitePath: site.path,
        langs,
        excludedPaths: saved.excludedPaths,
        actionUrl: getActionUrl(siteKey, site.defaultLanguage?.value || langs[0])
    };

    const edit = change => {
        setForm(previous => ({...previous, ...change}));
        setStatus({tone: 'info', text: ''});
    };

    const handleSave = async () => {
        const settings = {mode: form.mode, excludedPaths: parsePaths(form.excludedPaths)};
        setStatus({tone: 'info', text: ''});
        try {
            await saveSettings({variables: {path: site.path, mode: settings.mode, paths: settings.excludedPaths}});
            setSaved(settings);
            setForm(toForm(settings));
            setStatus({tone: 'success', text: t('label.saveSuccess')});
        } catch (error) {
            console.error('Saving the permalink settings failed', error);
            setStatus({tone: 'error', text: error.message || t('label.saveError')});
        }
    };

    return (
        <LayoutContent
            hasPadding
            className={styles.pl_layout}
            header={(
                <Header
                    title={t('label.title')}
                    mainActions={[
                        <Button
                            key="cancel"
                            size="big"
                            variant="ghost"
                            label={t('label.cancel')}
                            isDisabled={isSaving}
                            onClick={() => edit(toForm(saved))}
                        />,
                        <Button
                            key="save"
                            size="big"
                            label={t('label.save')}
                            isDisabled={isSaving}
                            aria-busy={isSaving}
                            onClick={handleSave}
                        />
                    ]}
                />
            )}
            content={(
                <div className={styles.pl_cards}>
                    <Status data-testid="pl-save-status" tone={status.tone}>{status.text}</Status>
                    <SettingsCard
                        mode={form.mode}
                        excludedPaths={form.excludedPaths}
                        onModeChange={mode => edit({mode})}
                        onExcludedPathsChange={excludedPaths => edit({excludedPaths})}
                    />
                    <AuditPanel {...panel}/>
                    <RegenPanel {...panel}/>
                </div>
            )}
        />
    );
};

SettingsPage.propTypes = {
    siteKey: PropTypes.string.isRequired,
    site: PropTypes.object.isRequired
};

export const PermalinkGenerator = ({siteKey}) => {
    const {t} = useTranslation('permalink-generator');
    const {data, loading, error} = useQuery(GET_SETTINGS, {
        variables: {path: `/sites/${siteKey}`},
        fetchPolicy: 'no-cache'
    });
    const site = data?.jcr?.nodeByPath;
    if (site) {
        return <SettingsPage siteKey={siteKey} site={site}/>;
    }

    return (
        <LayoutContent
            hasPadding
            className={styles.pl_layout}
            header={<Header title={t('label.title')}/>}
            content={(
                <Paper className={styles.pl_card}>
                    {loading ? (
                        <div className={styles.pl_loading}>
                            <output className={styles.pl_srOnly}>{t('label.loading')}</output>
                            <Loader size="big"/>
                        </div>
                    ) : (
                        <p role="alert" className={styles.pl_status_error}>
                            {t('label.errorGraphql', {message: error?.message || '?'})}
                        </p>
                    )}
                </Paper>
            )}
        />
    );
};

PermalinkGenerator.propTypes = {
    siteKey: PropTypes.string.isRequired
};
