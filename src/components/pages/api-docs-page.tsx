import { CircleNotchIcon } from "@phosphor-icons/react";
import { Article, ArticleSection } from "@rutopio/ui/article";
import { PageIntro } from "@rutopio/ui/page-intro";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ArticleHeading } from "@/components/article/article-heading";
import { CodeBlock } from "@/components/article/code-block";
import { TableOfContents } from "@/components/article/table-of-contents";
import { ApiPageActions } from "@/components/navigation/api-page-actions";

const INLINE_MARKUP_RE = /(`[^`]+`|\*\*[^*]+\*\*)/;

function parseDescription(text: string): ReactNode {
  return text.split(INLINE_MARKUP_RE).map((part, i) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          // biome-ignore lint/suspicious/noArrayIndexKey: static split, stable order
          key={i}
          className="bg-muted rounded-md px-1 py-0.5 font-mono text-base"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      // biome-ignore lint/suspicious/noArrayIndexKey: static split, stable order
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}

const EXAMPLES: { id: string; labelKey: string; path: string }[] = [
  {
    id: "example-default",
    labelKey: "imgApi.exampleDefault",
    path: "/img/7m7m7m2p3p4p8p8p8p4s5s6s8s_8s",
  },
  {
    id: "example-color",
    labelKey: "imgApi.exampleColor",
    path: "/img/1m2m3m4p5p6p7s8s9s?theme=color&color=2D7D46",
  },
  {
    id: "example-multiline",
    labelKey: "imgApi.exampleMultiline",
    path: "/img/1m2m3m~4p5p6p~7s8s9s",
  },
  {
    id: "example-color-dots",
    labelKey: "imgApi.exampleColorDots",
    path: "/img/5m*5p*5s*?theme=color-dots",
  },
  {
    id: "example-mono",
    labelKey: "imgApi.exampleMono",
    path: "/img/1z2z3z4z5z6z7z?theme=mono",
  },
  {
    id: "example-width",
    labelKey: "imgApi.exampleWidth",
    path: "/img/1m2m3m4p5p6p.png?w=400",
  },
  {
    id: "example-wide-jpg",
    labelKey: "imgApi.exampleWideJpg",
    path: "/img/7m7m7m2p3p4p?size=wide&format=jpg",
  },
];

const EMBED_TILE = "7m7m7m2p3p4p8p8p8p4s5s6s8s_8s";

const PARAMS: {
  name: string;
  /** One type, or every value the parameter accepts. */
  type: string[];
  default?: string;
  required?: boolean;
  descKey: string;
}[] = [
  {
    name: "tile",
    type: ["string"],
    required: true,
    descKey: "imgApi.paramTileDesc",
  },
  {
    name: "theme",
    type: ["color", "color-dots", "mono"],
    default: "color",
    descKey: "imgApi.paramThemeDesc",
  },
  {
    name: "color",
    type: ["string (hex)"],
    default: "AA7942",
    descKey: "imgApi.paramColorDesc",
  },
  {
    name: "size",
    type: ["default", "story", "square", "wide"],
    default: "default",
    descKey: "imgApi.paramSizeDesc",
  },
  {
    name: "w",
    type: ["number (px)"],
    default: "auto",
    descKey: "imgApi.paramWidthDesc",
  },
  {
    name: "format",
    type: ["svg", "png", "jpg"],
    default: "svg",
    descKey: "imgApi.paramFormatDesc",
  },
  {
    name: "bg",
    type: ["string (hex)"],
    default: "auto",
    descKey: "imgApi.paramBackgroundDesc",
  },
];

export function ApiDocsPage() {
  const { t, ready } = useTranslation();
  const origin =
    typeof window === "undefined"
      ? "https://mahjong.chingru.com"
      : window.location.origin;
  const embedUrl = `${origin}/img/${EMBED_TILE}`;
  const embedAlt = t("imgApi.embedAlt", { tile: EMBED_TILE });

  if (!ready) {
    return (
      <div
        className="flex h-full w-full items-center justify-center p-12"
        role="status"
        aria-busy="true"
        aria-label={t("ui.loading")}
      >
        <CircleNotchIcon
          className="size-12 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
      </div>
    );
  }

  return (
    <div className="relative flex flex-auto flex-col">
      <Article className="py-6 sm:py-12">
        <header className="flex flex-col gap-6">
          <PageIntro title={t("imgApi.title")} />
          <p className="text-base leading-[1.65] text-pretty">
            {parseDescription(t("imgApi.intro"))}
          </p>
        </header>

        <ArticleSection
          heading={
            <ArticleHeading id="url-format">
              {t("imgApi.urlFormatHeading")}
            </ArticleHeading>
          }
        >
          <CodeBlock>
            {`${origin}/img/<${t("imgApi.tilePlaceholder")}>?theme=color&color=AA7942`}
          </CodeBlock>
          <p className="text-pretty">
            {parseDescription(t("imgApi.encodingIntro"))}
          </p>
          <CodeBlock>
            {`const imageUrl = \`${origin}/img/\${encodeURIComponent(tile.replace(/\\r\\n?|\\n/g, "~"))}\`;`}
          </CodeBlock>
          <p className="text-pretty">
            {parseDescription(t("imgApi.multilineRule"))}
          </p>
        </ArticleSection>

        <ArticleSection
          heading={
            <ArticleHeading id="convert-shared-url">
              {t("imgApi.convertHeading")}
            </ArticleHeading>
          }
        >
          <p className="text-base leading-[1.65] text-pretty">
            {parseDescription(t("imgApi.convertIntro"))}
          </p>
          <div className="flex flex-col gap-6">
            <CodeBlock>
              {origin}/<span className="text-destructive">?tile=</span>
              7m7m7m2p3p4p8p8p8p4s5s6s8s_8s&amp;theme=color&amp;color=AA7942
            </CodeBlock>
            <CodeBlock>
              {origin}
              <span className="text-destructive">/img/</span>
              7m7m7m2p3p4p8p8p8p4s5s6s8s_8s?theme=color&amp;color=AA7942
            </CodeBlock>
          </div>
        </ArticleSection>

        <ArticleSection
          heading={
            <ArticleHeading id="parameters">
              {t("imgApi.paramsHeading")}
            </ArticleHeading>
          }
        >
          <dl className="divide-border border-border divide-y border-b">
            {PARAMS.map((param) => (
              <div
                key={param.name}
                className="flex flex-col gap-2 py-6 first:pt-0"
              >
                <dt className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <code className="font-mono text-base font-semibold">
                    {param.name}
                  </code>
                  <span className="flex flex-wrap gap-1">
                    {param.type.map((type) => (
                      <code
                        key={type}
                        className="bg-muted text-muted-foreground rounded-md px-2 py-0.5 font-mono text-sm"
                      >
                        {type}
                      </code>
                    ))}
                  </span>
                  <span className="text-muted-foreground flex items-center gap-2 text-sm sm:ml-auto">
                    {param.required ? (
                      <span className="text-destructive font-semibold">
                        {t("imgApi.required")}
                      </span>
                    ) : (
                      <>
                        {t("imgApi.colDefault")}
                        <code className="text-foreground font-mono">
                          {param.default}
                        </code>
                      </>
                    )}
                  </span>
                </dt>
                <dd className="text-muted-foreground text-base leading-[1.65] text-pretty">
                  {parseDescription(t(param.descKey))}
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-muted-foreground text-pretty">
            {parseDescription(t("imgApi.inputRules"))}
          </p>
        </ArticleSection>

        <ArticleSection
          heading={
            <ArticleHeading id="examples">
              {t("imgApi.examplesHeading")}
            </ArticleHeading>
          }
        >
          <div className="flex min-w-0 flex-col gap-16">
            {EXAMPLES.map((ex) => {
              const fullUrl = `${origin}${ex.path}`;
              const label = t(ex.labelKey);
              return (
                <ArticleSection
                  key={ex.id}
                  heading={
                    <>
                      {ex.id === "example-wide-jpg" && (
                        <span id="example-story-png" aria-hidden="true" />
                      )}
                      <ArticleHeading id={ex.id} level={3}>
                        {label}
                      </ArticleHeading>
                    </>
                  }
                >
                  <CodeBlock>{fullUrl}</CodeBlock>
                  <div className="flex min-h-20 items-center justify-center overflow-x-auto">
                    <img
                      src={ex.path}
                      alt={label}
                      loading="lazy"
                      // Holds its place, as it is the only tall one.
                      {...(ex.id === "example-wide-jpg" && {
                        width: 1440,
                        height: 1080,
                      })}
                      className={
                        ex.id === "example-wide-jpg"
                          ? "h-auto max-h-72 w-auto max-w-full rounded-lg border"
                          : "h-auto max-h-20 w-auto max-w-full"
                      }
                    />
                  </div>
                </ArticleSection>
              );
            })}
          </div>
        </ArticleSection>

        <ArticleSection
          heading={
            <ArticleHeading id="embedding">
              {t("imgApi.embedHeading")}
            </ArticleHeading>
          }
        >
          <p className="text-muted-foreground text-base">Markdown:</p>
          <CodeBlock>{`![${embedAlt}](${embedUrl})`}</CodeBlock>
          <p className="text-muted-foreground text-base">HTML:</p>
          <CodeBlock>{`<img src="${embedUrl}" alt="${embedAlt}" />`}</CodeBlock>
        </ArticleSection>
      </Article>
      <TableOfContents
        items={[
          { id: "url-format", label: t("imgApi.urlFormatHeading"), depth: 2 },
          {
            id: "convert-shared-url",
            label: t("imgApi.convertHeading"),
            depth: 2,
          },
          { id: "parameters", label: t("imgApi.paramsHeading"), depth: 2 },
          { id: "examples", label: t("imgApi.examplesHeading"), depth: 2 },
          ...EXAMPLES.map((ex) => ({
            id: ex.id,
            label: t(ex.labelKey),
            depth: 3 as const,
          })),
          { id: "embedding", label: t("imgApi.embedHeading"), depth: 2 },
        ]}
      />
      <ApiPageActions />
    </div>
  );
}
