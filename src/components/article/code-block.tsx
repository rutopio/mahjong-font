import { CopyIcon } from "@phosphor-icons/react";
import { Button } from "@rutopio/ui/button";
import { type ReactNode, useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

/** Code that wraps instead of running out of view, with a copy button. */
export function CodeBlock({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const codeRef = useRef<HTMLElement>(null);

  const copy = async () => {
    const code = codeRef.current?.textContent ?? "";
    try {
      await navigator.clipboard.writeText(code);
      toast.success(t("ui.codeCopied"), {
        description: (
          <code className="line-clamp-8 font-mono wrap-anywhere whitespace-pre-wrap">
            {code}
          </code>
        ),
      });
    } catch {
      toast.error(t("imgApi.copyFailed"));
    }
  };

  return (
    <div className="bg-muted flex items-start gap-1 rounded-lg">
      <code
        ref={codeRef}
        className="min-w-0 flex-1 py-3 pl-4 font-mono text-base wrap-anywhere"
      >
        {children}
      </code>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        // The usual hover color is the one behind the code.
        className="hover:bg-hover active:bg-press m-1 size-9 shrink-0"
        aria-label={t("ui.copyImageShort")}
        title={t("ui.copyImageShort")}
        onClick={copy}
      >
        <CopyIcon aria-hidden="true" />
      </Button>
    </div>
  );
}
