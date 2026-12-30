-- Run from the fatal-bullet folder:  lua tests/run.lua
local Fake = dofile("tests/fake_game.lua")
Fake.root = "Mods/"
local say = print
local passed, failed = 0, 0

local function near(a, b, slack) return math.abs(a - b) <= (slack or 1e-6) end
local function same(a, b)
    return near(a.R, b.R) and near(a.G, b.G) and near(a.B, b.B) and near(a.A, b.A)
end

local function test(title, options, body)
    Fake.failSpawn, Fake.cameraStuck = false, false
    Fake.reset(options)
    local ok, err = xpcall(body, debug.traceback)
    if ok then
        -- Errors the mods swallowed still count against them.
        for _, line in ipairs(Fake.log) do
            if line:find("Error:", 1, true) then ok, err = false, "logged " .. line end
        end
        if #Fake.badCalls > 0 then ok, err = false, table.concat(Fake.badCalls, "; ") end
    end
    if ok then passed = passed + 1 else
        failed = failed + 1
        say("FAIL  " .. title .. "\n      " .. tostring(err))
    end
end

local function untouched()
    assert(Fake.speed == 1.0, "world speed is " .. Fake.speed)
    assert(Fake.target == Fake.pawn, "camera not returned")
    assert(Fake.ignoreMove == 0 and Fake.ignoreLook == 0, "controls still blocked")
    assert(Fake.data(Fake.pawn).input and not Fake.data(Fake.pawn).hidden, "character left disabled or hidden")
    assert(Fake.props(Fake.hud).bShowHUD == true, "HUD left off")
    local want = { 4, 0, 1, 0 }
    for i, widget in ipairs(Fake.widgets) do
        assert(Fake.data(widget).visibility == want[i], "widget " .. i .. " not restored")
    end
    for _, camera in ipairs(Fake.cameras) do assert(not Fake.isAlive(camera), "camera left behind") end
end

-- -------------------------------------------------------------- Photo Mode --
test("photo: opens, freezes, hides the HUD, and closes cleanly", nil, function()
    Fake.load("GGO_PhotoMode")
    Fake.press("F7")
    assert(#Fake.cameras == 1 and Fake.target == Fake.cameras[1])
    assert(Fake.speed == 0.0001 and Fake.ignoreMove == 1 and not Fake.data(Fake.pawn).input)
    assert(Fake.data(Fake.widgets[1]).visibility == 1 and Fake.data(Fake.widgets[4]).visibility == 0)
    assert(Fake.props(Fake.props(Fake.cameras[1]).CameraComponent).bConstrainAspectRatio == false)
    Fake.run(1.5)
    assert(not Fake.logged("overriding"))
    Fake.press("F7")
    untouched()
end)

test("photo: flies in the direction it faces", nil, function()
    Fake.load("GGO_PhotoMode")
    Fake.press("F7")
    Fake.run(0.1)
    local x, z = Fake.view.X, Fake.view.Z
    Fake.keys.W = true; Fake.run(1); Fake.keys.W = nil
    assert(near(Fake.view.X - x, 450 * math.cos(math.rad(10)), 10), "moved " .. Fake.view.X - x)
    assert(Fake.view.Z < z, "looking down should fly down")
    local y
    x, y, z = Fake.view.X, Fake.view.Y, Fake.view.Z
    Fake.keys.D = true; Fake.run(1); Fake.keys.D = nil
    assert(near(Fake.view.Y - y, 450, 10), "right should be +Y when facing +X")
    assert(near(Fake.view.X, x) and near(Fake.view.Z, z), "sideways should be only sideways")
    Fake.mouse = { 10, 0 }; Fake.run(0.05)
    assert(Fake.turn.Yaw > 0, "mouse right should turn right")
    local yaw = Fake.turn.Yaw
    Fake.analog.Gamepad_RightX = 0.1; Fake.run(0.5)
    assert(Fake.turn.Yaw == yaw, "stick drift should be ignored")
    Fake.analog.Gamepad_RightX = 1; Fake.run(0.5)
    assert(Fake.turn.Yaw > yaw + 20)
end)

test("photo: stays within the distance limit", nil, function()
    Fake.load("GGO_PhotoMode", { MaxDistance = 1000, FastMultiplier = 20 })
    Fake.press("F7")
    Fake.keys.S, Fake.keys.LeftShift = true, true
    Fake.run(5)
    local v = Fake.view
    assert(near(math.sqrt(v.X ^ 2 + v.Y ^ 2 + (v.Z - 100) ^ 2), 1000, 1))
end)

test("photo: filters, blur, zoom, roll, reset, hero, HUD and screenshot", nil, function()
    Fake.load("GGO_PhotoMode")
    Fake.press("F7"); Fake.run(0.1)
    local lens = Fake.props(Fake.cameras[1]).CameraComponent
    local set = Fake.data(lens).settings
    Fake.tap("F")
    assert(set.bOverride_SceneColorTint == true and set.VignetteIntensity == 0.7)
    Fake.tap("F")
    assert(set.bOverride_BloomIntensity == false and set.bOverride_ColorContrast == true)
    for _ = 1, 4 do Fake.tap("F") end
    assert(set.bOverride_ColorContrast == false and set.bOverride_VignetteIntensity == false, "back to None")
    Fake.tap("V")
    assert(set.bOverride_DepthOfFieldMethod == true and set.DepthOfFieldFocalDistance > 200)
    Fake.tap("V")
    assert(set.bOverride_DepthOfFieldFocalDistance == false)
    Fake.keys.Up = true; Fake.run(10); Fake.keys.Up = nil
    assert(Fake.props(lens).FieldOfView == 8)
    Fake.keys.Right = true; Fake.run(1); Fake.keys.Right = nil
    assert(near(Fake.turn.Roll, 45, 2))
    Fake.tap("R")
    assert(Fake.turn.Roll == 0 and Fake.props(lens).FieldOfView == 80)
    Fake.tap("P"); assert(Fake.data(Fake.pawn).hidden)
    Fake.tap("H"); assert(Fake.data(Fake.widgets[1]).visibility == 4)
    Fake.tap("Enter"); assert(Fake.commands[1] == "HighResShot 2" and #Fake.commands == 1)
    Fake.tap("SpaceBar"); assert(Fake.speed == 1.0)
    Fake.press("F7")
    untouched()
end)

test("photo: holds the freeze when the game resets its speed", nil, function()
    Fake.load("GGO_PhotoMode")
    Fake.press("F7"); Fake.speed = 1.0; Fake.run(0.1)
    assert(Fake.speed == 0.0001)
end)

test("photo: the controller shortcut opens and closes it once per hold", nil, function()
    Fake.load("GGO_PhotoMode")
    Fake.keys.Gamepad_LeftThumbstick = true; Fake.run(1)
    assert(#Fake.cameras == 0, "one stick is not enough")
    Fake.keys.Gamepad_RightThumbstick = true; Fake.run(3)
    assert(#Fake.cameras == 1 and Fake.target == Fake.cameras[1])
    Fake.keys = {}; Fake.run(0.2)
    Fake.keys.Gamepad_LeftThumbstick, Fake.keys.Gamepad_RightThumbstick = true, true; Fake.run(3)
    untouched()
end)

for title, setup in pairs({
    ["a network driver"] = function() Fake.props(Fake.world).NetDriver = Fake.new("NetDriver"); Fake.nulls(Fake.world).NetDriver = nil end,
    ["not standalone"] = function() Fake.standalone = false end,
}) do
    test("photo: refuses online play: " .. title, nil, function()
        setup()
        Fake.load("GGO_PhotoMode"); Fake.press("F7")
        assert(#Fake.cameras == 0 and Fake.logged("only works offline")); untouched()
    end)
end
test("photo: refuses a PvP game mode", { gameMode = "BP_HeroPvPGameMode_C" }, function()
    Fake.load("GGO_PhotoMode"); Fake.press("F7")
    assert(#Fake.cameras == 0); untouched()
end)
test("photo: refuses when the network state can't be read", { noStandalone = true, noNetDriverField = true }, function()
    Fake.load("GGO_PhotoMode"); Fake.press("F7")
    assert(#Fake.cameras == 0 and Fake.logged("could not read the network state"))
end)
test("photo: works on engines without IsStandalone", { noStandalone = true }, function()
    Fake.load("GGO_PhotoMode"); Fake.press("F7")
    assert(#Fake.cameras == 1)
end)
test("photo: closes if the game goes online", nil, function()
    Fake.load("GGO_PhotoMode"); Fake.press("F7"); Fake.run(0.5)
    Fake.standalone = false; Fake.run(1.5)
    untouched()
end)

test("photo: survives an area change and opens again", nil, function()
    Fake.load("GGO_PhotoMode"); Fake.press("F7"); Fake.run(0.5)
    local old = { Fake.controller, Fake.pawn, Fake.world, Fake.cameras[1], Fake.manager, Fake.hud }
    for _, widget in ipairs(Fake.widgets) do old[#old + 1] = widget end
    local loops, binds, log = Fake.loops, Fake.binds, Fake.log
    Fake.reset()
    Fake.loops, Fake.binds = loops, binds
    for _, object in ipairs(old) do Fake.kill(object) end
    Fake.time = 200; Fake.run(1)
    untouched()
    Fake.press("F7"); assert(#Fake.cameras == 1); Fake.press("F7"); untouched()
end)

test("photo: a failed spawn changes nothing", nil, function()
    Fake.failSpawn = true
    Fake.load("GGO_PhotoMode"); Fake.press("F7")
    assert(Fake.logged("Couldn't create")); untouched()
end)
test("photo: a refused view target is undone", nil, function()
    Fake.load("GGO_PhotoMode")
    Fake.funcs(Fake.controller).SetViewTargetWithBlend = nil
    Fake.press("F7"); untouched()
end)
test("photo: reports a game camera that won't let go", nil, function()
    Fake.load("GGO_PhotoMode"); Fake.press("F7")
    Fake.cameraStuck = true
    Fake.keys.E = true; Fake.run(3)
    assert(Fake.logged("overriding"))
end)
test("photo: does nothing before a character exists", nil, function()
    Fake.props(Fake.controller).Pawn = nil; Fake.nulls(Fake.controller).Pawn = true
    Fake.load("GGO_PhotoMode"); Fake.press("F7"); Fake.run(1)
    assert(#Fake.cameras == 0)
end)
test("photo: works on UE4SS 3 without the new loop functions", { oldUE4SS = true }, function()
    Fake.load("GGO_PhotoMode"); Fake.press("F7"); Fake.run(0.1)
    local x = Fake.view.X
    Fake.keys.W = true; Fake.run(1); Fake.keys.W = nil
    assert(Fake.view.X > x + 300); Fake.press("F7"); untouched()
end)
test("photo: reloading mods closes it", nil, function()
    local ref = Fake.load("GGO_PhotoMode"); Fake.press("F7")
    ref.OnUnload(); untouched()
end)

-- ------------------------------------------------------------- Bullet Time --
local function speeds() return Fake.props(Fake.pawn).CustomTimeDilation, Fake.props(Fake.gun).CustomTimeDilation end

test("bullet time: slows the world, keeps you and your gun fast, then ends", nil, function()
    Fake.load("GGO_BulletTime")
    Fake.press("F6"); Fake.run(1)
    local hero, gun = speeds()
    assert(near(Fake.speed, 0.25, 1e-3) and near(hero * Fake.speed, 0.8, 1e-3) and near(gun, hero))
    Fake.run(6)
    hero, gun = speeds()
    assert(Fake.speed == 1.0 and hero == 1.0 and gun == 1.0)
    Fake.press("F6"); Fake.run(1)
    assert(Fake.speed == 1.0 and Fake.logged("Recharging"))
    Fake.run(12); Fake.press("F6"); Fake.run(1)
    assert(near(Fake.speed, 0.25, 1e-3))
end)
test("bullet time: pressing again ends it early", nil, function()
    Fake.load("GGO_BulletTime")
    Fake.press("F6"); Fake.run(1); Fake.press("F6"); Fake.run(0.5)
    assert(Fake.speed == 1.0 and speeds() == 1.0)
end)
test("bullet time: restores unusual starting speeds", nil, function()
    Fake.props(Fake.gun).CustomTimeDilation = 1.5; Fake.speed = 0.9
    Fake.load("GGO_BulletTime"); Fake.press("F6"); Fake.run(8)
    local hero, gun = speeds()
    assert(Fake.speed == 0.9 and hero == 1.0 and gun == 1.5)
end)
test("bullet time: handles swapping weapons while active", nil, function()
    Fake.load("GGO_BulletTime"); Fake.press("F6"); Fake.run(1)
    local sword = Fake.actor("BP_Weapon_Sword_C", { Fake.mesh("SwordMesh", {}) }, {})
    local old = Fake.gun
    Fake.data(Fake.pawn).attached[1] = sword; Fake.kill(old); Fake.run(1)
    assert(near(Fake.props(sword).CustomTimeDilation, 3.2, 1e-2))
    Fake.run(6)
    assert(Fake.props(sword).CustomTimeDilation == 1.0)
end)
test("bullet time: stops if the game goes online", nil, function()
    Fake.load("GGO_BulletTime"); Fake.press("F6"); Fake.run(1)
    Fake.standalone = false; Fake.run(1.5)
    assert(Fake.speed == 1.0 and speeds() == 1.0)
end)
test("bullet time: refuses online", nil, function()
    Fake.standalone = false
    Fake.load("GGO_BulletTime"); Fake.press("F6"); Fake.run(1)
    assert(Fake.speed == 1.0)
end)
test("bullet time and photo mode take turns with the clock", nil, function()
    Fake.load("GGO_BulletTime"); Fake.load("GGO_PhotoMode")
    Fake.press("F6"); Fake.run(1); Fake.press("F7"); Fake.run(10)
    assert(Fake.speed == 0.0001, "photo mode should hold the freeze")
    Fake.press("F7"); Fake.run(1)
    assert(near(Fake.speed, 0.25, 1e-3), "bullet time should carry on")
    Fake.run(6); untouched()
end)

-- ------------------------------------------------------------------ Chroma --
local quiet = { RememberChoice = false }
local function look(mesh, slot) return Fake.colours(Fake.materials(mesh)[slot]) end
local red = { Name = "Red", Main = "#FF0000", Accent = "#00FF00", Glow = "#0000FF", GlowPower = 2 }

test("chroma: paints outfit and gun, leaves skin and shading alone, restores exactly", nil, function()
    Fake.load("GGO_Chroma", { RememberChoice = false, Presets = { { Name = "Original" }, red } })
    Fake.run(2); assert(Fake.writes == 0, "nothing should change until a preset is picked")
    Fake.press("F8")
    local cloth = look(Fake.body, 2)
    assert(same(cloth.ColorA, { R = 1, G = 0, B = 0, A = 0.25 }), "main colour, keeping its alpha")
    assert(same(cloth.AccentColor, { R = 0, G = 1, B = 0, A = 1 }))
    assert(same(cloth.EmissiveColor, { R = 0, G = 0, B = 2, A = 1 }))
    assert(same(cloth.ShadowColor, Fake.colours(Fake.cloth).ShadowColor))
    assert(look(Fake.coat, 1).ColorA.R == 1, "a second part sharing the material is painted too")
    assert(look(Fake.gunMesh, 1).TintColor.R == 1)
    assert(Fake.materials(Fake.body)[1] == Fake.skin, "skin must not even be copied")
    Fake.run(3); Fake.press("F8")
    for key, colour in pairs(Fake.colours(Fake.cloth)) do
        assert(same(look(Fake.body, 2)[key], colour), key .. " not restored on the body")
        assert(same(look(Fake.coat, 1)[key], colour), key .. " not restored on the coat")
    end
    assert(same(look(Fake.gunMesh, 1).TintColor, Fake.colours(Fake.gunPaint).TintColor))
end)
test("chroma: one runtime material in two slots still restores", nil, function()
    local shared = Fake.dynamic(Fake.cloth)
    Fake.materials(Fake.body)[2], Fake.materials(Fake.coat)[1] = shared, shared
    Fake.load("GGO_Chroma", { RememberChoice = false, Presets = { { Name = "Original" }, red } })
    Fake.press("F8"); Fake.run(3); assert(Fake.colours(shared).ColorA.R == 1)
    Fake.press("F8")
    for key, colour in pairs(Fake.colours(Fake.cloth)) do assert(same(Fake.colours(shared)[key], colour), key) end
end)
test("chroma: repaints after changing outfit", nil, function()
    Fake.load("GGO_Chroma", { RememberChoice = false, Presets = { { Name = "Original" }, red } })
    Fake.press("F8")
    local fresh = Fake.material("MI_Costume02", { ColorA = { R = 0, G = 0, B = 0, A = 1 } })
    Fake.materials(Fake.body)[2] = fresh; Fake.run(1.5)
    assert(look(Fake.body, 2).ColorA.R == 1)
    Fake.press("F8"); assert(look(Fake.body, 2).ColorA.R == 0)
end)
test("chroma: rainbow and pulse move the glow only", nil, function()
    for _, effect in ipairs({ "rainbow", "pulse" }) do
        Fake.reset()
        Fake.load("GGO_Chroma", { RememberChoice = false, Presets = { { Name = "Original" },
            { Name = "Rave", Main = "#FF0000", Glow = "#FFFFFF", Effect = effect } } })
        Fake.press("F8"); Fake.run(0.2)
        local a = look(Fake.body, 2).EmissiveColor; Fake.run(0.6)
        local b = look(Fake.body, 2).EmissiveColor
        assert(not same(a, b), effect .. " did not move")
        assert(look(Fake.body, 2).ColorA.R == 1)
    end
end)
test("chroma: puts everything back when going online", nil, function()
    Fake.load("GGO_Chroma", { RememberChoice = false, BodySize = 1.2, Presets = { { Name = "Original" }, red } })
    Fake.press("F8"); Fake.run(1); assert(near(Fake.props(Fake.body).RelativeScale3D.X, 1.2))
    Fake.standalone = false; Fake.run(2)
    assert(same(look(Fake.body, 2).ColorA, Fake.colours(Fake.cloth).ColorA))
    assert(Fake.props(Fake.body).RelativeScale3D.X == 1)
    local writes = Fake.writes; Fake.run(3); assert(Fake.writes == writes, "should stay idle online")
end)
test("chroma: sizes apply once and never build up", nil, function()
    Fake.load("GGO_Chroma", { RememberChoice = false, BodySize = 0.9, WeaponSize = 1.5 })
    Fake.run(10)
    assert(near(Fake.props(Fake.body).RelativeScale3D.X, 0.9) and near(Fake.props(Fake.gunMesh).RelativeScale3D.Z, 1.5))
    assert(Fake.props(Fake.coat).RelativeScale3D.X == 1)
end)
test("chroma: can colour weapons only", nil, function()
    Fake.load("GGO_Chroma", { RememberChoice = false, ColorOutfit = false, Presets = { { Name = "Original" }, red } })
    Fake.press("F8")
    assert(Fake.materials(Fake.body)[2] == Fake.cloth and look(Fake.gunMesh, 1).TintColor.R == 1)
end)
test("chroma: remembers the last preset", nil, function()
    local file = "Mods/GGO_Chroma/Scripts/last_preset.txt"
    os.remove(file)
    Fake.load("GGO_Chroma"); Fake.press("F8"); Fake.press("F8")
    Fake.reset(); Fake.load("GGO_Chroma"); Fake.run(1.5)
    local ok = look(Fake.gunMesh, 1).TintColor.R < 0.1 and Fake.logged("Ready with 'Black Swordsman'")
    assert(os.remove(file), "nothing was saved"); assert(ok)
end)
test("chroma: says so when nothing can be recoloured", nil, function()
    Fake.load("GGO_Chroma", { RememberChoice = false, Presets = { { Name = "Original" }, red },
        Match = { Main = { "zzz" }, Accent = { "zzz" }, Glow = { "zzz" } } })
    Fake.press("F8"); assert(Fake.logged("Nothing here could be recoloured"))
end)
test("chroma: every built-in preset is valid", nil, function()
    local presets = dofile("Mods/GGO_Chroma/Scripts/config.lua").Presets
    for _, preset in ipairs(presets) do
        for _, role in ipairs({ "Main", "Accent", "Glow" }) do
            assert(preset[role] == nil or preset[role]:match("^#%x%x%x%x%x%x$"), preset.Name)
        end
    end
    Fake.load("GGO_Chroma"); for _ = 1, #presets do Fake.press("F8"); Fake.run(1.2) end
    os.remove("Mods/GGO_Chroma/Scripts/last_preset.txt")
    assert(same(look(Fake.body, 2).ColorA, Fake.colours(Fake.cloth).ColorA))
end)

-- ------------------------------------------------------------------- Scout --
test("scout: writes a full report and changes nothing", nil, function()
    Fake.load("GGO_Scout"); Fake.press("F9")
    assert(Fake.writes == 0, "scout must only read")
    local path
    for _, line in ipairs(Fake.log) do path = path or line:match("lines to (.+)$") end
    local file = assert(io.open(path)); local text = file:read("a"); file:close(); os.remove(path)
    for _, want in ipairs({ "offline (standalone)", "BP_FieldGameMode_C", "MI_Costume01", "Vector ColorA = 0.200",
        "BP_Weapon_Rifle_C", "var  Health : FloatProperty", "func Reload", "UserWidget" }) do
        assert(text:find(want, 1, true), "missing: " .. want)
    end
    assert(not text:find("stopped:", 1, true), text:match("[^\n]*stopped:[^\n]*"))
end)
test("scout: still works online, so the online check can be verified", nil, function()
    Fake.standalone = false
    Fake.load("GGO_Scout"); Fake.press("F9")
    local path
    for _, line in ipairs(Fake.log) do path = path or line:match("lines to (.+)$") end
    assert(path); os.remove(path)
end)

-- ------------------------------------------------------------------ config --
test("config: a typo falls back to the defaults", nil, function()
    Fake.load("GGO_BulletTime", "return { ToggleKey = }")
    assert(Fake.binds.F6 and Fake.logged("config.lua has a mistake"))
end)
test("config: wrong types and partial groups are handled", nil, function()
    Fake.load("GGO_Chroma", { NextKey = 5, RememberChoice = false, Match = { Never = { "cloth" } } })
    assert(Fake.binds.F8 and Fake.logged("'NextKey' should be a string"))
end)
test("config: an unknown key name is reported", nil, function()
    Fake.load("GGO_PhotoMode", { ToggleKey = "Banana" })
    assert(Fake.logged("Unknown key 'Banana'"))
end)

say(string.format("%d passed, %d failed", passed, failed))
os.exit(failed == 0 and 0 or 1)
