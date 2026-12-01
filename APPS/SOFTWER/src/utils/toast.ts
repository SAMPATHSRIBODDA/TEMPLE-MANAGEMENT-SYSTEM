// Standalone fallback toast utility
export const showSuccess = (message: string, title?: string) => {
  console.log('[SUCCESS TOAST]', title || '', message);
  if (typeof window !== 'undefined' && (window as any).__toast_showSuccess) {
    (window as any).__toast_showSuccess(message, title);
  }
};

export const showError = (message: string, title?: string) => {
  console.error('[ERROR TOAST]', title || '', message);
  if (typeof window !== 'undefined' && (window as any).__toast_showError) {
    (window as any).__toast_showError(message, title);
  }
};

export const showToast = showSuccess;
export default { showSuccess, showError, showToast };
