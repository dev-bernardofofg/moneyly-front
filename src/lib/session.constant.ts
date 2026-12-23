// Sem teto, um FCM fora do ar seguraria o redirect para o login.
export const PUSH_UNREGISTER_TIMEOUT_MS = 3000;

// Um 401 nestas rotas é login recusado, não sessão expirada.
export const SETUP_CHECKLIST_DISMISS_KEY = 'moneyly:setup-checklist-dismissed';

export const SIGN_IN_URLS = ['/auth/sign-in', '/auth/google'];
