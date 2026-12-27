using VariableExplorer, DataFrames, Infiltrator, Random
Random.seed!(1)
orders = DataFrame(id = 1:400, product = rand(["Gadget", "Gizmo", "Widget"], 400), units = rand(0:20, 400), price = round.(5 .+ 95 .* rand(400); digits = 2))
orders.price[137] = NaN; orders.units[137] = 4
write("shop.jl", """
function revenue(orders)
    sold = filter(:units => >(0), orders)
    amounts = sold.units .* sold.price
    total = sum(amounts)
    @infiltrate isnan(total)
    return total
end
""");
