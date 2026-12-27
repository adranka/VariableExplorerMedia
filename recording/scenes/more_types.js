const { main, sleep } = require('../rec.js');
main('more_types', async (r) => {
  await r.js('__o.card("Images, plots, models and more", "VariableExplorer.jl")'); await sleep(700);
  await r.film(); await r.card('Images, plots, models and more', 'VariableExplorer.jl');
  await r.say('Images', 'A matrix of colors is shown as a picture, or as the array it is.');
  await r.open('mandelbrot'); await sleep(1100); await r.btn('Array'); await r.loaded(); await sleep(1300); await r.closeAll();
  await r.say('Plots', 'From Plots.jl. Add to the plot in the REPL, and its tab follows.');
  await r.open('myplot'); await sleep(700);
  await r.repl('Plots.plot!(myplot, [1, 2, 3], [9, 4, 1]; linewidth = 3);', { settle: 2000 }); await r.closeAll();
  await r.say('Makie figures too', 'And others that can draw a PNG or an SVG.');
  await r.open('figure'); await sleep(1700); await r.closeAll();

  await r.say('Keyed arrays', 'AxisKeys, DimensionalData, NamedArrays and AxisArrays: the keys are the headers.');
  await r.open('climate'); await sleep(1200);
  await r.say('As a table', 'One row for each element, to sort, filter or pivot.');
  await r.btn('Table'); await r.loaded(); await sleep(700);
  await r.click('__f.filter("col:city").querySelector("input")'); await r.type('oslo'); await sleep(900); await r.loaded();
  await r.click('__f.head("col:value")', { after: 500 }); await r.click('__f.head("col:value")', { after: 1300 }); await r.closeAll();

  await r.say('Linear regressions', 'GLM.jl and other StatsAPI models: the coefficients,');
  await r.open('regression'); await sleep(1500);
  await r.say('Linear regressions', 'the fit,', 300); await r.btn('Fit'); await r.loaded(); await sleep(1500);
  await r.say('Linear regressions', 'and each observation with its fitted value and residual.', 300); await r.btn('Observations'); await r.loaded(); await sleep(900);
  const res = 'activeTab().desc.columns.find((c) => /resid/i.test(c.name)).name';
  await r.right(`__f.head("col:" + ${res})`, { after: 700 }); await r.menu('Summary and plots'); await r.wait('__f.q(".summary svg")'); await sleep(1900); await r.closeAll();

  await r.say('Differential equations', 'A solution of OrdinaryDiffEq.jl, with the names of its states: rabbits and foxes.');
  await r.open('solution'); await sleep(1100);
  await r.say('Differential equations', 'Its plot over time.', 300); await r.btn('Plot'); await r.wait('__f.q("img")'); await sleep(2000);
  await r.say('Solve it again', 'With fewer foxes to start with. The plot updates.');
  await r.repl('solution = solve(remake(predators; u0 = [1.0, 0.2]), Tsit5());', { settle: 2300 });
  await r.btn('Parameters'); await r.loaded(); await sleep(1200); await r.closeAll();
  await r.say('Ensembles', 'A table of the trajectories. Double-click to open one.');
  await r.open('ensemble'); await sleep(1500); await r.closeAll();

  await r.say('Optimization models', 'JuMP.jl: what to ship from each plant to each city, at the lowest cost.');
  await r.open('shipping'); await sleep(1500);
  await r.say('Optimization models', 'The value and bounds of each variable.', 300); await r.btn('Variables'); await r.loaded(); await sleep(1600);
  await r.say('Optimization models', 'The constraints, with their values and duals.', 300); await r.btn('Constraints'); await r.loaded(); await sleep(1700);
  await r.say('The result as a matrix', 'JuMP containers keep their keys as headers too.');
  await r.open('shipped'); await sleep(1500); await r.closeAll();

  await r.say('Distributions', 'The density, statistics and quantiles.');
  await r.open('gamma'); await sleep(1300); await r.btn('Quantiles'); await r.loaded(); await sleep(1100); await r.closeAll();
  await r.say('Graphs', 'Edges, vertices and the adjacency matrix.');
  await r.open('network'); await sleep(700); await r.btn('Vertices'); await r.loaded(); await sleep(900); await r.btn('Adjacency matrix'); await r.loaded(); await sleep(1300); await r.closeAll();
  await r.say('Factorizations', 'Each factor of an SVD, and the share of each singular value.');
  await r.open('factors'); await sleep(1300); await r.btn('U'); await r.loaded(); await sleep(900); await r.closeAll();
  await r.say('Nested data', 'Dictionaries and structs are trees. Double-click an entry to open it.');
  await r.open('experiment');
  await r.click('[...activeTab().body.querySelectorAll(".twisty")].find((t) => /model/.test(t.parentElement.textContent))', { after: 1200 });
  await r.dbl('[...activeTab().body.querySelectorAll(".twisty")].find((t) => /history/.test(t.parentElement.textContent)).parentElement', { dx: 0.2, after: 300 }); await r.loaded(); await sleep(1500); await r.closeAll();
  await r.say('Your own types', 'Say how to show them with one method.');
  await r.repl('struct Track; points; end; track = Track([(cos(t), sin(t)) for t in 0:0.1:6]);');
  await r.repl('VariableExplorer.showas(t::Track) = [(; x, y) for (x, y) in t.points];');
  await r.open('track'); await sleep(1700);
  await r.js('__o.card("VariableExplorer.jl", "using VariableExplorer\\nvariable_explorer()")'); await sleep(3300);
});
