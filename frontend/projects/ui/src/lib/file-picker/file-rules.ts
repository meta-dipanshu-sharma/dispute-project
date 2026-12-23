export const MAX_FILES = 5;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_FILES = '.pdf,.png,.jpg,.jpeg,.txt';

const ACCEPTED_NAME = /\.(pdf|png|jpe?g|txt)$/i;

/** Explains what is wrong with a selection. The server checks the files again. */
export function findFileProblem(files: readonly File[]): string | null {
  if (files.length > MAX_FILES) {
    return $localize`Choose up to ${MAX_FILES}:count: files.`;
  }
  for (const file of files) {
    if (!ACCEPTED_NAME.test(file.name)) {
      return $localize`${file.name}:name: isn't a PDF, PNG, JPEG or text file.`;
    }
    if (file.size === 0) {
      return $localize`${file.name}:name: is empty.`;
    }
    if (file.size > MAX_FILE_BYTES) {
      return $localize`${file.name}:name: is larger than 5 MB.`;
    }
  }
  return null;
}
