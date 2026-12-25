import type {
  GalleryCategory,
  GalleryItem,
  ProjectCategory,
  ProjectSlot,
} from "./portfolio-data.ts";

export function filterProjects(
  items: readonly ProjectSlot[],
  category: ProjectCategory,
  query: string,
): ProjectSlot[] {
  const normalizedQuery = query.trim().toLowerCase();

  return items.filter((item) => {
    const matchesCategory = category === "All" || item.category === category;
    if (!matchesCategory) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }

    const haystack = [
      item.id,
      item.title,
      item.category,
      item.summary,
      item.problemContext,
      ...item.deliverables,
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export function filterGallery(
  items: readonly GalleryItem[],
  category: GalleryCategory,
): GalleryItem[] {
  if (category === "All") {
    return [...items];
  }
  return items.filter((item) => item.category === category);
}
