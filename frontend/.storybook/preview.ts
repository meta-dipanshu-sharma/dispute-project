import '@angular/localize/init';

import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';
import { definePreview } from '@storybook/angular-vite';

export default definePreview({
  addons: [addonDocs(), addonA11y()],
  tags: ['autodocs'],
  parameters: {
    // Fails the accessibility panel on any problem instead of only listing it.
    a11y: { test: 'error' },
  },
});
