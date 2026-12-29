import {cpSync} from 'node:fs';
import type {Plugin} from 'vite';
import {defineConfig} from 'vitest/config';
import jahiaFederationPlugin from '@jahia/vite-federation-plugin';
import sbom from 'rollup-plugin-sbom';

// Jahia serves the translations from javascript/locales
const copyLocales = (): Plugin => ({
    name: 'copy-locales',
    apply: 'build',
    closeBundle() {
        cpSync('src/javascript/locales', 'src/main/resources/javascript/locales', {recursive: true});
    }
});

export default defineConfig(({mode}) => ({
    build: {
        outDir: 'src/main/resources/javascript/apps'
    },
    // The federation plugin forces a production React build and emits assets,
    // neither of which fits the Vitest run (mode "test")
    plugins: mode === 'test' ? [] : [
        jahiaFederationPlugin({
            exposes: {
                './init': './src/javascript/init.js'
            }
        }),
        sbom({specVersion: '1.4', rootComponentType: 'library', outDir: 'bom'}),
        copyLocales()
    ],
    test: {
        globals: true,
        environment: 'jsdom',
        include: ['src/javascript/**/*.test.{js,jsx}'],
        setupFiles: ['./vitest.setup.js'],
        // @jahia/moonstone imports its stylesheet: let Vite process it instead of Node
        server: {deps: {inline: ['@jahia/moonstone']}},
        coverage: {
            provider: 'v8',
            include: ['src/javascript/PermalinkGenerator/**/*.{js,jsx}'],
            exclude: ['**/testing/**', '**/*.test.*'],
            reporter: ['text', 'lcov']
        }
    }
}));
