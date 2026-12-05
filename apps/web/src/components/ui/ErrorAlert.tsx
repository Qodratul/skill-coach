import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "./button";

type Props = {
  message: string;
  title?: string;
  onRetry?: () => void;
  compact?: boolean;
  className?: string;
};

export function ErrorAlert({
  message,
  title = "Ada kendala",
  onRetry,
  compact = false,
  className = "",
}: Props) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`alert alert-error items-start rounded-2xl border border-error/20 bg-error/5 text-foreground ${className}`}
    >
      <AlertCircle
        aria-hidden="true"
        className={`shrink-0 text-error ${compact ? "size-4" : "mt-0.5 size-5"}`}
      />
      <div className="min-w-0 flex-1">
        {!compact && <p className="font-semibold">{title}</p>}
        <p className={compact ? "text-sm leading-5" : "mt-1 text-sm leading-6"}>
          {message}
        </p>
        {onRetry && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3 border-error/25 bg-background text-foreground hover:bg-error/10"
            onClick={onRetry}
          >
            <RefreshCw data-icon="inline-start" />
            Coba lagi
          </Button>
        )}
      </div>
    </div>
  );
}
