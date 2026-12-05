import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { accessTokenNeedsRefresh, refreshSession } from "./api/client";
import { session } from "./api/session";
import "./index.css";

const queryClient = new QueryClient();
// Cancel requests and discard private data on every identity/session boundary.
session.onBoundary(() => {
  void queryClient.cancelQueries();
  queryClient.clear();
});

function SessionRefreshOnReturn() {
  useEffect(() => {
    const refreshIfReturning = () => {
      if (
        document.visibilityState === "visible" &&
        session.hasSession &&
        accessTokenNeedsRefresh()
      ) {
        void refreshSession({ clearOnAuthFailure: false }).catch(() => {
          // Keep the UI stable during transient network failures.
          // Auth failures clear the session in refreshSession itself.
        });
      }
    };

    document.addEventListener("visibilitychange", refreshIfReturning);
    window.addEventListener("focus", refreshIfReturning);
    return () => {
      document.removeEventListener("visibilitychange", refreshIfReturning);
      window.removeEventListener("focus", refreshIfReturning);
    };
  }, []);

  return <App />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ErrorBoundary>
          <SessionRefreshOnReturn />
        </ErrorBoundary>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
