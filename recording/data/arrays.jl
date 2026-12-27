using VariableExplorer, Random, SparseArrays, OffsetArrays, Unitful, CategoricalArrays
Random.seed!(1)
A = round.(randn(200, 12) .* 10; digits = 3)
populations = [331_002_651 1_402_112_000 46_754_778; 212_559_417 1_380_004_385 67_886_011; 128_932_753 273_523_615 83_783_942]
cube = [100k + 10i + j for i in 1:6, j in 1:8, k in 1:5]
before = [round(sin(i / 5) * j; digits = 3) for i in 1:40, j in 1:6]
after = before .+ (rand(40, 6) .< 0.05)
mask = [hypot(i - 20, j - 30) < 15 || rand() < 0.05 for i in 1:40, j in 1:60]
laplacian = spdiagm(-1 => fill(-1.0, 299), 0 => fill(2.0, 300), 1 => fill(-1.0, 299), 40 => fill(-1.0, 260), -40 => fill(-1.0, 260))
speeds = round.(30 .* rand(100); digits = 2) .* u"m/s"
offsets = OffsetArray([i^2 for i in -5:5], -5:5)
sizes = categorical(rand(["small", "medium", "large"], 60); levels = ["small", "medium", "large"], ordered = true)
