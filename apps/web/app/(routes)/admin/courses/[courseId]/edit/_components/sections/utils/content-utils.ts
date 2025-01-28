import { ContentType } from '@learnify/types';

export const getContentTypeIcon = (type: ContentType): string => {
  switch (type) {
    case ContentType.VIDEO:
      return '📹';
    case ContentType.DOCUMENT:
      return '📄';
    case ContentType.QUIZ:
      return '📝';
    case ContentType.ASSIGNMENT:
      return '📚';
    default:
      return '📄';
  }
};
