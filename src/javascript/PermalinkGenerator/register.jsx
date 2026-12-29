/* global globalThis */
import {registry} from '@jahia/ui-extender';
import React from 'react';
import {PermalinkGenerator} from './PermalinkGenerator';

export default function register() {
    registry.add('adminRoute', 'permalinkGeneratorSettings', {
        icon: globalThis.jahia.moonstone.toIconComponent('Link'),
        targets: ['administration-sites:60'],
        requiredPermission: 'siteAdminPermalinkGenerator',
        // The module only acts on sites where it is enabled: the entry is hidden in the menu of the others.
        requireModuleInstalledOnSite: 'permalink-generator',
        label: 'permalink-generator:label.title',
        isSelectable: true,
        // Site routes are mounted at /administration/:site/<route key>. Keyed by site, so switching
        // sites in the administration starts from fresh settings and empty scans.
        render: ({match}) => {
            const siteKey = match.params.site;
            return <PermalinkGenerator key={siteKey} siteKey={siteKey}/>;
        }
    });
}
