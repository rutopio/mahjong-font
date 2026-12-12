import { CircleNotchIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ActionButtons } from "@/components/mahjong/action-buttons";
import { InputSection } from "@/components/mahjong/input-section";
import { MahjongPreview } from "@/components/mahjong/mahjong-preview";
import { NotationHelpPanel } from "@/components/mahjong/notation-help-panel";
import { TilePicker } from "@/components/mahjong/tile-picker";
import { useMahjongState } from "@/hooks/use-mahjong-state";
import {
  expandMahjongNotation,
  removeLastNotationItem,
} from "@/lib/mahjong-notation";

export function HomePage() {
  const { t, ready } = useTranslation();
  const {
    input,
    setInput,
    selectedOption,
    theme,
    setTheme,
    setRedIndicator,
    tileColor,
    setTileColor,
    handleOptionChange,
  } = useMahjongState();
  const [showNotations, setShowNotations] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(true);

  const transformedText = expandMahjongNotation(input);

  if (!ready) {
    return (
      <div
        className="flex h-dvh w-full items-center justify-center"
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
    <div className="mx-auto flex w-full min-w-0 flex-col items-center gap-8 py-6 sm:py-12 lg:w-[calc(100vw-3rem)] lg:max-w-5xl lg:self-center">
      <h1 className="text-center text-2xl font-semibold text-balance">
        {t("ui.toolTitle")}
      </h1>

      <InputSection
        input={input}
        onInputChange={setInput}
        selectedOption={selectedOption}
        onOptionChange={handleOptionChange}
        theme={theme}
        onThemeChange={setTheme}
        onRedIndicatorChange={setRedIndicator}
        onShowNotations={() => setShowNotations(true)}
        keyboardVisible={keyboardVisible}
        onToggleKeyboard={() => setKeyboardVisible((visible) => !visible)}
        tileColor={tileColor}
        onColorChange={setTileColor}
      />

      <MahjongPreview
        text={transformedText}
        theme={theme}
        tileColor={tileColor}
      />

      {/* Always render to reserve layout space so the centered column does not
          shift when the buttons appear; hide it until there is input. */}
      <div className={input ? undefined : "invisible"} aria-hidden={!input}>
        <ActionButtons
          text={transformedText}
          theme={theme}
          tileColor={tileColor}
        />
      </div>

      <div
        id="mahjong-tile-picker"
        className="w-full max-w-3xl"
        hidden={!keyboardVisible}
      >
        {keyboardVisible && (
          <TilePicker
            input={input}
            theme={theme}
            tileColor={tileColor}
            onSelect={(tile) => setInput(`${input}${tile}`)}
            onRemoveLast={() => setInput(removeLastNotationItem(input))}
            onNewLine={() => setInput(`${input}\n`)}
          />
        )}
      </div>

      <NotationHelpPanel
        open={showNotations}
        onOpenChange={setShowNotations}
        theme={theme}
      />
    </div>
  );
}
