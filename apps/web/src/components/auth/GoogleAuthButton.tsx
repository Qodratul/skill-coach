import { useEffect, useRef, useState } from "react";

type GoogleCredentialResponse = { credential: string };
type GoogleButtonOptions = {
  theme?: "outline";
  size?: "large";
  text?: "continue_with";
  shape?: "rectangular";
  width?: number;
};

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: GoogleCredentialResponse) => void;
          }) => void;
          renderButton: (
            element: HTMLElement,
            options: GoogleButtonOptions,
          ) => void;
        };
      };
    };
  }
}

type Props = {
  disabled?: boolean;
  onCredential: (credential: string) => void;
};

const GOOGLE_SCRIPT_URL = "https://accounts.google.com/gsi/client";

export function GoogleAuthButton({ disabled = false, onCredential }: Props) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const credentialHandler = useRef(onCredential);
  const [error, setError] = useState("");
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();

  credentialHandler.current = onCredential;

  useEffect(() => {
    if (!clientId) {
      setError("Google Sign-In belum dikonfigurasi.");
      return;
    }

    let active = true;
    const renderButton = () => {
      if (!active || !window.google || !buttonRef.current) return;
      buttonRef.current.replaceChildren();
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: ({ credential }) => credentialHandler.current(credential),
      });
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width: Math.min(buttonRef.current.clientWidth || 360, 400),
      });
      setError("");
    };
    const showLoadError = () => {
      if (active)
        setError(
          "Tombol Google tidak dapat dimuat. Periksa koneksi lalu coba lagi.",
        );
    };

    if (window.google) {
      renderButton();
      return () => {
        active = false;
      };
    }

    let script = document.querySelector<HTMLScriptElement>(
      "script[data-google-identity]",
    );
    if (!script) {
      script = document.createElement("script");
      script.src = GOOGLE_SCRIPT_URL;
      script.async = true;
      script.defer = true;
      script.dataset.googleIdentity = "true";
      document.head.append(script);
    }
    script.addEventListener("load", renderButton);
    script.addEventListener("error", showLoadError);
    return () => {
      active = false;
      script?.removeEventListener("load", renderButton);
      script?.removeEventListener("error", showLoadError);
    };
  }, [clientId]);

  return (
    <div>
      <div
        className={disabled ? "pointer-events-none opacity-50" : ""}
        ref={buttonRef}
      />
      {error && (
        <p role="status" className="mt-2 text-center text-xs text-slate-500">
          {error}
        </p>
      )}
    </div>
  );
}
