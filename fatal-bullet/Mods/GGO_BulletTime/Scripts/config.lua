-- GGO Bullet Time settings. Save this file, then restart the game.
return {
    -- Starts bullet time. Press again to end it early.
    ToggleKey = "F6",

    -- Controller: hold these together. Use {} to turn the shortcut off.
    ToggleButtons = { "Gamepad_LeftShoulder", "Gamepad_LeftThumbstick" },
    ToggleHoldSeconds = 0.25,

    WorldSpeed = 0.25,        -- how fast everyone else moves (1 is normal)
    PlayerSpeed = 0.8,        -- how fast you move (1 is normal)

    DurationSeconds = 6,      -- real seconds. 0 means until you press again
    CooldownSeconds = 12,     -- real seconds before you can use it again
    EaseSeconds = 0.25,       -- how long the slow-down and speed-up take
}
