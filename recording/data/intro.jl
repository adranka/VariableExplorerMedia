using VariableExplorer, DataFrames, Dates, Random
using Colors: RGB, HSV
using OrdinaryDiffEqTsit5: ODEFunction, ODEProblem, Tsit5, solve
using SciMLBase.SymbolicIndexingInterface: SymbolCache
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
solution = solve(let names = SymbolCache([:rabbits, :foxes], [:birth, :hunting, :death, :growth], :t)
    change(u, p, t) = [(p[1] - p[2] * u[2]) * u[1], (p[4] * u[1] - p[3]) * u[2]]
    ODEProblem(ODEFunction(change; sys = names), [1.0, 1.0], (0.0, 20.0), [1.5, 1.0, 3.0, 1.0])
end, Tsit5())
A = round.(randn(200, 12) .* 10; digits = 3)
settings = Dict("rate" => 0.01, "layers" => [64, 32, 10])
