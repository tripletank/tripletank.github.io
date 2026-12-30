-- A stand-in for UE4SS and a tiny Unreal world, for testing without the game.
-- It copies the rules in UE4SS's source that decide whether a mod works:
--   * a missing property or function reads as an invalid object, never nil
--   * calling a missing function, or one with the wrong argument count, errors
--   * "out" arguments must be tables, which get filled in
--   * names must be FName objects, not strings
--   * array elements arrive wrapped, and need :get()
-- It can't tell us whether Fatal Bullet itself behaves like this world does.

local Fake = {}

-- ---------------------------------------------------------------- userdata --
local payload = setmetatable({}, { __mode = "k" })

local function userdata(data, meta)
    local file = assert(io.open("/dev/null"))
    file:close()
    payload[file] = data
    return debug.setmetatable(file, meta)
end

local nameMeta = { __index = { ToString = function(self) return payload[self].text end,
    type = function() return "FName" end } }
local function name(text) return userdata({ text = text, isName = true }, nameMeta) end
local function isName(v) return type(v) == "userdata" and payload[v] and payload[v].isName end

local paramMeta = { __index = { get = function(self) return payload[self].value end,
    type = function() return "RemoteUnrealParam" end } }
local function wrapped(list)
    local out = {}
    for i, v in ipairs(list) do out[i] = userdata({ value = v }, paramMeta) end
    return out
end

local invalidMeta = { __index = {
    IsValid = function() return false end,
    type = function() return "RemoteObject" end,
    IsValidField = function(self) return payload[self].exists == true end,
} }
local function invalid(exists) return userdata({ exists = exists }, invalidMeta) end

-- ----------------------------------------------------------------- objects --
local nextAddress = 4096
Fake.writes = 0
local objects = {}

local base = {}
function base.IsValid(self) return payload[self].alive end
function base.IsValidField() return true end
function base.type() return "UObject" end
function base.GetAddress(self) return payload[self].address end
function base.GetFName(self) return name(payload[self].name) end
function base.GetFullName(self) return payload[self].class .. " /Game/Fake." .. payload[self].name end
function base.GetWorld(self) return payload[self].world or Fake.world end
function base.GetClass(self)
    local class = payload[self].class
    return Fake.classes[class] or Fake.newClass(class)
end

local objectMeta = {}
function objectMeta.__index(self, key)
    local data = payload[self]
    assert(data.alive, "CRASH: read '" .. tostring(key) .. "' on a destroyed object")
    if base[key] and not (data.funcs[key]) then return base[key] end
    local fn = data.funcs[key]
    if fn then
        return userdata({ fn = fn, key = key }, Fake.functionMeta)
    end
    if data.nulls[key] then return invalid(true) end
    local value = data.props[key]
    if value == nil then return invalid(false) end
    return value
end
function objectMeta.__newindex(self, key, value)
    local data = payload[self]
    assert(data.alive, "CRASH: wrote '" .. tostring(key) .. "' on a destroyed object")
    Fake.writes = Fake.writes + 1
    if data.props[key] == nil and not data.nulls[key] then return end -- silently ignored
    data.props[key] = value
end

-- Argument kinds: n number, b bool, o object, s string, N FName, t struct, O out table
Fake.functionMeta = { __call = function(self, object, ...)
    local fn, key = payload[self].fn, payload[self].key
    local kinds, count = fn[1], select("#", ...)
    assert(payload[object] and payload[object].alive, "CRASH: called " .. key .. " on a destroyed object")
    if count ~= #kinds then
        error(("UFunction expected %d parameters, received %d (%s)"):format(#kinds, count, key))
    end
    for i = 1, count do
        local kind, value = kinds:sub(i, i), (select(i, ...))
        local ok = (kind == "n" and type(value) == "number") or (kind == "b" and type(value) == "boolean")
            or (kind == "s" and type(value) == "string") or ((kind == "t" or kind == "O") and type(value) == "table")
            or (kind == "N" and isName(value))
            or (kind == "o" and (value == nil or (type(value) == "userdata" and not isName(value))))
        if kind == "t" and ok and value.KeyName ~= nil then ok = isName(value.KeyName) end
        if not ok then
            Fake.badCalls[#Fake.badCalls + 1] = key .. " argument " .. i .. " was a " .. type(value)
            error("bad argument " .. i .. " to " .. key)
        end
    end
    if not fn.pure then Fake.writes = Fake.writes + 1 end
    return fn[2](object, ...)
end }

local function new(class, props, funcs, nulls)
    nextAddress = nextAddress + 16
    local object = userdata({ address = nextAddress, alive = true, class = class,
        name = (props and props._name) or (class .. "_" .. nextAddress),
        props = props or {}, funcs = funcs or {}, nulls = nulls or {} }, objectMeta)
    objects[#objects + 1] = object
    return object
end
Fake.new = new

function Fake.newClass(className)
    local class = new("Class", { _name = className })
    payload[class].funcs.GetSuperStruct = nil
    Fake.classes[className] = class
    return class
end
function base.GetSuperStruct() return invalid(true) end
function base.ForEachProperty(_, fn)
    fn(setmetatable({}, { __index = { GetFName = function() return name("Health") end,
        GetClass = function() return { GetFName = function() return name("FloatProperty") end } end } }))
end
function base.ForEachFunction(_, fn) fn({ GetFName = function() return name("Reload") end }) end

function Fake.props(object) return payload[object].props end
function Fake.funcs(object) return payload[object].funcs end
function Fake.nulls(object) return payload[object].nulls end
function Fake.kill(object) payload[object].alive = false end
function Fake.isAlive(object) return payload[object].alive end
local function pure(kinds, fn) return { kinds, fn, pure = true } end

-- --------------------------------------------------------------- materials --
local function copyColour(c) return { R = c.R, G = c.G, B = c.B, A = c.A } end

function Fake.material(materialName, colours, parent)
    local values = {}
    for key, colour in pairs(colours) do
        values[#values + 1] = { ParameterName = name(key), ParameterValue = colour }
    end
    local mat = new("MaterialInstanceConstant", { _name = materialName, VectorParameterValues = values, Parent = parent },
        nil, { Parent = parent == nil })
    payload[mat].colours = colours
    return mat
end

local function dynamic(source)
    local colours = {}
    local at = source
    while at do
        for key, colour in pairs(payload[at].colours) do colours[key] = colours[key] or copyColour(colour) end
        at = payload[at].props.Parent
    end
    local mat = new("MaterialInstanceDynamic", { Parent = source, VectorParameterValues = {} }, {
        K2_GetVectorParameterValue = pure("N", function(_, key)
            return copyColour(colours[key:ToString()] or { R = 0, G = 0, B = 0, A = 0 })
        end),
        SetVectorParameterValue = { "Nt", function(_, key, colour) colours[key:ToString()] = copyColour(colour) end },
    })
    payload[mat].colours = colours
    return mat
end
Fake.dynamic = dynamic
function Fake.colours(mat) return payload[mat].colours end

function Fake.mesh(meshName, materials)
    local mesh
    mesh = new("SkeletalMeshComponent", { _name = meshName, RelativeScale3D = { X = 1, Y = 1, Z = 1 } }, {
        GetNumMaterials = pure("", function() return #materials end),
        GetMaterial = pure("n", function(_, slot) return materials[slot + 1] or invalid(true) end),
        CreateAndSetMaterialInstanceDynamic = { "n", function(_, slot)
            local mat = materials[slot + 1]
            if payload[mat].class ~= "MaterialInstanceDynamic" then
                mat = dynamic(mat)
                materials[slot + 1] = mat
            end
            return mat
        end },
        SetRelativeScale3D = { "t", function(_, v) payload[mesh].props.RelativeScale3D = v end },
    })
    payload[mesh].materials = materials
    return mesh
end
function Fake.materials(mesh) return payload[mesh].materials end

-- ------------------------------------------------------------------ actors --
function Fake.actor(class, meshes, attached, props)
    props = props or {}
    props.CustomTimeDilation = props.CustomTimeDilation or 1.0
    props.Mesh = meshes[1]
    local actor
    actor = new(class, props, {
        GetAttachedActors = pure("O", function(_, out)
            for i, v in ipairs(wrapped(attached)) do out[i] = v end
        end),
        GetComponentsByClass = pure("o", function() return wrapped(meshes) end),
        K2_GetActorLocation = pure("", function() return { X = 0, Y = 0, Z = 100 } end),
        SetActorHiddenInGame = { "b", function(_, v) payload[actor].hidden = v end },
        DisableInput = { "o", function() payload[actor].input = false end },
        EnableInput = { "o", function() payload[actor].input = true end },
    })
    payload[actor].input, payload[actor].hidden = true, false
    payload[actor].attached, payload[actor].meshes = attached, meshes
    return actor
end
function Fake.data(object) return payload[object] end

local function lens()
    local settings = {}
    -- Structs, unlike objects, raise an error for names they don't have.
    local known = {}
    for _, k in ipairs({ "SceneColorTint", "ColorSaturation", "ColorContrast", "VignetteIntensity", "BloomIntensity",
        "GrainIntensity", "SceneFringeIntensity", "DepthOfFieldMethod", "DepthOfFieldFstop", "DepthOfFieldFocalDistance" }) do
        known[k], known["bOverride_" .. k] = true, true
    end
    local struct = setmetatable({}, {
        __index = function(_, k) assert(known[k], "no struct member " .. k) return settings[k] end,
        __newindex = function(_, k, v) assert(known[k], "no struct member " .. k) settings[k] = v end,
    })
    local component
    component = new("CameraComponent", { PostProcessSettings = struct, FieldOfView = 90, bConstrainAspectRatio = true }, {
        SetFieldOfView = { "n", function(_, v) payload[component].props.FieldOfView = v end },
    })
    payload[component].settings = settings
    return component
end

function Fake.widget(visibility, onScreen)
    local widget
    widget = new("UserWidget", {}, {
        IsInViewport = pure("", function() return onScreen end),
        GetVisibility = pure("", function() return payload[widget].visibility end),
        SetVisibility = { "n", function(_, v) payload[widget].visibility = v end },
    })
    payload[widget].visibility = visibility
    return widget
end

-- ------------------------------------------------------------------- world --
function Fake.reset(options)
    options = options or {}
    Fake.classes, Fake.badCalls, Fake.log, Fake.keys, Fake.binds = {}, {}, {}, {}, {}
    Fake.loops, Fake.queue, Fake.shared, Fake.commands = {}, {}, {}, {}
    Fake.writes, Fake.time, Fake.mouse, Fake.cameras = 0, 100, { 0, 0 }, {}
    objects = {}
    Fake.speed, Fake.ignoreMove, Fake.ignoreLook = 1.0, 0, 0
    Fake.standalone = true
    Fake.analog = {}

    Fake.world = new("World", { _name = "Dungeon01",
        AuthorityGameMode = new(options.gameMode or "BP_FieldGameMode_C"),
        GameState = new("BP_FieldGameState_C") }, {}, { NetDriver = true })
    if options.noNetDriverField then payload[Fake.world].nulls.NetDriver = nil end
    base.SpawnActor = function(self, class, location, rotation)
        assert(payload[class], "CRASH: spawned from a missing class")
        assert(type(location) == "table" and type(rotation) == "table")
        if Fake.failSpawn then return invalid(true) end
        local camera
        camera = new("CameraActor", { CameraComponent = lens() }, {
            K2_TeleportTo = { "tt", function(_, pos, turn)
                Fake.view, Fake.turn = pos, turn
                return true
            end },
            K2_DestroyActor = { "", function() payload[camera].alive = false end },
        })
        Fake.view, Fake.turn = location, rotation
        Fake.cameras[#Fake.cameras + 1] = camera
        return camera
    end

    Fake.manager = new("PlayerCameraManager", {}, {
        GetCameraLocation = pure("", function()
            if Fake.target == Fake.pawn or Fake.cameraStuck then return { X = -300, Y = 0, Z = 150 } end
            return Fake.view
        end),
        GetCameraRotation = pure("", function() return { Pitch = -10, Yaw = 0, Roll = 0 } end),
        GetFOVAngle = pure("", function() return 80 end),
    })
    Fake.hud = new("HUD", { bShowHUD = true })
    Fake.controller = new("BP_PlayerController_C", { PlayerCameraManager = Fake.manager, MyHUD = Fake.hud,
        Player = new("LocalPlayer") }, {
        IsLocalPlayerController = pure("", function() return true end),
        GetViewTarget = pure("", function() return Fake.target end),
        SetViewTargetWithBlend = { "onnnb", function(_, target) Fake.target = target end },
        SetIgnoreMoveInput = { "b", function(_, v) Fake.ignoreMove = Fake.ignoreMove + (v and 1 or -1) end },
        SetIgnoreLookInput = { "b", function(_, v) Fake.ignoreLook = Fake.ignoreLook + (v and 1 or -1) end },
        IsInputKeyDown = pure("t", function(_, key) return Fake.keys[key.KeyName:ToString()] == true end),
        GetInputAnalogKeyState = pure("t", function(_, key) return Fake.analog[key.KeyName:ToString()] or 0 end),
        GetInputMouseDelta = pure("OO", function(_, x, y)
            x.DeltaX, y.DeltaY = Fake.mouse[1], Fake.mouse[2]
            Fake.mouse = { 0, 0 }
        end),
    })

    local system = {
        ExecuteConsoleCommand = { "oso", function(_, _, command) Fake.commands[#Fake.commands + 1] = command end },
    }
    if not options.noStandalone then system.IsStandalone = pure("o", function() return Fake.standalone end) end
    local statics = {
        ["/Script/Engine.Default__GameplayStatics"] = new("GameplayStatics", {}, {
            GetGlobalTimeDilation = pure("o", function() return Fake.speed end),
            SetGlobalTimeDilation = { "on", function(_, _, v) Fake.speed = math.max(0.0001, math.min(20, v)) end },
        }),
        ["/Script/Engine.Default__KismetSystemLibrary"] = new("KismetSystemLibrary", {}, system),
        ["/Script/Engine.CameraActor"] = Fake.newClass("CameraActor"),
        ["/Script/Engine.MeshComponent"] = Fake.newClass("MeshComponent"),
    }

    -- The character: skin, an outfit, and a gun held as a separate actor.
    local master = Fake.material("M_Character", { BaseColor = { R = 0.5, G = 0.5, B = 0.5, A = 1 } })
    Fake.skin = Fake.material("MI_Skin_F01", { SkinColor = { R = 0.9, G = 0.7, B = 0.6, A = 1 } }, master)
    Fake.cloth = Fake.material("MI_Costume01", {
        ColorA = { R = 0.2, G = 0.3, B = 0.4, A = 0.25 }, AccentColor = { R = 0.1, G = 0.1, B = 0.1, A = 1 },
        EmissiveColor = { R = 0, G = 1, B = 1, A = 1 }, ShadowColor = { R = 0.05, G = 0.05, B = 0.05, A = 1 },
    }, master)
    Fake.gunPaint = Fake.material("MI_Rifle", { TintColor = { R = 0.3, G = 0.3, B = 0.3, A = 1 } })
    Fake.body = Fake.mesh("CharacterMesh0", { Fake.skin, Fake.cloth })
    Fake.coat = Fake.mesh("CoatMesh", { Fake.cloth })
    Fake.gunMesh = Fake.mesh("GunMesh", { Fake.gunPaint })
    Fake.gun = Fake.actor("BP_Weapon_Rifle_C", { Fake.gunMesh }, {})
    Fake.pawn = Fake.actor("BP_Player_C", { Fake.body, Fake.coat }, { Fake.gun })
    Fake.props(Fake.controller).Pawn = Fake.pawn
    Fake.target = Fake.pawn
    Fake.widgets = { Fake.widget(4, true), Fake.widget(0, true), Fake.widget(1, true), Fake.widget(0, false) }

    -- UE4SS globals
    print = function(text) Fake.log[#Fake.log + 1] = (tostring(text):gsub("\n$", "")) end
    FName = function(text) return name(text) end
    StaticFindObject = function(path) return statics[path] or invalid(false) end
    FindAllOf = function(class)
        if class == "PlayerController" then return { Fake.controller } end
        if class == "UserWidget" then return Fake.widgets end
        return nil
    end
    Key = setmetatable({}, { __index = function(_, k) if k:match("^F%d+$") then return k end end })
    RegisterKeyBind = function(key, callback) Fake.binds[key] = callback end
    ExecuteInGameThread = function(fn) Fake.queue[#Fake.queue + 1] = fn end
    ModRef = nil
    os.clock = function() return Fake.time end
    EngineTickAvailable = not options.oldUE4SS
    LoopInGameThreadAfterFrames, LoopInGameThreadWithDelay, LoopAsync = nil, nil, nil
    if options.oldUE4SS then
        LoopAsync = function(ms, fn) Fake.loops[#Fake.loops + 1] = { every = ms / 1000, at = Fake.time, fn = fn } end
    else
        LoopInGameThreadAfterFrames = function(_, fn) Fake.loops[#Fake.loops + 1] = { every = 0, at = 0, fn = fn } end
        LoopInGameThreadWithDelay = function(ms, fn)
            Fake.loops[#Fake.loops + 1] = { every = ms / 1000, at = Fake.time, fn = fn }
        end
    end
end

-- Load a mod the way UE4SS does: its own Lua state in effect, and modules
-- wrapped in a function before they are compiled.
function Fake.load(mod, config)
    local root = Fake.root
    local modules = {}
    local realRequire = Fake.realRequire or require
    Fake.realRequire = realRequire
    require = function(wanted)
        if modules[wanted] ~= nil then return modules[wanted] end
        if wanted == "config" and config then
            if type(config) == "string" then
                modules.config = assert(load("return function()\n" .. config .. "\nend"))()()
            else
                modules.config = config
            end
            return modules.config
        end
        for _, path in ipairs({ root .. mod .. "/Scripts/" .. wanted .. ".lua",
            root .. "shared/" .. wanted .. "/" .. wanted .. ".lua" }) do
            local file = io.open(path)
            if file then
                local text = file:read("a")
                file:close()
                modules[wanted] = assert(load("return function()\n" .. text .. "\nend", "@" .. path))()()
                return modules[wanted]
            end
        end
        error("module '" .. wanted .. "' not found")
    end
    local ref = {
        SetSharedVariable = function(_, key, value) Fake.shared[key] = value end,
        GetSharedVariable = function(_, key) return Fake.shared[key] end,
    }
    ModRef = ref
    assert(loadfile(root .. mod .. "/Scripts/main.lua"))()
    -- In the game every mod keeps its own ModRef; these share only variables.
    return ref
end

function Fake.flush()
    while #Fake.queue > 0 do table.remove(Fake.queue, 1)() end
end

function Fake.run(seconds, fps)
    local dt = 1 / (fps or 60)
    for _ = 1, math.floor(seconds / dt + 0.5) do
        Fake.time = Fake.time + dt
        for _, loop in ipairs(Fake.loops) do
            if Fake.time >= loop.at then
                loop.at = Fake.time + loop.every
                loop.fn()
            end
        end
        Fake.flush()
    end
end

function Fake.press(key)
    assert(Fake.binds[key], key .. " is not bound")()
    Fake.flush()
end

-- Hold keys for a moment, then let go.
function Fake.tap(...)
    for _, key in ipairs({ ... }) do Fake.keys[key] = true end
    Fake.run(0.05)
    for _, key in ipairs({ ... }) do Fake.keys[key] = nil end
    Fake.run(0.05)
end

function Fake.logged(text)
    for _, line in ipairs(Fake.log) do if line:find(text, 1, true) then return true end end
    return false
end

return Fake
