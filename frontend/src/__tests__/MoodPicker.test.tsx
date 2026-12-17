import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MoodPicker from "../components/MoodPicker/MoodPicker";

test("shows the eight emotions as written buttons", () => {
  render(<MoodPicker onSelect={vi.fn()} onCancel={vi.fn()} />);

  for (const label of [
    "Euphorisch",
    "Glücklich",
    "Neutral",
    "Nervös",
    "Dysphorisch",
    "Traurig",
    "Erschöpft",
    "Wütend",
  ]) {
    expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
  }
});

test("every emotion button has its own color", () => {
  render(<MoodPicker onSelect={vi.fn()} onCancel={vi.fn()} />);

  expect(screen.getByRole("button", { name: "Glücklich" }).getAttribute("style")).toContain(
    "--color-mood-happy",
  );
  expect(screen.getByRole("button", { name: "Wütend" }).getAttribute("style")).toContain(
    "--color-mood-angry",
  );
});

test("clicking an emotion calls onSelect with its key", async () => {
  const onSelect = vi.fn();
  render(<MoodPicker onSelect={onSelect} onCancel={vi.fn()} />);

  await userEvent.click(screen.getByRole("button", { name: "Traurig" }));

  expect(onSelect).toHaveBeenCalledTimes(1);
  expect(onSelect).toHaveBeenCalledWith("sad");
});

test("clicking Abbrechen calls onCancel and selects no emotion", async () => {
  const onSelect = vi.fn();
  const onCancel = vi.fn();
  render(<MoodPicker onSelect={onSelect} onCancel={onCancel} />);

  await userEvent.click(screen.getByRole("button", { name: "Abbrechen" }));

  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(onSelect).not.toHaveBeenCalled();
});
