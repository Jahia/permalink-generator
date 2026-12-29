import React, {useEffect, useRef} from 'react';
import PropTypes from 'prop-types';
import {useTranslation} from 'react-i18next';
import {Button} from '@jahia/moonstone';
import styles from '../PermalinkGenerator.module.scss';

// A native modal dialog: the browser keeps the focus inside and gives it back on close
export const ConfirmDialog = ({onCancel, onConfirm}) => {
    const {t} = useTranslation('permalink-generator');
    const dialogRef = useRef(null);

    useEffect(() => {
        const dialog = dialogRef.current;
        dialog.showModal();
        return () => dialog.close();
    }, []);

    return (
        <dialog
            ref={dialogRef}
            role="alertdialog"
            className={styles.pl_dialog}
            aria-labelledby="plConfirmTitle"
            aria-describedby="plConfirmBody"
            onCancel={event => {
                event.preventDefault();
                onCancel();
            }}
        >
            <h2 id="plConfirmTitle">{t('label.confirmTitle')}</h2>
            <p id="plConfirmBody">{t('label.confirmBody')}</p>
            <div className={styles.pl_dialogActions}>
                <Button size="big" variant="ghost" label={t('label.cancel')} onClick={onCancel}/>
                <Button size="big" color="danger" label={t('label.confirmProceed')} onClick={onConfirm}/>
            </div>
        </dialog>
    );
};

ConfirmDialog.propTypes = {
    onCancel: PropTypes.func.isRequired,
    onConfirm: PropTypes.func.isRequired
};
