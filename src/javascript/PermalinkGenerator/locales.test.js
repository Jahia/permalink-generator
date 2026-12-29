import de from '../locales/de.json';
import en from '../locales/en.json';
import es from '../locales/es.json';
import fr from '../locales/fr.json';
import it from '../locales/it.json';
import pt from '../locales/pt.json';

const variablesOf = text => [...text.matchAll(/{{(\w+)}}/g)].map(match => match[1]).sort();

describe.each(Object.entries({de, es, fr, it, pt}))('locale %s', (_, locale) => {
    test('has the keys of the English texts, with the same variables', () => {
        expect(Object.keys(locale.label).sort()).toEqual(Object.keys(en.label).sort());
        Object.entries(en.label).forEach(([key, text]) => {
            expect(locale.label[key]).not.toBe('');
            expect(variablesOf(locale.label[key])).toEqual(variablesOf(text));
        });
    });
});
