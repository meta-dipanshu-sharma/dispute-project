import { defineMain } from '@storybook/angular-vite/node';

export default defineMain({
  stories: ['../projects/ui/src/**/*.stories.ts'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  framework: '@storybook/angular-vite',
  core: { disableTelemetry: true },
});
