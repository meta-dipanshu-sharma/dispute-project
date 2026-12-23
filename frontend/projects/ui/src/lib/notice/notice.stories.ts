import preview from '../../../../../.storybook/preview';
import { Notice } from './notice';

const meta = preview.meta({
  title: 'Notice',
  component: Notice,
  argTypes: {
    tone: { control: 'select', options: ['neutral', 'positive', 'warning', 'negative'] },
  },
  render: (args) => ({
    props: args,
    template: `<da-notice [tone]="tone">Your invoice is paused while we check.</da-notice>`,
  }),
});

export const Neutral = meta.story({ args: { tone: 'neutral' } });
export const Positive = meta.story({ args: { tone: 'positive' } });
export const Warning = meta.story({ args: { tone: 'warning' } });
/** Screen readers read this one aloud as soon as it appears. */
export const Negative = meta.story({ args: { tone: 'negative' } });
