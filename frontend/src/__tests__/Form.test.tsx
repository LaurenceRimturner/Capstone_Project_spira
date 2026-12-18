import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Form from "../components/Form/Form";
import { createEntry } from "../api";
import type { Entry } from "../types";

vi.mock("../api", () => ({
  createEntry: vi.fn(),
}));

const today = () => new Date().toLocaleDateString("en-CA");

beforeEach(() => {
  vi.resetAllMocks();
});

async function fillIn(title: string, text: string) {
  if (title) {
    await userEvent.type(screen.getByLabelText("Titel"), title);
  }
  if (text) {
    await userEvent.type(screen.getByLabelText("Text"), text);
  }
}

test("saving a filled in form stores the entry and shows the alert", async () => {
  vi.mocked(createEntry).mockResolvedValue({
    id: "1",
    title: "Invented title",
    text: "Invented text",
    date: today(),
  });
  render(<Form />);

  await fillIn("Invented title", "Invented text");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(createEntry).toHaveBeenCalledWith({
    date: today(),
    title: "Invented title",
    text: "Invented text",
  });
  expect(await screen.findByRole("alert")).toHaveTextContent("Eintrag gespeichert.");
});

test.each([
  ["empty title", "", "Invented text", "Bitte Titel und Text eintragen."],
  ["whitespace title", "   ", "Invented text", "Bitte Titel und Text eintragen."],
  ["empty text", "Invented title", "", "Bitte Titel und Text eintragen."],
  ["whitespace text", "Invented title", "   ", "Bitte Titel und Text eintragen."],
])("%s: nothing is stored and a message is shown", async (_name, title, text, message) => {
  render(<Form />);

  await fillIn(title, text);
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(createEntry).not.toHaveBeenCalled();
  expect(screen.getByText(message)).toBeInTheDocument();
});

test("the title stops at 100 characters", async () => {
  render(<Form />);

  await userEvent.type(screen.getByLabelText("Titel"), "a".repeat(101));

  expect(screen.getByLabelText("Titel")).toHaveValue("a".repeat(100));
});

test("today's date is used when the date is not changed", async () => {
  vi.mocked(createEntry).mockResolvedValue({
    id: "1",
    title: "T",
    text: "X",
    date: today(),
  });
  render(<Form />);

  expect(screen.getByLabelText("Datum")).toHaveValue(today());
  await fillIn("T", "X");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(createEntry).toHaveBeenCalledWith(
    expect.objectContaining({ date: today() }),
  );
});

test("when the server is unreachable an alert is shown and the input is kept", async () => {
  vi.mocked(createEntry).mockRejectedValue(new Error("network"));
  render(<Form />);

  await fillIn("Invented title", "Invented text");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Dein Eintrag konnte nicht gespeichert werden. Bitte versuche es erneut.",
  );
  expect(screen.getByLabelText("Titel")).toHaveValue("Invented title");
  expect(screen.getByLabelText("Text")).toHaveValue("Invented text");
});

test("cancel with unsaved input stores nothing and clears the form", async () => {
  render(<Form />);

  await fillIn("Invented title", "Invented text");
  await userEvent.click(screen.getByRole("button", { name: "Abbrechen" }));

  expect(createEntry).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Titel")).toHaveValue("");
  expect(screen.getByLabelText("Text")).toHaveValue("");
});

test("clicking Speichern twice stores the entry only once", async () => {
  let finishSaving: (entry: Entry) => void = () => {};
  vi.mocked(createEntry).mockReturnValue(
    new Promise((resolve) => {
      finishSaving = resolve;
    }),
  );
  render(<Form />);

  await fillIn("Invented title", "Invented text");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(createEntry).toHaveBeenCalledTimes(1);
  finishSaving({
    id: "1",
    title: "Invented title",
    text: "Invented text",
    date: today(),
  });
  expect(await screen.findByRole("alert")).toHaveTextContent("Eintrag gespeichert.");
});

test("onSaved is called after the entry was saved", async () => {
  vi.mocked(createEntry).mockResolvedValue({
    id: "1",
    title: "Invented title",
    text: "Invented text",
    date: today(),
  });
  const onSaved = vi.fn();
  render(<Form onSaved={onSaved} />);

  await fillIn("Invented title", "Invented text");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  await screen.findByRole("alert");
  expect(onSaved).toHaveBeenCalledTimes(1);
});

test("onSaved is not called when saving fails", async () => {
  vi.mocked(createEntry).mockRejectedValue(new Error("network"));
  const onSaved = vi.fn();
  render(<Form onSaved={onSaved} />);

  await fillIn("Invented title", "Invented text");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  await screen.findByRole("alert");
  expect(onSaved).not.toHaveBeenCalled();
});

test("saving without title or text shows an error alert", async () => {
  render(<Form />);

  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  const alert = screen.getByRole("alert");
  expect(alert).toHaveTextContent("Bitte Titel und Text eintragen.");
  expect(alert).toHaveAttribute("data-type", "error");
  expect(createEntry).not.toHaveBeenCalled();
});

test("a saved entry shows a success alert", async () => {
  vi.mocked(createEntry).mockResolvedValue({
    id: "1",
    title: "Invented title",
    text: "Invented text",
    date: today(),
  });
  render(<Form />);

  await fillIn("Invented title", "Invented text");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(await screen.findByRole("alert")).toHaveAttribute("data-type", "success");
});

test("a failed save shows an error alert", async () => {
  vi.mocked(createEntry).mockRejectedValue(new Error("failed"));
  render(<Form />);

  await fillIn("Invented title", "Invented text");
  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

  expect(await screen.findByRole("alert")).toHaveAttribute("data-type", "error");
});

test("the alert disappears after a while", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  render(<Form />);

  await userEvent.click(screen.getByRole("button", { name: "Speichern" }));
  expect(screen.getByRole("alert")).toBeInTheDocument();

  act(() => {
    vi.advanceTimersByTime(3000);
  });

  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  vi.useRealTimers();
});

describe("appointment", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2026, 0, 15, 14, 30));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("shows a time field with the current time and a location field", () => {
    render(<Form type="appointment" />);

    expect(screen.getByLabelText("Zeit")).toHaveValue("14:30");
    expect(screen.getByLabelText("Ort")).toHaveValue("");
  });

  test("an entry shows neither time nor location", () => {
    render(<Form type="entry" />);

    expect(screen.queryByLabelText("Zeit")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Ort")).not.toBeInTheDocument();
  });

  test("saving stores the type, time and location", async () => {
    vi.mocked(createEntry).mockResolvedValue({
      id: "1",
      title: "Invented title",
      text: "Invented text",
      date: "2026-01-15",
    });
    render(<Form type="appointment" defaultDate="2026-01-15" />);

    await fillIn("Invented title", "Invented text");
    fireEvent.change(screen.getByLabelText("Zeit"), { target: { value: "09:15" } });
    await userEvent.type(screen.getByLabelText("Ort"), "Invented place");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(createEntry).toHaveBeenCalledWith({
      type: "appointment",
      date: "2026-01-15",
      title: "Invented title",
      text: "Invented text",
      time: "09:15",
      location: "Invented place",
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("Eintrag gespeichert.");
  });

  test("saving without a location works", async () => {
    vi.mocked(createEntry).mockResolvedValue({
      id: "1",
      title: "Invented title",
      text: "Invented text",
      date: "2026-01-15",
    });
    render(<Form type="appointment" />);

    await fillIn("Invented title", "Invented text");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(createEntry).toHaveBeenCalledWith(
      expect.objectContaining({ type: "appointment", time: "14:30" }),
    );
    expect(await screen.findByRole("alert")).toHaveAttribute("data-type", "success");
  });

  test("an empty time stores nothing and shows a message", async () => {
    render(<Form type="appointment" />);

    await fillIn("Invented title", "Invented text");
    fireEvent.change(screen.getByLabelText("Zeit"), { target: { value: "" } });
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(createEntry).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Bitte Zeit eintragen.");
  });

  test("an empty title still shows the message for title and text", async () => {
    render(<Form type="appointment" />);

    await fillIn("", "Invented text");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(createEntry).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Bitte Titel und Text eintragen.");
  });

  test("the location stops at 100 characters", async () => {
    render(<Form type="appointment" />);

    await userEvent.type(screen.getByLabelText("Ort"), "a".repeat(101));

    expect(screen.getByLabelText("Ort")).toHaveValue("a".repeat(100));
  });

  test("when the server is unreachable time and location are kept", async () => {
    vi.mocked(createEntry).mockRejectedValue(new Error("network"));
    render(<Form type="appointment" />);

    await fillIn("Invented title", "Invented text");
    fireEvent.change(screen.getByLabelText("Zeit"), { target: { value: "09:15" } });
    await userEvent.type(screen.getByLabelText("Ort"), "Invented place");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(await screen.findByRole("alert")).toHaveAttribute("data-type", "error");
    expect(screen.getByLabelText("Zeit")).toHaveValue("09:15");
    expect(screen.getByLabelText("Ort")).toHaveValue("Invented place");
  });
});

describe("milestone", () => {
  const image = new File(["invented"], "invented.png", { type: "image/png" });
  const pdf = new File(["invented"], "invented.pdf", { type: "application/pdf" });
  const textFile = new File(["invented"], "invented.txt", { type: "text/plain" });
  const upload = userEvent.setup({ applyAccept: false });

  test("shows title, text and a file upload", () => {
    render(<Form type="milestone" />);

    expect(screen.getByLabelText("Titel")).toBeInTheDocument();
    expect(screen.getByLabelText("Text")).toBeInTheDocument();
    expect(screen.getByLabelText("Dokumente")).toHaveAttribute("type", "file");
  });

  test("an entry and an appointment show no file upload", () => {
    const { rerender } = render(<Form type="entry" />);
    expect(screen.queryByLabelText("Dokumente")).not.toBeInTheDocument();

    rerender(<Form type="appointment" />);
    expect(screen.queryByLabelText("Dokumente")).not.toBeInTheDocument();
  });

  test("a milestone shows neither time nor location", () => {
    render(<Form type="milestone" />);

    expect(screen.queryByLabelText("Zeit")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Ort")).not.toBeInTheDocument();
  });

  test("choosing a PDF shows its file name", async () => {
    render(<Form type="milestone" />);

    await upload.upload(screen.getByLabelText("Dokumente"), pdf);

    expect(screen.getByText("invented.pdf")).toBeInTheDocument();
  });

  test("without a file the picker shows a German hint", () => {
    render(<Form type="milestone" />);

    expect(screen.getByText("Datei auswählen (Bild oder PDF)")).toBeInTheDocument();
  });

  test("the file name and an icon are shown inside the picker", async () => {
    render(<Form type="milestone" />);
    const input = screen.getByLabelText("Dokumente");

    await upload.upload(input, pdf);

    const picker = screen.getByText("invented.pdf").closest("label")!;
    expect(picker).toHaveAttribute("for", input.id);
    expect(picker.querySelector("svg")).toBeInTheDocument();
    expect(screen.queryByText("Datei auswählen (Bild oder PDF)")).not.toBeInTheDocument();
  });

  test("choosing a file that is neither an image nor a PDF shows a message", async () => {
    render(<Form type="milestone" />);

    await upload.upload(screen.getByLabelText("Dokumente"), textFile);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Nur Bilder oder PDF-Dateien sind erlaubt.",
    );
    expect(screen.getByRole("alert")).toHaveAttribute("data-type", "error");
    expect(screen.queryByText("invented.txt")).not.toBeInTheDocument();
  });

  test("a rejected file is removed from the file input so it can be chosen again", async () => {
    render(<Form type="milestone" />);
    const input = screen.getByLabelText<HTMLInputElement>("Dokumente");

    await upload.upload(input, textFile);

    expect(input.files).toHaveLength(0);
  });

  test("saving a milestone sends no file data, time or location", async () => {
    vi.mocked(createEntry).mockResolvedValue({
      id: "1",
      title: "Invented title",
      text: "Invented text",
      date: "2026-01-15",
      type: "milestone",
    });
    render(<Form type="milestone" defaultDate="2026-01-15" />);

    await fillIn("Invented title", "Invented text");
    await upload.upload(screen.getByLabelText("Dokumente"), image);
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(createEntry).toHaveBeenCalledWith({
      type: "milestone",
      date: "2026-01-15",
      title: "Invented title",
      text: "Invented text",
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("Eintrag gespeichert.");
  });

  test("saving a milestone without a file works", async () => {
    vi.mocked(createEntry).mockResolvedValue({
      id: "1",
      title: "Invented title",
      text: "Invented text",
      date: "2026-01-15",
      type: "milestone",
    });
    render(<Form type="milestone" />);

    await fillIn("Invented title", "Invented text");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(createEntry).toHaveBeenCalledWith(
      expect.objectContaining({ type: "milestone" }),
    );
    expect(await screen.findByRole("alert")).toHaveAttribute("data-type", "success");
  });

  test("after saving the chosen file is gone", async () => {
    vi.mocked(createEntry).mockResolvedValue({
      id: "1",
      title: "Invented title",
      text: "Invented text",
      date: "2026-01-15",
      type: "milestone",
    });
    render(<Form type="milestone" />);

    await fillIn("Invented title", "Invented text");
    await upload.upload(screen.getByLabelText("Dokumente"), image);
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    await screen.findByRole("alert");
    expect(screen.queryByText("invented.png")).not.toBeInTheDocument();
    expect(screen.getByLabelText<HTMLInputElement>("Dokumente").files).toHaveLength(0);
  });

  test("Abbrechen removes the chosen file", async () => {
    render(<Form type="milestone" />);

    await upload.upload(screen.getByLabelText("Dokumente"), image);
    await userEvent.click(screen.getByRole("button", { name: "Abbrechen" }));

    expect(screen.getByLabelText<HTMLInputElement>("Dokumente").files).toHaveLength(0);
  });

  test("saving without a title stores nothing and shows a message", async () => {
    render(<Form type="milestone" />);

    await fillIn("", "Invented text");
    await upload.upload(screen.getByLabelText("Dokumente"), image);
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(createEntry).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Bitte Titel eintragen.");
  });

  test("saving with a title but without a text works", async () => {
    vi.mocked(createEntry).mockResolvedValue({
      id: "1",
      title: "Invented title",
      text: "",
      date: "2026-01-15",
      type: "milestone",
    });
    render(<Form type="milestone" defaultDate="2026-01-15" />);

    await fillIn("Invented title", "");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(createEntry).toHaveBeenCalledWith({
      type: "milestone",
      date: "2026-01-15",
      title: "Invented title",
      text: "",
    });
    expect(await screen.findByRole("alert")).toHaveAttribute("data-type", "success");
  });

  test("an entry and an appointment still need a text", async () => {
    const { rerender } = render(<Form type="entry" />);
    await fillIn("Invented title", "");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Bitte Titel und Text eintragen.");

    rerender(<Form type="appointment" />);
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Bitte Titel und Text eintragen.");
    expect(createEntry).not.toHaveBeenCalled();
  });
});

describe("intake", () => {
  const saved = {
    id: "1",
    title: "",
    text: "",
    date: "2026-01-15",
  };

  async function fillInIntake(medication: string, amount: string) {
    if (medication) {
      await userEvent.type(screen.getByLabelText("Medikament"), medication);
    }
    if (amount) {
      await userEvent.type(screen.getByLabelText("Dosis"), amount);
    }
  }

  test("shows medication, dose, unit and an optional time", () => {
    render(<Form type="intake" />);

    expect(screen.getByLabelText("Medikament")).toHaveValue("");
    expect(screen.getByLabelText("Dosis")).toHaveAttribute("type", "number");
    expect(screen.getByLabelText("Einheit")).toBeInTheDocument();
    expect(screen.getByLabelText("Zeit")).toHaveValue("");
  });

  test("the unit offers mg, µg, ml, Hub, Tablette(n) and Pflaster", () => {
    render(<Form type="intake" />);

    const options = within(screen.getByLabelText("Einheit")).getAllByRole("option");

    expect(options.map((option) => option.textContent)).toEqual([
      "mg",
      "µg",
      "ml",
      "Hub",
      "Tablette(n)",
      "Pflaster",
    ]);
  });

  test("an intake shows neither title nor text", () => {
    render(<Form type="intake" />);

    expect(screen.queryByLabelText("Titel")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Text")).not.toBeInTheDocument();
  });

  test("an entry shows neither medication nor dose", () => {
    render(<Form type="entry" />);

    expect(screen.queryByLabelText("Medikament")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Dosis")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Einheit")).not.toBeInTheDocument();
  });

  test("saving stores the type, medication and dose", async () => {
    vi.mocked(createEntry).mockResolvedValue(saved);
    render(<Form type="intake" defaultDate="2026-01-15" />);

    await fillInIntake("Invented medication", "3");
    await userEvent.selectOptions(screen.getByLabelText("Einheit"), "Hub");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(createEntry).toHaveBeenCalledWith({
      type: "intake",
      date: "2026-01-15",
      medication: "Invented medication",
      dose: { amount: 3, unit: "Hub" },
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("Eintrag gespeichert.");
  });

  test("the dose can have decimals", async () => {
    vi.mocked(createEntry).mockResolvedValue(saved);
    render(<Form type="intake" />);

    await fillInIntake("Invented medication", "0.5");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(createEntry).toHaveBeenCalledWith(
      expect.objectContaining({ dose: { amount: 0.5, unit: "mg" } }),
    );
  });

  test("saving with a time stores the time", async () => {
    vi.mocked(createEntry).mockResolvedValue(saved);
    render(<Form type="intake" />);

    await fillInIntake("Invented medication", "2");
    fireEvent.change(screen.getByLabelText("Zeit"), { target: { value: "08:30" } });
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(createEntry).toHaveBeenCalledWith(expect.objectContaining({ time: "08:30" }));
  });

  test("saving without a time works and sends no time", async () => {
    vi.mocked(createEntry).mockResolvedValue(saved);
    render(<Form type="intake" />);

    await fillInIntake("Invented medication", "2");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(createEntry).toHaveBeenCalledTimes(1);
    expect(vi.mocked(createEntry).mock.calls[0][0]).not.toHaveProperty("time");
  });

  test("an empty medication stores nothing and shows a message under the field", async () => {
    render(<Form type="intake" />);

    await fillInIntake("", "2");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(createEntry).not.toHaveBeenCalled();
    expect(screen.getByText("Bitte Medikament eintragen.")).toBeInTheDocument();
  });

  test("a medication with only spaces stores nothing", async () => {
    render(<Form type="intake" />);

    await fillInIntake("   ", "2");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(createEntry).not.toHaveBeenCalled();
    expect(screen.getByText("Bitte Medikament eintragen.")).toBeInTheDocument();
  });

  test("an empty dose stores nothing and shows a message under the field", async () => {
    render(<Form type="intake" />);

    await fillInIntake("Invented medication", "");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(createEntry).not.toHaveBeenCalled();
    expect(screen.getByText("Bitte Dosis eintragen.")).toBeInTheDocument();
  });

  test("a dose of 0 stores nothing and shows the message", async () => {
    render(<Form type="intake" />);

    await fillInIntake("Invented medication", "0");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(createEntry).not.toHaveBeenCalled();
    expect(screen.getByText("Bitte Dosis eintragen.")).toBeInTheDocument();
  });

  test("with both fields empty both messages are shown", async () => {
    render(<Form type="intake" />);

    await fillInIntake("", "");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(screen.getByText("Bitte Medikament eintragen.")).toBeInTheDocument();
    expect(screen.getByText("Bitte Dosis eintragen.")).toBeInTheDocument();
  });

  test("when the server is unreachable medication and dose are kept", async () => {
    vi.mocked(createEntry).mockRejectedValue(new Error("network"));
    render(<Form type="intake" />);

    await fillInIntake("Invented medication", "2");
    await userEvent.click(screen.getByRole("button", { name: "Speichern" }));

    expect(await screen.findByRole("alert")).toHaveAttribute("data-type", "error");
    expect(screen.getByLabelText("Medikament")).toHaveValue("Invented medication");
    expect(screen.getByLabelText("Dosis")).toHaveValue(2);
  });
});
