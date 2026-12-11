import { Routes, Route } from "react-router-dom";
import { screen } from "@testing-library/react";
import { renderWithApp } from "../testUtils";
import CategoryPage from "./CategoryPage";
import api from "../api";

jest.mock("../api", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn() },
}));

const tree = (
  <Routes>
    <Route path="/category/:name" element={<CategoryPage />} />
  </Routes>
);

beforeEach(() => jest.clearAllMocks());

test("lists the shops of the category, each linking to its store page", async () => {
  api.get.mockResolvedValue({
    data: [
      { _id: "a1", name: "Home Cakes", category: "Desserts" },
      { _id: "b2", name: "Halwa House", category: "Desserts" },
    ],
  });
  renderWithApp(tree, { route: "/category/Desserts" });

  expect(await screen.findByRole("heading", { name: "Desserts" })).toBeInTheDocument();
  expect(api.get).toHaveBeenCalledWith("/businesses", { params: { category: "Desserts" } });
  expect(screen.getByRole("link", { name: /home cakes/i })).toHaveAttribute("href", "/store/a1");
  expect(screen.getByRole("link", { name: /halwa house/i })).toHaveAttribute("href", "/store/b2");
});

test("works with a category name that contains a space", async () => {
  api.get.mockResolvedValue({ data: [] });
  renderWithApp(tree, { route: `/category/${encodeURIComponent("Home cooking")}` });
  expect(await screen.findByRole("heading", { name: "Home cooking" })).toBeInTheDocument();
  expect(api.get).toHaveBeenCalledWith("/businesses", { params: { category: "Home cooking" } });
});

test("shows a friendly message when the category has no shops", async () => {
  api.get.mockResolvedValue({ data: [] });
  renderWithApp(tree, { route: "/category/Skincare" });
  expect(await screen.findByText(/no shops in this category yet/i)).toBeInTheDocument();
});

test("shows not-found for an unknown category without calling the server", () => {
  renderWithApp(tree, { route: "/category/Cars" });
  expect(screen.getByRole("alert")).toHaveTextContent(/does not exist/i);
  expect(api.get).not.toHaveBeenCalled();
});

test("shows an error when the server fails", async () => {
  api.get.mockRejectedValue(new Error("Network Error"));
  renderWithApp(tree, { route: "/category/Perfumes" });
  expect(await screen.findByRole("alert")).toHaveTextContent(/could not load the shops/i);
});
