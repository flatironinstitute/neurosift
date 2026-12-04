import { useEffect, useState } from "react";
import { getHdf5DatasetData } from "@hdf5Interface";

/** The table's id column, as text; undefined until read or when the table has none. */
export const useRoiIds = (nwbUrl: string, tablePath: string) => {
  const [loaded, setLoaded] = useState<{ key: string; ids: string[] }>();
  const key = `${nwbUrl}|${tablePath}`;
  useEffect(() => {
    let canceled = false;
    getHdf5DatasetData(nwbUrl, `${tablePath}/id`, {})
      .then((data) => {
        if (canceled || !data) return;
        const ids = Array.from(data as ArrayLike<number | bigint>, String);
        setLoaded({ key: `${nwbUrl}|${tablePath}`, ids });
      })
      .catch(() => {
        // Without ids, ROIs go by their row number.
      });
    return () => {
      canceled = true;
    };
  }, [nwbUrl, tablePath]);
  return loaded?.key === key ? loaded.ids : undefined;
};

/** An ROI's id from the table, or its row number when there is no id column. */
export const roiId = (ids: string[] | undefined, roi: number) =>
  ids?.[roi] ?? String(roi);
