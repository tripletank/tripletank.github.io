-- GGO Chroma settings. Save this file, then restart the game.
return {
    NextKey = "F8",           -- next colour set
    PreviousKey = "",         -- previous colour set, for example "F5"

    -- Put your last colour set back on when the game starts?
    RememberChoice = true,

    -- Main  = most of the outfit and weapon
    -- Accent = second colours, trims and lines
    -- Glow  = lights and glowing parts. GlowPower makes them brighter.
    -- Effect = "none", "pulse" (glow breathes) or "rainbow" (glow cycles)
    -- Leave a colour out to keep the original for that part.
    Presets = {
        { Name = "Original" },
        { Name = "Hecate",       Main = "#3E5C4B", Accent = "#C9D6C3", Glow = "#7CFFB2", GlowPower = 3 },
        { Name = "Black Swordsman", Main = "#15161A", Accent = "#3A3D46", Glow = "#4FC3FF", GlowPower = 4 },
        { Name = "Pink Devil",   Main = "#E46A9A", Accent = "#FFD3E2", Glow = "#FF5CA8", GlowPower = 3 },
        { Name = "Death Gun",    Main = "#1B1518", Accent = "#4A1018", Glow = "#FF1E2D", GlowPower = 6, Effect = "pulse" },
        { Name = "Lightning Flash", Main = "#F2EFE8", Accent = "#C8283C", Glow = "#FFE9A8", GlowPower = 3 },
        { Name = "Desert Camo",  Main = "#A98F68", Accent = "#5E5038", Glow = "#FFB84D", GlowPower = 2 },
        { Name = "Photon Rave",  Main = "#1C1430", Accent = "#6B3FD4", Glow = "#FFFFFF", GlowPower = 5, Effect = "rainbow" },
    },

    -- Colour your outfit, your weapons, or both.
    ColorOutfit = true,
    ColorWeapons = true,

    -- Sizes, for looks only. 1.0 is normal. Hitboxes don't change.
    BodySize = 1.0,
    WeaponSize = 1.0,

    EffectSpeed = 0.4,        -- pulses or rainbow cycles per second

    -- How parts are recognised, by words in their names. The Scout report
    -- shows the real names in your game if something is missed.
    Match = {
        Never = { "skin", "face", "eye", "teeth", "mouth", "tongue", "lash", "brow", "hair", "head" },
        Weapon = { "weapon", "wep", "wpn", "gun", "rifle", "pistol", "launcher", "sword", "saber", "blade" },
        Glow = { "emissive", "emission", "glow", "neon", "luminous" },
        Accent = { "accent", "second", "sub", "trim", "line", "color2", "colour2", "color_2", "color02", "colorb" },
        Main = { "color", "colour", "tint", "albedo", "diffuse", "base" },
        -- Colour settings that aren't really paint.
        Ignore = { "shadow", "outline", "rim", "spec", "subsurface", "scatter", "fresnel", "fog", "damage", "dissolve", "mask", "uv" },
    },
}
