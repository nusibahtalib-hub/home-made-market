import { Routes, Route } from "react-router-dom";
import { screen } from "@testing-library/react";
import { renderWithApp } from "../testUtils";
import ProtectedRoute from "./ProtectedRoute";

jest.mock("../api", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn() },
}));

const tree = (
  <Routes>
    <Route path="/seller/login" element={<p>LOGIN PAGE</p>} />
    <Route
      path="/seller/dashboard"
      element={
        <ProtectedRoute>
          <p>SECRET DASHBOARD</p>
        </ProtectedRoute>
      }
    />
  </Routes>
);

beforeEach(() => localStorage.clear());

test("sends a visitor without a token to the login page", () => {
  renderWithApp(tree, { route: "/seller/dashboard" });
  expect(screen.getByText("LOGIN PAGE")).toBeInTheDocument();
  expect(screen.queryByText("SECRET DASHBOARD")).not.toBeInTheDocument();
});

test("lets a logged-in seller through", () => {
  localStorage.setItem("sellerToken", "abc");
  localStorage.setItem("sellerBusiness", JSON.stringify({ _id: "1", name: "Shop" }));
  // the auth slice reads localStorage when the store is created
  renderWithApp(tree, { route: "/seller/dashboard" });
  expect(screen.getByText("SECRET DASHBOARD")).toBeInTheDocument();
});
