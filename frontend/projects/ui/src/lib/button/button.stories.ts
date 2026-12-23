import { moduleMetadata } from '@storybook/angular-vite';

import preview from '../../../../../.storybook/preview';
import { Button } from './button';

const meta = preview.meta({
  title: 'Button',
  component: Button,
  decorators: [moduleMetadata({ imports: [Button] })],
  argTypes: { variant: { control: 'select', options: ['primary', 'quiet'] } },
});

export const Primary = meta.story({
  render: () => ({ template: `<button type="button" daButton>Send reply</button>` }),
});
export const Quiet = meta.story({
  render: () => ({
    template: `<button type="button" daButton variant="quiet">Check again</button>`,
  }),
});
export const Disabled = meta.story({
  render: () => ({ template: `<button type="button" daButton disabled>Sending…</button>` }),
});
/** Use a link when it changes the address, and a button for everything else. */
export const Link = meta.story({
  render: () => ({ template: `<a href="#next" daButton variant="quiet">Next</a>` }),
});
