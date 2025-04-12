import type { Resource } from '../../types';

export const ensureUniqueIds = (resources: Resource[]): Resource[] => {
  const seenIds = new Set<string>();

  return resources.map((resource, index) => {
    if (!resource.id || seenIds.has(resource.id)) {
      return {
        ...resource,
        id: `resource-${Date.now()}-${index}`,
      };
    }

    seenIds.add(resource.id);
    return resource;
  });
};
