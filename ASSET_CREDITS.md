# Asset Credits — A Little World Called You

All external art and audio assets used in **A Little World Called You** are verified **Creative Commons Zero (CC0 1.0)** public domain works. Original downloaded archives and extracted files are preserved completely unchanged inside `source-assets/`.

Runtime visual assets in `public/assets/` are grid-aligned (`16x16` pixel grid, zero margin, zero spacing) and palette-adapted to match the four area color palettes:
- **Meadow**: `#C6D8A7`, `#A9C7B5`, `#263B35`
- **Romantic**: `#E8AFC0`, `#B8A9D6`, `#F5D8DB`
- **Warm Interiors**: `#D9A86C`, `#E8CFA7`, `#4A4039`
- **Night**: `#899BC7`, `#D8B7D8`, `#26334D`

---

## Visual Assets (Sprites & Tilesets)

| Key | Runtime Path | Dimensions | Format | Source Pack & Author | License | Source Archive / Files | Palette Adaptation Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `player` | `public/assets/sprites/player.png` | `48x128` (`16x32`, 3x4) | PNG | Project-authored original pixel art | Original | — | Stardew-style male protagonist: expressive eyes with highlight glint, tousled brown hair, slate-blue jacket, cream tee, belt, trousers, boots (Down/Left/Right/Up, 3 frames each). |
| `girlfriend` | `public/assets/sprites/girlfriend.png` | `48x128` (`16x32`, 3x4) | PNG | Project-authored original pixel art | Original | — | Stardew-style female character appearing at the ending and accompanying the player everywhere afterward: long auburn hair, sakura clip/bow, lavender cardigan, blush pleated dress, cream socks, flats. |
| `letter` | `public/assets/sprites/letter.png` | `32x16` (`16x16`, 2x1) | PNG | Project-authored original pixel art | Original | — | High-contrast ivory sealed love-letter envelope with dark plum outline & crimson-rose heart wax seal, plus opened parchment with ink lines. |
| `gift` | `public/assets/sprites/gift.png` | `32x16` (`16x16`, 2x1) | PNG | Project-authored original pixel art | Original | — | High-contrast rose-crimson wrapped birthday present with dark plum outline, golden satin ribbon & big bow, plus opened glowing box. |
| `cherry_tree` | `public/assets/sprites/cherry_tree.png` | `64x64` | PNG | Project-authored original pixel art | Original | — | Lush layered sakura tree with scalloped lavender shadows, cream-pink sunlit crowns, falling petals, warm bark trunk, and cast shadow. |
| `tree_oak` | `public/assets/sprites/tree_oak.png` | `48x56` | PNG | Project-authored original pixel art | Original | — | Stardew-style asymmetric broadleaf oak tree for The Flower Meadow. |
| `tree_pine` | `public/assets/sprites/tree_pine.png` | `40x56` | PNG | Project-authored original pixel art | Original | — | Tiered moonlit evergreen pine tree for The Moonlight Lake. |
| `tree_willow` | `public/assets/sprites/tree_willow.png` | `48x56` | PNG | Project-authored original pixel art | Original | — | Graceful weeping willow with moonlight-shimmering curtains for The Moonlight Lake. |
| `tree_sakura_small` | `public/assets/sprites/tree_sakura_small.png` | `44x52` | PNG | Project-authored original pixel art | Original | — | Smaller fluffy cherry blossom tree framing The Cherry Blossom Garden border and corners. |
| `bird` | `public/assets/sprites/bird.png` | `32x8` (`8x8`, 4x1) | PNG | Project-authored original pixel art | Original | — | Interactive hopping/fluttering meadow birds for The Flower Meadow. |
| `fish` | `public/assets/sprites/fish.png` | `24x8` (`12x8`, 2x1) | PNG | Project-authored original pixel art | Original | — | Subtle moonlit swimming fish silhouettes beneath The Moonlight Lake water. |
| `picnic_blanket` | `public/assets/sprites/picnic_blanket.png` | `48x32` | PNG | Project-authored original pixel art | Original | — | Red-and-cream checkered picnic blanket with wicker basket, cupcakes, and steaming teacups for the Meadow date spot. |
| `tea_tray` | `public/assets/sprites/tea_tray.png` | `24x16` | PNG | Project-authored original pixel art | Original | — | Warm wooden tea tray with teapot, two mugs, and heart cookie for the Bedroom cozy tea date spot. |
| `amb_meadow` | `public/assets/audio/amb_meadow.ogg` | `OGG` | OGG | **Forest Ambience** (OpenGameArt) | CC0 1.0 | https://opengameart.org/content/forest-ambience (`source-assets/opengameart/Forest_Ambience_0.mp3.ogg`) | Layered beneath Meadow music with gentle procedural birdsong chirps. |
| `amb_lake` | `public/assets/audio/amb_lake.ogg` | `OGG` | OGG | **Crickets Ambient Noise - Loopable** (OpenGameArt) | CC0 1.0 | https://opengameart.org/content/crickets-ambient-noise-loopable (`source-assets/opengameart/crickets-oneloop.mp3.ogg`) | Layered beneath Moonlight Lake music. |
| `amb_garden` | `public/assets/audio/amb_garden.ogg` | `OGG` | OGG | **Forest Ambience** (OpenGameArt) | CC0 1.0 | https://opengameart.org/content/forest-ambience (`source-assets/opengameart/Forest_Ambience_0.mp3.ogg`) | Layered beneath Cherry Blossom Garden music. |
| `particles` | `public/assets/sprites/particles.png` | `64x16` (`16x16`, 4x1) | PNG | Kenney — **Emotes Pack** (Kenney.nl) | CC0 1.0 | `source-assets/kenney/kenney_emotes-pack.zip` (`PNG/Pixel/Style 1/emote_heart.png`, `emote_drop.png`, `emote_star.png`, `emote_exclamation.png`) | Stripped speech-bubble backing and recolored to Romantic/Night/Warm accents (`#E8AFC0`, `#F5D8DB`, `#D8B7D8`). |
| `tiles_bedroom` | `public/assets/tiles/tiles_bedroom.png` | `128x48` (`16x16`, 8x3) | PNG | Kenney — **Roguelike Indoor Pack**, **Roguelike/RPG Pack**, **Tiny Town 1.1**, **Tiny Dungeon 1.0** | CC0 1.0 | `source-assets/kenney/{kenney_roguelike-indoors.zip, kenney_roguelike-rpg-pack.zip, kenney_tiny-town.zip, kenney_tiny-dungeon.zip}` | Packed 24-tile interior sheet mapped to Warm Interiors (`#D9A86C`, `#E8CFA7`, `#4A4039`). |
| `tiles_meadow` | `public/assets/tiles/tiles_meadow.png` | `128x48` (`16x16`, 8x3) | PNG | Kenney — **Tiny Town 1.1**, **Roguelike/RPG Pack**, **RPG Urban Pack 1.0** | CC0 1.0 | `source-assets/kenney/{kenney_tiny-town.zip, kenney_roguelike-rpg-pack.zip, kenney_rpg-urban-pack.zip}` | Packed 24-tile meadow sheet mapped to Meadow (`#C6D8A7`, `#A9C7B5`, `#263B35`) with pink/white flowers. |
| `tiles_lake` | `public/assets/tiles/tiles_lake.png` | `128x48` (`16x16`, 8x3) | PNG | Kenney — **Roguelike/RPG Pack**, **Tiny Town 1.1**, **RPG Urban Pack 1.0** | CC0 1.0 | `source-assets/kenney/{kenney_roguelike-rpg-pack.zip, kenney_tiny-town.zip, kenney_rpg-urban-pack.zip}` | Packed 24-tile moonlight lake sheet mapped to Night (`#899BC7`, `#D8B7D8`, `#26334D`) with warm wooden bridge. |
| `tiles_garden` | `public/assets/tiles/tiles_garden.png` | `128x48` (`16x16`, 8x3) | PNG | Kenney — **Tiny Town 1.1**, **Roguelike/RPG Pack**, **Roguelike Indoor Pack**, **RPG Urban Pack 1.0** | CC0 1.0 | `source-assets/kenney/{kenney_tiny-town.zip, kenney_roguelike-rpg-pack.zip, kenney_roguelike-indoors.zip, kenney_rpg-urban-pack.zip}` | Packed 24-tile blossom garden sheet mapped to Romantic (`#E8AFC0`, `#B8A9D6`, `#F5D8DB`). |

---

## Audio Assets (Music Loops & SFX)

| Key | Runtime Path | Specs | Format | Title & Author | License | Source URL & Local Original |
| --- | --- | --- | --- | --- | --- | --- |
| `bgm_bedroom` | `public/assets/audio/bgm_bedroom.ogg` | `137.14s / 44100Hz / 2ch` | OGG | **4 Music Box Tracks** (`musicbox2_cute_tune.ogg`) by Aureolus_Omicron | CC0 1.0 | https://opengameart.org/content/4-music-box-tracks (`source-assets/opengameart/4_music_box_tracks_ogg.zip`) |
| `bgm_meadow` | `public/assets/audio/bgm_meadow.ogg` | `149.74s / 44100Hz / 2ch` | OGG | **Meadow Thoughts** by Écrivain | CC0 1.0 | https://opengameart.org/content/meadow-thoughts (`source-assets/opengameart/Meadow_Thoughts.ogg`) |
| `bgm_lake` | `public/assets/audio/bgm_lake.ogg` | `164.95s / 44100Hz / 2ch` | OGG | **Calm Piano 1 (Vaporware)** by cynicmusic | CC0 1.0 | https://opengameart.org/content/calm-piano-1-vaporware (`source-assets/opengameart/003_Vaporware_2.mp3`) |
| `bgm_garden` | `public/assets/audio/bgm_garden.ogg` | `57.65s / 44100Hz / 2ch` | OGG | **Once Upon a Time (loop)** by TAD | CC0 1.0 | https://opengameart.org/content/once-upon-a-time-loop (`source-assets/opengameart/once_upon_a_time_loop_0.mp3`) |
| `sfx_ui_click` | `public/assets/audio/sfx_ui_click.ogg` | `0.10s / 44100Hz / 1ch` | OGG | **Interface Sounds** (`click_001.ogg`) by Kenney | CC0 1.0 | https://kenney.nl/assets/interface-sounds (`source-assets/kenney/kenney_interface-sounds.zip`) |
| `sfx_letter_collect` | `public/assets/audio/sfx_letter_collect.ogg` | `0.54s / 44100Hz / 1ch` | OGG | **Interface Sounds** (`confirmation_002.ogg`) by Kenney | CC0 1.0 | https://kenney.nl/assets/interface-sounds (`source-assets/kenney/kenney_interface-sounds.zip`) |
| `sfx_gate_locked` | `public/assets/audio/sfx_gate_locked.ogg` | `0.16s / 44100Hz / 2ch` | OGG | **Interface Sounds** (`error_001.ogg`) by Kenney | CC0 1.0 | https://kenney.nl/assets/interface-sounds (`source-assets/kenney/kenney_interface-sounds.zip`) |
| `sfx_area_transition` | `public/assets/audio/sfx_area_transition.ogg` | `0.92s / 48000Hz / 2ch` | OGG | **RPG Audio** (`doorOpen_1.ogg`) by Kenney | CC0 1.0 | https://kenney.nl/assets/rpg-audio (`source-assets/kenney/kenney_rpg-audio.zip`) |
| `sfx_birthday_ending` | `public/assets/audio/sfx_birthday_ending.ogg` | `1.55s / 44100Hz / 2ch` | OGG | **Music Jingles** (`jingles_STEEL07.ogg`) by Kenney | CC0 1.0 | https://kenney.nl/assets/music-jingles (`source-assets/kenney/kenney_music-jingles.zip`) |

---

## Placeholder / Procedural Fallbacks

- **`butterfly` (`8x8`, canvas texture, `isPlaceholder: true`)**: None of the downloaded CC0 Kenney packs contained an 8x8 pixel butterfly sprite for the Flower Meadow ambient effect. An explicit temporary procedural pixel-art butterfly texture is generated in `src/game/assets/proceduralFallbacks.ts` using the Romantic/Meadow palettes (`#E8AFC0`, `#F5D8DB`, `#263B35`).
- **Defensive Decode Resilience (`src/game/assets/proceduralFallbacks.ts`)**: `ensureFallbackTexture` and `ensureAllFallbackTextures` provide palette-matched canvas texture/spritesheet fallbacks for all runtime keys so `BootScene` gracefully recovers without uncaught errors if any external asset fails to load or decode.
- **Audio Synthesizer Resilience (`src/audio/AudioManager.ts`)**: Provides Web Audio synthesized fallback melodies and SFX tones if any `.ogg` buffer fails to fetch or decode.
