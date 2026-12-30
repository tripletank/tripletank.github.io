-- GGO Bullet Time: the world slows down while you stay close to full speed.
local GGO = require("GGO")
GGO.name = "GGO Bullet Time"

local cfg = GGO.config({
    ToggleKey = "F6",
    ToggleButtons = { "Gamepad_LeftShoulder", "Gamepad_LeftThumbstick" },
    ToggleHoldSeconds = 0.25,
    WorldSpeed = 0.25,
    PlayerSpeed = 0.8,
    DurationSeconds = 6,
    CooldownSeconds = 12,
    EaseSeconds = 0.25,
})

local worldSpeed = math.max(0.05, math.min(1, cfg.WorldSpeed))
local playerSpeed = math.max(0.05, math.min(2, cfg.PlayerSpeed))

local run = nil         -- the active bullet time, or nil
local readyAt = 0

-- Weapons are separate actors, so they need the same correction as the player
-- or guns would fire in slow motion. Things equipped later are picked up too.
local function speedUp(r, correction)
    for _, actor in ipairs(GGO.withAttached(r.pawn)) do
        local key = GGO.address(actor)
        if not r.before[key] then
            r.before[key] = { actor = actor, value = GGO.getNumber(actor, "CustomTimeDilation", 1.0) }
        end
    end
    for _, entry in pairs(r.before) do
        if GGO.valid(entry.actor) then
            GGO.set(entry.actor, "CustomTimeDilation", entry.value * correction)
        end
    end
end

local function apply(r, amount)
    -- amount 0 is normal speed, 1 is full bullet time.
    local world = 1 + (worldSpeed - 1) * amount
    local player = 1 + (playerSpeed - 1) * amount
    r.current = r.speedBefore * world
    GGO.setWorldSpeed(r.world, r.current)
    speedUp(r, player / world)
end

local function restore(r)
    if GGO.valid(r.world) then GGO.setWorldSpeed(r.world, r.speedBefore) end
    for _, entry in pairs(r.before) do
        if GGO.valid(entry.actor) then GGO.set(entry.actor, "CustomTimeDilation", entry.value) end
    end
end

local function stop(reason)
    local r = run
    if not r then return end
    run = nil
    restore(r)
    readyAt = GGO.now() + math.max(0, cfg.CooldownSeconds)
    GGO.log("Over%s.", reason and (": " .. reason) or "")
end

local function start()
    if GGO.shared("PhotoOpen") == true then return end
    local now = GGO.now()
    if now < readyAt then
        GGO.log("Recharging: %.0f seconds left.", math.ceil(readyAt - now))
        return
    end
    local pc = GGO.controller()
    local pawn, world = GGO.pawn(pc), GGO.world(pc)
    if not (pawn and world) then
        GGO.log("Load into the game first.")
        return
    end
    local offline, why = GGO.offline(pc)
    if not offline then
        GGO.log("Bullet time only works offline (%s).", why)
        return
    end
    local speed = GGO.getWorldSpeed(world)
    if not speed then
        GGO.log("Couldn't read the game's speed, so nothing was changed.")
        return
    end
    run = {
        pc = pc, pawn = pawn, world = world, before = {}, speedBefore = speed,
        elapsed = 0, last = now, nextCheck = now + 1,
    }
    GGO.log("Active.")
end

local function toggle()
    if not run then
        start()
    elseif not run.ending then
        run.ending = run.elapsed
    end
end

local chord = GGO.chord(cfg.ToggleButtons, cfg.ToggleHoldSeconds)
local nextIdleCheck = 0

GGO.loop(60, function()
    local r = run
    local now = GGO.now()
    if not r then
        if now < nextIdleCheck then return end
        nextIdleCheck = now + 0.05
        local pc = GGO.controller()
        if pc and chord(pc) then start() end
        return
    end

    if not (GGO.valid(r.pc) and GGO.valid(r.pawn)) then stop("the area changed") return end
    local dt = math.min(0.1, math.max(0, now - r.last))
    r.last = now
    if GGO.shared("PhotoOpen") == true then return end -- photo mode has the clock

    if now >= r.nextCheck then
        r.nextCheck = now + 1
        if not GGO.offline(r.pc) then stop("no longer offline") return end
        if not GGO.same(GGO.pawn(r.pc), r.pawn) then stop("your character changed") return end
    end
    if chord(r.pc) then toggle() end

    r.elapsed = r.elapsed + dt
    if cfg.DurationSeconds > 0 and not r.ending and r.elapsed >= cfg.DurationSeconds then
        r.ending = r.elapsed
    end

    local ease = math.max(0.001, cfg.EaseSeconds)
    local amount = math.min(1, r.elapsed / ease)
    if r.ending then
        amount = math.min(amount, 1 - (r.elapsed - r.ending) / ease)
        if amount <= 0 then stop() return end
    end
    if not GGO.guard(apply, r, amount) then stop("something went wrong") end
end)

GGO.bind(cfg.ToggleKey, toggle)
pcall(function() ModRef.OnUnload = function() GGO.guard(stop, "mods reloaded") end end)
GGO.log("Ready. Press %s in game.", cfg.ToggleKey)
