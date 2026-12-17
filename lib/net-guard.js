import net from 'node:net';

function parseHost(raw) {
  if (!raw || typeof raw !== 'string') return null;
  let value = raw.trim().toLowerCase();
  if (!value) return null;
  if (value.startsWith('[')) {
    const end = value.indexOf(']');
    if (end > 0) value = value.slice(1, end);
  } else {
    const first = value.indexOf(':');
    const last = value.lastIndexOf(':');
    if (first > 0 && first === last) value = value.slice(0, first);
  }
  return value.endsWith('.') ? value.slice(0, -1) : value;
}

function ipv4Octets(host) {
  if (!net.isIPv4(host)) return null;
  return host.split('.').map(Number);
}

function isIPv4Loopback(host) {
  const octets = ipv4Octets(host);
  return Boolean(octets && octets[0] === 127);
}

function isPrivateIPv4(host) {
  const octets = ipv4Octets(host);
  if (!octets) return false;
  if (octets[0] === 10) return true;
  if (octets[0] === 192 && octets[1] === 168) return true;
  return octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31;
}

export function isLoopback(value) {
  const host = parseHost(value);
  if (!host) return false;
  if (host === 'localhost' || host === '::1') return true;
  if (host.startsWith('::ffff:')) return isIPv4Loopback(host.slice(7));
  return isIPv4Loopback(host);
}

export function isTrustedHost(value) {
  const host = parseHost(value);
  if (!host) return false;
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.lan')) return true;
  if (isLoopback(host)) return true;
  return isPrivateIPv4(host);
}
