import { MAX_TAGS, TAG_MAX_LENGTH } from '@/constants/tags.constant';

export const addTags = (tags: string[], text: string): string[] => {
  const added = text.split(',').map((tag) => tag.trim().toLowerCase().slice(0, TAG_MAX_LENGTH));
  return [...new Set([...tags, ...added.filter(Boolean)])].slice(0, MAX_TAGS);
};
