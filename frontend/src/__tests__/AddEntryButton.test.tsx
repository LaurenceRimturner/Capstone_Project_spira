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

async function openMoodPicker() {
  await openGrid();
  await userEvent.click(screen.getByRole("button", { name: "Stimmung" }));
}

test("choosing Stimmung shows the emotions and no form", async () => {
  render(<AddEntryButton day="2026-03-01" onSaved={vi.fn()} />);

  await openMoodPicker();

  expect(screen.getByRole("button", { name: "Glücklich" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Wütend" })).toBeInTheDocument();
  expect(screen.queryByLabelText("Titel")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Speichern" })).not.toBeInTheDocument();
});

test("clicking an emotion saves it right away with the date of the day and calls onSaved", async () => {
  const onSaved = vi.fn();
  vi.mocked(createEntry).mockResolvedValue({
    id: "1",
    title: "",
    text: "",
    date: "2026-03-01",
  });
  render(<AddEntryButton day="2026-03-01" onSaved={onSaved} />);

  await openMoodPicker();
  await userEvent.click(screen.getByRole("button", { name: "Glücklich" }));

  expect(createEntry).toHaveBeenCalledWith({
    date: "2026-03-01",
    type: "mood",
    emotion: "happy",
  });
  expect(onSaved).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("button", { name: "Glücklich" })).not.toBeInTheDocument();
});

test("a mood without a day is saved with today's date", async () => {
  vi.mocked(createEntry).mockResolvedValue({
    id: "1",
    title: "",
    text: "",
    date: "2026-03-01",
  });
  render(<AddEntryButton onSaved={vi.fn()} />);

  await openMoodPicker();
  await userEvent.click(screen.getByRole("button", { name: "Neutral" }));

  expect(createEntry).toHaveBeenCalledWith({
    date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    type: "mood",
    emotion: "neutral",
  });
});

test("a failed save of a mood shows an alert, keeps the emotions and does not call onSaved", async () => {
  const onSaved = vi.fn();
  vi.mocked(createEntry).mockRejectedValue(new Error("fail"));
  render(<AddEntryButton day="2026-03-01" onSaved={onSaved} />);

  await openMoodPicker();
  await userEvent.click(screen.getByRole("button", { name: "Traurig" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Deine Stimmung konnte nicht gespeichert werden. Bitte versuche es erneut.",
  );
  expect(screen.getByRole("button", { name: "Traurig" })).toBeInTheDocument();
  expect(onSaved).not.toHaveBeenCalled();
});

test("a second click while a mood is being saved does not save it twice", async () => {
  vi.mocked(createEntry).mockReturnValue(new Promise(() => {}));
  render(<AddEntryButton day="2026-03-01" onSaved={vi.fn()} />);

  await openMoodPicker();
  await userEvent.click(screen.getByRole("button", { name: "Glücklich" }));
  await userEvent.click(screen.getByRole("button", { name: "Glücklich" }));

  expect(createEntry).toHaveBeenCalledTimes(1);
});

test("Abbrechen in the emotions closes them and stores nothing", async () => {
  render(<AddEntryButton day="2026-03-01" onSaved={vi.fn()} />);

  await openMoodPicker();
  await userEvent.click(screen.getByRole("button", { name: "Abbrechen" }));

  expect(screen.queryByRole("button", { name: "Glücklich" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Eintrag hinzufügen" })).toBeInTheDocument();
  expect(createEntry).not.toHaveBeenCalled();
});
