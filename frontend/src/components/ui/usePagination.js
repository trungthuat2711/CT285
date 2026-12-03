import { useEffect, useMemo, useState } from 'react';

export function usePagination(items, resetKey = '') {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(page, pageCount);

  useEffect(() => setPage(1), [resetKey]);
  useEffect(() => {
    if (page !== currentPage) setPage(currentPage);
  }, [page, currentPage]);

  const pagedItems = useMemo(
    () => items.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [items, currentPage, pageSize]
  );

  return {
    items: pagedItems,
    page: currentPage,
    pageSize,
    pageCount,
    total: items.length,
    setPage,
    setPageSize: (size) => {
      setPageSize(Number(size));
      setPage(1);
    }
  };
}
