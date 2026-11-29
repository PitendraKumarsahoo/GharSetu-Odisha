export interface SeoMetaOptions {
  title: string;
  description: string;
  canonicalPath?: string;
  ogImage?: string;
  structuredData?: Record<string, unknown>;
}

function setMetaTag(attr: 'name' | 'property', key: string, value: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

export function updateSeoMeta({
  title,
  description,
  canonicalPath,
  ogImage,
  structuredData,
}: SeoMetaOptions) {
  document.title = title;
  setMetaTag('name', 'description', description);
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', description);

  if (ogImage) {
    const absoluteImg = ogImage.startsWith('http')
      ? ogImage
      : `${window.location.origin}${ogImage}`;
    setMetaTag('property', 'og:image', absoluteImg);
  }

  const canonicalUrl = `${window.location.origin}${canonicalPath || window.location.pathname}`;
  let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', canonicalUrl);

  const existingScript = document.getElementById('gharsetu-structured-data');
  if (structuredData) {
    const script = existingScript || document.createElement('script');
    script.id = 'gharsetu-structured-data';
    script.setAttribute('type', 'application/ld+json');
    script.textContent = JSON.stringify(structuredData);
    if (!existingScript) {
      document.head.appendChild(script);
    }
  } else if (existingScript) {
    existingScript.remove();
  }
}
