// models like long dashes. Replies are shown with plain punctuation instead
export const tidy = (s: string) =>
  s
    .replace(/(\d)\s*[–—]\s*(\d)/g, '$1 to $2')
    .replace(/\s*(?:[–—]|\s--\s|\s-\s)\s*/g, ', ')
    .replace(/\s+,/g, ',')
    .replace(/,\s{2,}/g, ', ')
