import { Routes, Route } from "react-router-dom";
import { Layout } from "@/components/Layout";
import ReadingCoachPage from "@/pages/ReadingCoachPage/ReadingCoachPage";
import NotFoundPage from "@/pages/NotFoundPage/NotFoundPage";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<ReadingCoachPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
