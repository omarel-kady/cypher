import { useEffect } from 'react';

/**
 * A custom React hook to dynamically manage document titles and meta tags.
 * Helps page-specific SEO for single-page applications.
 * 
 * @param {Object} seoOptions - The SEO configurations for the page.
 * @param {string} seoOptions.title - The title of the page.
 * @param {string} seoOptions.description - The page description meta tag content.
 * @param {string} seoOptions.keywords - The page keywords meta tag content.
 */
export function useSEO({ title, description, keywords }) {
  useEffect(() => {
    if (title) {
      document.title = title.includes('Cypher') ? title : `${title} | Cypher`;
    }

    if (description) {
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute('content', description);
      } else {
        const newMeta = document.createElement('meta');
        newMeta.name = 'description';
        newMeta.content = description;
        document.head.appendChild(newMeta);
      }
    }

    if (keywords) {
      const metaKey = document.querySelector('meta[name="keywords"]');
      if (metaKey) {
        metaKey.setAttribute('content', keywords);
      } else {
        const newMeta = document.createElement('meta');
        newMeta.name = 'keywords';
        newMeta.content = keywords;
        document.head.appendChild(newMeta);
      }
    }
  }, [title, description, keywords]);
}

export default useSEO;
