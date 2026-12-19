/** Kiểu tối thiểu cho Facebook JavaScript SDK (script https://connect.facebook.net/vi_VN/sdk.js). */
declare global {
  interface Window {
    FB?: {
      init: (options: { appId: string; cookie?: boolean; xfbml?: boolean; version: string }) => void;
      login: (
        callback: (response: { authResponse?: { accessToken: string } | null }) => void,
        options: { scope: string },
      ) => void;
    };
  }
}

export const facebookAppId = process.env.NEXT_PUBLIC_FACEBOOK_APP_ID;
