import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AddEntryButton from "../components/AddEntryButton/AddEntryButton";
import { createEntry } from "../api";

vi.mock("../api", () => ({
  createEntry: vi.fn(),
}));

beforeEach(() => {
  vi.resetAllMocks();
});

async function openGrid() {
  await userEvent.click(screen.getByRole("button", { name: "Eintrag hinzufügen" }));
}

test("at first only the + button is shown, no grid and no form", () => {
  render(<AddEntryButton day="2026-03-01" onSaved={vi.fn()} />);

  expect(screen.getByRole("button", { name: "Eintrag hinzufügen" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Termin" })).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Titel")).not.toBeInTheDocument();
});

test("clicking + opens the grid with Eintrag and Termin", async () => {
  render(<AddEntryButton day="2026-03-01" onSaved={vi.fn()} />);

  await openGrid();

  expect(screen.getByRole("button", { name: "Eintrag" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Termin" })).toBeInTheDocument();
  expect(screen.queryByLabelText("Titel")).not.toBeInTheDocument();
});

test("Abbrechen in the grid closes it and stores nothing", async () => {
  render(<AddEntryButton day="2026-03-01" onSaved={vi.fn()} />);

  await openGrid();
  await userEvent.click(screen.getByRole("button", { name: "Abbrechen" }));

  expect(screen.queryByRole("button", { name: "Termin" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Eintrag hinzufügen" })).toBeInTheDocument();
  expect(createEntry).not.toHaveBeenCalled();
});

test("choosing Eintrag opens the form with the date of the day and no time field", async () => {
  render(<AddEntryButton day="2026-03-01" onSaved={vi.fn()} />);

  await openGrid();
  await userEvent.click(screen.getByRole("button", { name: "Eintrag" }));

  expect(screen.getByLabelText("Datum")).toHaveValue("2026-03-01");
  expect(screen.queryByLabelText("Zeit")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Termin" })).not.toBeInTheDocument();
});

test("choosing Termin opens the form with the date of the day and a time and location field", async () => {
  render(<AddEntryButton day="2026-03-01" onSaved={vi.fn()} />);

  await openGrid();
  await userEvent.click(screen.getByRole("button", { name: "Termin" }));

  expect(screen.getByLabelText("Datum")).toHaveValue("2026-03-01");
  expect(screen.getByLabelText("Zeit")).toBeInTheDocument();
  expect(screen.getByLabelText("Ort")).toBeInTheDocument();
});

test("Abbrechen in the form closes it and stores nothing", async () => {
  render(<AddEntryButton day="2026-03-01" onSaved={vi.fn()} />);

  await openGrid();
  await userEvent.click(screen.getByRole("button", { name: "Eintrag" }));
  await userEvent.click(screen.getByRole("button", { name: "Abbrechen" }));

  expect(screen.queryByLabelText("Titel")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Eintrag hinzufügen" })).toBeInTheDocument();
  expect(createEntry).not.toHaveBeenCalled();
});

test("saving closes the form and calls onSaved", async () => {
  vi.mocked(createEntry).mockResolvedValue({
    id: "1",
    title: "Invented title",
    text: "Invented text",
    date: "2026-03-01",
  });
  const onSaved = vi.fn();
  render(<AddEntryButton day="2026-03-01" onSaved={onSaved} />);

  await openGrid();
  await userEvent.click(screen.getByRole("button", { name: "Eintrag" }));
  await userEvent.type(screen.getByLabelText("Titel"), "Invented title");
  await userEvent.type(screen.getByLabelText("Text"), "Invented text");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(await screen.findByRole("button", { name: "Eintrag hinzufügen" })).toBeInTheDocument();
  expect(onSaved).toHaveBeenCalledTimes(1);
  expect(createEntry).toHaveBeenCalledWith(
    expect.objectContaining({ date: "2026-03-01", title: "Invented title", text: "Invented text" }),
  );
});
