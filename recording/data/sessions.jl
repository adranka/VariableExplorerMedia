using VariableExplorer, DataFrames, Random
Random.seed!(1)
struct Experiment
    name::String
    rate::Float64
    losses::Vector{Float64}
end
results = DataFrame(run = 1:200, group = rand(["a", "b", "c"], 200), score = round.(rand(200); digits = 3))
weights = round.(randn(64, 32); digits = 3)
config = Dict("layers" => [64, 32, 10], "activation" => :relu)
experiment = Experiment("baseline", 0.01, round.(1 ./ (1:20); digits = 4))
