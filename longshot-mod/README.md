# Save Profiles, a Longshot 4 script mod

The file select (30 files, 5 pages of 6) as a native Longshot UI mod: a `Window` of the kit's `Tabs`, `Button`s and
`TextInput`, in the game's menu font (`font: "game"`), with the controller's focus as Longshot gives it (D-pad, A, B;
L and R turn the page, as they switch a window's Tabs). No co-op module is needed. Nothing from the game is in here.

Install: copy this folder into the game's mods folder (`Longshot.exe mod run` to try it). Tests: `Longshot.exe mod test`.

## How it works

- **Shows over the title.** At the start, and each time the game goes back to the title, the mod opens its window with
  the input (`mount(..., { open: true, focus: true })`). B closes it and the title shows. F6 (a keybind setting) and a
  "Save Profiles" button on the pause menu's System page open it again.
- **File N is the mod's own save folder `perfilN`** (`saves = "separate"`, `saves.profile("perfilN")`). The game picks
  its save folder when it starts, so a pick plays from the **next start**: the window says so ("Close the game and start
  it again"). The pick is kept (`global` storage `next`), and the cursor starts on it.
- **Picking an empty file** asks for a name first (12 letters), as on the N64. Names and a row's second line (hearts, map)
  are kept in `global` storage, filled when the game saves.

## Not the same as the co-op module's version

- The save folders are Longshot's: `save/.profiles/local~save-profiles@perfilN/save/<user id>/` in the saves folder
  (another mod with its own saves adds its id to the folder name), not `perfilN` beside the saves. Longshot makes the
  folder at the first start in that file. A file from the old layout is moved by hand: close the game, then put the
  contents of the old `perfilN` (`account.sav`, `option.sav`, `slot_00` ...) into that `save/<user id>/`. The old File 1
  is the top of the old save folder.
- Until a file is picked and the game started again, the game plays in the mod's base save folder, which is no file:
  the file select says so. Pick a file before you save.
- A pick applies at the next start, not at once.
- Copy, Erase, Export and Import are not here: a mod has no way to copy or delete a save folder yet.
- The file select opens at the title, not on the title's Continue (no event for it).
