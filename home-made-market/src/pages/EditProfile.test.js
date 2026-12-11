import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithApp } from "../testUtils";
import EditProfile from "./EditProfile";
import api from "../api";

jest.mock("../api", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn() },
}));

const shop = {
  _id: "s1",
  name: "Oman Perfumes",
  category: "Perfumes",
  whatsapp: "96899000987",
  latitude: 23.588,
  longitude: 58.3829,
};

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  localStorage.setItem("sellerToken", "tok");
  localStorage.setItem("sellerBusiness", JSON.stringify({ _id: "s1", name: "Oman Perfumes" }));
  api.get.mockResolvedValue({ data: shop });
});

test("loads the current details into the form", async () => {
  renderWithApp(<EditProfile />);
  expect(await screen.findByLabelText(/business name/i)).toHaveValue("Oman Perfumes");
  expect(screen.getByLabelText(/category/i)).toHaveValue("Perfumes");
  expect(screen.getByLabelText(/whatsapp number/i)).toHaveValue("96899000987");
  expect(api.get).toHaveBeenCalledWith("/businesses/s1");
});

test("saves the edited details and updates the saved shop name", async () => {
  api.put.mockResolvedValue({ data: { ...shop, name: "Oud House", category: "Skincare" } });
  const { store } = renderWithApp(<EditProfile />);

  const name = await screen.findByLabelText(/business name/i);
  userEvent.clear(name);
  userEvent.type(name, "Oud House");
  userEvent.selectOptions(screen.getByLabelText(/category/i), "Skincare");
  userEvent.click(screen.getByRole("button", { name: /save changes/i }));

  expect(await screen.findByRole("status")).toHaveTextContent(/saved/i);
  expect(api.put).toHaveBeenCalledWith(
    "/businesses/s1",
    expect.objectContaining({ name: "Oud House", category: "Skincare", whatsapp: "96899000987" })
  );
  expect(store.getState().auth.business.name).toBe("Oud House");
});

test("removing the location sends null coordinates", async () => {
  api.put.mockResolvedValue({ data: shop });
  renderWithApp(<EditProfile />);

  await screen.findByLabelText(/business name/i);
  userEvent.click(screen.getByRole("button", { name: /remove location/i }));
  userEvent.click(screen.getByRole("button", { name: /save changes/i }));

  await waitFor(() => expect(api.put).toHaveBeenCalled());
  expect(api.put.mock.calls[0][1]).toEqual(expect.objectContaining({ latitude: null, longitude: null }));
});

test("shows an error when saving fails", async () => {
  api.put.mockRejectedValue({ response: { status: 400 } });
  renderWithApp(<EditProfile />);
  await screen.findByLabelText(/business name/i);
  userEvent.click(screen.getByRole("button", { name: /save changes/i }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/could not save/i);
});
