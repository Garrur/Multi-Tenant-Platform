import { useState, useCallback } from 'react';

/**
 * usePagination — manages page state for offset pagination.
 */
export function usePagination(defaultLimit = 20) {
  const [page,  setPage]  = useState(1);
  const [limit, setLimit] = useState(defaultLimit);
  return {
    page, limit,
    setPage,
    reset: () => setPage(1),
    params: { page, limit },
  };
}

/**
 * useToast — simple ephemeral toast state.
 */
export function useToast() {
  const [toast, setToast] = useState(null);
  const show = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);
  return { toast, show };
}

/**
 * useDisclosure — open/close modal state.
 */
export function useDisclosure() {
  const [isOpen, setIsOpen] = useState(false);
  return {
    isOpen,
    open:  () => setIsOpen(true),
    close: () => setIsOpen(false),
    toggle: () => setIsOpen((v) => !v),
  };
}
