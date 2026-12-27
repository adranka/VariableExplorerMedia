include("intro.jl")
before = [round(sin(i / 5) * j; digits = 3) for i in 1:40, j in 1:6]
after = before .+ (rand(40, 6) .< 0.05)
