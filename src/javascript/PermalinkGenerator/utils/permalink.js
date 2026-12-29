// Pure helpers shared by the audit and the regeneration panels.

export const STATE = {
    MISSING: 'missing',
    STALE: 'stale',
    MANUAL: 'manual',
    EXISTING: 'existing',
    GENERATED: 'generated',
    SELECTED: 'selected'
};

export const hasActiveDefault = (vanityUrls, lang) =>
    (vanityUrls || []).some(vanity => vanity.language === lang && vanity.active && vanity.default);

// Same rule as PermalinkGeneratorService.isExcludedPath: the path itself and everything below it
export const isExcluded = (nodePath, excludedPaths) => (excludedPaths || [])
    .map(excludedPath => excludedPath.trim().replace(/\/$/, ''))
    .some(excludedPath => excludedPath !== '' && (nodePath === excludedPath || nodePath.startsWith(`${excludedPath}/`)));

export const parsePaths = text => text
    .split('\n')
    .map(path => path.trim())
    .filter(path => path !== '');

/**
 * A row of the results table.
 * `states` gives the state of each language, `selectable` the languages the user can pick.
 */
export const toRow = (node, states, selectable) => {
    const isHomePage = node.isHomePage?.value === 'true';
    return {
        uuid: node.uuid,
        path: node.path,
        hasNoTitle: node.displayName === node.path.split('/').pop(),
        isHomePage,
        states,
        // The homepage answers on the root of the site: it gets no vanity URL
        selectable: isHomePage ? [] : selectable
    };
};

export const markGenerated = (rows, uuids, lang) => rows.map(row => uuids.includes(row.uuid) ? {
    ...row,
    states: {...row.states, [lang]: STATE.GENERATED},
    selectable: row.selectable.filter(selectableLang => selectableLang !== lang)
} : row);

// A cell is a {uuid, lang} pair; `selections` maps a uuid to its selected languages.
export const cellsOf = (rows, lang) => rows.flatMap(row => row.selectable
    .filter(selectableLang => !lang || selectableLang === lang)
    .map(selectableLang => ({uuid: row.uuid, lang: selectableLang})));

export const isSelected = (selections, {uuid, lang}) => (selections[uuid] || []).includes(lang);

export const areAllSelected = (selections, cells) =>
    cells.length > 0 && cells.every(cell => isSelected(selections, cell));

export const setSelected = (selections, cells, selected) => cells.reduce((acc, {uuid, lang}) => {
    const others = (acc[uuid] || []).filter(selectedLang => selectedLang !== lang);
    return {...acc, [uuid]: selected ? [...others, lang] : others};
}, selections);

export const countSelected = selections =>
    Object.values(selections).reduce((count, langs) => count + langs.length, 0);

export const groupByLang = selections => Object.entries(selections).reduce(
    (groups, [uuid, langs]) => langs.reduce(
        (acc, lang) => ({...acc, [lang]: [...(acc[lang] || []), uuid]}),
        groups
    ),
    {}
);
