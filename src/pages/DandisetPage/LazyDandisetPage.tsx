import {
  FunctionComponent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Checkbox, LoadingState } from "@ui";
import { addRecentDataset } from "../util/recentDatasets";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import ResponsiveLayout from "@components/ResponsiveLayout";
import { ChatDock } from "@shared/chat/ChatDock";
import { PAGE_MIN_WIDTH } from "@shared/chat/chatWidth";
import KeyRefusedFrame from "./KeyRefusedFrame";
import DatasetWorkspace from "../common/DatasetWorkspace/DatasetWorkspace";
import { DatasetFile } from "../common/DatasetWorkspace/plugins/pluginInterface";
import DandisetOverview from "./DandisetOverview";
import { useDandisetVersionInfo } from "./useDandisetVersionInfo";
import DandisetError from "./DandisetError";
import { useDandisetResult } from "./useQueryDandiset";
import useLazyDandisetPaths from "./hooks/useLazyDandisetPaths";
import useRegisterAIComponent from "./useRegisterAIComponent";

type LazyDandisetPageProps = {
  width: number;
  height: number;
  dandisetId?: string;
};

const LazyDandisetPage: FunctionComponent<LazyDandisetPageProps> = ({
  width,
  height,
  dandisetId: propDandisetId,
}) => {
  const navigate = useNavigate();
  const { dandisetId: urlDandisetId } = useParams();
  const [searchParams] = useSearchParams();
  const effectiveDandisetId = propDandisetId || urlDandisetId;

  useEffect(() => {
    if (effectiveDandisetId) addRecentDataset("DANDI", effectiveDandisetId);
  }, [effectiveDandisetId]);
  const staging = false;

  // Query the dandiset info
  const {
    dandiset: dandisetResponse,
    failure,
    keyRefusedUrl,
  } = useDandisetResult(effectiveDandisetId, staging, false);
  const dandisetVersion = searchParams.get("dandisetVersion") || "";
  const dandisetVersionInfo = useDandisetVersionInfo(
    effectiveDandisetId,
    dandisetVersion || "",
    staging,
    dandisetResponse || null,
    false,
  );

  // State for NWB files filter
  const [nwbFilesOnly, setNwbFilesOnly] = useState(false);
  // Sift AI widens only as far as leaves the overview its width and the files list 320px.
  const [overviewWidth, setOverviewWidth] = useState(0);

  // Use lazy loading hook
  const {
    topLevelFiles,
    loadFileFromPath,
    fetchDirectory,
    fetchFolder,
    search,
    loading,
  } = useLazyDandisetPaths(
    effectiveDandisetId,
    dandisetVersionInfo,
    staging,
    nwbFilesOnly,
  );

  // Special handler for NWB files
  const specialOpenFileHandler = useCallback(
    (file: DatasetFile) => {
      if (file.filepath.endsWith(".nwb")) {
        navigate(
          `/nwb?url=${file.urls[0]}&dandisetId=${effectiveDandisetId}&dandisetVersion=${dandisetVersionInfo?.version}`,
        );
        return true;
      }
      return false;
    },
    [effectiveDandisetId, dandisetVersionInfo, navigate],
  );

  // Controls for the main tab
  const mainTabAdditionalControls = (
    <Checkbox
      label="Show NWB files only"
      checked={nwbFilesOnly}
      onChange={setNwbFilesOnly}
    />
  );

  const initialTabId = searchParams.get("tab");

  // Register AI component
  useRegisterAIComponent({
    dandisetId: effectiveDandisetId,
    dandisetVersionInfo,
    nwbFilesOwnlyControlVisible: true,
  });

  const availableVersions = useMemo(() => {
    if (!dandisetResponse) return [];
    const versions: { version: string; label: string }[] = [];
    if (dandisetResponse.most_recent_published_version) {
      const v = dandisetResponse.most_recent_published_version.version;
      versions.push({ version: v, label: v });
    }
    if (dandisetResponse.draft_version) {
      versions.push({ version: "draft", label: "draft (latest)" });
    }
    return versions;
  }, [dandisetResponse]);

  const handleVersionChange = useCallback(
    (version: string) => {
      const newParams = new URLSearchParams(searchParams);
      newParams.set("dandisetVersion", version);
      navigate(`?${newParams.toString()}`, { replace: true });
    },
    [navigate, searchParams],
  );

  if (failure && effectiveDandisetId) {
    return <DandisetError dandisetId={effectiveDandisetId} failure={failure} />;
  }
  if (loading || !dandisetResponse || !dandisetVersionInfo) {
    return <LoadingState label="Loading the Dandiset" phase="loading" />;
  }

  const initialSplitterPosition = Math.max(500, Math.min(650, (width * 2) / 5));

  return (
    <KeyRefusedFrame url={keyRefusedUrl} height={height}>
      {(pageHeight) => (
        <ChatDock
          width={width}
          dandisetId={dandisetVersionInfo.dandiset.identifier}
          version={dandisetVersionInfo.version}
          pageMinWidth={overviewWidth + PAGE_MIN_WIDTH}
        >
          {(pageWidth) => (
            <ResponsiveLayout
              width={pageWidth}
              height={pageHeight}
              initialSplitterPosition={initialSplitterPosition}
              mobileBreakpoint={768}
              onLeftWidthChange={setOverviewWidth}
            >
              <DandisetOverview
                width={0}
                height={0}
                dandisetVersionInfo={dandisetVersionInfo}
                availableVersions={availableVersions}
                onVersionChange={handleVersionChange}
              />
              <DatasetWorkspace
                width={0}
                height={0}
                topLevelFiles={topLevelFiles}
                initialTab={initialTabId}
                loadFileFromPath={loadFileFromPath}
                fetchDirectory={fetchDirectory}
                fetchFolder={fetchFolder}
                fileSearch={search}
                specialOpenFileHandler={specialOpenFileHandler}
                mainTabAdditionalControls={mainTabAdditionalControls}
              />
            </ResponsiveLayout>
          )}
        </ChatDock>
      )}
    </KeyRefusedFrame>
  );
};

export default LazyDandisetPage;
