export interface MetaTag {
  title?: string;
  name?: string;
  property?: string;
  content?: string;
}

export interface PageHead {
  meta: Array<MetaTag>;
}

// Title, description and share tags for one page.
export function pageHead(title: string, description: string): PageHead {
  const fullTitle = `${title} · JavaShipped`;
  return {
    meta: [
      { title: fullTitle },
      { name: "description", content: description },
      { property: "og:title", content: fullTitle },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
