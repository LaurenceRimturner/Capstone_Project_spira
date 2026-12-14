import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import EntryTypePicker from "../components/EntryTypePicker/EntryTypePicker";

test("the grid shows a button with icon and label for Eintrag and Termin", () => {
  render(<EntryTypePicker onSelect={vi.fn()} onCancel={vi.fn()} />);

  const entryButton = screen.getByRole("button", { name: "Eintrag" });
  const appointmentButton = screen.getByRole("button", { name: "Termin" });

  expect(entryButton.querySelector("svg")).toBeInTheDocument();
  expect(appointmentButton.querySelector("svg")).toBeInTheDocument();
});

test("clicking Eintrag calls onSelect with entry", async () => {
  const onSelect = vi.fn();
  render(<EntryTypePicker onSelect={onSelect} onCancel={vi.fn()} />);

  await userEvent.click(screen.getByRole("button", { name: "Eintrag" }));

  expect(onSelect).toHaveBeenCalledWith("entry");
});

test("clicking Termin calls onSelect with appointment", async () => {
  const onSelect = vi.fn();
  render(<EntryTypePicker onSelect={onSelect} onCancel={vi.fn()} />);

  await userEvent.click(screen.getByRole("button", { name: "Termin" }));

  expect(onSelect).toHaveBeenCalledWith("appointment");
});

test("clicking Abbrechen calls onCancel and selects no type", async () => {
  const onSelect = vi.fn();
  const onCancel = vi.fn();
  render(<EntryTypePicker onSelect={onSelect} onCancel={onCancel} />);

  await userEvent.click(screen.getByRole("button", { name: "Abbrechen" }));

  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(onSelect).not.toHaveBeenCalled();
});

test("the grid does not show types whose ticket is not done yet", () => {
  render(<EntryTypePicker onSelect={vi.fn()} onCancel={vi.fn()} />);

  expect(screen.queryByRole("button", { name: "Meilenstein" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Lab Tests" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Stimmung" })).not.toBeInTheDocument();
});
