import { useState } from "react";

export function useSelection() {
  const [selectedId, setSelectedId] = useState(null);

  function handleSelectMovie(id) {
    setSelectedId((prev) => (prev === id ? null : id));
  }

  function handleCloseMovie() {
    setSelectedId(null);
  }

  return { selectedId, handleSelectMovie, handleCloseMovie };
}
