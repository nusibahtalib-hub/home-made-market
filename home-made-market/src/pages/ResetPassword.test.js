import { Routes, Route } from "react-router-dom";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithApp } from "../testUtils";
import ResetPassword from "./ResetPassword";
import api from "../api";

jest.mock("../api", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn() },
}));

const tree = (
  <Routes>
    <Route path="/seller/reset-password/:token" element={<ResetPassword />} />
  </Routes>
);
const open = () => renderWithApp(tree, { route: "/seller/reset-password/tok123" });

const submit = (password, confirm = password) => {
  userEvent.type(screen.getByLabelText("New password"), password);
  userEvent.type(screen.getByLabelText("Confirm password"), confirm);
  userEvent.click(screen.getByRole("button", { name: /save new password/i }));
};

beforeEach(() => jest.clearAllMocks());

test("sends the token from the link with the new password and shows success", async () => {
  api.post.mockResolvedValue({ data: { ok: true } });
  open();
  submit("brand-new-pass");

  expect(await screen.findByRole("status")).toHaveTextContent(/password was changed/i);
  expect(api.post).toHaveBeenCalledWith("/sellers/reset-password", {
    token: "tok123",
    password: "brand-new-pass",
  });
  expect(screen.getByRole("link", { name: /go to login/i })).toHaveAttribute("href", "/seller/login");
});

test("rejects passwords that do not match without calling the server", () => {
  open();
  submit("brand-new-pass", "different-pass");
  expect(screen.getByRole("alert")).toHaveTextContent(/do not match/i);
  expect(api.post).not.toHaveBeenCalled();
});

test("rejects a password shorter than 8 characters without calling the server", () => {
  open();
  submit("short");
  expect(screen.getByRole("alert")).toHaveTextContent(/at least 8 characters/i);
  expect(api.post).not.toHaveBeenCalled();
});

test("an expired link offers to request a new one", async () => {
  api.post.mockRejectedValue({ response: { status: 400, data: { code: "invalid_token" } } });
  open();
  submit("brand-new-pass");
  expect(await screen.findByRole("alert")).toHaveTextContent(/invalid or has expired/i);
  expect(screen.getByRole("link", { name: /request a new link/i })).toHaveAttribute(
    "href",
    "/seller/forgot-password"
  );
});

test("shows a generic error when the server is unreachable", async () => {
  api.post.mockRejectedValue(new Error("Network Error"));
  open();
  submit("brand-new-pass");
  expect(await screen.findByRole("alert")).toHaveTextContent(/something went wrong/i);
});
