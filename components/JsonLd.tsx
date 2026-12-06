import type { JsonLdGraph } from '@/lib/seo';

/** Structured data for search engines. `<` is escaped so a clip title can never close the script tag. */
export function JsonLd({ data }: { data: JsonLdGraph }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}
