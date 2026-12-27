using VariableExplorer, DataFrames, Dates, Random, Unitful, CategoricalArrays
Random.seed!(1)
sales = let n = 5_000
    date = sort(rand(Date(2025):Day(1):Date(2026, 12, 31), n))
    region = rand(["North", "North", "South", "East", "East", "East", "West"], n)
    product = rand(["Gadget", "Gizmo", "Gizmo", "Widget"], n)
    units = rand(1:20, n)
    base = Dict("Gadget" => 60, "Gizmo" => 25, "Widget" => 110)
    price = [round(base[p] * (0.8 + 0.4rand()); digits = 2) for p in product]
    DataFrame(; date, region, product, units, price, revenue = round.(units .* price; digits = 2),
        rating = [rand() < 0.1 ? missing : rand(1:5) for _ in 1:n])
end
parcels = DataFrame(size = categorical(rand(["small", "medium", "large"], 50); levels = ["small", "medium", "large"], ordered = true),
    mass = round.(100 .* rand(50); digits = 1) .* u"kg", shipped = rand(Bool, 50))
cities = (city = ["Paris", "Lima", "Oslo"], population = [2_100_000, 10_000_000, 700_000])
