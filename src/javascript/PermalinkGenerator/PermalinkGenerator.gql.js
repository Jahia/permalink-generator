import {gql} from '@apollo/client';

export const GET_SETTINGS = gql`
    query PermalinkGeneratorSettings($path: String!) {
        jcr {
            nodeByPath(path: $path) {
                uuid
                workspace
                path
                languages: property(name: "j:languages") {
                    values
                }
                defaultLanguage: property(name: "j:defaultLanguage") {
                    value
                }
                mode: property(name: "j:permalinkGeneratorMode") {
                    value
                }
                excludedPaths: property(name: "j:excludedPaths") {
                    values
                }
            }
        }
    }
`;

export const SAVE_SETTINGS = gql`
    mutation SavePermalinkGeneratorSettings($path: String!, $mode: String!, $paths: [String]!) {
        jcr {
            mutateNode(pathOrId: $path) {
                addMixins(mixins: ["jmix:permalinkGeneratorSettings"])
                modeProperty: mutateProperty(name: "j:permalinkGeneratorMode") {
                    setValue(type: STRING, value: $mode)
                }
                excludedPaths: mutateProperty(name: "j:excludedPaths") {
                    setValues(type: STRING, values: $paths)
                }
            }
        }
    }
`;

export const FIND_NODES = gql`
    query PermalinkGeneratorNodes($query: String!, $limit: Int!, $offset: Int!) {
        jcr {
            nodesByQuery(query: $query, queryLanguage: SQL2, limit: $limit, offset: $offset) {
                nodes {
                    uuid
                    workspace
                    path
                    displayName
                    isHomePage: property(name: "j:isHomePage") {
                        value
                    }
                    vanityUrls {
                        url
                        language
                        active
                        default
                    }
                }
            }
        }
    }
`;
