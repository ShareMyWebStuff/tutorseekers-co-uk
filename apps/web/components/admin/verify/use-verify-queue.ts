"use client";

import { useMemo, useState } from "react";

export function useVerifyQueue<T>(initialItems: T[]) {
  const [items, setItems] = useState<T[]>(initialItems);
  const [currentIndex, setCurrentIndex] = useState(0);

  const safeIndex = useMemo(() => {
    if (items.length === 0) {
      return 0;
    }

    if (currentIndex < 0) {
      return 0;
    }

    if (currentIndex >= items.length) {
      return items.length - 1;
    }

    return currentIndex;
  }, [currentIndex, items.length]);

  const currentItem = items.length > 0 ? items[safeIndex] : null;
  const canGoPrevious = items.length > 0 && safeIndex > 0;
  const canGoNext = items.length > 0 && safeIndex < items.length - 1;

  function goPrevious() {
    if (!canGoPrevious) {
      return;
    }
    setCurrentIndex((previous) => Math.max(previous - 1, 0));
  }

  function goNext() {
    if (!canGoNext) {
      return;
    }
    setCurrentIndex((previous) => Math.min(previous + 1, items.length - 1));
  }

  function removeCurrentItem() {
    if (!currentItem) {
      return;
    }

    setItems((previousItems) => {
      const nextItems = previousItems.filter((_, index) => index !== safeIndex);
      const nextIndex =
        nextItems.length === 0 ? 0 : safeIndex >= nextItems.length ? nextItems.length - 1 : safeIndex;
      setCurrentIndex(nextIndex);
      return nextItems;
    });
  }

  return {
    items,
    currentItem,
    currentIndex: safeIndex,
    canGoPrevious,
    canGoNext,
    goPrevious,
    goNext,
    removeCurrentItem
  };
}

