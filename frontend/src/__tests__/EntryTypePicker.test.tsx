import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import EntryTypePicker from "../components/EntryTypePicker/EntryTypePicker";

test("the grid shows a button with icon and label for Eintrag, Termin, Meilenstein and Stimmung", () => {
  render(<EntryTypePicker onSelect={vi.fn()} onCancel={vi.fn()} />);

  const entryButton = screen.getByRole("button", { name: "Eintrag" });
  const appointmentButton = screen.getByRole("button", { name: "Termin" });
  const milestoneButton = screen.getByRole("button", { name: "Meilenstein" });
  const moodButton = screen.getByRole("button", { name: "Stimmung" });

  expect(entryButton.querySelector("svg")).toBeInTheDocument();
  expect(appointmentButton.querySelector("svg")).toBeInTheDocument();
  expect(milestoneButton.querySelector("svg")).toBeInTheDocument();
  expect(moodButton.querySelector("svg")).toBeInTheDocument();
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

test("clicking Meilenstein calls onSelect with milestone", async () => {
  const onSelect = vi.fn();
  render(<EntryTypePicker onSelect={onSelect} onCancel={vi.fn()} />);

  await userEvent.click(screen.getByRole("button", { name: "Meilenstein" }));

  expect(onSelect).toHaveBeenCalledWith("milestone");
});

test("clicking Stimmung calls onSelect with mood", async () => {
  const onSelect = vi.fn();
  render(<EntryTypePicker onSelect={onSelect} onCancel={vi.fn()} />);

  await userEvent.click(screen.getByRole("button", { name: "Stimmung" }));

  expect(onSelect).toHaveBeenCalledWith("mood");
});

test("clicking Abbrechen calls onCancel and selects no type", async () => {
  const onSelect = vi.fn();
  const onCancel = vi.fn();
  render(<EntryTypePicker onSelect={onSelect} onCancel={onCancel} />);

  await userEvent.click(screen.getByRole("button", { name: "Abbrechen" }));

  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(onSelect).not.toHaveBeenCalled();
});

test("the grid does not show the Lab Tests type whose ticket is not done yet", () => {
  render(<EntryTypePicker onSelect={vi.fn()} onCancel={vi.fn()} />);

  expect(screen.queryByRole("button", { name: "Lab Tests" })).not.toBeInTheDocument();
});

test("the grid shows a button with icon and label for Einnahme", () => {
  render(<EntryTypePicker onSelect={vi.fn()} onCancel={vi.fn()} />);

  const intakeButton = screen.getByRole("button", { name: "Einnahme" });

  expect(intakeButton.querySelector("svg")).toBeInTheDocument();
});

test("clicking Einnahme calls onSelect with intake", async () => {
  const onSelect = vi.fn();
  render(<EntryTypePicker onSelect={onSelect} onCancel={vi.fn()} />);

  await userEvent.click(screen.getByRole("button", { name: "Einnahme" }));

  expect(onSelect).toHaveBeenCalledWith("intake");
});
