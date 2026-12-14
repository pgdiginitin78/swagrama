import { useCallback, useEffect, useRef, useState } from "react";
import { SearchAdminPatients } from "../../../../services/adminDashboard/AdminDashboardServices";

export const toSearchOption = (val) => {
  const clean = String(val ?? "").trim();
  return clean ? { id: `q-${clean}`, value: clean, label: clean } : null;
};

export const resolveSearchValue = (formValue, typedValue) => {
  const typed = String(typedValue || "").trim();
  if (typed) return typed;
  if (typeof formValue === "string") return formValue.trim();
  return String(formValue?.value ?? formValue?.label ?? "").trim();
};

/**
 * Provides debounced keyword-based backend lookup for Admin SearchDropdown fields.
 */
export const useAdminKeywordSearch = ({
  scope = "all",
  clinicId = 5,
  subjectPlural = "patients",
  emptyHint = "Type patient name or mobile...",
} = {}) => {
  const [searchOptions, setSearchOptions] = useState([]);
  const [searching, setSearching] = useState(false);
  const typedSearchRef = useRef("");
  const timerRef = useRef(null);
  const reqIdRef = useRef(0);

  const cancelPendingSearch = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    reqIdRef.current += 1;
    setSearching(false);
  }, []);

  const clearSearchOptions = useCallback(() => {
    typedSearchRef.current = "";
    cancelPendingSearch();
    setSearchOptions([]);
  }, [cancelPendingSearch]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleSearchInputChange = useCallback(
    (inputVal, meta) => {
      const action = meta?.action;
      if (action === "input-change") {
        const text = String(inputVal ?? "");
        typedSearchRef.current = text;
        const trimmed = text.trim();

        cancelPendingSearch();
        const reqId = reqIdRef.current;

        if (!trimmed) {
          setSearchOptions([]);
          return;
        }

        setSearching(true);
        timerRef.current = setTimeout(async () => {
          try {
            const res = await SearchAdminPatients(clinicId, trimmed, scope);
            if (reqId !== reqIdRef.current) return;
            const raw = Array.isArray(res?.data?.data)
              ? res.data.data
              : Array.isArray(res?.data)
                ? res.data
                : [];
            const mapped = raw
              .map((item) => {
                const val = String(item?.value ?? item?.patientName ?? "").trim();
                const lbl = String(item?.label ?? val).trim();
                if (!val || !lbl) return null;
                return {
                  id: item?.patientId ?? item?.id ?? val,
                  value: val,
                  label: lbl,
                };
              })
              .filter(Boolean);
            setSearchOptions(mapped);
          } catch {
            if (reqId === reqIdRef.current) {
              setSearchOptions([]);
            }
          } finally {
            if (reqId === reqIdRef.current) {
              setSearching(false);
            }
          }
        }, 280);
      } else if (action === "set-value") {
        typedSearchRef.current = "";
        cancelPendingSearch();
      }
    },
    [cancelPendingSearch, clinicId, scope],
  );

  const noOptionsMessage = useCallback(
    ({ inputValue }) => {
      if (searching) return `Searching ${subjectPlural}...`;
      if (String(inputValue || "").trim()) {
        return `No matching ${subjectPlural} found`;
      }
      return emptyHint;
    },
    [searching, subjectPlural, emptyHint],
  );

  return {
    searchOptions,
    searching,
    typedSearchRef,
    noOptionsMessage,
    handleSearchInputChange,
    cancelPendingSearch,
    clearSearchOptions,
  };
};
