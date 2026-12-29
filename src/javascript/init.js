import {registry} from '@jahia/ui-extender';
import register from './PermalinkGenerator/register';
import i18next from 'i18next';

export default function init() {
    registry.add('callback', 'permalinkGenerator', {
        targets: ['jahiaApp-init:50'],
        callback: async () => {
            await i18next.loadNamespaces('permalink-generator');
            register();
        }
    });
}
