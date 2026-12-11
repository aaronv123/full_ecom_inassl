import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../api.js";

function announce(message) {
  window.dispatchEvent(new CustomEvent("shopbyte-notice", { detail: message }));
}

export function useCrudResource(path) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setItems(await apiRequest(path));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    let active = true;
    apiRequest(path)
      .then((result) => {
        if (active) setItems(result);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [path]);

  const create = useCallback(
    async (values) => {
      const item = await apiRequest(path, { method: "POST", body: values });
      await load();
      announce("Record created.");
      return item;
    },
    [load, path]
  );

  const update = useCallback(
    async (id, values) => {
      const item = await apiRequest(`${path}/${id}`, { method: "PUT", body: values });
      await load();
      announce("Changes saved.");
      return item;
    },
    [load, path]
  );

  const remove = useCallback(
    async (id) => {
      await apiRequest(`${path}/${id}`, { method: "DELETE" });
      await load();
      announce("Record deleted.");
    },
    [load, path]
  );

  return { items, loading, error, setError, create, update, remove, refresh: load };
}
