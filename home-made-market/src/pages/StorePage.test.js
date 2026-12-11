import { Routes, Route } from "react-router-dom";
import { screen } from "@testing-library/react";
import { renderWithApp } from "../testUtils";
import StorePage from "./StorePage";
import api from "../api";

jest.mock("../api", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn() },
  imgSrc: (p) => (p ? `http://localhost:5000${p}` : null),
}));

const tree = (
  <Routes>
    <Route path="/store/:id" element={<StorePage />} />
  </Routes>
);

beforeEach(() => jest.clearAllMocks());

test("shows the shop details, products and a WhatsApp link", async () => {
  api.get.mockResolvedValue({
    data: {
      _id: "abc",
      name: "Oman Perfumes",
      category: "Perfumes",
      whatsapp: "99000987", // local 8-digit number
      description: "Fine oud and bakhoor",
      products: [{ _id: "p1", name: "Oud oil", price: 12.5 }],
    },
  });
  renderWithApp(tree, { route: "/store/abc" });

  expect(await screen.findByRole("heading", { name: "Oman Perfumes" })).toBeInTheDocument();
  expect(screen.getByText("Fine oud and bakhoor")).toBeInTheDocument();
  expect(screen.getByText("Oud oil")).toBeInTheDocument();
  expect(api.get).toHaveBeenCalledWith("/businesses/abc");

  /* The 968 country code is added to local numbers */
  const wa = screen.getByRole("link", { name: /whatsapp/i });
  expect(wa).toHaveAttribute("href", expect.stringContaining("96899000987"));
});

test("tells the visitor when the shop has no products or description", async () => {
  api.get.mockResolvedValue({
    data: { _id: "abc", name: "New Shop", category: "Desserts", whatsapp: "99000987", products: [] },
  });
  renderWithApp(tree, { route: "/store/abc" });
  expect(await screen.findByText(/no products have been added yet/i)).toBeInTheDocument();
  expect(screen.getByText(/has not added a description yet/i)).toBeInTheDocument();
});

test("shows a not-found message for an unknown shop", async () => {
  api.get.mockRejectedValue({ response: { status: 404 } });
  renderWithApp(tree, { route: "/store/zzz" });
  expect(await screen.findByRole("alert")).toHaveTextContent(/does not exist/i);
});

test("shows the shop photo and product photos", async () => {
  api.get.mockResolvedValue({
    data: {
      _id: "abc",
      name: "Oman Perfumes",
      category: "Perfumes",
      whatsapp: "99000987",
      image: "/uploads/shop.png",
      products: [{ _id: "p1", name: "Oud oil", price: 5, image: "/uploads/oud.png" }],
    },
  });
  renderWithApp(tree, { route: "/store/abc" });

  const shopImg = await screen.findByRole("img", { name: "Oman Perfumes" });
  expect(shopImg).toHaveAttribute("src", "http://localhost:5000/uploads/shop.png");
  expect(screen.getByRole("img", { name: "Oud oil" })).toHaveAttribute(
    "src",
    "http://localhost:5000/uploads/oud.png"
  );
});

test("shows no image element when the shop has no photos", async () => {
  api.get.mockResolvedValue({
    data: { _id: "abc", name: "New Shop", category: "Desserts", whatsapp: "99000987", products: [{ _id: "p1", name: "Halwa" }] },
  });
  renderWithApp(tree, { route: "/store/abc" });
  await screen.findByRole("heading", { name: "New Shop" });
  expect(screen.queryByRole("img")).not.toBeInTheDocument();
});
