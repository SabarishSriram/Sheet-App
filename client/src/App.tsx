import { Route, Routes } from "react-router-dom";
import Research from "./pages/Research";
import Publication from "./pages/Publication";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Research />} />
      <Route path="/publication" element={<Publication />} />
    </Routes>
  );
}

export default App;
