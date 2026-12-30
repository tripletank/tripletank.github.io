-- GGO shared library for the Fatal Bullet mods in this folder.
--
-- Everything here goes through Unreal's own reflected classes (4.17), not
-- game-specific ones, so a missing class or function makes a feature switch
-- itself off with a log line. It must never take the game down.

local M = {}

M.name = "GGO"

function M.log(fmt, ...)
    local ok, text = pcall(string.format, fmt, ...)
    print(string.format("[%s] %s\n", M.name, ok and text or tostring(fmt)))
end

local complained = {}
function M.logOnce(key, fmt, ...)
    if complained[key] then return end
    complained[key] = true
    M.log(fmt, ...)
end

-- ---------------------------------------------------------------- objects --

-- UE4SS hands back an "invalid object" (not nil) for null pointers, missing
-- properties and missing functions. This is the one check for all of them.
function M.valid(obj)
    if obj == nil or type(obj) ~= "userdata" then return false end
    local ok, res = pcall(function() return obj:IsValid() end)
    return ok and res == true
end

-- Array elements arrive wrapped in a param object; plain values do not.
function M.unwrap(value)
    if type(value) ~= "userdata" then return value end
    local ok, kind = pcall(function() return value:type() end)
    if ok and (kind == "RemoteUnrealParam" or kind == "LocalUnrealParam") then
        local got, inner = pcall(function() return value:get() end)
        if got then return inner end
        return nil
    end
    return value
end

-- Read obj[name]; nil when it can't be read.
function M.get(obj, name)
    local ok, value = pcall(function() return obj[name] end)
    if ok then return value end
    return nil
end

-- Read a number, or fall back.
function M.getNumber(obj, name, fallback)
    local value = M.get(obj, name)
    if type(value) == "number" then return value end
    return fallback
end

function M.set(obj, name, value)
    return (pcall(function() obj[name] = value end))
end

-- Call obj:name(...). Returns ok, result. A missing function or a different
-- parameter count is an ordinary Lua error in UE4SS, so pcall contains it.
function M.call(obj, name, ...)
    if not M.valid(obj) then return false, "invalid object" end
    local args = table.pack(...)
    return pcall(function()
        return obj[name](obj, table.unpack(args, 1, args.n))
    end)
end

function M.address(obj)
    local ok, res = pcall(function() return obj:GetAddress() end)
    return ok and res or 0
end

function M.same(a, b)
    return M.valid(a) and M.valid(b) and M.address(a) == M.address(b)
end

function M.shortName(obj)
    if not M.valid(obj) then return "" end
    local ok, res = pcall(function() return obj:GetFName():ToString() end)
    return ok and res or ""
end

function M.className(obj)
    if not M.valid(obj) then return "" end
    local ok, res = pcall(function() return obj:GetClass():GetFName():ToString() end)
    return ok and res or ""
end

-- Class lookups and default objects live for the whole process.
local found = {}
function M.find(path)
    if M.valid(found[path]) then return found[path] end
    local ok, obj = pcall(StaticFindObject, path)
    if ok and M.valid(obj) then
        found[path] = obj
        return obj
    end
    return nil
end

function M.gameplay() return M.find("/Script/Engine.Default__GameplayStatics") end
function M.system() return M.find("/Script/Engine.Default__KismetSystemLibrary") end

-- Turn a TArray, or the plain table UE4SS makes from one, into a Lua list.
function M.list(array)
    local out = {}
    if array == nil then return out end
    if type(array) == "table" then
        for _, item in ipairs(array) do out[#out + 1] = M.unwrap(item) end
        return out
    end
    pcall(function()
        for i = 1, #array do out[#out + 1] = M.unwrap(array[i]) end
    end)
    return out
end

-- ----------------------------------------------------------------- player --

local controller = nil

function M.controller()
    if M.valid(controller) then return controller end
    controller = nil
    local ok, all = pcall(FindAllOf, "PlayerController")
    if not ok or type(all) ~= "table" then return nil end
    for _, pc in ipairs(all) do
        if M.valid(pc) then
            local called, isLocal = M.call(pc, "IsLocalPlayerController")
            if not called then
                -- Remote players are driven by a network connection instead.
                isLocal = M.className(M.get(pc, "Player")):find("LocalPlayer", 1, true) ~= nil
            end
            if isLocal == true then
                controller = pc
                return pc
            end
        end
    end
    return nil
end

function M.pawn(pc)
    pc = pc or M.controller()
    if not pc then return nil end
    local pawn = M.get(pc, "Pawn")
    if M.valid(pawn) then return pawn end
    return nil
end

function M.world(pc)
    pc = pc or M.controller()
    if not pc then return nil end
    local ok, world = pcall(function() return pc:GetWorld() end)
    if ok and M.valid(world) then return world end
    return nil
end

-- The actor plus everything attached to it (guns, swords, accessories).
function M.withAttached(actor)
    local out, seen = {}, {}
    local function add(a, depth)
        if not M.valid(a) or depth > 4 then return end
        local addr = M.address(a)
        if seen[addr] then return end
        seen[addr] = true
        out[#out + 1] = a
        local children = {}
        if M.call(a, "GetAttachedActors", children) then
            for _, child in ipairs(M.list(children)) do add(child, depth + 1) end
        end
    end
    add(actor, 0)
    return out
end

-- ----------------------------------------------------------- offline check --

-- Names that mean "other people are here" even if the network check says no.
local SHARED_MODES = { "pvp", "coop", "co_op", "multi", "matching" }

-- Returns "offline", "online" or "unknown", plus the reason. Callers must
-- treat "unknown" as online: these mods stay off unless the game is
-- positively identified as single-player.
function M.session(pc)
    pc = pc or M.controller()
    local world = M.world(pc)
    if not world then return "unknown", "no world yet" end

    for _, holder in ipairs({ "AuthorityGameMode", "GameState" }) do
        local name = M.className(M.get(world, holder))
        local lower = name:lower()
        for _, word in ipairs(SHARED_MODES) do
            if lower:find(word, 1, true) then
                return "online", holder .. " is " .. name
            end
        end
    end

    local driver = M.get(world, "NetDriver")
    if M.valid(driver) then return "online", "a network driver is running" end

    local system = M.system()
    if system then
        local ok, alone = M.call(system, "IsStandalone", world)
        if ok and type(alone) == "boolean" then
            if alone then return "offline", "standalone" end
            return "online", "not standalone"
        end
    end

    -- Older engine builds lack IsStandalone. A NetDriver property that exists
    -- and is null means the same thing; one that doesn't exist proves nothing.
    local ok, exists = pcall(function() return driver:IsValidField() end)
    if ok and exists == true then return "offline", "no network driver" end
    return "unknown", "could not read the network state"
end

function M.offline(pc)
    local state, why = M.session(pc)
    return state == "offline", why
end

-- ------------------------------------------------------------------- time --

function M.getWorldSpeed(world)
    local ok, value = M.call(M.gameplay(), "GetGlobalTimeDilation", world)
    if ok and type(value) == "number" then return value end
    return nil
end

function M.setWorldSpeed(world, value)
    return (M.call(M.gameplay(), "SetGlobalTimeDilation", world, value))
end

-- os.clock is wall-clock time on Windows, and slow motion doesn't affect it.
M.now = os.clock

-- ------------------------------------------------------------------ input --

local keyNames = {}
function M.isDown(pc, key)
    if not keyNames[key] then keyNames[key] = FName(key) end
    local ok, down = M.call(pc, "IsInputKeyDown", { KeyName = keyNames[key] })
    return ok and down == true
end

-- Returns a function that is true once each time any of the keys goes down.
function M.edge(keys)
    local was = true -- a key already held when the mode starts doesn't count
    return function(pc)
        local down = false
        for _, key in ipairs(keys) do
            if M.isDown(pc, key) then down = true break end
        end
        local pressed = down and not was
        was = down
        return pressed
    end
end

-- Returns a function that is true once when every key has been held together.
function M.chord(keys, seconds)
    local since, fired = nil, false
    return function(pc)
        if not keys or #keys == 0 then return false end
        for _, key in ipairs(keys) do
            if not M.isDown(pc, key) then
                since, fired = nil, false
                return false
            end
        end
        since = since or M.now()
        if not fired and M.now() - since >= seconds then
            fired = true
            return true
        end
        return false
    end
end

-- Bind a keyboard key by its UE4SS name and run the callback on the game thread.
function M.bind(keyName, callback, modifiers)
    if not keyName or keyName == "" then return end
    local key = Key[keyName]
    if not key then
        M.log("Unknown key '%s' in config.lua, so it was not bound.", tostring(keyName))
        return
    end
    local function run()
        ExecuteInGameThread(function() M.guard(callback) end)
    end
    if modifiers then
        RegisterKeyBind(key, modifiers, run)
    else
        RegisterKeyBind(key, run)
    end
end

-- ------------------------------------------------------------------ loops --

-- Run a callback; log each different error once instead of every frame.
function M.guard(callback, ...)
    local ok, err = pcall(callback, ...)
    if not ok then M.logOnce("error:" .. tostring(err), "Error: %s", tostring(err)) end
    return ok
end

-- Call the function on the game thread about `perSecond` times a second.
function M.loop(perSecond, callback)
    local ms = math.max(1, math.floor(1000 / perSecond))
    local function step() M.guard(callback) end
    if LoopInGameThreadAfterFrames and EngineTickAvailable and perSecond >= 60 then
        if pcall(LoopInGameThreadAfterFrames, 1, step) then return end
    end
    if LoopInGameThreadWithDelay then
        if pcall(LoopInGameThreadWithDelay, ms, step) then return end
    end
    -- UE4SS 3.x: queue one step at a time so a slow frame can't pile them up.
    local queued = false
    LoopAsync(ms, function()
        if not queued then
            queued = true
            ExecuteInGameThread(function()
                queued = false
                step()
            end)
        end
        return false
    end)
end

-- ------------------------------------------------------------- mod config --

-- Load the mod's config.lua over its defaults. A typo in the file is reported
-- and the defaults are used, rather than the mod silently not loading.
function M.config(defaults)
    local ok, user = pcall(require, "config")
    if not ok or type(user) ~= "table" then
        M.log("config.lua has a mistake, so the defaults are in use. %s", tostring(user))
        return defaults
    end
    -- Settings groups merge key by key; lists (which have a [1]) are replaced.
    local function merge(base, extra, path)
        local out = {}
        for key, value in pairs(base) do out[key] = value end
        for key, value in pairs(extra) do
            local default = base[key]
            local where = path .. tostring(key)
            if default ~= nil and type(value) ~= type(default) then
                M.log("config.lua: '%s' should be a %s, so the default is in use.", where, type(default))
            elseif type(default) == "table" and #default == 0 and next(default) ~= nil then
                out[key] = merge(default, value, where .. ".")
            else
                out[key] = value
            end
        end
        return out
    end
    return merge(defaults, user, "")
end

-- Folder of the calling script, with a trailing slash, or "" if unknown.
function M.scriptFolder(level)
    local info = debug.getinfo((level or 1) + 1, "S")
    local source = info and info.source or ""
    return source:match("^@(.*[/\\])") or ""
end

-- Flags other mods in this pack can see.
function M.share(key, value)
    pcall(function() ModRef:SetSharedVariable("GGO_" .. key, value) end)
end

function M.shared(key)
    local ok, value = pcall(function() return ModRef:GetSharedVariable("GGO_" .. key) end)
    if ok then return value end
    return nil
end

-- ----------------------------------------------------------------- colour --

-- "#RRGGBB" to the linear colour Unreal materials expect.
function M.hex(text, brightness)
    local r, g, b = tostring(text):match("^#?(%x%x)(%x%x)(%x%x)$")
    if not r then return nil end
    local function linear(channel)
        local c = tonumber(channel, 16) / 255
        if c <= 0.04045 then c = c / 12.92 else c = ((c + 0.055) / 1.055) ^ 2.4 end
        return c * (brightness or 1)
    end
    return { R = linear(r), G = linear(g), B = linear(b), A = 1.0 }
end

-- Hue 0..1 to a fully saturated linear colour.
function M.hue(h, brightness)
    local function channel(offset)
        local t = (h + offset) % 1
        local v = math.min(1, math.max(0, math.abs(t * 6 - 3) - 1))
        return v * (brightness or 1)
    end
    return { R = channel(0), G = channel(2 / 3), B = channel(1 / 3), A = 1.0 }
end

return M
