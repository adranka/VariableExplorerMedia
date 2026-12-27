const { main, sleep } = require('../rec.js');
main('arrays', async (r) => {
  await r.js('__o.card("Arrays", "VariableExplorer.jl")'); await sleep(700);
  await r.film(); await r.card('Arrays', 'VariableExplorer.jl');
  await r.say('Every variable in your session', 'with its value, size and type. The list follows the REPL.');
  await r.repl('signal = cumsum(randn(10_000));');
  await r.wait('__f.variable("signal")'); await r.move('__f.variable("signal")', { dx: 0.3 }); await sleep(700);
  await r.say('Double-click to open it', 'All 10,000 values. Rows load as you scroll.');
  await r.open('signal'); await r.scroll('__f.grid()', 5000, 1300);
  await r.say('Summary', 'Statistics, a histogram and a line plot of any column.');
  await r.btn('Summary'); await r.wait('__f.q(".summary svg")'); await sleep(900);
  await r.move('__f.q(".summary svg")', { dx: 0.3, dy: 0.6 }); await r.move('__f.q(".summary svg")', { dx: 0.75, dy: 0.6, ms: 1100 }); await sleep(400);
  await r.move('__f.q(".summary svg.line, .summary svg:nth-of-type(2)") || [...activeTab().body.querySelectorAll(".summary svg")].at(-1)', { dx: 0.2 });
  await r.move('[...activeTab().body.querySelectorAll(".summary svg")].at(-1)', { dx: 0.85, ms: 1300 }); await sleep(500);
  await r.closeAll();

  await r.say('Edit in place', 'Double-click a cell, type, and press Enter.');
  await r.open('A');
  await r.dbl('__f.cell(1, "c2")'); await r.key('a', { modifiers: 2, after: 100 }); await r.type('99.5'); await r.key('Enter', { after: 700 });
  await r.repl('A[2, 3]');
  await r.say('Undo', 'Ctrl+Z takes an edit back, in the window and in Julia.');
  await r.click('__f.cell(4, "c4")'); await r.key('z', { modifiers: 2, badge: 'Ctrl + Z', after: 900 });
  await r.repl('A[2, 3]');
  await r.say('And the other way around', 'Change the array in the REPL, and the open tab updates.');
  await r.repl('A[1:4, :] .= 0;', { settle: 1500 });
  await r.say('Select a block', 'Drag over cells to copy them, or to open just those in a tab.');
  await r.drag('__f.cell(5, "c1")', '__f.cell(9, "c4")'); await r.right('__f.cell(7, "c3")', { after: 1100 });
  await r.menu('Open 5×4 selection'); await r.loaded(); await sleep(1300); await r.closeAll();

  await r.say('Number formats', 'Right-click a header: commas, metric, binary or finance units.');
  await r.open('populations'); await r.right('__f.head("c1")', { after: 900 }); await r.menu('Commas', { after: 1100 });
  await r.right('__f.head("c1")', { after: 500 }); await r.menu('Metric', { after: 1300 });
  await r.say('Copy as Julia', 'Code that rebuilds the array, ready to paste in the REPL.');
  await r.btn('Copy as Julia', { after: 900 });
  await r.repl('copied = ' + (await r.js('fetch(dataUrl(activeTab().target(), "julia")).then((r) => r.text())')).trim() + ';');
  await sleep(500); await r.closeAll();

  await r.say('More than two dimensions', 'Pick which dimensions are the rows and columns, and step through the slices.');
  await r.open('cube');
  for (let k = 0; k < 3; k++) await r.click('__f.text(".slicer button", "▶")', { after: 650 });
  await sleep(400); await r.closeAll();

  await r.say('Side by side', 'Drag a tab to the edge to compare two arrays.');
  await r.open('before'); await r.open('after'); await r.js('closeTabs([...tabs.values()].filter((t) => !["before", "after"].includes(t.title)))');
  await r.drag('__f.tab("after")', [1420, 380], { ms: 1100, hold: 700 }); await r.loaded(); await sleep(1700);
  await r.closeAll();

  await r.say('Matrices of true and false', 'Summary shows where the matrix is true.');
  await r.open('mask'); await r.btn('Summary'); await r.wait('__f.q(".summary .pattern")'); await sleep(1900); await r.closeAll();
  await r.say('Sparse matrices', 'A table of the stored values, or the full grid. Summary shows where they are.');
  await r.open('laplacian'); await sleep(500); await r.btn('Array'); await r.loaded(); await sleep(700);
  await r.btn('Summary'); await r.wait('__f.q(".summary .pattern")'); await sleep(1900); await r.closeAll();
  await r.say('Units', 'Unitful.jl: the unit is stated once, so the values act like numbers.');
  await r.open('speeds'); await sleep(1100); await r.closeAll();
  await r.say('Custom indices', 'OffsetArrays.jl: rows have their actual indices, here -5 to 5.');
  await r.open('offsets'); await sleep(1300); await r.closeAll();
  await r.say('Categories', 'CategoricalArrays.jl: edit by picking a level.');
  await r.open('sizes'); await r.dbl('__f.cell(1, "c0")', { after: 400 }); await r.click('__f.cell(1, "c0").querySelector(".ag-picker-field-wrapper")', { after: 800 });
  const cur = await r.js('activeTab().gridApi.getDisplayedRowAtIndex(1).data.c0');
  const other = cur === 'large' ? 'small' : 'large';
  await r.click(`__f.text(".ag-list-item, .ag-rich-select-row, .ag-select-list-item", "${other}")`, { after: 1000 });
  if (await r.js('activeTab().gridApi.getEditingCells().length')) await r.key('Enter');
  await sleep(900);
  await r.js('__o.card("VariableExplorer.jl", "using VariableExplorer\\nvariable_explorer()")'); await sleep(3300);
});
