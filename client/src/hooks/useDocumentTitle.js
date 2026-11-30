import { useEffect } from 'react';
export default function useDocumentTitle(title) {
  useEffect(() => { document.title = title ? `${title} | Kadai` : 'Kadai | Everyday goods, picked with care'; }, [title]);
}
