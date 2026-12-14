import { act, fireEvent, render, screen } from "@testing-library/react";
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
