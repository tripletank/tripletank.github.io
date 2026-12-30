-- GGO Scout: writes down the game's real class, material and table names, so
-- mods can be aimed at them. It only reads; it never changes anything.
local GGO = require("GGO")
GGO.name = "GGO Scout"

local cfg = GGO.config({ ReportKey = "F9" })
local folder = GGO.scriptFolder(1)

local MAX_ITEMS = 400 -- per section, so the report stays readable
local lines = {}

local function write(fmt, ...)
    lines[#lines + 1] = select("#", ...) > 0 and string.format(fmt, ...) or fmt
end

-- One broken section must not cost the rest of the report.
local function section(title, body)
    write("")
    write("== " .. title .. " ==")
    local ok, err = pcall(body)
    if not ok then write("  (stopped: %s)", tostring(err)) end
end

local function classChain(obj)
    local names = {}
    local ok, class = pcall(function() return obj:GetClass() end)
    for _ = 1, 20 do
        if not (ok and GGO.valid(class)) then break end
        names[#names + 1] = GGO.shortName(class)
        ok, class = pcall(function() return class:GetSuperStruct() end)
    end
    return table.concat(names, " < ")
end

local function fullName(obj)
    local ok, name = pcall(function() return obj:GetFullName() end)
    return ok and name or "?"
end

-- Members the game itself added, without repeating Unreal's own.
local function members(obj)
    local ok, class = pcall(function() return obj:GetClass() end)
    for _ = 1, 20 do
        if not (ok and GGO.valid(class)) then return end
        local path = fullName(class)
        if path:find("/Script/Engine.", 1, true) or path:find("/Script/CoreUObject.", 1, true) then return end
        write("  %s", path)
        local count = 0
        pcall(function()
            class:ForEachProperty(function(property)
                count = count + 1
                if count > MAX_ITEMS then return true end
                write("    var  %s : %s", property:GetFName():ToString(), property:GetClass():GetFName():ToString())
            end)
        end)
        count = 0
        pcall(function()
            class:ForEachFunction(function(fn)
                count = count + 1
                if count > MAX_ITEMS then return true end
                write("    func %s", fn:GetFName():ToString())
            end)
        end)
        ok, class = pcall(function() return class:GetSuperStruct() end)
    end
end

local function material(mat, indent)
    for _ = 1, 8 do
        if not GGO.valid(mat) then return end
        write("%s%s", indent, fullName(mat))
        for _, group in ipairs({ "VectorParameterValues", "ScalarParameterValues", "TextureParameterValues" }) do
            for _, entry in ipairs(GGO.list(GGO.get(mat, group))) do
                local ok, name = pcall(function() return entry.ParameterName:ToString() end)
                if not ok then ok, name = pcall(function() return entry.ParameterInfo.Name:ToString() end) end
                if ok then
                    local value = ""
                    pcall(function()
                        local v = entry.ParameterValue
                        if type(v) == "number" then
                            value = string.format(" = %.3f", v)
                        elseif group == "VectorParameterValues" then
                            value = string.format(" = %.3f %.3f %.3f %.3f", v.R, v.G, v.B, v.A)
                        elseif GGO.valid(v) then
                            value = " = " .. GGO.shortName(v)
                        end
                    end)
                    write("%s  %s %s%s", indent, group:match("^(%u%l+)"), name, value)
                end
            end
        end
        mat = GGO.get(mat, "Parent")
        indent = indent .. "  "
    end
end

local function build(pc, pawn, world)
    lines = {}
    write("GGO Scout report")
    pcall(function() write("UE4SS %d.%d.%d", UE4SS.GetVersion()) end)
    pcall(function() write("Unreal %d.%d", UnrealVersion:GetMajor(), UnrealVersion:GetMinor()) end)

    section("Session", function()
        local state, why = GGO.session(pc)
        write("  detected as: %s (%s)", state, why)
        write("  map: %s", GGO.shortName(world))
        write("  game mode: %s", classChain(GGO.get(world, "AuthorityGameMode")))
        write("  game state: %s", classChain(GGO.get(world, "GameState")))
        write("  network driver: %s", GGO.valid(GGO.get(world, "NetDriver")) and "yes" or "no")
        write("  world speed: %s", tostring(GGO.getWorldSpeed(world)))
    end)
    section("Player", function()
        write("  controller: %s", classChain(pc))
        write("  camera manager: %s", classChain(GGO.get(pc, "PlayerCameraManager")))
        write("  character: %s", classChain(pawn))
    end)

    local actors = GGO.withAttached(pawn)
    section("Meshes and materials", function()
        local class = GGO.find("/Script/Engine.MeshComponent")
        for _, actor in ipairs(actors) do
            write("  actor %s", classChain(actor))
            local ok, found = GGO.call(actor, "GetComponentsByClass", class)
            if not ok then ok, found = GGO.call(actor, "K2_GetComponentsByClass", class) end
            for _, mesh in ipairs(ok and GGO.list(found) or {}) do
                write("    mesh %s (%s)", GGO.shortName(mesh), GGO.className(mesh))
                for _, asset in ipairs({ "SkeletalMesh", "StaticMesh" }) do
                    local value = GGO.get(mesh, asset)
                    if GGO.valid(value) then write("      asset %s", fullName(value)) end
                end
                local counted, slots = GGO.call(mesh, "GetNumMaterials")
                for slot = 0, (counted and type(slots) == "number" and slots or 0) - 1 do
                    write("      slot %d", slot)
                    local got, mat = GGO.call(mesh, "GetMaterial", slot)
                    if got then material(mat, "        ") end
                end
            end
        end
    end)

    section("Character members", function() members(pawn) end)
    section("Controller members", function() members(pc) end)
    for index, actor in ipairs(actors) do
        if index > 1 and index <= 12 then
            section("Attached: " .. GGO.className(actor), function() members(actor) end)
        end
    end

    section("Widgets on screen", function()
        local seen = {}
        for _, widget in ipairs(FindAllOf("UserWidget") or {}) do
            local ok, showing = GGO.call(widget, "IsInViewport")
            local name = GGO.className(widget)
            if ok and showing == true and not seen[name] then
                seen[name] = true
                write("  %s", name)
            end
        end
    end)
    section("Data tables in memory", function()
        for index, tbl in ipairs(FindAllOf("DataTable") or {}) do
            if index > MAX_ITEMS then write("  ...") break end
            local row = "?"
            pcall(function() row = GGO.shortName(tbl:GetRowStruct()) end)
            write("  %s  [row: %s]", fullName(tbl), row)
        end
    end)
end

local function save()
    local name = "Scout_Report_" .. os.date("%Y%m%d_%H%M%S") .. ".txt"
    for _, path in ipairs({ folder .. name, name }) do
        local file = io.open(path, "w")
        if file then
            file:write(table.concat(lines, "\n"), "\n")
            file:close()
            return path
        end
    end
    return nil
end

GGO.bind(cfg.ReportKey, function()
    local pc = GGO.controller()
    local pawn, world = GGO.pawn(pc), GGO.world(pc)
    if not (pawn and world) then
        GGO.log("Load into the game with your character on screen, then press %s.", cfg.ReportKey)
        return
    end
    build(pc, pawn, world)
    local path = save()
    if path then
        GGO.log("Saved %d lines to %s", #lines, path)
    else
        GGO.log("Couldn't save the report file, so here it is:")
        for _, line in ipairs(lines) do print(line .. "\n") end
    end
end)
GGO.log("Ready. Press %s in game to write a report.", cfg.ReportKey)
