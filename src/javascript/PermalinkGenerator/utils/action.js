/* global globalThis */
export const getActionUrl = (siteKey, lang) =>
    `${globalThis.contextJsParameters?.contextPath || ''}/cms/render/default/${lang}/sites/${siteKey}.generatePermalinks.do`;

const toParams = ({uuids, langs, ...flags}) => {
    const params = new URLSearchParams();
    uuids.forEach(uuid => params.append('nodeIds[]', uuid));
    langs.forEach(lang => params.append('languages[]', lang));
    Object.entries(flags).forEach(([name, value]) => params.append(name, String(value)));
    return params.toString();
};

/**
 * Calls the generatePermalinks action and resolves to its results.
 * XMLHttpRequest and not fetch: CSRF Guard adds its token to the former only.
 */
export const postAction = (url, options) => new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
    xhr.onload = () => {
        const fail = message => reject(Object.assign(new Error(message), {status: xhr.status}));
        if (xhr.status < 200 || xhr.status >= 300) {
            fail(`HTTP ${xhr.status}`);
            return;
        }

        try {
            const {results} = JSON.parse(xhr.responseText);
            if (Array.isArray(results)) {
                resolve(results);
            } else {
                fail('Unexpected response');
            }
        } catch {
            // Not the JSON of the action: the login page after the session expired, for example
            fail('Unexpected response');
        }
    };

    xhr.onerror = () => reject(new Error('Network error'));
    xhr.send(toParams(options));
});
