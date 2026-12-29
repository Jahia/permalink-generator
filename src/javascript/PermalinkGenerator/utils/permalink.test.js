import {
    areAllSelected, cellsOf, countSelected, groupByLang, hasActiveDefault, isExcluded, markGenerated, parsePaths, setSelected, STATE, toRow
} from './permalink';

const row = (uuid, selectable) => ({uuid, selectable, states: {en: STATE.MISSING, fr: STATE.MISSING}});

describe('hasActiveDefault', () => {
    test('needs a vanity URL that is active and default in the language', () => {
        const vanity = {language: 'en', active: true, default: true};
        expect(hasActiveDefault([vanity], 'en')).toBe(true);
        expect(hasActiveDefault([vanity], 'fr')).toBe(false);
        expect(hasActiveDefault([{...vanity, active: false}], 'en')).toBe(false);
        expect(hasActiveDefault([{...vanity, default: false}], 'en')).toBe(false);
        expect(hasActiveDefault(null, 'en')).toBe(false);
    });
});

describe('isExcluded', () => {
    test('covers the path and what is below it, not its siblings', () => {
        expect(isExcluded('/sites/a/old', ['/sites/a/old'])).toBe(true);
        expect(isExcluded('/sites/a/old/page', ['/sites/a/old/'])).toBe(true);
        expect(isExcluded('/sites/a/older', ['/sites/a/old'])).toBe(false);
    });

    test('ignores empty paths', () => {
        expect(isExcluded('/sites/a', ['', '  '])).toBe(false);
    });
});

test('parsePaths drops empty lines and spaces', () => {
    expect(parsePaths(' /sites/a \n\n/sites/b\n')).toEqual(['/sites/a', '/sites/b']);
});

describe('toRow', () => {
    test('lets nobody select the homepage', () => {
        const home = {uuid: '1', path: '/sites/a/home', displayName: 'Home', isHomePage: {value: 'true'}};
        expect(toRow(home, {en: STATE.MISSING}, ['en']).selectable).toEqual([]);
    });

    test('tells a page without a title: Jahia shows its node name', () => {
        const page = {uuid: '1', path: '/sites/a/about', isHomePage: null};
        expect(toRow({...page, displayName: 'about'}, {}, []).hasNoTitle).toBe(true);
        expect(toRow({...page, displayName: 'About us'}, {}, []).hasNoTitle).toBe(false);
    });
});

describe('selection', () => {
    const rows = [row('1', ['en', 'fr']), row('2', ['fr'])];

    test('selects by row and by column without changing the previous selection', () => {
        const none = {};
        const french = setSelected(none, cellsOf(rows, 'fr'), true);
        expect(none).toEqual({});
        expect(french).toEqual({1: ['fr'], 2: ['fr']});
        expect(areAllSelected(french, cellsOf(rows, 'fr'))).toBe(true);
        expect(areAllSelected(french, cellsOf(rows))).toBe(false);
        expect(countSelected(setSelected(french, cellsOf([rows[1]]), false))).toBe(1);
    });

    test('does not count a cell twice', () => {
        const cell = [{uuid: '1', lang: 'en'}];
        expect(countSelected(setSelected(setSelected({}, cell, true), cell, true))).toBe(1);
    });

    test('is grouped by language for the action', () => {
        expect(groupByLang({1: ['en', 'fr'], 2: ['fr'], 3: []})).toEqual({en: ['1'], fr: ['1', '2']});
    });

    test('no longer offers a generated cell', () => {
        const [first, second] = markGenerated(rows, ['1'], 'fr');
        expect(first.states.fr).toBe(STATE.GENERATED);
        expect(first.selectable).toEqual(['en']);
        expect(second).toBe(rows[1]);
    });
});
