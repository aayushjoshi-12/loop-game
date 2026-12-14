import { decodeLink, encodeLink, type FriendLink } from '../core';
import { findRoom } from '../levels';

const PREFIX = '#play=';

/** A full URL that opens this game with the given friend link. */
export function linkUrl(link: FriendLink): string {
  return `${location.href.split('#')[0]}${PREFIX}${encodeLink(link)}`;
}

/** Read a friend link from the current URL hash, if valid for a shipped room. */
export function readLinkFromHash(hash = location.hash): FriendLink | undefined {
  if (!hash.startsWith(PREFIX)) return undefined;
  const raw = decodeURIComponent(hash.slice(PREFIX.length));
  const json = findRoom(decodeLink(raw)?.roomId ?? '');
  if (!json) return undefined;
  return decodeLink(raw, json.loopLength);
}

/** Remove the link from the address bar so a reload starts normally. */
export function clearHash(): void {
  history.replaceState(null, '', location.href.split('#')[0]);
}
