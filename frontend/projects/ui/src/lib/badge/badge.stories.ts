import preview from '../../../../../.storybook/preview';
import { Badge } from './badge';

const meta = preview.meta({
  title: 'Badge',
  component: Badge,
  argTypes: {
    tone: { control: 'select', options: ['neutral', 'positive', 'warning', 'negative'] },
  },
  render: (args) => ({ props: args, template: `<da-badge [tone]="tone">In review</da-badge>` }),
});

export const Neutral = meta.story({ args: { tone: 'neutral' } });
export const Positive = meta.story({ args: { tone: 'positive' } });
export const Warning = meta.story({ args: { tone: 'warning' } });
export const Negative = meta.story({ args: { tone: 'negative' } });
