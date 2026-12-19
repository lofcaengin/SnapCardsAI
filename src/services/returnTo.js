const KEY = 'snapcards.returnTo';

export function rememberReturnTo(path) {
  if (typeof path !== 'string' || !path.startsWith('/') || path === '/' || path.startsWith('//')) return;
  try {
    sessionStorage.setItem(KEY, path);
  } catch (error) {
    // Ignore storage failures; the user can open the reminder again.
  }
}

export function peekReturnTo() {
  try {
    const path = sessionStorage.getItem(KEY);
    if (path && path.startsWith('/') && !path.startsWith('//')) return path;
  } catch (error) {
    return '/dashboard';
  }
  return '/dashboard';
}

export function clearReturnTo() {
  try {
    sessionStorage.removeItem(KEY);
  } catch (error) {
    // Ignore storage failures.
  }
}
