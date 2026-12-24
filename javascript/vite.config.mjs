import {defineConfig} from 'vite';

// Builds the standalone admin app that permalinkGeneratorSiteSettings.jsp loads with a plain
// <script> tag: one classic (IIFE) script, React bundled in it (no externals, the JSP mounts its
// own React root), written next to the other files of src/main/resources/javascript.
export default defineConfig(({mode}) => ({
    publicDir: false,
    build: {
        outDir: '../src/main/resources/javascript',
        // The output folder also holds apps/ and locales/: never empty it
        emptyOutDir: false,
        // Source maps only in development: production must not ship a .map in the module
        sourcemap: mode === 'production' ? false : 'inline',
        // The licenses of the bundled libraries (React), in the file webpack wrote them to
        license: {fileName: 'permalink-generator-admin.js.LICENSE.txt'},
        rolldownOptions: {
            input: 'src/index.jsx',
            output: {
                format: 'iife',
                entryFileNames: 'permalink-generator-admin.js'
            }
        }
    }
}));
