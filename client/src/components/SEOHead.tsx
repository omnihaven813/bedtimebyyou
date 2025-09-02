export default function SEOHead({ 
  title, 
  description, 
  canonical, 
  jsonLd 
}: {
  title: string; 
  description?: string; 
  canonical?: string; 
  jsonLd?: object;
}) {
  return (
    <>
      <title>{title}</title>
      {description && <meta name="description" content={description} />}
      {canonical && <link rel="canonical" href={canonical} />}
      {jsonLd && <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>}
    </>
  );
}