import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithApp } from "../testUtils";
import ForgotPassword from "./ForgotPassword";
import api from "../api";

jest.mock("../api", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn() },
}));

beforeEach(() => jest.clearAllMocks());

const send = (email) => {
  userEvent.type(screen.getByLabelText(/email/i), email);
  userEvent.click(screen.getByRole("button", { name: /send reset link/i }));
};

test("sends the email and shows the same neutral message", async () => {
  api.post.mockResolvedValue({ data: { ok: true } });
  renderWithApp(<ForgotPassword />);
  send("seller@example.com");

  expect(await screen.findByRole("status")).toHaveTextContent(/if this email is registered/i);
  expect(api.post).toHaveBeenCalledWith("/sellers/forgot-password", { email: "seller@example.com" });
});

test("shows an error when the server is unreachable", async () => {
  api.post.mockRejectedValue(new Error("Network Error"));
  renderWithApp(<ForgotPassword />);
  send("seller@example.com");
  expect(await screen.findByRole("alert")).toHaveTextContent(/something went wrong/i);
});

test("has a link back to the login page", () => {
  renderWithApp(<ForgotPassword />);
  expect(screen.getByRole("link", { name: /back to login/i })).toHaveAttribute("href", "/seller/login");
});
