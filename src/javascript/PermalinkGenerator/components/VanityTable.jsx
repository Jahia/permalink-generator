import React from 'react';
import PropTypes from 'prop-types';
import {useTranslation} from 'react-i18next';
import styles from '../PermalinkGenerator.module.scss';
import {areAllSelected, cellsOf, isSelected, STATE} from '../utils/permalink';
import {Pill} from './shared';

const PillCell = ({row, lang, labels, selections, isDisabled, onSelect}) => {
    const {t} = useTranslation('permalink-generator');
    const cell = {uuid: row.uuid, lang};
    const selected = isSelected(selections, cell);
    const state = selected ? STATE.SELECTED : row.states[lang];
    const label = [labels[state], row.hasNoTitle && t('label.pillNoTitle')].filter(Boolean).join(' — ');
    const pill = <Pill state={state}>{lang}</Pill>;
    return (
        <td className={styles.pl_langCell} title={label}>
            {row.selectable.includes(lang) ? (
                <button
                    type="button"
                    className={styles.pl_pillButton}
                    disabled={isDisabled}
                    aria-pressed={selected}
                    aria-label={`${lang.toUpperCase()} — ${label}`}
                    onClick={() => onSelect([cell], !selected)}
                >
                    {pill}
                </button>
            ) : (
                <>
                    {pill}
                    <span className={styles.pl_srOnly}>{` — ${label}`}</span>
                </>
            )}
        </td>
    );
};

PillCell.propTypes = {
    row: PropTypes.object.isRequired,
    lang: PropTypes.string.isRequired,
    labels: PropTypes.object.isRequired,
    selections: PropTypes.object.isRequired,
    isDisabled: PropTypes.bool,
    onSelect: PropTypes.func.isRequired
};

const SelectAll = ({cells, label, selections, isDisabled, onSelect}) => (
    <input
        type="checkbox"
        aria-label={label}
        checked={areAllSelected(selections, cells)}
        disabled={isDisabled || cells.length === 0}
        onChange={event => onSelect(cells, event.target.checked)}
    />
);

SelectAll.propTypes = {
    cells: PropTypes.array.isRequired,
    label: PropTypes.string.isRequired,
    selections: PropTypes.object.isRequired,
    isDisabled: PropTypes.bool,
    onSelect: PropTypes.func.isRequired
};

// One line per page, one pill per language: a pill can be picked alone, by line or by column
export const VanityTable = ({caption, rows, langs, labels, selections, isDisabled, onSelect}) => {
    const {t} = useTranslation('permalink-generator');
    const selection = {selections, isDisabled, onSelect};
    return (
        <div className={styles.pl_tableWrapper}>
            <table className={styles.pl_table}>
                <caption className={styles.pl_srOnly}>{caption}</caption>
                <thead>
                    <tr>
                        <th scope="col">
                            <SelectAll cells={cellsOf(rows)} label={t('label.auditSelectAll')} {...selection}/>
                        </th>
                        <th scope="col">{t('label.auditColPath')}</th>
                        {langs.map(lang => (
                            <th key={lang} scope="col" className={styles.pl_langCell} data-lang={lang}>
                                <span>{lang.toUpperCase()}</span>
                                <SelectAll
                                    cells={cellsOf(rows, lang)}
                                    label={t('label.colLangTitle', {lang: lang.toUpperCase()})}
                                    {...selection}
                                />
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map(row => (
                        <tr
                            key={row.uuid}
                            className={row.selectable.length === 0 ? styles.pl_rowInactive : undefined}
                            data-path={row.path}
                        >
                            <td>
                                <SelectAll
                                    cells={cellsOf([row])}
                                    label={row.isHomePage ? t('label.homepageAria') : row.path}
                                    {...selection}
                                />
                            </td>
                            <td className={styles.pl_path} title={row.path}>{row.path}</td>
                            {langs.map(lang => (
                                <PillCell key={lang} row={row} lang={lang} labels={labels} {...selection}/>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

VanityTable.propTypes = {
    caption: PropTypes.string.isRequired,
    rows: PropTypes.array.isRequired,
    langs: PropTypes.arrayOf(PropTypes.string).isRequired,
    labels: PropTypes.object.isRequired,
    selections: PropTypes.object.isRequired,
    isDisabled: PropTypes.bool,
    onSelect: PropTypes.func.isRequired
};
