# GGO mods for Sword Art Online: Fatal Bullet

Four mods for the **PC (Steam)** version. They run through UE4SS and don't change any of the game's own files.

> **These mods don't work on the current Steam version. Don't install UE4SS for them.** The game uses Easy Anti-Cheat. In a test on a real PC on 30 December 2026, it rejected UE4SS's loader file (`dwmapi.dll`, "Untrusted system file") and the game wouldn't start until the file was removed. All four mods need UE4SS, so none of them can run. They have only ever run in a simulated game.
>
> If you already added UE4SS and the game won't start, remove `dwmapi.dll` and the `ue4ss` folder from `SAOFB\Binaries\Win64`.
>
> The rest of this page is kept for reference.

| Mod | Key | What it does |
|---|---|---|
| **Bullet Time** | F6 | The world drops to 25% speed while you and your guns stay close to normal. Lasts 6 seconds, then recharges for 12. |
| **Photo Mode** | F7 | Freezes the world, hides the HUD and gives you a free camera with zoom, tilt, background blur, filters and screenshots. |
| **Chroma** | F8 | Recolours your outfit and weapons. Seven colour sets, including pulsing and rainbow glow. Can also resize your character or weapons. |
| **Scout** | F9 | Writes a text report of the game's real names for outfits, materials, weapons and data tables. It changes nothing. |

## Install

1. Get **UE4SS for Fatal Bullet** from [GameBanana](https://gamebanana.com/tools/25417) and put its files in the game's `SAOFB\Binaries\Win64` folder.
2. Double-click `install.bat`. It finds the game through Steam, or asks you for the folder.
3. Start the game and load your save.

`install.bat` stops without changing anything if it finds Easy Anti-Cheat in the game folder.

`uninstall.bat` removes these mods and leaves UE4SS and your other mods alone.

## First run

Do this once, so the mods can be matched to your game:

1. In a single-player area with your character on screen, press **F9**.
2. Open `SAOFB\Binaries\Win64\ue4ss\Mods\GGO_Scout\Scripts`. The report is the newest `Scout_Report_...txt`.
3. If a mod doesn't work, that file and `ue4ss\UE4SS.log` show why.

A second report from an online lobby helps too. It confirms the offline check recognises online play.

## Photo Mode controls

| | Keyboard and mouse | Controller |
|---|---|---|
| Open or close | F7 | Hold both sticks in |
| Fly | W A S D, Q down, E up | Left stick, triggers |
| Look | Mouse | Right stick |
| Faster or slower | Shift or Ctrl | |
| Zoom | Up and Down arrows | D-pad up and down |
| Tilt | Left and Right arrows | D-pad left and right |
| Freeze or unfreeze | Space | A |
| Next filter | F | Y |
| HUD on or off | H | X |
| Hide your character | P | B |
| Blur the background | V | LB |
| Screenshot | Enter | RB |
| Reset the camera | R | |

Bullet Time on a controller: hold LB and click the left stick.

## Make them yours

Each mod has a `config.lua` in `ue4ss\Mods\GGO_...\Scripts`. Open it in Notepad, save, and restart the game. You can change keys, speeds, durations and filters, and add your own Chroma colour sets:

```lua
{ Name = "My Squad", Main = "#202830", Accent = "#D4AF37", Glow = "#00E5FF", GlowPower = 4, Effect = "pulse" },
```

If you make a typo, the mod says so in `UE4SS.log` and uses its defaults. Running `install.bat` again keeps your settings.

## Good to know

- **Offline only.** The mods switch themselves off in online play and stay off if they can't tell. This check also needs confirming in the real game, so don't take them into co-op or PvP.
- **Other players never see Chroma.** The colours exist only on your screen.
- **Chroma depends on the outfit.** Parts whose colour is painted into the picture itself can't be recoloured this way.
- **Xbox isn't possible.** A retail Xbox doesn't allow changes to a game's files or outside code, and Fatal Bullet has no mod support of its own.

## For developers

Run the tests from this folder with Lua 5.4: `lua tests/run.lua`. `tests/fake_game.lua` copies UE4SS's rules for missing members, argument counts and wrapped values. It can't show how Fatal Bullet itself behaves.

This is a fan project, not connected to Bandai Namco or the owners of Sword Art Online.
