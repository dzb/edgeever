const parseVersion = (value: string) => {
  const match = value.match(/^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/i);
  if (!match) return null;
  const prerelease = match[4]?.split(".") ?? null;
  if (prerelease?.some((part) => /^0\d+$/.test(part))) return null;
  return { core: match.slice(1, 4), prerelease };
};

// Valid numeric identifiers have no leading zeros. Keep all digits significant.
const numericLessThan = (left: string, right: string) =>
  left.length === right.length ? left < right : left.length < right.length;

export const isVersionOutdated = (currentVersion: string, latestVersion: string) => {
  const current = parseVersion(currentVersion);
  const latest = parseVersion(latestVersion);
  if (!current || !latest) return false;

  for (let index = 0; index < 3; index += 1) {
    const currentPart = current.core[index]!;
    const latestPart = latest.core[index]!;
    if (currentPart !== latestPart) return numericLessThan(currentPart, latestPart);
  }
  if (!current.prerelease) return false;
  if (!latest.prerelease) return true;
  const length = Math.max(current.prerelease.length, latest.prerelease.length);
  for (let index = 0; index < length; index += 1) {
    const currentPart = current.prerelease[index];
    const latestPart = latest.prerelease[index];
    if (currentPart === undefined) return true;
    if (latestPart === undefined) return false;
    if (currentPart === latestPart) continue;
    const currentNumeric = /^\d+$/.test(currentPart);
    const latestNumeric = /^\d+$/.test(latestPart);
    if (currentNumeric && latestNumeric) return numericLessThan(currentPart, latestPart);
    if (currentNumeric !== latestNumeric) return currentNumeric;
    return currentPart < latestPart;
  }
  return false;
};

export const isClientAheadOfInstance = (
  clientVersion: string | null | undefined,
  instanceVersion: string | null | undefined,
) => Boolean(clientVersion && instanceVersion && isVersionOutdated(instanceVersion, clientVersion));
