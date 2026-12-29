import React, {useState} from 'react';
import PropTypes from 'prop-types';
import {useTranslation} from 'react-i18next';
import {Button, Information, Typography} from '@jahia/moonstone';
import styles from '../PermalinkGenerator.module.scss';

// Stays mounted when empty: a live region is only announced when its text changes
export const Status = ({tone = 'info', children, ...props}) => (
    <span role="status" aria-live="polite" className={styles[`pl_status_${tone}`]} {...props}>{children}</span>
);

Status.propTypes = {
    tone: PropTypes.oneOf(['info', 'success', 'warning', 'error']),
    children: PropTypes.string
};

export const Pill = ({state, children}) => (
    <span className={styles.pl_pill} data-state={state}>{children}</span>
);

Pill.propTypes = {
    state: PropTypes.string,
    children: PropTypes.node.isRequired
};

// Title and description of a panel, with a button that shows the legend of its pills
export const PanelHeader = ({title, description, legendId, legend}) => {
    const {t} = useTranslation('permalink-generator');
    const [isOpen, setIsOpen] = useState(false);
    return (
        <>
            <div className={styles.pl_panelTitle}>
                <Typography component="h2" variant="heading">{title}</Typography>
                <Button
                    variant="ghost"
                    icon={<Information/>}
                    aria-label={t('label.legendHelp')}
                    aria-expanded={isOpen}
                    aria-controls={legendId}
                    onClick={() => setIsOpen(!isOpen)}
                />
            </div>
            <Typography className={styles.pl_description}>{description}</Typography>
            <ul id={legendId} className={styles.pl_legend} hidden={!isOpen}>
                {legend.map(({state, label}) => (
                    <li key={state}>
                        <span aria-hidden="true"><Pill state={state}>XX</Pill></span>
                        {label}
                    </li>
                ))}
            </ul>
        </>
    );
};

PanelHeader.propTypes = {
    title: PropTypes.string.isRequired,
    description: PropTypes.string.isRequired,
    legendId: PropTypes.string.isRequired,
    legend: PropTypes.arrayOf(PropTypes.shape({state: PropTypes.string, label: PropTypes.string})).isRequired
};
