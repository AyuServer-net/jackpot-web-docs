const STORAGE_KEY = 'ayu_docs_asid_onboarding_v1';

export function readProgress(browser, steps) {
  try {
    const saved = JSON.parse(browser.sessionStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {};
    return Object.fromEntries(steps
      .filter(({id}) => Object.hasOwn(saved, id) && saved[id] === true)
      .map(({id}) => [id, true]));
  } catch {
    return {};
  }
}

export function saveProgress(browser, checked) {
  try {
    browser.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(checked));
  } catch {
    // Storage can be blocked. The checklist still works for the current page.
  }
}

export async function copyCommand(browser, command) {
  try {
    await browser.navigator.clipboard.writeText(command);
    return true;
  } catch {
    return false;
  }
}
