import assert from "node:assert/strict";
import { test } from "node:test";
import { Window } from "happy-dom";
import * as React from "react";
import * as jsx from "react/jsx-runtime";
import { deferred, loadSource } from "./helpers/load-source.mjs";

const Empty = () => null;
const Box = ({ children }) => React.createElement("div", null, children);
const Button = ({ children, onClick, "aria-label": label }) =>
  React.createElement(
    "button",
    { onClick, type: "button", "aria-label": label },
    children
  );
const boxes = (...names) =>
  Object.fromEntries(names.map((name) => [name, Box]));
const icons = Object.fromEntries(
  [
    "CopyIcon",
    "DownloadSimpleIcon",
    "FacebookLogoIcon",
    "LinkIcon",
    "ShareNetworkIcon",
    "ThreadsLogoIcon",
    "XLogoIcon",
  ].map((name) => [name, Empty])
);

test("links are shared as shown, and only a copy that worked is reported", async () => {
  const window = new Window({ url: "https://mahjong.chingru.com/?tile=1m" });
  Object.assign(globalThis, {
    window,
    document: window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const { createRoot } = await import("react-dom/client");
  let pending, copiedUrl;
  let isTouch = false;
  const shared = [];
  const opened = [];
  window.open = (url) => opened.push(url);
  const navigator = {
    clipboard: {
      writeText(url) {
        copiedUrl = url;
        pending = deferred();
        return pending.promise;
      },
    },
    share: async ({ url }) => {
      shared.push(url);
      throw new Error("Dismissed");
    },
  };
  const share = await loadSource(
    new URL("../src/lib/share-link.ts", import.meta.url),
    {
      globals: { window, navigator },
      imports: {
        "@/lib/is-touch-device": { isTouchDevice: () => isTouch },
      },
    }
  );
  const reported = [];
  const common = {
    react: React,
    "react/jsx-runtime": jsx,
    "@phosphor-icons/react": icons,
    "@rutopio/ui/button": { Button },
    "@/lib/utils": { cn: () => "" },
    "react-i18next": { useTranslation: () => ({ t: (key) => key }) },
    "@/lib/share-link": share,
  };
  const { SaveShareDialog } = await loadSource(
    new URL("../src/components/mahjong/save-share-dialog.tsx", import.meta.url),
    {
      globals: { window, URL, URLSearchParams },
      imports: {
        ...common,
        "@rutopio/ui/dialog": boxes(
          "Dialog",
          "DialogDescription",
          "DialogHeader",
          "DialogTitle"
        ),
        tonette: { play: Empty },
        "@/lib/feedback": {
          reportCopied: (text) => reported.push(text),
          reportFailed: (text) => reported.push(text),
        },
        "@/components/ui/dialog-content": boxes("DialogContent"),
        "@/components/mahjong/color-picker": { ColorPicker: Empty },
        "@/components/ui/checkbox": { Checkbox: Empty },
        "@/components/ui/radio-group": {
          RadioGroup: Empty,
          RadioGroupItem: Empty,
        },
        "@/components/ui/segmented-control": { SegmentedControl: Empty },
        "@/lib/export-preferences": {
          readExportBackground: () => "#ffffff",
          readExportFormat: () => "png",
          readExportLayout: () => "default",
          readExportsScore: () => false,
          writeExportBackground: Empty,
          writeExportFormat: Empty,
          writeExportLayout: Empty,
          writeExportsScore: Empty,
        },
        "@/lib/image-api-params": { appendImageApiOptions: () => {} },
        "@/lib/image-background": {
          BACKGROUND_PRESETS: [],
          parseBackground: () => "#ffffff",
        },
        "@/lib/image-input": { encodeImageTilePath: (text) => text },
        "@/lib/tiles-export": {
          buildExportSvg: async () => null,
          copyExport: Empty,
          downloadExport: Empty,
          EXPORT_LAYOUT_SIZE: {},
        },
        "@/lib/url-state": { encodeToQuery: () => "tile=1m&theme=color" },
      },
    }
  );
  const { ActionButtons } = await loadSource(
    new URL("../src/components/mahjong/action-buttons.tsx", import.meta.url),
    {
      globals: { window, URL },
      imports: {
        ...common,
        // The dialog is there at once instead of downloading.
        react: { ...React, lazy: () => SaveShareDialog },
        "@rutopio/ui/fluid-hover-controls": { FluidHoverControls: Box },
        "@/lib/text-action": { textActionClass: "" },
        "@/components/mahjong/save-share-dialog": { SaveShareDialog },
        "@/lib/url-state": {
          encodePageQuery: ({ input }, score) => `tile=${input}&score=${score}`,
        },
      },
    }
  );
  const container = document.createElement("div");
  const root = createRoot(container);
  const props = { text: "1m", theme: "colorful", tileColor: "#123456" };
  const render = (more) =>
    React.act(() =>
      root.render(React.createElement(ActionButtons, { ...props, ...more }))
    );
  const press = (name) =>
    React.act(() =>
      [...container.querySelectorAll("button")]
        .find((item) =>
          [item.textContent, item.getAttribute("aria-label")].includes(name)
        )
        .click()
    );
  try {
    await render();
    // Without a share sheet, sharing opens the dialog.
    await press("share.share");
    await press("share.shareOnFacebook");
    assert.equal(
      new URL(opened.pop()).searchParams.get("u"),
      window.location.href
    );

    await press("ui.copyTileImageUrl");
    assert.deepEqual(reported, []);
    await React.act(async () => pending.reject(new Error("Denied")));
    assert.deepEqual(reported.splice(0), ["imgApi.copyFailed"]);
    await press("ui.copyTileImageUrl");
    await React.act(async () => pending.resolve());
    assert.deepEqual(reported, ["ui.imageLinkCopied"]);
    assert.equal(new URL(copiedUrl).pathname, "/img/1m");

    // A hand rearranged for scoring is shared as shown, not as typed.
    await render({
      text: "2m_1m",
      isRearranged: true,
      scoreParam: "tab.w1m",
    });
    await press("share.shareOnX");
    const url = new URL(opened.pop()).searchParams.get("text");
    assert.equal(new URL(url).search, "?tile=2m_1m&score=tab.w1m");

    isTouch = true;
    await press("share.share");
    assert.deepEqual(shared, [url]);
  } finally {
    await React.act(() => root.unmount());
    await window.happyDOM.abort();
  }
});
