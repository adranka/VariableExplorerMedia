using VariableExplorer, DataFrames, Dates, Random, LinearAlgebra
using AxisKeys: KeyedArray
using Colors: RGB, HSV
using Distributions: Gamma
using GLM: @formula, lm
using Graphs: smallgraph
using OrdinaryDiffEqTsit5: EnsembleProblem, ODEFunction, ODEProblem, Tsit5, remake, solve
using SciMLBase.SymbolicIndexingInterface: SymbolCache
import CairoMakie, HiGHS, JuMP, Plots
Random.seed!(1)
mandelbrot = let limit = 80
    function escape(c)
        z = zero(c)
        for k in 1:limit
            abs2(z) > 4 && return k
            z = z^2 + c
        end
        return 0
    end
    steps = [escape(complex(x, y)) for y in range(-1.2, 1.2; length = 480), x in range(-2.2, 0.8; length = 600)]
    [k == 0 ? RGB(0.0, 0.0, 0.0) : convert(RGB{Float64}, HSV(360 * k / limit, 0.8, 1)) for k in steps]
end
myplot = Plots.plot([1, 2, 3], [1, 4, 9]; label = "squares", linewidth = 3, title = "Plots.jl")
figure = let
    fig = CairoMakie.Figure(; size = (700, 350))
    x = 0:0.05:10
    ax = CairoMakie.Axis(fig[1, 1]; title = "Makie.jl", xlabel = "x")
    CairoMakie.lines!(ax, x, sin.(x); label = "sin")
    CairoMakie.lines!(ax, x, cos.(x); label = "cos")
    CairoMakie.axislegend(ax)
    CairoMakie.hist!(CairoMakie.Axis(fig[1, 2]; title = "Histogram"), randn(10_000); bins = 40)
    fig
end
climate = KeyedArray(round.([12.0 19.5 6.0] .+ [8.0 -3.5 11.0] .* sin.(2π .* ((1:12) .- 4) ./ 12) .+ rand(12, 3); digits = 1); month = Dates.monthabbr.(1:12), city = ["Paris", "Lima", "Oslo"])
regression = let height = 150 .+ 40 .* rand(200), age = rand(20.0:70.0, 200)
    lm(@formula(weight ~ height + age), DataFrame(; height, age, weight = -80 .+ 0.85 .* height .+ 0.12 .* age .+ 6 .* randn(200)))
end
predators = let names = SymbolCache([:rabbits, :foxes], [:birth, :hunting, :death, :growth], :t)
    change(u, p, t) = [(p[1] - p[2] * u[2]) * u[1], (p[4] * u[1] - p[3]) * u[2]]
    ODEProblem(ODEFunction(change; sys = names), [1.0, 1.0], (0.0, 20.0), [1.5, 1.0, 3.0, 1.0])
end;
solution = solve(predators, Tsit5())
ensemble = solve(EnsembleProblem(predators; prob_func = (prob, context) -> remake(prob; u0 = [context.sim_id / 2, 1.0])), Tsit5(); trajectories = 10)
shipping = JuMP.Model(HiGHS.Optimizer)
JuMP.set_silent(shipping)
shipped = let model = shipping
    supply = Dict("Seattle" => 350, "San Diego" => 600)
    demand = Dict("New York" => 325, "Chicago" => 300, "Topeka" => 275)
    distance = Dict("Seattle" => Dict("New York" => 2.5, "Chicago" => 1.7, "Topeka" => 1.8),
        "San Diego" => Dict("New York" => 2.5, "Chicago" => 1.8, "Topeka" => 1.4))
    JuMP.@variable(model, ship[plant = ["Seattle", "San Diego"], city = ["New York", "Chicago", "Topeka"]] >= 0)
    JuMP.@constraint(model, supplied[plant = ["Seattle", "San Diego"]], sum(ship[plant, :]) <= supply[plant])
    JuMP.@constraint(model, demanded[city = ["New York", "Chicago", "Topeka"]], sum(ship[:, city]) >= demand[city])
    JuMP.@objective(model, Min, sum(distance[p][c] * ship[p, c] for p in keys(supply), c in keys(demand)))
    JuMP.optimize!(model)
    JuMP.value.(ship)
end
gamma = Gamma(2, 3)
network = smallgraph(:karate)
factors = svd(randn(100, 5) * randn(5, 8))
experiment = Dict("model" => Dict("layers" => [64, 32, 10], "activation" => :relu), "weights" => randn(64, 32),
    "history" => DataFrame(epoch = 1:20, loss = round.(1 ./ (1:20); digits = 4)))
