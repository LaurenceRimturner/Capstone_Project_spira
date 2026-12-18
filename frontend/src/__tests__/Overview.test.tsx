import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import gsap from "gsap";
import { SWRConfig } from "swr";
import Overview from "../components/Overview/Overview";
import { getEntries, createEntry, updateEntry, deleteEntry } from "../api";

vi.mock("../api", () => ({
  getEntries: vi.fn(),
  createEntry: vi.fn(),
  updateEntry: vi.fn(),
  deleteEntry: vi.fn(),
}));

beforeEach(() => {
  vi.resetAllMocks();
});

function renderOverview() {
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <Overview />
    </SWRConfig>,
  );
}

test("lists entries newest first", async () => {
  vi.mocked(getEntries).mockResolvedValue([
    { id: "1", title: "Middle entry", text: "Text", date: "2026-02-01" },
    { id: "2", title: "Newest entry", text: "Text", date: "2026-03-01" },
    { id: "3", title: "Oldest entry", text: "Text", date: "2026-01-01" },
  ]);
  renderOverview();

  const rows = await screen.findAllByRole("listitem");

  expect(rows[0]).toHaveTextContent("Newest entry");
  expect(rows[1]).toHaveTextContent("Middle entry");
  expect(rows[2]).toHaveTextContent("Oldest entry");
});

test("a row shows date, title and the first 100 characters of the text", async () => {
  const longText = "a".repeat(100) + "x".repeat(20);
  vi.mocked(getEntries).mockResolvedValue([
    { id: "1", title: "Long entry", text: longText, date: "2026-03-01" },
    { id: "2", title: "Short entry", text: "Short text", date: "2026-02-01" },
  ]);
  renderOverview();

  const rows = await screen.findAllByRole("listitem");

  expect(screen.getByRole("heading", { name: "01 Mär 26" })).toBeInTheDocument();
  expect(rows[0]).toHaveTextContent("Long entry");
  expect(rows[0]).toHaveTextContent("a".repeat(100));
  expect(rows[0]).not.toHaveTextContent("x");
  expect(rows[1]).toHaveTextContent("Short text");
});

test("shows the empty state when there are no entries", async () => {
  vi.mocked(getEntries).mockResolvedValue([]);
  renderOverview();

  expect(
    await screen.findByText("Noch keine Einträge. Schreibe deinen ersten."),
  ).toBeInTheDocument();
});

test("shows a loading message while the entries are loading", () => {
  vi.mocked(getEntries).mockReturnValue(new Promise(() => {}));
  renderOverview();

  expect(screen.getByText("Einträge werden geladen …")).toBeInTheDocument();
});

test("shows an error and a Erneut versuchen button that loads the entries again", async () => {
  vi.mocked(getEntries)
    .mockRejectedValueOnce(new Error("failed"))
    .mockResolvedValue([
      { id: "1", title: "Invented entry", text: "Text", date: "2026-03-01" },
    ]);
  renderOverview();

  expect(
    await screen.findByText("Deine Einträge konnten nicht geladen werden."),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Erneut versuchen" }));

  expect(await screen.findByText("Invented entry")).toBeInTheDocument();
  expect(
    screen.queryByText("Deine Einträge konnten nicht geladen werden."),
  ).not.toBeInTheDocument();
});

const inventedEntry = {
  id: "1",
  title: "Invented title",
  text: "Invented text",
  date: "2026-03-01",
};

async function openMenu() {
  vi.mocked(getEntries).mockResolvedValue([inventedEntry]);
  renderOverview();
  await userEvent.click(await screen.findByRole("button", { name: "⋯" }));
}

async function openEdit() {
  await openMenu();
  await userEvent.click(screen.getByRole("button", { name: "Bearbeiten" }));
}

test("Bearbeiten opens the form with the current values", async () => {
  await openEdit();

  expect(screen.getByLabelText("Datum")).toHaveValue("2026-03-01");
  expect(screen.getByLabelText("Titel")).toHaveValue("Invented title");
  expect(screen.getByLabelText("Text")).toHaveValue("Invented text");
});

test("saving a changed value shows the new value and the alert", async () => {
  await openEdit();
  vi.mocked(updateEntry).mockResolvedValue({
    ...inventedEntry,
    title: "Invented new title",
  });
  vi.mocked(getEntries).mockResolvedValue([
    { ...inventedEntry, title: "Invented new title" },
  ]);

  await userEvent.clear(screen.getByLabelText("Titel"));
  await userEvent.type(screen.getByLabelText("Titel"), "Invented new title");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(updateEntry).toHaveBeenCalledWith(
    "1",
    "Invented new title",
    "Invented text",
    "2026-03-01",
    undefined,
    undefined,
    undefined,
  );
  expect(await screen.findByRole("alert")).toHaveTextContent("Eintrag aktualisiert.");
  expect(await screen.findByText("Invented new title")).toBeInTheDocument();
  expect(screen.queryByLabelText("Titel")).not.toBeInTheDocument();
});

test.each([
  ["title", "Titel"],
  ["text", "Text"],
])("saving with an empty %s shows a message and changes nothing", async (_name, label) => {
  await openEdit();

  await userEvent.clear(screen.getByLabelText(label));
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(updateEntry).not.toHaveBeenCalled();
  expect(
    screen.getByText("Bitte Titel und Text eintragen."),
  ).toBeInTheDocument();
});

test("a failed update shows the alert and keeps the changes in the form", async () => {
  await openEdit();
  vi.mocked(updateEntry).mockRejectedValue(new Error("failed"));

  await userEvent.clear(screen.getByLabelText("Titel"));
  await userEvent.type(screen.getByLabelText("Titel"), "Invented new title");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Dein Eintrag konnte nicht aktualisiert werden. Bitte versuche es erneut.",
  );
  expect(screen.getByLabelText("Titel")).toHaveValue("Invented new title");
});

test("Abbrechen closes the form and changes nothing", async () => {
  await openEdit();

  await userEvent.clear(screen.getByLabelText("Titel"));
  await userEvent.type(screen.getByLabelText("Titel"), "Invented new title");
  await userEvent.click(screen.getByRole("button", { name: "Abbrechen" }));

  expect(updateEntry).not.toHaveBeenCalled();
  expect(screen.queryByLabelText("Titel")).not.toBeInTheDocument();
  expect(screen.getByText("Invented title")).toBeInTheDocument();
});

test("saving with an empty date does not send a date", async () => {
  await openEdit();
  vi.mocked(updateEntry).mockResolvedValue(inventedEntry);

  await userEvent.clear(screen.getByLabelText("Datum"));
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(updateEntry).toHaveBeenCalledWith(
    "1",
    "Invented title",
    "Invented text",
    undefined,
    undefined,
    undefined,
    undefined,
  );
});

async function openDeleteQuestion() {
  await openMenu();
  await userEvent.click(screen.getByRole("button", { name: "Löschen" }));
}

test("Löschen asks for confirmation and does not delete yet", async () => {
  await openDeleteQuestion();

  expect(screen.getByRole("dialog")).toHaveAccessibleName("Eintrag löschen?");
  expect(
    screen.getByText("Das kann nicht rückgängig gemacht werden."),
  ).toBeInTheDocument();
  expect(deleteEntry).not.toHaveBeenCalled();
});

test("confirming deletes the entry, shows the alert and removes it from the list", async () => {
  await openDeleteQuestion();
  vi.mocked(deleteEntry).mockResolvedValue(undefined);
  vi.mocked(getEntries).mockResolvedValue([
    { id: "2", title: "Other entry", text: "Text", date: "2026-02-01" },
  ]);

  await userEvent.click(
    screen.getByRole("button", { name: "Endgültig löschen" }),
  );

  expect(deleteEntry).toHaveBeenCalledWith("1");
  expect(await screen.findByRole("alert")).toHaveTextContent("Eintrag gelöscht.");
  expect(screen.queryByText("Invented title")).not.toBeInTheDocument();
  expect(screen.getByText("Other entry")).toBeInTheDocument();
});

test("Abbrechen in the question keeps the entry", async () => {
  await openDeleteQuestion();

  await userEvent.click(screen.getByRole("button", { name: "Abbrechen" }));

  expect(deleteEntry).not.toHaveBeenCalled();
  expect(
    screen.queryByText("Das kann nicht rückgängig gemacht werden."),
  ).not.toBeInTheDocument();
  expect(screen.getByText("Invented title")).toBeInTheDocument();
});

test("a failed deletion shows the alert and keeps the entry", async () => {
  await openDeleteQuestion();
  vi.mocked(deleteEntry).mockRejectedValue(new Error("failed"));

  await userEvent.click(
    screen.getByRole("button", { name: "Endgültig löschen" }),
  );

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Dein Eintrag konnte nicht gelöscht werden. Bitte versuche es erneut.",
  );
  expect(screen.getByText("Invented title")).toBeInTheDocument();
});

test("the entry cards fade in one after another", async () => {
  const from = vi.spyOn(gsap, "from");
  vi.mocked(getEntries).mockResolvedValue([
    { id: "1", title: "First entry", text: "Text", date: "2026-02-01" },
    { id: "2", title: "Second entry", text: "Text", date: "2026-03-01" },
  ]);
  renderOverview();

  await screen.findAllByRole("listitem");

  expect(from).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ opacity: 0, stagger: expect.any(Number) }),
  );
});

test("entries of the same day are grouped under one date", async () => {
  vi.mocked(getEntries).mockResolvedValue([
    { id: "1", title: "Morning entry", text: "Text", date: "2026-03-01" },
    { id: "2", title: "Evening entry", text: "Text", date: "2026-03-01" },
    { id: "3", title: "Older entry", text: "Text", date: "2026-02-01" },
  ]);
  renderOverview();

  await screen.findAllByRole("listitem");
  const days = screen.getAllByRole("heading", { level: 3 });

  expect(days).toHaveLength(2);
  expect(days[0]).toHaveTextContent("01 Mär 26");
  expect(days[1]).toHaveTextContent("01 Feb 26");
  const firstDay = days[0].closest("section")!;
  expect(within(firstDay).getAllByRole("list")).toHaveLength(1);
  expect(firstDay).toHaveTextContent("Morning entry");
  expect(firstDay).toHaveTextContent("Evening entry");
  expect(firstDay).not.toHaveTextContent("Older entry");
});

test.each([
  ["2026-03-01", "01 Mär 26"],
  ["2026-09-05", "05 Sep 26"],
  ["2025-12-31", "31 Dez 25"],
])("the date %s is shown as %s", async (date, heading) => {
  vi.mocked(getEntries).mockResolvedValue([
    { id: "1", title: "Invented entry", text: "Text", date },
  ]);
  renderOverview();

  expect(await screen.findByRole("heading", { name: heading })).toBeInTheDocument();
});

test("deleting the last entry shows the alert and the empty state", async () => {
  await openDeleteQuestion();
  vi.mocked(deleteEntry).mockResolvedValue(undefined);
  vi.mocked(getEntries).mockResolvedValue([]);

  await userEvent.click(
    screen.getByRole("button", { name: "Endgültig löschen" }),
  );

  expect(await screen.findByRole("alert")).toHaveTextContent("Eintrag gelöscht.");
  expect(
    screen.getByText("Noch keine Einträge. Schreibe deinen ersten."),
  ).toBeInTheDocument();
});

const entriesOnTwoDays = [
  { id: "1", title: "Invented newer entry", text: "Text", date: "2026-03-01" },
  { id: "2", title: "Invented older entry", text: "Text", date: "2026-02-01" },
];

function sectionOfDay(heading: string) {
  return screen.getByRole("heading", { name: heading }).closest("section")!;
}

async function openAddFormOfOlderDay() {
  vi.mocked(getEntries).mockResolvedValue(entriesOnTwoDays);
  renderOverview();
  await screen.findAllByRole("listitem");
  await userEvent.click(
    within(sectionOfDay("01 Feb 26")).getByRole("button", {
      name: "Eintrag hinzufügen",
    }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Eintrag" }));
}

test("each day has a + button below its list", async () => {
  vi.mocked(getEntries).mockResolvedValue(entriesOnTwoDays);
  renderOverview();

  await screen.findAllByRole("listitem");

  for (const heading of ["01 Mär 26", "01 Feb 26"]) {
    const section = sectionOfDay(heading);
    const button = within(section).getByRole("button", {
      name: "Eintrag hinzufügen",
    });
    const list = within(section).getByRole("list");
    expect(
      list.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  }
  expect(
    screen.getAllByRole("button", { name: "Eintrag hinzufügen" }),
  ).toHaveLength(3);
});

test("the form for a new entry is closed by default", async () => {
  vi.mocked(getEntries).mockResolvedValue(entriesOnTwoDays);
  renderOverview();

  await screen.findAllByRole("listitem");

  expect(screen.queryByLabelText("Titel")).not.toBeInTheDocument();
  expect(
    screen.queryByRole("heading", { name: "Neuer Eintrag" }),
  ).not.toBeInTheDocument();
});

test("+ and Eintrag open the form with the date of that day", async () => {
  await openAddFormOfOlderDay();

  expect(screen.getByLabelText("Datum")).toHaveValue("2026-02-01");
  expect(screen.getByLabelText("Titel")).toHaveValue("");
  expect(screen.getByLabelText("Text")).toHaveValue("");
});

test("the date of the new entry can still be changed", async () => {
  await openAddFormOfOlderDay();
  vi.mocked(createEntry).mockResolvedValue({
    id: "3",
    title: "Invented new title",
    text: "Invented new text",
    date: "2026-02-15",
  });

  await userEvent.clear(screen.getByLabelText("Datum"));
  await userEvent.type(screen.getByLabelText("Datum"), "2026-02-15");
  await userEvent.type(screen.getByLabelText("Titel"), "Invented new title");
  await userEvent.type(screen.getByLabelText("Text"), "Invented new text");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(createEntry).toHaveBeenCalledWith({
    date: "2026-02-15",
    title: "Invented new title",
    text: "Invented new text",
  });
});

test("saving stores the entry under that day, closes the form and shows the alert", async () => {
  await openAddFormOfOlderDay();
  vi.mocked(createEntry).mockResolvedValue({
    id: "3",
    title: "Invented new title",
    text: "Invented new text",
    date: "2026-02-01",
  });
  vi.mocked(getEntries).mockResolvedValue([
    ...entriesOnTwoDays,
    {
      id: "3",
      title: "Invented new title",
      text: "Invented new text",
      date: "2026-02-01",
    },
  ]);

  await userEvent.type(screen.getByLabelText("Titel"), "Invented new title");
  await userEvent.type(screen.getByLabelText("Text"), "Invented new text");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(createEntry).toHaveBeenCalledWith({
    date: "2026-02-01",
    title: "Invented new title",
    text: "Invented new text",
  });
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Eintrag gespeichert.",
  );
  expect(screen.queryByLabelText("Titel")).not.toBeInTheDocument();
  expect(
    await within(sectionOfDay("01 Feb 26")).findByText("Invented new title"),
  ).toBeInTheDocument();
});

test("Abbrechen closes the form for a new entry and stores nothing", async () => {
  await openAddFormOfOlderDay();

  await userEvent.type(screen.getByLabelText("Titel"), "Invented new title");
  await userEvent.click(screen.getByRole("button", { name: "Abbrechen" }));

  expect(createEntry).not.toHaveBeenCalled();
  expect(screen.queryByLabelText("Titel")).not.toBeInTheDocument();
});

test.each([
  ["title", "Titel"],
  ["text", "Text"],
])("saving a new entry with an empty %s shows a message and keeps the form open", async (_name, emptyLabel) => {
  await openAddFormOfOlderDay();

  for (const label of ["Titel", "Text"]) {
    if (label !== emptyLabel) {
      await userEvent.type(screen.getByLabelText(label), "Invented value");
    }
  }
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(createEntry).not.toHaveBeenCalled();
  expect(
    screen.getByText("Bitte Titel und Text eintragen."),
  ).toBeInTheDocument();
  expect(screen.getByLabelText("Titel")).toBeInTheDocument();
});

test("without entries + and Eintrag open the form with today's date", async () => {
  vi.mocked(getEntries).mockResolvedValue([]);
  renderOverview();

  await screen.findByText("Noch keine Einträge. Schreibe deinen ersten.");
  await userEvent.click(
    screen.getByRole("button", { name: "Eintrag hinzufügen" }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Eintrag" }));

  expect(screen.getByLabelText("Datum")).toHaveValue(
    new Date().toLocaleDateString("en-CA"),
  );
});

test("a row shows a ⋯ button instead of the Bearbeiten button", async () => {
  vi.mocked(getEntries).mockResolvedValue([inventedEntry]);
  renderOverview();

  const row = (await screen.findByText("Invented title")).closest("li")!;

  expect(within(row).getByRole("button", { name: "⋯" })).toBeInTheDocument();
  expect(
    within(row).queryByRole("button", { name: "Bearbeiten" }),
  ).not.toBeInTheDocument();
});

test("⋯ opens the menu with Bearbeiten and Löschen and closes it again", async () => {
  await openMenu();

  expect(screen.getByRole("button", { name: "Bearbeiten" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Löschen" })).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "⋯" }));

  await waitFor(() =>
    expect(
      screen.queryByRole("button", { name: "Bearbeiten" }),
    ).not.toBeInTheDocument(),
  );
  expect(
    screen.queryByRole("button", { name: "Löschen" }),
  ).not.toBeInTheDocument();
});

test.each(["Bearbeiten", "Löschen"])(
  "the %s button shows only an icon that is hidden from screen readers",
  async (name) => {
    await openMenu();

    const button = screen.getByRole("button", { name });
    const icon = button.querySelector("svg");

    expect(icon).toBeInTheDocument();
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(button.textContent).toBe("");
    expect(button).toHaveAttribute("title", name);
  },
);

test("the edit and delete icons fade in when the menu opens", async () => {
  vi.mocked(getEntries).mockResolvedValue([inventedEntry]);
  renderOverview();
  const menuButton = await screen.findByRole("button", { name: "⋯" });
  const from = vi.spyOn(gsap, "from");
  from.mockClear();

  await userEvent.click(menuButton);

  expect(from).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ opacity: 0, x: expect.any(Number) }),
  );
});

test("the edit and delete icons fade out when the menu closes", async () => {
  await openMenu();
  const to = vi.spyOn(gsap, "to");
  to.mockClear();

  await userEvent.click(screen.getByRole("button", { name: "⋯" }));

  expect(to).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ opacity: 0, x: expect.any(Number) }),
  );
});

test("only one menu is open at a time", async () => {
  vi.mocked(getEntries).mockResolvedValue(entriesOnTwoDays);
  renderOverview();
  const [firstMenu, secondMenu] = await screen.findAllByRole("button", {
    name: "⋯",
  });

  await userEvent.click(firstMenu);
  await userEvent.click(secondMenu);

  await waitFor(() =>
    expect(screen.getAllByRole("button", { name: "Bearbeiten" })).toHaveLength(1),
  );
});

test("saving the first entry closes the form and shows the alert", async () => {
  vi.mocked(getEntries).mockResolvedValue([]);
  renderOverview();
  await screen.findByText("Noch keine Einträge. Schreibe deinen ersten.");
  await userEvent.click(
    screen.getByRole("button", { name: "Eintrag hinzufügen" }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Eintrag" }));
  vi.mocked(createEntry).mockResolvedValue({
    id: "1",
    title: "Invented first title",
    text: "Invented first text",
    date: new Date().toLocaleDateString("en-CA"),
  });
  vi.mocked(getEntries).mockResolvedValue([
    {
      id: "1",
      title: "Invented first title",
      text: "Invented first text",
      date: new Date().toLocaleDateString("en-CA"),
    },
  ]);

  await userEvent.type(screen.getByLabelText("Titel"), "Invented first title");
  await userEvent.type(screen.getByLabelText("Text"), "Invented first text");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Eintrag gespeichert.",
  );
  expect(screen.queryByLabelText("Titel")).not.toBeInTheDocument();
  expect(await screen.findByText("Invented first title")).toBeInTheDocument();
});

const todayDate = () => new Date().toLocaleDateString("en-CA");

async function openTopGrid() {
  vi.mocked(getEntries).mockResolvedValue(entriesOnTwoDays);
  renderOverview();
  await screen.findAllByRole("listitem");
  await userEvent.click(
    screen.getAllByRole("button", { name: "Eintrag hinzufügen" })[0],
  );
}

test("a + button above the timeline is shown when there are entries", async () => {
  vi.mocked(getEntries).mockResolvedValue(entriesOnTwoDays);
  renderOverview();

  await screen.findAllByRole("listitem");

  const button = screen.getAllByRole("button", { name: "Eintrag hinzufügen" })[0];
  const firstList = screen.getAllByRole("list")[0];
  expect(
    button.compareDocumentPosition(firstList) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});

test("without entries a + button is shown and no grid or form", async () => {
  vi.mocked(getEntries).mockResolvedValue([]);
  renderOverview();

  await screen.findByText("Noch keine Einträge. Schreibe deinen ersten.");

  expect(screen.getByRole("button", { name: "Eintrag hinzufügen" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Termin" })).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Titel")).not.toBeInTheDocument();
});

test("the + above the timeline opens the grid", async () => {
  await openTopGrid();

  expect(screen.getByRole("button", { name: "Eintrag" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Termin" })).toBeInTheDocument();
});

test("Abbrechen in the grid above the timeline closes it and stores nothing", async () => {
  await openTopGrid();

  await userEvent.click(screen.getByRole("button", { name: "Abbrechen" }));

  expect(screen.queryByRole("button", { name: "Termin" })).not.toBeInTheDocument();
  expect(createEntry).not.toHaveBeenCalled();
});

test("choosing a type above the timeline opens the form with today's date", async () => {
  await openTopGrid();

  await userEvent.click(screen.getByRole("button", { name: "Eintrag" }));

  expect(screen.getByLabelText("Datum")).toHaveValue(todayDate());
});

test("the date of an entry from above the timeline can be changed", async () => {
  await openTopGrid();
  vi.mocked(createEntry).mockResolvedValue({
    id: "3",
    title: "Invented new title",
    text: "Invented new text",
    date: "2026-04-01",
  });

  await userEvent.click(screen.getByRole("button", { name: "Eintrag" }));
  await userEvent.clear(screen.getByLabelText("Datum"));
  await userEvent.type(screen.getByLabelText("Datum"), "2026-04-01");
  await userEvent.type(screen.getByLabelText("Titel"), "Invented new title");
  await userEvent.type(screen.getByLabelText("Text"), "Invented new text");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(createEntry).toHaveBeenCalledWith({
    date: "2026-04-01",
    title: "Invented new title",
    text: "Invented new text",
  });
});

test("saving from above the timeline closes the form and shows the alert", async () => {
  await openTopGrid();
  vi.mocked(createEntry).mockResolvedValue({
    id: "3",
    title: "Invented new title",
    text: "Invented new text",
    date: todayDate(),
  });

  await userEvent.click(screen.getByRole("button", { name: "Eintrag" }));
  await userEvent.type(screen.getByLabelText("Titel"), "Invented new title");
  await userEvent.type(screen.getByLabelText("Text"), "Invented new text");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Eintrag gespeichert.");
  expect(screen.queryByLabelText("Titel")).not.toBeInTheDocument();
});

const inventedAppointment = {
  id: "1",
  type: "appointment" as const,
  title: "Invented appointment",
  text: "Invented text",
  date: "2026-03-01",
  time: "14:30",
  location: "Invented place",
};

async function openEditOf(entry: typeof inventedAppointment | typeof inventedEntry) {
  vi.mocked(getEntries).mockResolvedValue([entry]);
  renderOverview();
  await userEvent.click(await screen.findByRole("button", { name: "⋯" }));
  await userEvent.click(screen.getByRole("button", { name: "Bearbeiten" }));
}

test("Bearbeiten on an appointment shows its time and location", async () => {
  await openEditOf(inventedAppointment);

  expect(screen.getByLabelText("Zeit")).toHaveValue("14:30");
  expect(screen.getByLabelText("Ort")).toHaveValue("Invented place");
});

test("Bearbeiten on an entry shows neither time nor location", async () => {
  await openEditOf(inventedEntry);

  expect(screen.queryByLabelText("Zeit")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Ort")).not.toBeInTheDocument();
});

test("saving a changed time and location of an appointment stores both", async () => {
  await openEditOf(inventedAppointment);
  vi.mocked(updateEntry).mockResolvedValue({
    ...inventedAppointment,
    time: "09:15",
    location: "Invented new place",
  });
  vi.mocked(getEntries).mockResolvedValue([
    { ...inventedAppointment, time: "09:15", location: "Invented new place" },
  ]);

  fireEvent.change(screen.getByLabelText("Zeit"), { target: { value: "09:15" } });
  await userEvent.clear(screen.getByLabelText("Ort"));
  await userEvent.type(screen.getByLabelText("Ort"), "Invented new place");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(updateEntry).toHaveBeenCalledWith(
    "1",
    "Invented appointment",
    "Invented text",
    "2026-03-01",
    "09:15",
    "Invented new place",
  );
  expect(await screen.findByRole("alert")).toHaveTextContent("Eintrag aktualisiert.");
  const row = (await screen.findByText("Invented appointment")).closest("li")!;
  expect(row).toHaveTextContent("09:15");
  expect(row).toHaveTextContent("Invented new place");
});

test("saving an appointment with an empty time shows a message and changes nothing", async () => {
  await openEditOf(inventedAppointment);

  fireEvent.change(screen.getByLabelText("Zeit"), { target: { value: "" } });
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(updateEntry).not.toHaveBeenCalled();
  expect(screen.getByRole("alert")).toHaveTextContent("Bitte Zeit eintragen.");
});

test("a row shows its type as text", async () => {
  vi.mocked(getEntries).mockResolvedValue([
    { ...inventedEntry, id: "1", type: "entry" },
    { ...inventedAppointment, id: "2" },
    { ...inventedEntry, id: "3", title: "Invented entry without type" },
  ]);
  renderOverview();

  const rows = await screen.findAllByRole("listitem");

  expect(within(rows[0]).getByText("Eintrag")).toBeInTheDocument();
  expect(within(rows[1]).getByText("Termin")).toBeInTheDocument();
  expect(within(rows[2]).getByText("Eintrag")).toBeInTheDocument();
});

test("a row of an appointment shows its time and location", async () => {
  vi.mocked(getEntries).mockResolvedValue([inventedAppointment]);
  renderOverview();

  const row = (await screen.findByText("Invented appointment")).closest("li")!;

  expect(row).toHaveTextContent("14:30");
  expect(row).toHaveTextContent("Invented place");
});

test("the time and the location of an appointment are separated by a dot", async () => {
  vi.mocked(getEntries).mockResolvedValue([inventedAppointment]);
  renderOverview();

  const row = (await screen.findByText("Invented appointment")).closest("li")!;

  expect(row).toHaveTextContent("14:30 · Invented place");
});

test("an appointment without a location shows only its time", async () => {
  vi.mocked(getEntries).mockResolvedValue([
    { ...inventedAppointment, location: undefined },
  ]);
  renderOverview();

  const row = (await screen.findByText("Invented appointment")).closest("li")!;

  expect(row).toHaveTextContent("14:30");
  expect(row).not.toHaveTextContent("·");
});

const inventedMilestone = {
  id: "1",
  type: "milestone" as const,
  title: "Invented milestone",
  text: "Invented text",
  date: "2026-03-01",
};

test("a row of a milestone shows its type as text and its own design", async () => {
  vi.mocked(getEntries).mockResolvedValue([
    inventedMilestone,
    { ...inventedEntry, id: "2" },
    { ...inventedAppointment, id: "3" },
  ]);
  renderOverview();

  const rows = await screen.findAllByRole("listitem");

  expect(within(rows[0]).getByText("Meilenstein")).toBeInTheDocument();
  expect(rows[0]).toHaveAttribute("data-type", "milestone");
  expect(rows[1]).not.toHaveAttribute("data-type", "milestone");
  expect(rows[2]).not.toHaveAttribute("data-type", "milestone");
});

test("a row of a milestone shows neither time nor location", async () => {
  vi.mocked(getEntries).mockResolvedValue([inventedMilestone]);
  renderOverview();

  const row = (await screen.findByText("Invented milestone")).closest("li")!;

  expect(row).not.toHaveTextContent("·");
});

test("+ and Meilenstein open the form with title, text and a file upload", async () => {
  vi.mocked(getEntries).mockResolvedValue([]);
  renderOverview();

  await screen.findByText("Noch keine Einträge. Schreibe deinen ersten.");
  await userEvent.click(
    screen.getByRole("button", { name: "Eintrag hinzufügen" }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Meilenstein" }));

  expect(screen.getByLabelText("Titel")).toBeInTheDocument();
  expect(screen.getByLabelText("Text")).toBeInTheDocument();
  expect(screen.getByLabelText("Dokumente")).toBeInTheDocument();
});

test("saving a milestone closes the form, shows the alert and the milestone design", async () => {
  vi.mocked(getEntries).mockResolvedValue([]);
  renderOverview();
  await screen.findByText("Noch keine Einträge. Schreibe deinen ersten.");
  await userEvent.click(
    screen.getByRole("button", { name: "Eintrag hinzufügen" }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Meilenstein" }));
  vi.mocked(createEntry).mockResolvedValue(inventedMilestone);
  vi.mocked(getEntries).mockResolvedValue([inventedMilestone]);

  await userEvent.type(screen.getByLabelText("Titel"), "Invented milestone");
  await userEvent.type(screen.getByLabelText("Text"), "Invented text");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Eintrag gespeichert.");
  expect(screen.queryByLabelText("Titel")).not.toBeInTheDocument();
  const row = (await screen.findByText("Invented milestone")).closest("li")!;
  expect(row).toHaveAttribute("data-type", "milestone");
});

async function openEditOfMilestone() {
  vi.mocked(getEntries).mockResolvedValue([inventedMilestone]);
  renderOverview();
  await userEvent.click(await screen.findByRole("button", { name: "⋯" }));
  await userEvent.click(screen.getByRole("button", { name: "Bearbeiten" }));
}

test("a milestone without a text is shown without a text paragraph", async () => {
  vi.mocked(getEntries).mockResolvedValue([{ ...inventedMilestone, text: "" }]);
  renderOverview();

  const row = (await screen.findByText("Invented milestone")).closest("li")!;

  expect(within(row).queryByText("Invented text")).not.toBeInTheDocument();
  expect(row.querySelector("p")).toBeNull();
});

test("saving a milestone with an empty text works", async () => {
  await openEditOfMilestone();
  vi.mocked(updateEntry).mockResolvedValue({ ...inventedMilestone, text: "" });
  vi.mocked(getEntries).mockResolvedValue([{ ...inventedMilestone, text: "" }]);

  await userEvent.clear(screen.getByLabelText("Text"));
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(updateEntry).toHaveBeenCalledWith(
    "1",
    "Invented milestone",
    "",
    "2026-03-01",
    undefined,
    undefined,
    undefined,
  );
  expect(await screen.findByRole("alert")).toHaveTextContent("Eintrag aktualisiert.");
});

test("saving a milestone with an empty title shows a message and changes nothing", async () => {
  await openEditOfMilestone();

  await userEvent.clear(screen.getByLabelText("Titel"));
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(updateEntry).not.toHaveBeenCalled();
  expect(screen.getByRole("alert")).toHaveTextContent("Bitte Titel eintragen.");
});

const inventedMood = {
  id: "1",
  type: "mood" as const,
  title: "",
  text: "",
  emotion: "happy",
  date: "2026-03-01",
};

test("a row of a mood shows the type, the emotion and its color", async () => {
  vi.mocked(getEntries).mockResolvedValue([inventedMood]);
  renderOverview();

  const row = (await screen.findAllByRole("listitem"))[0];

  expect(row).toHaveAttribute("data-type", "mood");
  expect(within(row).getByText("Stimmung")).toBeInTheDocument();
  expect(within(row).getByText("Glücklich")).toBeInTheDocument();
  expect(row.getAttribute("style")).toContain("--color-mood-happy");
});

test("every emotion is shown in its own color", async () => {
  vi.mocked(getEntries).mockResolvedValue([
    inventedMood,
    { ...inventedMood, id: "2", emotion: "angry" },
  ]);
  renderOverview();

  const rows = await screen.findAllByRole("listitem");

  expect(rows[0].getAttribute("style")).toContain("--color-mood-happy");
  expect(rows[1].getAttribute("style")).toContain("--color-mood-angry");
  expect(within(rows[1]).getByText("Wütend")).toBeInTheDocument();
});

test("a row that is not a mood has no mood color", async () => {
  vi.mocked(getEntries).mockResolvedValue([inventedEntry]);
  renderOverview();

  const row = (await screen.findAllByRole("listitem"))[0];

  expect(row.getAttribute("style") ?? "").not.toContain("--color-mood");
});

test("Bearbeiten on a mood shows the emotions instead of the form", async () => {
  vi.mocked(getEntries).mockResolvedValue([inventedMood]);
  renderOverview();
  await userEvent.click(await screen.findByRole("button", { name: "⋯" }));
  await userEvent.click(screen.getByRole("button", { name: "Bearbeiten" }));

  expect(screen.getByRole("button", { name: "Traurig" })).toBeInTheDocument();
  expect(screen.queryByLabelText("Titel")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Text")).not.toBeInTheDocument();
});

test("choosing another emotion saves it and shows it in its color", async () => {
  vi.mocked(getEntries).mockResolvedValue([inventedMood]);
  vi.mocked(updateEntry).mockResolvedValue({ ...inventedMood, emotion: "sad" });
  renderOverview();
  await userEvent.click(await screen.findByRole("button", { name: "⋯" }));
  await userEvent.click(screen.getByRole("button", { name: "Bearbeiten" }));
  vi.mocked(getEntries).mockResolvedValue([{ ...inventedMood, emotion: "sad" }]);

  await userEvent.click(screen.getByRole("button", { name: "Traurig" }));

  expect(updateEntry).toHaveBeenCalledWith(
    "1",
    "",
    "",
    "2026-03-01",
    undefined,
    undefined,
    "sad",
  );
  expect(await screen.findByRole("alert")).toHaveTextContent("Eintrag aktualisiert.");
  const row = (await screen.findAllByRole("listitem"))[0];
  expect(within(row).getByText("Traurig")).toBeInTheDocument();
  expect(row.getAttribute("style")).toContain("--color-mood-sad");
});

test("while a mood is edited its menu is hidden, Abbrechen shows the card again", async () => {
  vi.mocked(getEntries).mockResolvedValue([inventedMood]);
  renderOverview();
  await userEvent.click(await screen.findByRole("button", { name: "⋯" }));
  await userEvent.click(screen.getByRole("button", { name: "Bearbeiten" }));

  expect(screen.queryByRole("button", { name: "⋯" })).not.toBeInTheDocument();

  await userEvent.click(screen.getAllByRole("button", { name: "Abbrechen" })[0]);

  expect(updateEntry).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "⋯" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Traurig" })).not.toBeInTheDocument();
});

const inventedIntake = {
  id: "1",
  type: "intake" as const,
  title: "",
  text: "",
  date: "2026-03-01",
  medication: "Invented medication",
  dose: { amount: 2, unit: "mg" },
};

async function openIntakeForm() {
  vi.mocked(getEntries).mockResolvedValue([]);
  renderOverview();
  await screen.findByText("Noch keine Einträge. Schreibe deinen ersten.");
  await userEvent.click(
    screen.getByRole("button", { name: "Eintrag hinzufügen" }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Einnahme" }));
}

test("+ and Einnahme open the form with medication and dose", async () => {
  await openIntakeForm();

  expect(screen.getByLabelText("Medikament")).toBeInTheDocument();
  expect(screen.getByLabelText("Dosis")).toBeInTheDocument();
});

test("saving an intake closes the form, shows the alert and the intake with medication and dose", async () => {
  await openIntakeForm();
  vi.mocked(createEntry).mockResolvedValue(inventedIntake);
  vi.mocked(getEntries).mockResolvedValue([inventedIntake]);

  await userEvent.type(screen.getByLabelText("Medikament"), "Invented medication");
  await userEvent.type(screen.getByLabelText("Dosis"), "2");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Eintrag gespeichert.");
  expect(screen.queryByLabelText("Medikament")).not.toBeInTheDocument();
  const [row] = await screen.findAllByRole("listitem");
  expect(row).toHaveTextContent("Invented medication");
  expect(row).toHaveTextContent("2 mg");
});

test("saving an intake without medication stores nothing and keeps the form", async () => {
  await openIntakeForm();

  await userEvent.type(screen.getByLabelText("Dosis"), "2");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(createEntry).not.toHaveBeenCalled();
  expect(screen.getByRole("alert")).toHaveTextContent("Bitte Medikament und Dosis eintragen.");
  expect(screen.getByLabelText("Medikament")).toBeInTheDocument();
});

test("a row of an intake shows its type as text, medication and dose", async () => {
  vi.mocked(getEntries).mockResolvedValue([
    inventedIntake,
    { ...inventedEntry, id: "2" },
  ]);
  renderOverview();

  const rows = await screen.findAllByRole("listitem");

  expect(within(rows[0]).getByText("Einnahme")).toBeInTheDocument();
  expect(rows[0]).toHaveTextContent("Invented medication");
  expect(rows[0]).toHaveTextContent("2 mg");
  expect(rows[1]).not.toHaveTextContent("Invented medication");
});

test("a row of an intake shows the dose with its unit", async () => {
  vi.mocked(getEntries).mockResolvedValue([
    { ...inventedIntake, dose: { amount: 3, unit: "Hub" } },
  ]);
  renderOverview();

  const [row] = await screen.findAllByRole("listitem");

  expect(row).toHaveTextContent("3 Hub");
});

async function openEditOfIntake() {
  vi.mocked(getEntries).mockResolvedValue([inventedIntake]);
  renderOverview();
  await userEvent.click(await screen.findByRole("button", { name: "⋯" }));
  await userEvent.click(screen.getByRole("button", { name: "Bearbeiten" }));
}

test("Bearbeiten on an intake shows medication, dose, unit and date but no title and text", async () => {
  await openEditOfIntake();

  expect(screen.getByLabelText("Medikament")).toHaveValue("Invented medication");
  expect(screen.getByLabelText("Dosis")).toHaveValue(2);
  expect(screen.getByLabelText("Einheit")).toHaveValue("mg");
  expect(screen.getByLabelText("Datum")).toHaveValue("2026-03-01");
  expect(screen.queryByLabelText("Titel")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Text")).not.toBeInTheDocument();
});

test("saving an edited intake updates medication, dose and unit", async () => {
  await openEditOfIntake();
  const changed = {
    ...inventedIntake,
    medication: "Another invented medication",
    dose: { amount: 1.5, unit: "ml" },
  };
  vi.mocked(updateEntry).mockResolvedValue(changed);
  vi.mocked(getEntries).mockResolvedValue([changed]);

  await userEvent.clear(screen.getByLabelText("Medikament"));
  await userEvent.type(screen.getByLabelText("Medikament"), "Another invented medication");
  await userEvent.clear(screen.getByLabelText("Dosis"));
  await userEvent.type(screen.getByLabelText("Dosis"), "1.5");
  await userEvent.selectOptions(screen.getByLabelText("Einheit"), "ml");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(updateEntry).toHaveBeenCalledWith(
    "1",
    "",
    "",
    "2026-03-01",
    undefined,
    undefined,
    undefined,
    "Another invented medication",
    { amount: 1.5, unit: "ml" },
  );
  expect(await screen.findByRole("alert")).toHaveTextContent("Eintrag aktualisiert.");
  const [row] = await screen.findAllByRole("listitem");
  expect(row).toHaveTextContent("Another invented medication");
  expect(row).toHaveTextContent("1.5 ml");
});

test("saving an edited intake without medication shows the notification and changes nothing", async () => {
  await openEditOfIntake();

  await userEvent.clear(screen.getByLabelText("Medikament"));
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(updateEntry).not.toHaveBeenCalled();
  expect(screen.getByRole("alert")).toHaveTextContent("Bitte Medikament und Dosis eintragen.");
});

test("saving an edited intake with an empty dose shows the notification and changes nothing", async () => {
  await openEditOfIntake();

  await userEvent.clear(screen.getByLabelText("Dosis"));
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(updateEntry).not.toHaveBeenCalled();
  expect(screen.getByRole("alert")).toHaveTextContent("Bitte Medikament und Dosis eintragen.");
});

test("saving an edited intake with a dose of 0 shows the notification and changes nothing", async () => {
  await openEditOfIntake();

  await userEvent.clear(screen.getByLabelText("Dosis"));
  await userEvent.type(screen.getByLabelText("Dosis"), "0");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(updateEntry).not.toHaveBeenCalled();
  expect(screen.getByRole("alert")).toHaveTextContent("Bitte Medikament und Dosis eintragen.");
});

