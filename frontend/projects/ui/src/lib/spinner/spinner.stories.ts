import preview from '../../../../../.storybook/preview';
import { Spinner } from './spinner';

const meta = preview.meta({ title: 'Spinner', component: Spinner });

/** Stands still for people who prefer less motion. */
export const WithText = meta.story({
  render: () => ({
    template: `<p style="display: flex; align-items: center; gap: 0.5rem">
      <da-spinner />Checking the evidence…
    </p>`,
  }),
});
