import { useEffect, useState } from "react";

export function useDocuments() {
  const [documents, setDocuments] = useState([]);

  useEffect(() => {
    fetch("http://localhost:8000/documents")
      .then((res) => res.json())
      .then((data) => setDocuments(data))
      .catch((err) => console.error(err));
  }, []);

  return { documents };
}