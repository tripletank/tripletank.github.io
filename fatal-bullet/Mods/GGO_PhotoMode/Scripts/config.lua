-- GGO Photo Mode settings. Save this file, then restart the game.
return {
    -- Opens and closes photo mode.
    ToggleKey = "F7",

    -- Controller: hold both sticks in for this many seconds. Use {} to turn it off.
    ToggleButtons = { "Gamepad_LeftThumbstick", "Gamepad_RightThumbstick" },
    ToggleHoldSeconds = 0.6,

    -- Start with the world frozen and the HUD hidden?
    StartFrozen = true,
    StartHudHidden = true,

    MoveSpeed = 450,          -- centimetres per second
    FastMultiplier = 4,
    SlowMultiplier = 0.2,
    MouseSensitivity = 2.0,
    StickSensitivity = 110,   -- degrees per second
    InvertY = false,
    ZoomSpeed = 35,           -- degrees of view per second
    MinFov = 8,
    MaxFov = 130,

    -- How far the camera may fly from your character. 0 means no limit.
    MaxDistance = 6000,

    -- Depth of field: lower numbers blur the background more.
    Aperture = 1.2,

    -- 2 saves a screenshot at twice your screen resolution.
    ScreenshotScale = 2,

    -- Filters, in the order they cycle. The names on the left are Unreal's own
    -- post-process settings, so you can add any others you know.
    Filters = {
        { Name = "None" },
        { Name = "Glocken Dusk",
          SceneColorTint = { R = 1.0, G = 0.78, B = 0.58, A = 1 },
          VignetteIntensity = 0.7, BloomIntensity = 1.1 },
        { Name = "Bullet Line Red",
          SceneColorTint = { R = 1.0, G = 0.62, B = 0.62, A = 1 },
          ColorContrast = { X = 1.15, Y = 1.15, Z = 1.15, W = 1 },
          VignetteIntensity = 0.9 },
        { Name = "Sniper Ice",
          SceneColorTint = { R = 0.72, G = 0.9, B = 1.0, A = 1 },
          ColorSaturation = { X = 0.8, Y = 0.8, Z = 0.8, W = 1 },
          VignetteIntensity = 0.5 },
        { Name = "Neon",
          ColorSaturation = { X = 1.45, Y = 1.45, Z = 1.45, W = 1 },
          BloomIntensity = 2.0, SceneFringeIntensity = 2.0 },
        { Name = "Noir",
          ColorSaturation = { X = 0, Y = 0, Z = 0, W = 1 },
          ColorContrast = { X = 1.25, Y = 1.25, Z = 1.25, W = 1 },
          VignetteIntensity = 1.0, GrainIntensity = 0.35 },
    },
}
