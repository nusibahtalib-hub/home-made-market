import { useState } from "react";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithApp } from "../testUtils";
import ImageUploader from "./ImageUploader";
import api from "../api";

jest.mock("../api", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn() },
  imgSrc: (p) => (p ? `http://localhost:5000${p}` : null),
}));

function Harness({ start = "" }) {
  const [value, setValue] = useState(start);
  return <ImageUploader label="Shop photo" alt="My shop" value={value} onChange={setValue} />;
}

const png = (size = 10) => new File([new Uint8Array(size)], "a.png", { type: "image/png" });

beforeEach(() => jest.clearAllMocks());

test("uploads the chosen image and shows a preview", async () => {
  api.post.mockResolvedValue({ data: { url: "/uploads/abc.png" } });
  renderWithApp(<Harness />);

  userEvent.upload(screen.getByLabelText("Shop photo"), png());

  const img = await screen.findByRole("img", { name: "My shop" });
  expect(img).toHaveAttribute("src", "http://localhost:5000/uploads/abc.png");
  expect(api.post).toHaveBeenCalledWith("/uploads", expect.any(FormData));
});

test("rejects a file that is not a JPG, PNG or WebP without calling the server", () => {
  renderWithApp(<Harness />);
  userEvent.upload(screen.getByLabelText("Shop photo"), new File(["hi"], "notes.txt", { type: "text/plain" }));
  expect(screen.getByRole("alert")).toHaveTextContent(/JPG, PNG or WebP/i);
  expect(api.post).not.toHaveBeenCalled();
});

test("rejects an image larger than 2 MB without calling the server", () => {
  renderWithApp(<Harness />);
  userEvent.upload(screen.getByLabelText("Shop photo"), png(3 * 1024 * 1024));
  expect(screen.getByRole("alert")).toHaveTextContent(/2 MB/i);
  expect(api.post).not.toHaveBeenCalled();
});

test("shows an error when the upload fails", async () => {
  api.post.mockRejectedValue(new Error("Network Error"));
  renderWithApp(<Harness />);
  userEvent.upload(screen.getByLabelText("Shop photo"), png());
  expect(await screen.findByRole("alert")).toHaveTextContent(/upload failed/i);
});

test("the remove button clears the image", () => {
  renderWithApp(<Harness start="/uploads/abc.png" />);
  expect(screen.getByRole("img", { name: "My shop" })).toBeInTheDocument();
  userEvent.click(screen.getByRole("button", { name: /remove image/i }));
  expect(screen.queryByRole("img")).not.toBeInTheDocument();
});
