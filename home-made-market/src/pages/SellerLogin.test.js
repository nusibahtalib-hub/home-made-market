import { Routes, Route } from "react-router-dom";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithApp } from "../testUtils";
import SellerLogin from "./SellerLogin";
import api from "../api";

jest.mock("../api", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn() },
}));

const tree = (
  <Routes>
    <Route path="/seller/login" element={<SellerLogin />} />
    <Route path="/seller/dashboard" element={<p>DASHBOARD</p>} />
  </Routes>
);

const fill = (email, password) => {
  userEvent.type(screen.getByLabelText(/email/i), email);
  userEvent.type(screen.getByLabelText(/password/i), password);
  userEvent.click(screen.getByRole("button", { name: /log in/i }));
};

beforeEach(() => {
  localStorage.clear();
  jest.clearAllMocks();
});

test("shows an error for a wrong email or password", async () => {
  api.post.mockRejectedValue({ response: { status: 401 } });
  renderWithApp(tree, { route: "/seller/login" });
  fill("seller@example.com", "wrongpass1");
  expect(await screen.findByRole("alert")).toHaveTextContent(/wrong email or password/i);
  expect(screen.queryByText("DASHBOARD")).not.toBeInTheDocument();
});

test("shows a generic error when the server is down", async () => {
  api.post.mockRejectedValue(new Error("Network Error"));
  renderWithApp(tree, { route: "/seller/login" });
  fill("seller@example.com", "password123");
  expect(await screen.findByRole("alert")).toHaveTextContent(/something went wrong/i);
});

test("a successful login saves the token and opens the dashboard", async () => {
  api.post.mockResolvedValue({
    data: { token: "tok123", business: { _id: "1", name: "Oman Perfumes" } },
  });
  renderWithApp(tree, { route: "/seller/login" });
  fill("seller@example.com", "password123");

  await waitFor(() => expect(screen.getByText("DASHBOARD")).toBeInTheDocument());
  expect(api.post).toHaveBeenCalledWith("/sellers/login", {
    email: "seller@example.com",
    password: "password123",
  });
  expect(localStorage.getItem("sellerToken")).toBe("tok123");
});

test("a seller who is already logged in skips the login form", () => {
  localStorage.setItem("sellerToken", "abc");
  localStorage.setItem("sellerBusiness", JSON.stringify({ _id: "1", name: "Shop" }));
  renderWithApp(tree, { route: "/seller/login" });
  expect(screen.getByText("DASHBOARD")).toBeInTheDocument();
});
