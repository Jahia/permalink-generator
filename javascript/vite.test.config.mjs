import {defineConfig} from 'vite';

const TEMPLATE = '/cypress/support/template.html';

// Dev server of the Cypress harness (npm run cy:serve, then npm run cy:run): serves
// cypress/support/template.html at http://localhost:8888/ with the app loaded from its sources.
// The template sets window.__PL_CONFIG__ the way the JSP does.
export default defineConfig({
    publicDir: false,
    server: {port: 8888, strictPort: true, open: false},
    plugins: [{
        name: 'permalink-generator-test-harness',
        configureServer(server) {
            server.middlewares.use((req, res, next) => {
                if (req.url === '/' || req.url === '/index.html') {
                    req.url = TEMPLATE;
                }
                next();
            });
        },
        transformIndexHtml(html) {
            return html.replace('</body>', '    <script type="module" src="/src/index.jsx"></script>\n</body>');
        }
    }]
});
