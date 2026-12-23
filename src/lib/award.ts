export interface ListenLink {
  href: string;
  external: boolean;
}

/**
 * Where the award callout's Listen link goes. A release has a `detailSlug` only
 * while its WordPress page is published, so an unpublished album page sends
 * visitors to Spotify, and the link returns to the site on the first build
 * after Meg publishes it.
 */
export function listenLink(
  release: { detailSlug?: string; spotify?: string } | undefined,
  artistSpotify: string,
): ListenLink {
  if (release?.detailSlug) return { href: `/music/${release.detailSlug}`, external: false };
  return { href: release?.spotify ?? artistSpotify, external: true };
}
