// Save Profiles' tests on the fake game: the file select over the title, the pages, a pick, a name, B.

import type { FakeGame, Tests } from "longshot/testing";

const texts = (game: FakeGame) => game.ui.text();

export default {
  "the file select opens over the title with 6 files of page 1": async (game, assert) => {
    await game.frames(2);
    const w = game.ui.window("Save Profiles");
    assert.ok(w && w.open, "a window, open");
    const t = texts(game);
    assert.ok(t.includes("File 1") && t.includes("File 6"), "files 1 to 6");
    assert.ok(!t.includes("File 7  ") , "not file 7 on this page");
  },

  "a pad player reaches every control": async (game, assert) => {
    await game.frames(2);
    const r = game.ui.reachable();
    assert.deepEqual(r.missed, []);
  },

  "an empty file asks for a name, then the pick is asked of the next start": async (game, assert) => {
    await game.frames(2);
    game.ui.press("File 2");
    await game.frames(2);
    assert.ok(texts(game).includes("Name File 2"));
    game.ui.change(game.ui.find({ focusKey: "name" })!, "LINK");
    await game.frames(1);
    game.ui.press("End");
    await game.frames(2);
    // The builder that ran this (4.0.0) refuses saves.profile() in the fake game (ContextError); a newer one answers
    // and the next start's folder is perfil2. Either way the file select tells the player which happened.
    const t = texts(game);
    const taken = t.includes("File 2 is chosen");
    if (game.saveProfileNext !== undefined) assert.equal(game.saveProfileNext, "perfil2");
    assert.ok(taken || t.includes("File 2 could not be set"), t);
    // "next" is kept only when the game took the pick, so a refused one is never shown as the next start's.
    const files = { 2: { name: "LINK", used: false } };
    assert.deepEqual(game.storedData("global"), taken ? { files, next: 2 } : { files });
  },

  "B closes it and the title shows": async (game, assert) => {
    await game.frames(2);
    game.ui.nav("back");
    await game.frames(2);
    const w = game.ui.window("Save Profiles");
    assert.ok(!w || !w.open);
  },
} satisfies Tests;
