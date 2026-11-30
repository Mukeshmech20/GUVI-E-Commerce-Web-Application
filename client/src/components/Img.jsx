import { useState } from 'react';

/** Image that swaps to a neutral placeholder if the source fails to load. */
export default function Img({ src, alt, ...rest }) {
  const [failed, setFailed] = useState(false);
  return <img src={failed || !src ? '/placeholder.svg' : src} alt={alt} loading="lazy" onError={() => setFailed(true)} {...rest} />;
}
