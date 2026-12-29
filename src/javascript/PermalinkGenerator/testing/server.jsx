import React from 'react';
import {vi} from 'vitest';
import {ApolloClient, ApolloLink, ApolloProvider, InMemoryCache, Observable} from '@apollo/client';
import {render} from '@testing-library/react';
import i18next from 'i18next';
import {I18nextProvider, initReactI18next} from 'react-i18next';
import en from '../../locales/en.json';

export const ACTION_URL = '/cms/render/default/en/sites/testsite.generatePermalinks.do';

const i18n = i18next.createInstance();
i18n.use(initReactI18next).init({
    lng: 'en',
    resources: {en: {'permalink-generator': en}},
    interpolation: {escapeValue: false}
});

const vanity = language => ({url: `/${language}`, language, active: true, default: true});

export const node = (path, {langs = [], isHomePage = false, displayName = 'A title'} = {}) => ({
    uuid: `uuid-${path.split('/').pop()}`,
    workspace: 'EDIT',
    path,
    displayName,
    isHomePage: isHomePage ? {value: 'true'} : null,
    vanityUrls: langs.map(vanity)
});

export const NODES = [
    node('/sites/testsite/home/contact', {langs: ['en']}),
    node('/sites/testsite/home/about'),
    node('/sites/testsite/home', {isHomePage: true})
];

/**
 * Renders with an Apollo client that answers with `graphql(operationName, variables)`.
 * The answer is the data, or {errors} for GraphQL errors.
 */
export const renderWithServer = (ui, graphql) => {
    const link = new ApolloLink(({operationName, variables}) => new Observable(observer => {
        const answer = graphql(operationName, variables);
        observer.next(answer.errors ? answer : {data: answer});
        observer.complete();
    }));
    const client = new ApolloClient({link, cache: new InMemoryCache()});
    return render(
        <I18nextProvider i18n={i18n}>
            <ApolloProvider client={client}>{ui}</ApolloProvider>
        </I18nextProvider>
    );
};

export const answerNodes = nodes => ({jcr: {nodesByQuery: {nodes}}});

/**
 * Replaces XMLHttpRequest: `answer(params)` gives {status, body} for each call of the action.
 * Returns the list of the calls.
 */
export const mockAction = answer => {
    const calls = [];
    vi.stubGlobal('XMLHttpRequest', class {
        open(method, url) {
            this.request = {method, url};
        }

        setRequestHeader() {}

        send(body) {
            const params = new URLSearchParams(body);
            calls.push({...this.request, params});
            const {status = 200, body: responseBody} = answer(params);
            this.status = status;
            this.responseText = typeof responseBody === 'string' ? responseBody : JSON.stringify(responseBody);
            setTimeout(() => this.onload());
        }
    });
    return calls;
};

// What the server answers when it creates every vanity URL it is asked for
export const createAll = params => ({
    body: {
        results: params.getAll('nodeIds[]').map(uuid => ({
            uuid,
            path: `/sites/testsite/${uuid}`,
            language: params.get('languages[]'),
            action: 'created',
            url: `/${uuid}`,
            oldUrl: ''
        }))
    }
});
