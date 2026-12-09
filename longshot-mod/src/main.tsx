// Save Profiles for Longshot 4: an N64-style file select, 30 files in 5 pages of 6, a Window of the game's own UI
// (the kit's Tabs, Buttons and TextInput, the game's menu font). Each file is the mod's own save folder "perfilN"
// (saves.profile). The game picks its save folder when it starts, so a pick plays from the next start.

import { pauseMenu, saveWriting, state, update } from "longshot/game";
import { action } from "longshot/input";
import log from "longshot/log";
import player from "longshot/player";
import { global, saves } from "longshot/storage";
import { Box, Text, Window, mount, styles, useState } from "longshot/ui";
import type { Mounted } from "longshot/ui";
import { Button, Column, Note, Row, TextInput, Tabs } from "longshot/ui/kit";
import {
  NAME_MAX, PAGES, cleanName, fileOfProfile, filesOnPage, infoOf, pageOf, profileName, readInfos, rowText,
} from "./files.ts";
import type { Infos } from "./files.ts";

const s = styles({
  window: { font: "game", background: "$card", padding: "$space.3", gap: "$space.2" },
  row: { padding: "$space.2", gap: "$space.1", alignItems: "start" },
  head: { fontSize: "$text.large", fontWeight: "bold" },
  sub: { color: "$muted" },
});

const readFiles = (): Infos => readInfos(global.get("files"));
const writeFiles = (infos: Infos) => global.set("files", infos);

/** The file the game plays in this run, and the one chosen for the next start. */
const currentFile = () => fileOfProfile(saves.current().name);
const nextFile = () => {
  const n = global.get("next");
  return typeof n === "number" ? n : currentFile();
};

type View = { at: "select" } | { at: "name"; file: number } | { at: "restart"; file: number } | { at: "failed"; file: number };

function FileSelect(props: { done: () => void }) {
  const [infos, setInfos] = useState(readFiles);
  const [view, setView] = useState<View>({ at: "select" });
  const here = currentFile();
  const chosen = nextFile();
  const [tab, setTab] = useState(pageOf(chosen ?? 1));
  const [typed, setTyped] = useState("");

  function pick(file: number) {
    if (!infoOf(infos, file).used && infoOf(infos, file).name === "") {
      setTyped("");
      setView({ at: "name", file });
      return;
    }
    choose(file);
  }
  function choose(file: number) {
    // saves.profile() is refused in a UI handler (ContextError): ask for it, and the update below makes the call.
    // The pick is kept for the cursor and the "(next start)" tag only once the game took it.
    asked = { file, applied: (already) => {
      if (already === null) { setView({ at: "failed", file }); return; }
      global.set("next", file);
      if (already) props.done(); else setView({ at: "restart", file });
    } };
  }
  function nameThen(file: number, name: string) {
    const next = { ...infos, [file]: { ...infoOf(infos, file), name: cleanName(name) } };
    writeFiles(next);
    setInfos(next);
    choose(file);
  }

  if (view.at === "name") {
    return (
      <Column style={s.window}>
        <Text style={s.head}>Name File {view.file}</Text>
        <TextInput value={typed} maxLength={NAME_MAX} placeholder="Up to 12 letters" autoFocus focusKey="name"
          onChange={setTyped} onSubmit={() => nameThen(view.file, typed)} />
        <Row gap="$space.2">
          <Button variant="primary" focusKey="end" onPress={() => nameThen(view.file, typed)}>End</Button>
          <Button focusKey="skip" onPress={() => nameThen(view.file, "")}>No name</Button>
          <Button focusKey="back" onPress={() => setView({ at: "select" })}>Back</Button>
        </Row>
      </Column>
    );
  }
  if (view.at === "failed") {
    return (
      <Column style={s.window}>
        <Text style={s.head}>File {view.file} could not be set</Text>
        <Note tone="danger">The game did not take the save folder. The log has the reason.</Note>
        <Button variant="primary" autoFocus focusKey="ok" onPress={() => setView({ at: "select" })}>Back</Button>
      </Column>
    );
  }
  if (view.at === "restart") {
    return (
      <Column style={s.window}>
        <Text style={s.head}>File {view.file} is chosen</Text>
        <Note>The game plays in a file from its start. Close the game and start it again to play File {view.file}.</Note>
        <Button variant="primary" autoFocus focusKey="ok" onPress={props.done}>OK</Button>
      </Column>
    );
  }
  return (
    <Column style={s.window}>
      <Tabs titles={Array.from({ length: PAGES }, (_, p) => `${p + 1} / ${PAGES}`)} selected={tab} onChange={setTab}>
        {Array.from({ length: PAGES }, (_, p) => (
          <Column key={p} gap="$space.1">
            {filesOnPage(p).map((n) => {
              const { head, sub } = rowText(n, infoOf(infos, n));
              const tag = n === here ? "  (playing)" : n === chosen ? "  (next start)" : "";
              return (
                <Button key={n} focusKey={`file${n}`} autoFocus={n === (chosen ?? p * 6 + 1)} onPress={() => pick(n)}>
                  <Box style={s.row}>
                    <Text style={s.head}>{head}{tag}</Text>
                    <Text style={s.sub}>{sub}</Text>
                  </Box>
                </Button>
              );
            })}
          </Column>
        ))}
      </Tabs>
      <Note small>{here === null ? "No file is playing yet: saves now go to no file. Pick one, then start the game again. " : ""}A / Enter picks. L and R turn the page. B goes back.</Note>
    </Column>
  );
}

/** A pick waiting for the next frame's update: saves.profile() can only be called from the mod's own events. */
let asked: { file: number; applied: (alreadyPlaying: boolean | null) => void } | null = null;

let win: Mounted | null = null;

/** Opens the file select with the input (a fresh Window each time, so it has the focus). */
export function open() {
  if (win?.isOpen) return;
  win?.unmount();
  win = mount(
    <Window title="Save Profiles" width={900} onClose={() => { /* B or the close box: the title shows again */ }}>
      <FileSelect done={() => win?.close()} />
    </Window>,
    { open: true, focus: true },
  );
}

// The file the playing game uses is a file once it saves: remember it, with its hearts and map.
saveWriting.on(() => {
  const n = currentFile();
  if (n === null) return;
  const infos = readFiles();
  const p = player.state();
  infos[n] = { ...infoOf(infos, n), used: true, ...(typeof p?.maxLife === "number" ? { hearts: Math.floor(p.maxLife / 4) } : {}), map: state().map ?? undefined };
  writeFiles(infos);
});

let was = state().mode;
if (was === "title") open();                 // the game started on its title: the file select is over it
update.on(() => {
  const mode = state().mode;
  if (mode === "title" && was !== "title") open();   // back to the title: again
  was = mode;
  if (asked) {
    const { file, applied } = asked;
    asked = null;
    let already: boolean | null = null;
    try { already = saves.profile(profileName(file)); }   // true: the running game already plays in that folder
    catch (e) { log.warn(`save-profiles: file ${file}: ${e}`); }
    applied(already);
  }
});
action("open_files").pressed.on(open);
pauseMenu.addButton({ label: "Save Profiles" }).pressed.on(open);
