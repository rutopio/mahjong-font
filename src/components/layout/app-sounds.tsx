import { type Changes, Sounds } from "tonette";

const changes: Changes = {
  // A tile put down on the table; no two sound quite the same.
  tile: { from: "tap", material: "wood", pitch: 620, decay: 60, vary: 70 },
};

/** Has buttons, tabs, menus and dialogs sound by themselves. */
export function AppSounds() {
  return <Sounds changes={changes} />;
}
