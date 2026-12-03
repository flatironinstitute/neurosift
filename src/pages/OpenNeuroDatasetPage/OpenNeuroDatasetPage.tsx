import { FunctionComponent, useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import ResponsiveLayout from "@components/ResponsiveLayout";
import { addRecentDataset } from "../util/recentDatasets";
import OpenNeuroDatasetOverview from "./OpenNeuroDatasetOverview";
import { DatasetFile } from "../common/DatasetWorkspace/plugins/pluginInterface";
import DatasetWorkspace from "../common/DatasetWorkspace/DatasetWorkspace";
import useRegisterOpenNeuroAIComponent from "./useRegisterOpenNeuroAIComponent";
import { OpenNeuroDatasetInfo } from "./types";
import {
  fetchAllFiles,
  fetchDatasetInfo,
  fetchDirectoryFiles,
} from "./openNeuroApi";
import { listedFileSearch } from "../common/DatasetWorkspace/fileSearch";
import ViewError from "@components/ViewError/ViewError";
import { EmptyState, LoadingState } from "@ui";

type OpenNeuroDatasetPageProps = {
  width: number;
  height: number;
  datasetId?: string;
};

const OpenNeuroDatasetPage: FunctionComponent<OpenNeuroDatasetPageProps> = ({
  width,
  height,
  datasetId: datasetIdProp,
}) => {
  const { datasetId: datasetIdFromParams, version } = useParams();
  const datasetId = datasetIdProp || datasetIdFromParams;
  const [searchParams] = useSearchParams();
  const [datasetInfo, setDatasetInfo] = useState<OpenNeuroDatasetInfo | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!datasetId) return;

    const fetchData = async () => {
      try {
        setLoading(true);
        const info = await fetchDatasetInfo(datasetId, version);
        setDatasetInfo(info);
        setError(null);
        // Add to recent datasets
        addRecentDataset("OpenNeuro", info.id);
      } catch (err) {
        console.error("Error fetching dataset:", err);
        setError(err instanceof Error ? err.message : "Failed to load dataset");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [datasetId, version]);

  const snapshotTag = datasetInfo?.snapshot.tag;
  // The whole snapshot's files, listed once, for the Files filter and for links to filtered files.
  const listAll = useMemo(() => {
    if (!datasetId || !snapshotTag) return undefined;
    let all: Promise<DatasetFile[]> | undefined;
    return () => {
      all ??= fetchAllFiles(datasetId, snapshotTag).catch((error) => {
        all = undefined;
        throw error;
      });
      return all;
    };
  }, [datasetId, snapshotTag]);
  const fileSearch = useMemo(
    () => (listAll ? listedFileSearch(listAll) : undefined),
    [listAll],
  );

  const loadFileFromPath = useMemo(
    () =>
      async (
        filePath: string,
        parentId: string,
      ): Promise<DatasetFile | null> => {
        if (!datasetId || !snapshotTag || !listAll) return null;
        try {
          const files = await fetchDirectoryFiles(datasetId, snapshotTag, {
            id: parentId,
            filepath: "",
          });
          const fileName = filePath.split("/").pop();
          const matchingFile = files.find((f) => f.filename === fileName);
          if (matchingFile) return { ...matchingFile, filepath: filePath };
          // A file opened from the filter has no parent tree id, so look it up by path.
          const all = await listAll();
          return all.find((f) => f.filepath === filePath) ?? null;
        } catch (error) {
          console.error("Error loading file:", error);
          return null;
        }
      },
    [datasetId, snapshotTag, listAll],
  );

  const fetchDirectory = useMemo(
    () =>
      async (parent: DatasetFile): Promise<DatasetFile[]> => {
        if (!datasetId || !snapshotTag) return [];
        return fetchDirectoryFiles(datasetId, snapshotTag, parent);
      },
    [datasetId, snapshotTag],
  );

  // Register AI component
  useRegisterOpenNeuroAIComponent({
    datasetInfo,
    error,
    loading,
  });

  if (loading)
    return <LoadingState label="Loading the dataset" phase="loading" />;
  if (error) return <ViewError what="this dataset" error={error} />;
  if (!datasetInfo)
    return (
      <EmptyState title="No dataset found">
        {`OpenNeuro has no dataset called ${datasetId}.`}
      </EmptyState>
    );

  const initialSplitterPosition = Math.max(300, Math.min(450, width / 3));
  const tabFilePath = searchParams.get("tab");

  return (
    <ResponsiveLayout
      width={width}
      height={height}
      initialSplitterPosition={initialSplitterPosition}
      mobileBreakpoint={768}
    >
      <OpenNeuroDatasetOverview
        width={0}
        height={0}
        datasetInfo={datasetInfo}
      />
      <DatasetWorkspace
        width={0}
        height={0}
        topLevelFiles={datasetInfo.snapshot.files}
        initialTab={tabFilePath}
        loadFileFromPath={loadFileFromPath}
        fetchDirectory={fetchDirectory}
        fileSearch={fileSearch}
      />
    </ResponsiveLayout>
  );
};

export default OpenNeuroDatasetPage;
