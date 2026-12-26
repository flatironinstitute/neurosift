# Changes

## December 26, 2026

- The NIfTI viewer uses NiiVue 1.0 (`@niivue/niivue` 1.0.0-rc.355 from npm) instead of a vendored 0.51 build, so the `niivue_dist` git submodule is gone. Toggling "per-volume contrast" no longer reloads the volume, and the viewer frees its GPU resources when closed. The viewer also no longer shows a horizontal scroll bar at every window width.

## December 4, 2026

- The NWB page overview now shows the file's path in its dandiset (for example `sub-457841/sub-457841_ses-20190920T095938_obj-15smnjp_image+ophys.nwb`) above the dandiset information, looked up from the DANDI asset id in the url. For other urls it shows the file name from the url. Previously the file name was lost once a file was opened from a dandiset.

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
