let ex = VariableExplorer._start_explorer(Main, 0.3)
    VariableExplorer.EXPLORER[] = ex
    write(ENV["URLFILE"], VariableExplorer.explorer_url())
end;
