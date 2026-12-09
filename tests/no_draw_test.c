/* The file select opens over the title only once the co-op module draws the mod's overlay (Longshot 4.1 draws none for
   mods): x86_64-w64-mingw32-clang -o tests/no_draw_test.exe tests/no_draw_test.c, then run it (the exe is not tracked). */
#include "../src/save_profiles.c"

static char root_dir[MAX_PATH];
static uint64_t held;
static int fails;

static void t_log(const CoopModApi *s, const char *line) { (void)s; printf("  log: %s\n", line); }
static int t_reg(const CoopModApi *s, void *fn, void *u) { (void)s; (void)fn; (void)u; return 1; }
static int t_setting(const CoopModApi *s, const char *k, char *o, size_t c) { (void)s; (void)k; (void)o; (void)c; return 0; }
static int t_hold(const CoopModApi *s, uint64_t b) { (void)s; held = b; return 1; }
static int t_zero(const CoopModApi *s) { (void)s; return 0; }
static int t_root(char *out, size_t cap) { snprintf(out, cap, "%s", root_dir); return 1; }
static void *t_fn(const CoopModApi *s, const char *n) { (void)s; return !strcmp(n, "hos_coop_fs_save_root") ? (void *)t_root : NULL; }

static void check(int ok, const char *what) { printf("%s: %s\n", ok ? "pass" : "FAIL", what); if (!ok) fails++; }

static void press_continue(void) {
    CoopModScreen sc = {sizeof sc, COOP_MOD_SCREEN_TITLE, CONTINUE_BUTTON, 1, 0, 1};
    on_screen(NULL, &sc);   /* (A up) */
    sc.buttons = PAD_A;
    on_screen(NULL, &sc);   /* (A down: a new press) */
}

int main(void) {
    GetTempPathA(sizeof root_dir, root_dir);
    strcat(root_dir, "sp-no-draw-test");
    CreateDirectoryA(root_dir, NULL);
    static CoopModApi a;
    a.version = 5;
    a.size = sizeof a;
    a.log = t_log;
    a.setting = t_setting;
    a.on_frame = (void *)t_reg;
    a.on_overlay = (void *)t_reg;
    a.on_key = (void *)t_reg;
    a.on_screen = (void *)t_reg;
    a.hold_input = t_hold;
    a.choose_focused = t_zero;
    a.reload_save_list = t_zero;
    a.game_function = t_fn;
    check(coop_mod_start(&a) == 1, "the mod starts on interface 5");

    press_continue();
    check(state != ST_PICKING, "no draw yet: A on Continue opens no file select");
    check(held == 0, "no draw yet: the title keeps its input");

    InterlockedIncrement(&overlay_draws);   /* (a first draw came: what overlay() counts) */
    press_continue();
    check(state == ST_PICKING && title_pick, "after a draw: A on Continue opens the file select");
    check(held == COOP_MOD_HOLD_ALL, "after a draw: the file select holds the title's input");
    printf(fails ? "%d failed\n" : "all passed\n", fails);
    return fails != 0;
}
