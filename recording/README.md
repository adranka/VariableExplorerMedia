# Recording the videos

Each file in `scenes` is the script of a video, and the file of the same name in `data` makes its
variables. They drive the page of the explorer in a hidden Electron window, with a real Julia REPL
behind it. The cursor, the captions and the REPL strip at the bottom are drawn over the page.

It runs on Linux, and needs Node 22, Python 3, `ffmpeg` with `libopenh264`, and Julia from juliaup.
VariableExplorer.jl must be in the folder next to this repository. What is recorded is its working
tree, with any changes that aren't committed.

The first time, install the packages:

    julia --project=../VariableExplorer/demo -e 'using Pkg; Pkg.instantiate()'
    julia --project=recording/debugging_env -e 'using Pkg; Pkg.instantiate()'

Then, for example:

    node recording/scenes/arrays.js             # a fast rehearsal, which finds steps that no longer work
    node recording/scenes/arrays.js --record    # records, and replaces arrays.mp4

If a step fails, `recording/work/arrays/failure.jpg` shows the window at that time. Each takes
1 to 2 GB of memory, so don't record all of them at once.
