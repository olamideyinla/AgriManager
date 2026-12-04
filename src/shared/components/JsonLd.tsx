/**
 * Renders a JSON-LD structured-data block inline in the component tree.
 *
 * Why inline (not injected via useEffect): the marketing pages are prerendered
 * with renderToStaticMarkup, which never runs effects. A <script> rendered in
 * JSX IS included in the static markup, so crawlers see the schema on first
 * response. In the browser SPA the same tag is rendered into the DOM; browsers
 * don't execute type="application/ld+json", so it's harmless there too.
 */
export function JsonLd({ data }: { data: object | object[] }) {
  const payload = Array.isArray(data) ? data : [data]
  return (
    <>
      {payload.map((entry, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(entry) }}
        />
      ))}
    </>
  )
}
