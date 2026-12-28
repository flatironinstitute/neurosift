# Changes

## December 28, 2026

- Dataset pages show microscopy images: OME-Zarr (`.ome.zarr`), NIfTI-Zarr (`.nii.zarr`) and TIFF, including OME-TIFF, open in a pan and zoom viewer built on NiiVue (`@niivue/nv-ext-tile` 1.0.0-rc.286), with a minimap, a scale bar, plane, time, channel and contrast controls, and XY, XZ or YZ planes for OME-Zarr stacks. JPEG XL Zarr images, such as color slides, need a recent Chromium browser. The plugin is in `src/pages/common/DatasetWorkspace/plugins/microscopy/`.
- Images up to 100 MB, NIfTI included, load without asking; larger ones keep the "Load … anyway" question (`plugins/LoadGate.tsx`).
- Zarr files no longer offer a Download button, which DANDI answered with an error.
- The NIfTI viewer uses NiiVue 1.0 (`@niivue/niivue` 1.0.0-rc.368 from npm) instead of a vendored 0.51 build, so the `niivue_dist` git submodule is gone. Toggling "Per-volume contrast" no longer reloads the volume, loading the remaining 4D frames keeps the contrast range and hides the note about them, and the viewer frees its GPU resources when closed. It also no longer shows a horizontal scroll bar. The 3D view uses NiiVue's fast cinematic rendering, with soft shadows; clear "Cinematic render" for the plain one, which label images start with. "Drag" sets what the left button or one finger does on the slices: move the crosshair, change slice, pan (the wheel then zooms) or adjust contrast. Pinch zooms in every mode, and Fit resets the view. Labels sit beside the menus, as in the NWB views, and the graph and frame controls show only for 4D images.

## December 18, 2026

- All AI features are removed from Neurosift v3, ahead of a rebuilt AI integration. Gone: the floating Sift AI button and its side panel on Dandiset and NWB file pages (`src/shared/chat/`, and the `?chat=open` link parameter), the Ask Sift AI and Neurosift AI links on Home, the AI component registry and its postMessage bridge to chat.neurosift.app (`src/ai-integration/`, `src/AIContext.ts` and every page's `useRegister…AI` hook), the MCP tab in Settings with `docs/mcp-neurosift-tools.md`, the `nextjs/neurosift-chat-agent-tools` service, and the chat-only `MessageBox` and `PromptList` components and `bot` icon. The design system docs drop the Neurosift Chat page and their mentions of the chat. The Meaning search mode and the backends in `python/` and `nextjs/neurosift-search` are unchanged.

## December 2, 2026

- The design system has a Message box (`MessageBox` in `@ui`): where people type to Sift AI, with Send inside the box. Enter sends, Shift+Enter adds a line, Send stays off while the box is empty and shows loading while an answer is coming, `disabled` locks it, and the box grows with the message. Extra large is for the Neurosift AI home, with the Extra large Search field's quiet edge and glow, now shared in `field.css`; Large is for a conversation and the side panel. Documented under Text inputs, with its props.
- The Files tab of a DANDI or EMBER Dandiset has a filter that searches the whole Dandiset, not one folder. Plain words match anywhere in a path, ignoring case. `key:value` takes every BIDS entity (`sub:`, `ses:`, `run:`, `acq:` and the rest), plus `modality:` for the data type folder and `suffix:` for a file ending (`.jpg`) or BIDS suffix (`photo`); a key matches a folder (`ses-SPIM/`) or its part of a file name (`_ses-SPIM_`), so DANDI's own layout, NWB with BIDS and BIDS all work. Terms combine. Matching files show inside their open folders, 25 at a time, with the match in bold; a folder whose own name matches shows closed with its file count. The field suggests the keys the Dandiset uses and then a key's values, the filter is kept in the address as `filter=`, and Clear brings the tree back as it was. DANDI does the searching (`assets/?glob=`); `src/pages/common/DatasetWorkspace/fileFilter.ts` checks each path. The Search field gains `suggestions`, a combobox list, and the Tree marks matched parts of names. ([#579](https://github.com/flatironinstitute/neurosift/issues/579))
- OpenNeuro datasets get the same Files filter. OpenNeuro lists a whole snapshot in one request (`files(recursive: true)`), so the filter reads that list once and matches in the browser, and key values come with exact file counts. A link to a file opened from the filter reopens it by its path. ([#579](https://github.com/flatironinstitute/neurosift/issues/579))

## November 13, 2026

- The app bar's "Open in Neurosift v1" is now "Open in Neurosift v2", and opens the same page on neurosift.app. `src/util/v2Url.ts` maps the address: the same dataset, file and tab, a search filtered to one archive as that archive's page, and the view settings v2 kept in its links under v2's names (icephys, video and pose settings with their old prefixes, PSTH and aligned-to-trials settings after `#`, and the spectrogram's as `spec`). Settings v2 has no form for are left out. Its tests also check that a link in v2's own form, opened in v3 and sent back, is the link it was.

## November 11, 2026

- Neurosift is rebuilt on a design system. Design tokens (`src/css/tokens.css`, generated by `npm run tokens` from the W3C token files in `design-system/tokens/`), the IBM Plex Sans JP and IBM Plex Mono fonts, and a tested component library in `src/ui/` (imported as `@ui`, with IBM Carbon icons built by `npm run icons`) replace MUI and inline styles across the app. The documentation site in `design-system/docs/` (Astro), published with the app at `/design-system/`, shows every token and component, and UI library pages compare each screen as it was with the redesign. CI type-checks and builds the docs, runs their accessibility suite in three browsers, and reports, without failing, when a pull request adds an MUI import, inline style or `sx` prop.
- One catalog at `/search` searches DANDI, OpenNeuro and EMBER together, replacing the three archive pages; `/dandi`, `/ember` and `/openneuro` open it filtered to that archive. Results are no longer capped at 50 (DANDI and EMBER) or 25 (OpenNeuro), the search is kept in the address, and when one archive does not answer the others still show. Home is rebuilt around that search, with Browse all datasets, Browse DANDI datasets, Open a file by link and one Recently opened list. The NWB viewer guide at `/guide` is rebuilt too, word for word as before.
- The app bar names its actions in words, including "Open in Neurosift v1" where it was a bare "1", and the status bar says what it is reading on one line. The Settings page keeps the same API keys as password fields with Show and Hide.
- The DANDI, EMBER and OpenNeuro dataset pages share one overview, with breadcrumbs back to the archive's search, facts as a description list, DANDI's Subjects restored, a file tree with Download, and tabs for open files. The file viewers inside a dataset (NIfTI, TSV, JSON, text and audio) are rebuilt too. The DANDI page's Chat link, which went to dandiset-explorer.vercel.app (404), now opens dandiset-explorer.neurosift.app.
- The NWB file page is rebuilt: breadcrumbs, a resizable overview panel, design-system tabs, an object path with Copy path and Copy link, and an object tree where clicking a name opens the object. The HDF5 tab is a tree with a find box and a details panel, replacing the circle that logged values to the console, and the Schema tab gets tables, a find box and type details.
- Every NWB view is rebuilt around its existing chart or drawing, with the charts unchanged: the time series views, Spatial X/Y and the EDF viewer share one frame on the shared time selection, with Play in the traces, Spatial X/Y, two-photon and EDF views; the Icephys tab and the NWB tables are rebuilt with their plots and data unchanged; the Figpack views share one job status; the raster, PSTH and aligned-to-trials views put their settings in accordion items that say what they are set to; the spectrogram moves with the other time views; the imaging, video and pose views, the default object view, Load in Python and Timeseries alignment follow. Fixed a stray "0" before unit names in the PSTH, ROIs labeled "Unit", an out-of-range bin count being ignored, and non-image datasets drawn as images in the Images view.
- A link that cannot be loaded (a missing file, an object the file does not have, a Dandiset that does not exist, or an embargoed one) now says what went wrong, with Try again and Report this or the embargo notice, instead of showing "Loading..." forever.
- Saved Neurosift v1 links (`?p=…`) are rewritten once at start-up by a tested module, `src/util/legacyUrl.ts`, which also fixes the v1 forms that broke before (`view:X/Y`, `view:PSTH`, `view:RasterPlot` and other v1 views, `?p=/openneuro`, `?p=/openneuro-dataset`, `?p=/avi`, and file URLs containing `&` or `#`). An end-to-end suite (`e2e/`, the Old Links workflow) loads saved links of every form against live data, and `docs/saved-links.md` lists them.

## October 21, 2026

- Removed annotations: the Annotations page, the annotation panels on dandiset, NWB and OpenNeuro pages, the home page's highlighted views, and the notebook and chat links built from annotations. They had not been used since mid-2025, and depended on the `neurosift-annotation-manager` service.
- Removed Neurosift jobs: the job manager client, the Neurosift API key and admin user management in Settings, and the views that only ran as jobs (MP4 Video for ImageSeries, Spike Density, which was already switched off, and the text letter-count demo). They depended on the `neurosift-job-manager` service and were unused. Figpack views, which use their own service, are unchanged.

## October 22, 2026

- Neurodata-types search on the DANDI and Ember pages uses an index built from the DANDI index and served by the DANDI-index job runner (`/api/neurodata-types-index`), refreshed nightly. The previous file at lindi.neurosift.org had not been updated since July 2025. It now covers 606 dandisets (was 408) and up to 200 files per dandiset (was 100); table-column types such as `VectorData` and `ElementIdentifiers` are no longer listed.

## October 13, 2026

- The Spectrogram view is now offered for any ElectricalSeries whose own name or containing group's name mentions LFP (or an uppercase "LF" or a `.lf` suffix, as in SpikeGLX LF streams), not only for objects under an "LFP" processing module. This covers acquired LFP such as iEEG stored outside `/processing`.
- zarrshadow, the package that writes the Zarr reference files Neurosift opens, is now called shadowzarr. Reference files named `.shadowzarr` or `.shadowzarr.json` are recognized, and so are files named `.zarrshadow` before the rename.

## October 12, 2026

- The DANDI-index job runner's `findDandisets({ semanticSearch })` ranks dandisets with the index's own embeddings, the same way as `semanticSortDandisets`, instead of calling the `neurosift-chat-agent-tools` Vercel service. It returns the top 20 and still honors `restrictToDandisets`.
- The NWB, dandiset, OpenNeuro dataset, SLP and video pages load about 63 kB less JavaScript: the Zarr reader is now fetched only when a Zarr file is opened.
- Browsers now revalidate the app's JavaScript chunks on each load. A chunk requested in the moments after a deploy could be answered with `index.html`, which browsers then reused for up to 4 hours, so the page that needed it failed to load until then.

## October 11, 2026

- DANDI semantic search on the DANDI page now queries the CatalystNeuro-hosted index service (`dandi-index.catalystneuro.com`) instead of the `neurosift-search` Vercel proxy, which is being retired.

## October 8, 2026

- Fixed the OpenNeuro dataset page and the OpenNeuro browser, which both failed to load after OpenNeuro changed its GraphQL API. Dataset file queries no longer ask for the removed `key` field, and dataset search uses the new `DatasetSearchInput` format. The same search fix is applied to the chat agent's OpenNeuro search tool.
- Pages and views now load on demand. The app used to ship as a single 8.6 MB JavaScript file that every page downloaded. Each page is now its own chunk, NWB and dataset file views load when they are opened, and Plotly, the NIfTI viewer, and the Blosc decoder load the first time they are needed. The home page downloads about 0.4 MB and the NWB page about 0.9 MB before rendering.
- A tab left open across a deploy reloads itself when it asks for a chunk from the previous build.
- An error in one view no longer blanks the whole app. Each page, each NWB tab and view, and each dataset file view is now inside an error boundary that shows the error in place with a "Try again" button and a "Report this" link, which opens a GitHub issue with the page URL and the error filled in.
- Errors are sent to the logging endpoint: render errors caught by a boundary, uncaught errors, and unhandled promise rejections. Each distinct error is sent once per page load, and presigned URL signatures are removed from the logged page URL.
- NWB files stored as Zarr can be opened by url. A Zarr store written by hdmf-zarr is read through its consolidated metadata, both Zarr v2, which every NWB Zarr asset on DANDI is today, and Zarr v3. A [zarrshadow](https://github.com/bendichter/zarrshadow) reference file for an HDF5 NWB file is read the same way, with range requests into the original file. Datasets that older versions of hdmf-zarr stored as Python pickles, and compound datasets of Zarr v2 stores, are listed but not read. Opening a Zarr asset from a dandiset's file list is not part of this change.

## October 6, 2026

- The DANDI-index job runner and index builders can get embeddings from another OpenAI-compatible provider that serves `text-embedding-3-large`, such as OpenRouter, by setting `OPENAI_BASE_URL` and `OPENAI_EMBEDDING_MODEL`. Defaults are unchanged.

## September 25, 2026

- DANDI semantic search now ranks dandisets by an embedding of all their searchable metadata (title, description, keywords, species, anatomy, approaches, measurement techniques, measured variables, contributors, funders, and related resources), so queries that combine a topic with a species or method, like "rat hippocampus tetrode recordings", return matching datasets.
- Fixed the DANDI-index job runner's script sandbox, which made every interface call other than `print` hang until the time limit. The interface now runs inside the sandbox with read access to the index data only.
- The job runner can serve HTTP (`HTTP_PORT`) with the same endpoints as neurosift-search, so clients no longer need PubNub. PubNub is now optional.

## September 4, 2026

- Released neurosift 0.2.16 on PyPI. The local file server started by `neurosift view-nwb` no longer exits on a request for a forbidden path or a directory, handles byte ranges correctly (clamped ranges, suffix ranges, 416 for unsatisfiable ones), answers HEAD requests, and listens on localhost only. `view-nwb` refuses zarr directories with a clear message and installs the server's npm dependencies only once.

## August 13, 2026

- Show a relative time axis instead of an empty plot when a TimeSeries has a NaN `starting_time`
- Added CONTRIBUTING.md with issue reporting and development guidelines

## August 5, 2026

- PSTH group legend now labels boolean and bigint group values instead of showing "?"

## March 13, 2026

- Show dataset chunking and compression in HDF5 view

## March 9, 2026

- Add LINDI LocalCache to generated Python scripts

## January 27, 2026

- Update NIfTI warning statement for files larger than 100 MB
- Standardize `NIFTI` naming to `NIfTI`

## November 24, 2025

- Added combined time controller for SpatialSeries view with editable duration/start time fields, zoom/pan buttons, and graphical time bar on a single horizontal line

## November 15, 2025

- Began implementation of /slp route for displaying SLEAP files

## November 14, 2025

- Support Figpack Pose Estimation generation and visualization

## November 13, 2025

- Added clickable links in Figpack job status displays that open runpack-admin pages in new browser tabs
- Implemented VideoViewer component for /video route with DANDI API authentication and S3 signed URL resolution

## November 12, 2025

- Added TimeIntervals support to Timeseries Alignment widget with single bar visualization
- Added NaN-aware time calculations for TimeIntervals (filters invalid values, uses max start time when stop times are NaN)
- Implemented Figpack Raster Plot visualization using Runpack worker API for distributed job processing
- Added useRunpackJob hook for managing Runpack API interactions with job submission, status checking, and result retrieval
- FigpackRasterPlotView now supports generating and displaying figpack raster plots in an iframe with job status tracking
- Added Figpack video preview plugin

## November 6, 2025

- Updated GitHub workflow to deploy to Cloudflare Pages instead of Vercel
- Remove "Notebook" panel in NWB main tab

## November 5, 2025

- Added neurosift-logs Cloudflare Worker for receiving and logging HTTP requests with CORS support
- Added client-side page load logging with rate limiting (logs sent to Cloudflare Worker)

## November 4, 2025

- Migrate to Cloudflare

## November 3, 2025

- Updated DANDI API endpoint from api-staging.dandiarchive.org to api.sandbox.dandiarchive.org

## October 3, 2025

- Support OptogeneticPulsesTable as a TimeIntervals type in addition to TimeIntervals. See https://github.com/flatironinstitute/neurosift/issues/355
- Fixed TimeIntervals visualization to use all distinct labels from the full dataset, ensuring consistent colors and positioning across different time ranges

## October 1, 2025

- Simplified DANDI semantic search implementation to use direct API call instead of job runner
- Fixed semantic search to display user-friendly error messages when API quota limits are exceeded, instead of silently showing empty results

## September 4, 2025

- Added script in index.html to automatically redirect from `/dandiset/` to `/ember-dandiset/` when referrer parameter contains 'ember' and always remove referrer parameter from URL

## August 19, 2025

- implemented neurosift-search service (nextjs)

## August 13, 2025

- Added job cancellation functionality to JobStatusHandler component with red "Cancel Job" button for running jobs
- Added continuous integration workflow to test neurosift Python package installation, NWB file creation with pynwb, and CLI functionality

## August 11, 2025

- Added redirect from /experimental-neurotile to /experimental-neurosift-tiles for URL compatibility
- Modified ExperimentalNeurosiftTilesPage to use zarr_url and path query parameters instead of example parameter, with examples landing page when parameters are not provided
- Modified ExperimentalNeurosiftTilesPage to dynamically fetch examples from neurosift-tiles catalog instead of hard-coding them

## August 1, 2025

- Added channel selection functionality to neurotile visualization with click-to-select interaction
- Implemented semitransparent yellow highlight overlay for selected channels in neurotile view
- Added mouse click handling in TimeScrollView3 to support channel selection based on Y-coordinate
- Enhanced neurotile rendering to display selected channel indicator with both fill and border highlighting

See [CHANGELOG_through_July_2025](./CHANGELOG_through_July_2025.md)
