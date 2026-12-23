import preview from '../../../../../.storybook/preview';
import { FilePicker } from './file-picker';

const meta = preview.meta({
  title: 'File picker',
  component: FilePicker,
  args: { label: 'Choose files', disabled: false, value: [] },
});

export const Empty = meta.story({});
export const WithFiles = meta.story({
  args: { value: [new File(['x'.repeat(48_000)], 'return-receipt.pdf')] },
});
export const WithProblem = meta.story({
  args: { value: [new File(['x'], 'holiday-video.mov')] },
});
export const Disabled = meta.story({ args: { disabled: true } });
