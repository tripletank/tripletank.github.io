-- GGO Photo Mode: free camera, frozen world, hidden HUD, filters, blur, zoom.
local GGO = require("GGO")
GGO.name = "GGO Photo Mode"

local cfg = GGO.config({
    ToggleKey = "F7",
    ToggleButtons = { "Gamepad_LeftThumbstick", "Gamepad_RightThumbstick" },
    ToggleHoldSeconds = 0.6,
    StartFrozen = true,
    StartHudHidden = true,
    MoveSpeed = 450,
    FastMultiplier = 4,
    SlowMultiplier = 0.2,
    MouseSensitivity = 2.0,
    StickSensitivity = 110,
    InvertY = false,
    ZoomSpeed = 35,
    MinFov = 8,
    MaxFov = 130,
    MaxDistance = 6000,
    Aperture = 1.2,
    ScreenshotScale = 2,
    Filters = { { Name = "None" } },
})

local FROZEN = 0.0001   -- Unreal's lowest allowed world speed
local COLLAPSED = 1     -- ESlateVisibility::Collapsed
local ROLL_SPEED = 45   -- degrees per second
local DEADZONE = 0.18

local shot = nil        -- everything about the open session, or nil when closed

-- -------------------------------------------------------------------- HUD --

local function hideHud(s)
    if s.widgets then return end
    s.widgets = {}
    local ok, all = pcall(FindAllOf, "UserWidget")
    for _, widget in ipairs(ok and type(all) == "table" and all or {}) do
        local called, showing = GGO.call(widget, "IsInViewport")
        if called and showing == true then
            local read, before = GGO.call(widget, "GetVisibility")
            if read and type(before) == "number" and before ~= COLLAPSED
                and GGO.call(widget, "SetVisibility", COLLAPSED) then
                s.widgets[#s.widgets + 1] = { widget = widget, before = before }
            end
        end
    end
    local hud = GGO.get(s.pc, "MyHUD")
    if GGO.valid(hud) and GGO.get(hud, "bShowHUD") == true then
        GGO.set(hud, "bShowHUD", false)
        s.classicHud = hud
    end
end

local function showHud(s)
    for _, entry in ipairs(s.widgets or {}) do
        -- Leave it alone if the game has changed it since.
        local ok, now = GGO.call(entry.widget, "GetVisibility")
        if ok and now == COLLAPSED then
            GGO.call(entry.widget, "SetVisibility", entry.before)
        end
    end
    s.widgets = nil
    if GGO.valid(s.classicHud) then GGO.set(s.classicHud, "bShowHUD", true) end
    s.classicHud = nil
end

-- ------------------------------------------------------------------- time --

local function freeze(s)
    s.frozen = true
    GGO.setWorldSpeed(s.world, FROZEN)
end

local function unfreeze(s)
    s.frozen = false
    GGO.setWorldSpeed(s.world, s.speedBefore)
end

-- ------------------------------------------------------------------- lens --

local function setLens(s, name, value)
    local ok = pcall(function()
        local lens = s.lens.PostProcessSettings
        if value == nil then
            lens["bOverride_" .. name] = false
        else
            lens[name] = value
            lens["bOverride_" .. name] = true
        end
    end)
    if not ok then
        GGO.logOnce("lens:" .. name, "This engine build has no '%s' setting, so it was skipped.", name)
    end
end

local function setFilter(s, index)
    for name in pairs(s.filter or {}) do
        if name ~= "Name" then setLens(s, name, nil) end
    end
    s.filterIndex = index
    s.filter = cfg.Filters[index]
    for name, value in pairs(s.filter or {}) do
        if name ~= "Name" then setLens(s, name, value) end
    end
    if s.filter then GGO.log("Filter: %s", tostring(s.filter.Name)) end
end

local function setBlur(s, on)
    s.blur = on
    if on then
        setLens(s, "DepthOfFieldMethod", 2) -- circle DOF
        setLens(s, "DepthOfFieldFstop", cfg.Aperture)
    else
        for _, name in ipairs({ "DepthOfFieldMethod", "DepthOfFieldFstop", "DepthOfFieldFocalDistance" }) do
            setLens(s, name, nil)
        end
    end
end

local function setFov(s, fov)
    s.fov = math.max(cfg.MinFov, math.min(cfg.MaxFov, fov))
    if not GGO.call(s.lens, "SetFieldOfView", s.fov) then
        GGO.set(s.lens, "FieldOfView", s.fov)
    end
end

-- ----------------------------------------------------------- open and close --

local function vector(value)
    return { X = value.X, Y = value.Y, Z = value.Z }
end

local function close(reason)
    local s = shot
    if not s then return end
    shot = nil
    GGO.share("PhotoOpen", false)

    if GGO.valid(s.world) then GGO.setWorldSpeed(s.world, s.speedBefore) end
    showHud(s)
    if GGO.valid(s.pawn) and s.pawnHidden then
        GGO.call(s.pawn, "SetActorHiddenInGame", false)
    end
    if GGO.valid(s.pc) then
        local target = GGO.valid(s.targetBefore) and s.targetBefore or s.pawn
        if GGO.valid(target) then
            GGO.call(s.pc, "SetViewTargetWithBlend", target, 0.0, 0, 0.0, false)
        end
        if s.inputTaken then
            if GGO.valid(s.pawn) then GGO.call(s.pawn, "EnableInput", s.pc) end
            GGO.call(s.pc, "SetIgnoreMoveInput", false)
            GGO.call(s.pc, "SetIgnoreLookInput", false)
        end
    end
    if GGO.valid(s.camera) then GGO.call(s.camera, "K2_DestroyActor") end
    GGO.log("Closed%s.", reason and (": " .. reason) or "")
end

local function buttons()
    local function on(...) return GGO.edge({ ... }) end
    return {
        freeze = on("SpaceBar", "Gamepad_FaceButton_Bottom"),
        filter = on("F", "Gamepad_FaceButton_Top"),
        hud = on("H", "Gamepad_FaceButton_Left"),
        hero = on("P", "Gamepad_FaceButton_Right"),
        blur = on("V", "Gamepad_LeftShoulder"),
        reset = on("R"),
        shoot = on("Enter", "Gamepad_RightShoulder"),
    }
end

local function open()
    local pc = GGO.controller()
    local pawn = GGO.pawn(pc)
    local world = GGO.world(pc)
    if not (pawn and world) then
        GGO.log("Load into the game first, then open photo mode.")
        return
    end
    local offline, why = GGO.offline(pc)
    if not offline then
        GGO.log("Photo mode only works offline (%s).", why)
        return
    end

    -- Everything that could fail is looked up before anything is changed.
    local cameraClass = GGO.find("/Script/Engine.CameraActor")
    local manager = GGO.get(pc, "PlayerCameraManager")
    local gotPlace, place = GGO.call(manager, "GetCameraLocation")
    local gotAngle, angle = GGO.call(manager, "GetCameraRotation")
    local gotFov, fov = GGO.call(manager, "GetFOVAngle")
    local speed = GGO.getWorldSpeed(world)
    if not (cameraClass and gotPlace and gotAngle and speed) then
        GGO.log("Couldn't read the game's camera, so photo mode stayed closed.")
        return
    end

    local start = vector(place)
    local turn = { Pitch = angle.Pitch, Yaw = angle.Yaw, Roll = 0.0 }
    local spawned, camera = pcall(function() return world:SpawnActor(cameraClass, start, turn) end)
    local lens = spawned and GGO.valid(camera) and GGO.get(camera, "CameraComponent") or nil
    if not GGO.valid(lens) then
        if spawned and GGO.valid(camera) then GGO.call(camera, "K2_DestroyActor") end
        GGO.log("Couldn't create the photo camera, so photo mode stayed closed.")
        return
    end

    local s = {
        pc = pc, pawn = pawn, world = world, camera = camera, lens = lens, manager = manager,
        speedBefore = speed, pos = vector(start), pitch = turn.Pitch, yaw = turn.Yaw, roll = 0.0,
        startPos = start, startPitch = turn.Pitch, startYaw = turn.Yaw,
        startFov = gotFov and type(fov) == "number" and fov or 90,
        buttons = buttons(), last = GGO.now(), opened = GGO.now(), nextCheck = 0,
    }
    local hadTarget, target = GGO.call(pc, "GetViewTarget")
    if hadTarget and GGO.valid(target) then s.targetBefore = target end

    shot = s
    GGO.share("PhotoOpen", true)
    GGO.set(lens, "bConstrainAspectRatio", false) -- no black bars
    setFov(s, s.startFov)
    if not GGO.call(pc, "SetViewTargetWithBlend", camera, 0.0, 0, 0.0, false) then
        close("the game refused the new camera")
        return
    end
    s.inputTaken = true
    GGO.call(pawn, "DisableInput", pc)
    GGO.call(pc, "SetIgnoreMoveInput", true)
    GGO.call(pc, "SetIgnoreLookInput", true)
    if cfg.StartFrozen then freeze(s) end
    if cfg.StartHudHidden then hideHud(s) end
    setFilter(s, 1)
    GGO.log("Open. WASD/stick fly, mouse/stick look, F filter, V blur, Enter screenshot.")
end

local function toggle()
    if shot then close() else open() end
end

-- ----------------------------------------------------------------- flying --

local function axis(pc, positive, negative, analog)
    local value = 0
    if GGO.isDown(pc, positive) then value = value + 1 end
    if negative and GGO.isDown(pc, negative) then value = value - 1 end
    if analog then
        local ok, tilt = GGO.call(pc, "GetInputAnalogKeyState", { KeyName = FName(analog) })
        if ok and type(tilt) == "number" and math.abs(tilt) > DEADZONE then value = value + tilt end
    end
    return math.max(-1, math.min(1, value))
end

local function fly(s, dt)
    local pc = s.pc
    local forward = axis(pc, "W", "S", "Gamepad_LeftY")
    local right = axis(pc, "D", "A", "Gamepad_LeftX")
    local up = axis(pc, "E", "Q") + axis(pc, "Gamepad_RightTrigger", "Gamepad_LeftTrigger")
    local zoom = axis(pc, "Up", "Down") + axis(pc, "Gamepad_DPad_Up", "Gamepad_DPad_Down")
    local roll = axis(pc, "Right", "Left") + axis(pc, "Gamepad_DPad_Right", "Gamepad_DPad_Left")

    -- Zoomed-in views turn more slowly, so framing stays controllable.
    local steady = math.min(1, s.fov / 90)
    local flip = cfg.InvertY and -1 or 1
    local dx, dy = {}, {}
    if GGO.call(pc, "GetInputMouseDelta", dx, dy) then
        s.yaw = s.yaw + (dx.DeltaX or 0) * cfg.MouseSensitivity * steady
        s.pitch = s.pitch + (dy.DeltaY or 0) * cfg.MouseSensitivity * steady * flip
    end
    s.yaw = s.yaw + axis(pc, "Gamepad_RightStick_Right", "Gamepad_RightStick_Left", "Gamepad_RightX")
        * cfg.StickSensitivity * steady * dt
    s.pitch = s.pitch + axis(pc, "Gamepad_RightStick_Up", "Gamepad_RightStick_Down", "Gamepad_RightY")
        * cfg.StickSensitivity * steady * dt * flip
    s.pitch = math.max(-89, math.min(89, s.pitch))
    s.yaw = (s.yaw + 180) % 360 - 180
    s.roll = math.max(-180, math.min(180, s.roll + roll * ROLL_SPEED * dt))
    if zoom ~= 0 then setFov(s, s.fov - zoom * cfg.ZoomSpeed * dt) end

    local speed = cfg.MoveSpeed * dt
    if GGO.isDown(pc, "LeftShift") then speed = speed * cfg.FastMultiplier end
    if GGO.isDown(pc, "LeftControl") then speed = speed * cfg.SlowMultiplier end

    local p, y = math.rad(s.pitch), math.rad(s.yaw)
    local pos = {
        X = s.pos.X + (math.cos(p) * math.cos(y) * forward - math.sin(y) * right) * speed,
        Y = s.pos.Y + (math.cos(p) * math.sin(y) * forward + math.cos(y) * right) * speed,
        Z = s.pos.Z + (math.sin(p) * forward + up) * speed,
    }

    local ok, hero = GGO.call(s.pawn, "K2_GetActorLocation")
    if ok and hero then
        local x, yy, z = pos.X - hero.X, pos.Y - hero.Y, pos.Z - hero.Z
        local distance = math.sqrt(x * x + yy * yy + z * z)
        if cfg.MaxDistance > 0 and distance > cfg.MaxDistance then
            local k = cfg.MaxDistance / distance
            pos = { X = hero.X + x * k, Y = hero.Y + yy * k, Z = hero.Z + z * k }
            distance = cfg.MaxDistance
        end
        if s.blur then setLens(s, "DepthOfFieldFocalDistance", math.max(10, distance)) end
    end
    s.pos = pos

    local turn = { Pitch = s.pitch, Yaw = s.yaw, Roll = s.roll }
    if not GGO.call(s.camera, "K2_TeleportTo", pos, turn) then
        GGO.call(s.camera, "K2_SetActorLocationAndRotation", pos, turn, false, {}, true)
    end
end

local function press(s)
    local b, pc = s.buttons, s.pc
    if b.freeze(pc) then
        if s.frozen then unfreeze(s) else freeze(s) end
        GGO.log(s.frozen and "World frozen." or "World moving.")
    end
    if b.filter(pc) and #cfg.Filters > 0 then setFilter(s, s.filterIndex % #cfg.Filters + 1) end
    if b.hud(pc) then
        if s.widgets then showHud(s) else hideHud(s) end
    end
    if b.hero(pc) then
        s.pawnHidden = not s.pawnHidden
        GGO.call(s.pawn, "SetActorHiddenInGame", s.pawnHidden)
    end
    if b.blur(pc) then setBlur(s, not s.blur) end
    if b.reset(pc) then
        s.pos, s.pitch, s.yaw, s.roll = vector(s.startPos), s.startPitch, s.startYaw, 0.0
        setFov(s, s.startFov)
    end
    if b.shoot(pc) then
        local command = "HighResShot " .. tostring(math.max(1, math.floor(cfg.ScreenshotScale)))
        if GGO.call(GGO.system(), "ExecuteConsoleCommand", s.world, command, pc) then
            GGO.log("Screenshot requested. Look in the game's Saved\\Screenshots folder.")
        end
    end
end

-- Says so in the log if the game keeps pulling the view back to its own camera.
local function checkView(s)
    if s.viewChecked or GGO.now() - s.opened < 1 then return end
    s.viewChecked = true
    local ok, seen = GGO.call(s.manager, "GetCameraLocation")
    if not ok or not seen then return end
    local x, y, z = seen.X - s.pos.X, seen.Y - s.pos.Y, seen.Z - s.pos.Z
    if math.sqrt(x * x + y * y + z * z) > 300 then
        GGO.log("The game's own camera is overriding this one. Please send a Scout report.")
    end
end

local chord = GGO.chord(cfg.ToggleButtons, cfg.ToggleHoldSeconds)
local nextIdleCheck = 0

GGO.loop(60, function()
    local s = shot
    if not s then
        -- Closed: only watch for the controller shortcut, ten times a second.
        if GGO.now() < nextIdleCheck then return end
        nextIdleCheck = GGO.now() + 0.1
        local pc = GGO.controller()
        if pc and chord(pc) then open() end
        return
    end

    if not (GGO.valid(s.pc) and GGO.valid(s.pawn) and GGO.valid(s.camera)) then
        close("the area changed")
        return
    end
    local now = GGO.now()
    if now >= s.nextCheck then
        s.nextCheck = now + 1
        if not GGO.offline(s.pc) then close("no longer offline") return end
        if not GGO.same(GGO.pawn(s.pc), s.pawn) then close("your character changed") return end
    end
    if chord(s.pc) then close() return end

    -- A failed frame closes photo mode, so the player is never stuck frozen.
    local dt = math.min(0.1, math.max(0, now - s.last))
    s.last = now
    if not GGO.guard(function()
        press(s)
        fly(s, dt)
        checkView(s)
    end) then
        close("something went wrong")
        return
    end
    -- The game's own slow-motion effects can undo the freeze, so hold it.
    if s.frozen then
        local speed = GGO.getWorldSpeed(s.world)
        if speed and speed > FROZEN * 2 then GGO.setWorldSpeed(s.world, FROZEN) end
    end
end)

GGO.bind(cfg.ToggleKey, toggle)
pcall(function() ModRef.OnUnload = function() GGO.guard(close, "mods reloaded") end end)
GGO.log("Ready. Press %s in game.", cfg.ToggleKey)
