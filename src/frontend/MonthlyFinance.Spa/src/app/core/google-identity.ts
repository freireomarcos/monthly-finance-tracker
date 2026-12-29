interface CredentialResponse {
  credential: string;
}

interface GoogleIdApi {
  initialize(options: { client_id: string; callback: (response: CredentialResponse) => void; auto_select?: boolean }): void;
  renderButton(parent: HTMLElement, options: Record<string, unknown>): void;
}

export interface CodeResponse {
  code?: string;
  error?: string;
}

export interface CodeClient {
  requestCode(): void;
}

interface GoogleOAuth2Api {
  initCodeClient(options: {
    client_id: string;
    scope: string;
    ux_mode: 'popup';
    include_granted_scopes?: boolean;
    login_hint?: string;
    callback: (response: CodeResponse) => void;
    error_callback?: (error: { type: string }) => void;
  }): CodeClient;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdApi; oauth2?: GoogleOAuth2Api } };
  }
}

const SCRIPT_URL = 'https://accounts.google.com/gsi/client';
let loading: Promise<GoogleIdApi> | null = null;

export function loadGoogleIdentity(): Promise<GoogleIdApi> {
  loading ??= new Promise<GoogleIdApi>((resolve, reject) => {
    if (window.google?.accounts.id) {
      resolve(window.google.accounts.id);
      return;
    }

    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      const api = window.google?.accounts.id;
      return api ? resolve(api) : reject(new Error('Google Identity Services indisponivel.'));
    };
    script.onerror = () => reject(new Error('Nao foi possivel carregar o login do Google.'));
    document.head.appendChild(script);
  });

  return loading;
}
