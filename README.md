# neurosift (v3)

[![DOI](https://joss.theoj.org/papers/10.21105/joss.06590/status.svg)](https://doi.org/10.21105/joss.06590)

![Neurosift v3: an NWB file from DANDI open on its LFP spectrogram, among the units table, a time series view, the Dandiset overview and its file tree](.github/showcase.webp)

Neurosift is a browser-based tool designed for the visualization of neuroscience data with a focus on NWB (Neurodata Without Borders) files, and enables interactive exploration of the [DANDI Archive](https://dandiarchive.org/), [EMBER Archive](https://emberarchive.org/), and [OpenNeuro](https://openneuro.org/) online repositories.

This branch contains v3 of neurosift, rebuilt on a design system (see https://main-v3.neurosift.pages.dev/design-system/). The current (v2) version is on the [main branch](https://github.com/flatironinstitute/neurosift/tree/main), and v1 on the [main-v1 branch](https://github.com/flatironinstitute/neurosift/tree/main-v1).

This version is published at [https://main-v3.neurosift.pages.dev](https://main-v3.neurosift.pages.dev). The live application (v2) is at [https://neurosift.app](https://neurosift.app).

The video below demonstrates how to view the contents of a NWB file that is hosted on [DANDI Archive](https://dandiarchive.org/) in Neurosift.  Please note that this video has no sound.

https://github.com/user-attachments/assets/2d4c1530-f3ac-4090-850d-ff7a5c7528d3

## Earlier versions

<img width="96" height="96" alt="The Neurosift logo used before v3" src="https://github.com/user-attachments/assets/cd96ca05-9340-42a5-83f4-69a3df50e41c" />

The logo Neurosift has used until now. v2, live at [neurosift.app](https://neurosift.app), is on the [main branch](https://github.com/flatironinstitute/neurosift/tree/main), and v1 on the [main-v1 branch](https://github.com/flatironinstitute/neurosift/tree/main-v1).

## Run locally

If you want to run neurosift on a local file, you can install it via pip and run it locally.

1. **Install neurosift:**
   ```bash
   pip install neurosift
   ```
   
2. **Run neurosift locally:**
   ```bash
   neurosift view-nwb path-to-local-nwbfile.nwb
   ```
   

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for how to report problems (please include a link to the visualization and a screenshot) and how to set up a development environment.

## For developers

Follow these steps to install and run the app locally in development mode:

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd neurosift
   ```

2. **Initialize git submodules and install dependencies:**
   ```bash
   git submodule update --init --recursive
   npm install
   ```

   Note: The niivue_dist submodule is required for NIfTI file visualization. If you skip initializing submodules, you may encounter errors when trying to view NIfTI files.

3. **Start the development server:**
   ```bash
   npm run dev
   ```
   The development server typically runs on [http://localhost:5173](http://localhost:5173).

## Contributions

Pull requests are welcomed. If you have suggestions, improvements, or bug fixes, please feel free to open a pull request.

Prior to submitting a pull request please be sure that the following commands run successfully:

```bash
# Prerequisites:
# pip install black
# npm install

./devel/check_format.sh
npm run build
```

If the check_format.sh fails then you will want to run the following command to format the code:

```bash
./devel/format_code.sh
```

The formatting includes:
- Python code formatting using black
- TypeScript/JavaScript code formatting using npm scripts

### Pre-commit hooks

You can use a pre-commit hook to automatically check format code before each commit.

After cloning the repository:

1. Install pre-commit:
```bash
pip install pre-commit
```

2. Install the git hook scripts:
```bash
pre-commit install
```

After this setup, code will be automatically checked for formatting when you make a commit via `./devel/format_code.sh`.

## Example Visualizations

[Neurosift Visualization Examples](https://nbfiddle.app/?url=https://gist.github.com/magland/dcddee65b7549fbf0b5e142c07ffbed0%23file-neurosift-examples-ipynb)

## MCP Tools for Cline

Neurosift provides MCP (Model Context Protocol) tools that can be used with Cline in VSCode to interact with the DANDI archive and explore neuroscience data programmatically. For installation and usage instructions, see [docs/mcp-neurosift-tools.md](docs/mcp-neurosift-tools.md).

## License

This project is licensed under the Apache 2.0 License.
