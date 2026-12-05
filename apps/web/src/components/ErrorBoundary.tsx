import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "./ui/button";

type Props = { children: ReactNode };
type State = { failed: boolean };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // A production error reporting service can be connected here later.
  }

  render() {
    if (this.state.failed) {
      return (
        <main
          data-theme="skillcoach"
          className="grid min-h-screen place-items-center bg-background px-4 py-12 text-foreground"
        >
          <section
            role="alert"
            className="w-full max-w-lg rounded-3xl border border-error/20 bg-card p-7 text-center shadow-sm sm:p-10"
          >
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-error/10 text-error">
              <AlertTriangle aria-hidden="true" className="size-6" />
            </span>
            <h1 className="mt-5 text-2xl font-semibold tracking-tight">
              Halaman tidak dapat ditampilkan
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Terjadi kendala saat menyiapkan halaman. Muat ulang atau kembali ke
              beranda untuk melanjutkan.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
              <Button type="button" onClick={() => window.location.reload()}>
                Muat ulang halaman
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => window.location.assign("/")}
              >
                Kembali ke beranda
              </Button>
            </div>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}
