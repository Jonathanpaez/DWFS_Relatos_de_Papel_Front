import { useCatalog } from "../hooks/useCatalog";

export default function Home() {
  const { books } = useCatalog();
  return <h1>Home: {books.length} libros</h1>;
}