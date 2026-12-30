-- GGO Chroma: live recolouring and resizing of your own outfit and weapons.
local GGO = require("GGO")
GGO.name = "GGO Chroma"

local cfg = GGO.config({
    NextKey = "F8",
    PreviousKey = "",
    RememberChoice = true,
    Presets = { { Name = "Original" } },
    ColorOutfit = true,
    ColorWeapons = true,
    BodySize = 1.0,
    WeaponSize = 1.0,
    EffectSpeed = 0.4,
    Match = {
        Never = { "skin", "face", "eye", "teeth", "mouth", "tongue", "lash", "brow", "hair", "head" },
        Weapon = { "weapon", "wep", "wpn", "gun", "rifle", "pistol", "launcher", "sword", "saber", "blade" },
        Glow = { "emissive", "emission", "glow", "neon", "luminous" },
        Accent = { "accent", "second", "sub", "trim", "line", "color2", "colour2", "color_2", "color02", "colorb" },
        Main = { "color", "colour", "tint", "albedo", "diffuse", "base" },
        Ignore = { "shadow", "outline", "rim", "spec", "subsurface", "scatter", "fresnel", "fog", "damage", "dissolve", "mask", "uv" },
    },
})

local SCAN_SECONDS = 1.0
local EFFECTS_PER_SECOND = 20

local current = 1        -- index into cfg.Presets
local paints = {}        -- "mesh:slot" -> { mesh, slot, source, params, copy, ... }
local copies = {}        -- address of a painted material -> the paint that owns it
local sizes = {}         -- component address -> { component, before }
local owner = nil        -- the pawn the two tables above belong to
local reported = nil     -- last summary written to the log
local saveFile = GGO.scriptFolder(1) .. "last_preset.txt"

-- --------------------------------------------------------------- matching --

local function matches(name, words)
    local lower = name:lower()
    for _, word in ipairs(words) do
        if word ~= "" and lower:find(word:lower(), 1, true) then return true end
    end
    return false
end

-- Which preset colour a material setting takes, or nil to leave it alone.
local function roleOf(parameter)
    if matches(parameter, cfg.Match.Ignore) then return nil end
    if matches(parameter, cfg.Match.Glow) then return "Glow" end
    if matches(parameter, cfg.Match.Accent) then return "Accent" end
    if matches(parameter, cfg.Match.Main) then return "Main" end
    return nil
end

-- Colour settings stored on a material and on the materials it inherits from.
local function colourSettings(material)
    local names, seen = {}, {}
    for _ = 1, 8 do
        if not GGO.valid(material) then break end
        for _, entry in ipairs(GGO.list(GGO.get(material, "VectorParameterValues"))) do
            local ok, name = pcall(function() return entry.ParameterName:ToString() end)
            if not ok then -- 4.19 and later moved the name into ParameterInfo
                ok, name = pcall(function() return entry.ParameterInfo.Name:ToString() end)
            end
            if ok and type(name) == "string" and not seen[name] then
                seen[name] = true
                names[#names + 1] = name
            end
        end
        material = GGO.get(material, "Parent")
    end
    return names
end

-- A material's own name plus its parents', because the copies the game makes
-- at runtime have names that say nothing about what they are.
local function lineage(material)
    local out = {}
    for _ = 1, 8 do
        if not GGO.valid(material) then break end
        out[#out + 1] = GGO.shortName(material)
        material = GGO.get(material, "Parent")
    end
    return table.concat(out, " ")
end

-- -------------------------------------------------------------- scanning --

-- UE 4.17 calls it GetComponentsByClass; later versions add the K2_ prefix.
local function meshesOf(actor)
    local class = GGO.find("/Script/Engine.MeshComponent")
    if not class then return {} end
    for _, name in ipairs({ "GetComponentsByClass", "K2_GetComponentsByClass" }) do
        local ok, found = GGO.call(actor, name, class)
        if ok and found ~= nil then return GGO.list(found) end
    end
    return {}
end

local function forget()
    paints, copies, sizes, owner = {}, {}, {}, nil
end

local function scan(pawn)
    if not GGO.same(owner, pawn) then forget() end
    owner = pawn
    local meshCount = 0
    for _, actor in ipairs(GGO.withAttached(pawn)) do
        local actorIsWeapon = not GGO.same(actor, pawn) and matches(GGO.className(actor), cfg.Match.Weapon)
        for _, mesh in ipairs(meshesOf(actor)) do
            if GGO.valid(mesh) then
                meshCount = meshCount + 1
                local meshName = GGO.shortName(mesh)
                local isWeapon = actorIsWeapon or matches(meshName, cfg.Match.Weapon)

                local size = isWeapon and cfg.WeaponSize or 1.0
                if GGO.same(mesh, GGO.get(pawn, "Mesh")) then size = cfg.BodySize end
                local meshKey = GGO.address(mesh)
                if size ~= 1.0 and not sizes[meshKey] then
                    local before = GGO.get(mesh, "RelativeScale3D")
                    local ok, x, y, z = pcall(function() return before.X, before.Y, before.Z end)
                    if ok and type(x) == "number" then
                        sizes[meshKey] = { component = mesh, before = { X = x, Y = y, Z = z }, size = size }
                    end
                end

                local wanted = isWeapon and cfg.ColorWeapons or (not isWeapon and cfg.ColorOutfit)
                local counted, slots = GGO.call(mesh, "GetNumMaterials")
                if not (wanted and counted and type(slots) == "number") then slots = 0 end
                for slot = 0, slots - 1 do
                    local ok, material = GGO.call(mesh, "GetMaterial", slot)
                    local key = meshKey .. ":" .. slot
                    local address = ok and GGO.valid(material) and GGO.address(material) or nil
                    local known = paints[key]
                    -- In place already: our copy, or a material not painted yet.
                    -- Anything else means the outfit or weapon was swapped.
                    local current = known and address == (known.copyAddress or known.source)
                    if address and not current then
                        local params = {}
                        if not matches(meshName .. " " .. lineage(material), cfg.Match.Never) then
                            for _, name in ipairs(colourSettings(material)) do
                                local role = roleOf(name)
                                if role then params[#params + 1] = { name = FName(name), role = role } end
                            end
                        end
                        paints[key] = { mesh = mesh, slot = slot, source = address, params = params }
                    elseif not address then
                        paints[key] = nil
                    end
                end
            end
        end
    end
    return meshCount
end

-- -------------------------------------------------------------- painting --

-- Painting needs a copy of the material that belongs only to this character.
-- The copy replaces the original in the slot, so it is recorded here too.
local function prepare(paint)
    if paint.copy then return GGO.valid(paint.copy) end
    if paint.failed then return false end
    local ok, copy = GGO.call(paint.mesh, "CreateAndSetMaterialInstanceDynamic", paint.slot)
    if not (ok and GGO.valid(copy)) then
        paint.failed = true
        return false
    end
    paint.copyAddress = GGO.address(copy)
    local first = copies[paint.copyAddress]
    if first and first ~= paint and GGO.same(first.copy, copy) then
        -- Two slots share one material. The first one paints it; reading it
        -- again here would record the painted colours as the originals.
        paint.failed = true
        return false
    end
    paint.copy = copy
    copies[paint.copyAddress] = paint
    for _, param in ipairs(paint.params) do
        local read, colour = GGO.call(copy, "K2_GetVectorParameterValue", param.name)
        if read and colour then
            param.before = { R = colour.R, G = colour.G, B = colour.B, A = colour.A }
        end
    end
    return true
end

local function colourFor(preset, role, clock)
    local power = role == "Glow" and (preset.GlowPower or 1) or 1
    if role == "Glow" and preset.Glow then
        if preset.Effect == "rainbow" then return GGO.hue(clock * cfg.EffectSpeed % 1, power) end
        if preset.Effect == "pulse" then
            power = power * (0.55 + 0.45 * math.sin(clock * cfg.EffectSpeed * 2 * math.pi))
        end
    end
    return preset[role] and GGO.hex(preset[role], power) or nil
end

-- onlyGlow is the cheap path used while an effect is animating.
local function paintAll(preset, onlyGlow)
    local clock, painted = GGO.now(), 0
    for _, paint in pairs(paints) do
        local wantsColour = false
        for _, param in ipairs(paint.params) do
            if preset[param.role] then wantsColour = true end
        end
        -- Materials nobody has recoloured yet don't need a copy made.
        if (wantsColour or paint.copy) and GGO.valid(paint.mesh) and prepare(paint) then
            for _, param in ipairs(paint.params) do
                if param.before and (not onlyGlow or param.role == "Glow") then
                    local colour = colourFor(preset, param.role, clock) or param.before
                    colour.A = param.before.A -- often used for something other than colour
                    if GGO.call(paint.copy, "SetVectorParameterValue", param.name, colour) then
                        painted = painted + 1
                    end
                end
            end
        end
    end
    return painted
end

local function resizeAll(normal)
    for _, entry in pairs(sizes) do
        if GGO.valid(entry.component) then
            local k = normal and 1 or entry.size
            GGO.call(entry.component, "SetRelativeScale3D",
                { X = entry.before.X * k, Y = entry.before.Y * k, Z = entry.before.Z * k })
        end
    end
end

-- --------------------------------------------------------------- choosing --

local function preset() return cfg.Presets[current] or { Name = "Original" } end

local function save()
    if not cfg.RememberChoice then return end
    pcall(function()
        local file = assert(io.open(saveFile, "w"))
        file:write(tostring(preset().Name))
        file:close()
    end)
end

local function load()
    if not cfg.RememberChoice then return end
    pcall(function()
        local file = io.open(saveFile, "r")
        if not file then return end
        local name = file:read("l")
        file:close()
        for index, entry in ipairs(cfg.Presets) do
            if entry.Name == name then current = index end
        end
    end)
end

local function refresh(announce)
    local pc = GGO.controller()
    local pawn = GGO.pawn(pc)
    if not pawn then
        if announce then GGO.log("Load into the game first.") end
        return
    end
    local offline, why = GGO.offline(pc)
    if not offline then
        if announce then GGO.log("Chroma only works offline (%s).", why) end
        -- Put everything back once if the player has just gone online.
        if owner then
            if GGO.same(owner, pawn) then
                paintAll({}, false)
                resizeAll(true)
            end
            forget()
        end
        return
    end
    local meshes = scan(pawn)
    resizeAll(false)
    local painted = paintAll(preset(), false)
    local summary = string.format("%s: %d colours on %d parts", tostring(preset().Name), painted, meshes)
    if announce or summary ~= reported then
        reported = summary
        GGO.log("%s.", summary)
        if painted == 0 and next(preset(), next(preset())) then
            GGO.log("Nothing here could be recoloured. Run Scout so the names can be added to config.lua.")
        end
    end
end

local function step(by)
    if #cfg.Presets == 0 then return end
    current = (current - 1 + by) % #cfg.Presets + 1
    save()
    refresh(true)
end

load()

local nextScan, nextEffect = 0, 0
GGO.loop(30, function()
    local now = GGO.now()
    if now >= nextScan then
        nextScan = now + SCAN_SECONDS
        -- Nothing chosen, nothing resized and nothing to undo: stay idle.
        local plain = next(preset(), next(preset())) == nil
        if not plain or owner or cfg.BodySize ~= 1.0 or cfg.WeaponSize ~= 1.0 then
            refresh(false)
        end
    end
    local effect = preset().Effect
    if owner and (effect == "pulse" or effect == "rainbow") and now >= nextEffect then
        nextEffect = now + 1 / EFFECTS_PER_SECOND
        if GGO.valid(owner) then paintAll(preset(), true) else forget() end
    end
end)

GGO.bind(cfg.NextKey, function() step(1) end)
GGO.bind(cfg.PreviousKey, function() step(-1) end)
pcall(function()
    ModRef.OnUnload = function()
        GGO.guard(function()
            if GGO.valid(owner) then
                paintAll({}, false)
                resizeAll(true)
            end
        end)
    end
end)
GGO.log("Ready with '%s'. Press %s for the next colour set.", tostring(preset().Name), cfg.NextKey)
