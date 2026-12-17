import { Router } from "express";
import { isValidObjectId } from "mongoose";
import { requireAuth } from "../middleware/auth";
import { entryModel, toEntry } from "../models/Entry";

export const entriesRouter = Router();

entriesRouter.use(requireAuth);

entriesRouter.get("/", async (_request, response) => {
  const owner = response.locals.userId as string;
  const filter = { owner };

  const entries = await entryModel.find(filter).sort({ date: -1, _id: -1 });
  response.json(entries.map(toEntry));
});

entriesRouter.get("/:id", async (request, response) => {
  const userId = response.locals.userId as string;

  if (!isValidObjectId(request.params.id)) {
    response.status(404).json({ error: "Entry not found" });
    return;
  }

  const entry = await entryModel.findById(request.params.id);
  if (!entry) {
    response.status(404).json({ error: "Entry not found" });
    return;
  }

  if (entry.owner !== userId) {
    response.status(403).json({ error: "Forbidden" });
    return;
  }

  response.json(toEntry(entry));
});

function isValidEntry(
  title: unknown,
  text: unknown,
  date: unknown,
  type?: unknown,
  time?: unknown,
  location?: unknown,
  emotion?: unknown,
) {
  const titleIsValid =
    type === "mood" ||
    (typeof title === "string" &&
      title.trim() !== "" &&
      title.trim().length <= 100);

  const textIsOptional = type === "milestone" || type === "mood";
  const textIsValid = textIsOptional
    ? text === undefined ||
      (typeof text === "string" && text.trim().length <= 5000)
    : typeof text === "string" &&
      text.trim() !== "" &&
      text.trim().length <= 5000;

  const dateIsValid =
    date === undefined ||
    (typeof date === "string" && !Number.isNaN(new Date(date).getTime()));

  const types = ["entry", "appointment", "milestone", "mood"];
  const typeIsValid =
    type === undefined || (typeof type === "string" && types.includes(type));

  const timeIsValid =
    type !== "appointment" ||
    (typeof time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(time));

  const locationIsValid =
    type !== "appointment" ||
    location === undefined ||
    (typeof location === "string" && location.trim().length <= 100);

  const emotions = ["happy", "calm", "sad", "anxious", "angry"];
  const emotionIsValid =
    type !== "mood" ||
    (typeof emotion === "string" && emotions.includes(emotion));

  return (
    titleIsValid &&
    textIsValid &&
    dateIsValid &&
    typeIsValid &&
    timeIsValid &&
    locationIsValid &&
    emotionIsValid
  );
}

entriesRouter.post("/", async (request, response) => {
  const owner = response.locals.userId as string;
  const { title, text, date, type, time, location, emotion } =
    request.body ?? {};

  if (!isValidEntry(title, text, date, type, time, location, emotion)) {
    response.status(400).json({ error: "Invalid entry" });
    return;
  }

  const appointmentFields = type === "appointment" ? { time, location } : {};
  const moodFields = type === "mood" ? { emotion } : {};

  const newEntry = await entryModel.create({
    title,
    text,
    date,
    owner,
    type,
    ...appointmentFields,
    ...moodFields,
  });
  response.status(201).json(toEntry(newEntry));
});

entriesRouter.put("/:id", async (request, response) => {
  const owner = response.locals.userId as string;
  const { title, text, date, time, location, emotion } = request.body ?? {};

  if (!isValidObjectId(request.params.id)) {
    response.status(404).json({ error: "Entry not found" });
    return;
  }

  const entry = await entryModel.findById(request.params.id);
  if (!entry) {
    response.status(404).json({ error: "Entry not found" });
    return;
  }

  if (entry.owner !== owner) {
    response.status(403).json({ error: "Forbidden" });
    return;
  }

  if (!isValidEntry(title, text, date, entry.type, time, location, emotion)) {
    response.status(400).json({ error: "Invalid entry" });
    return;
  }

  entry.title = title;
  entry.text = text;
  if (entry.type === "appointment") {
    entry.time = time;
    entry.location = location;
  }
  if (entry.type === "mood") {
    entry.emotion = emotion;
  }
  if (date !== undefined) {
    entry.date = date;
  }
  await entry.save();

  response.json(toEntry(entry));
});

entriesRouter.delete("/:id", async (request, response) => {
  const owner = response.locals.userId as string;

  const entry = await entryModel.findById(request.params.id);
  if (!entry) {
    response.status(404).json({ error: "Entry not found" });
    return;
  }

  if (entry.owner !== owner) {
    response.status(403).json({ error: "Forbidden" });
    return;
  }

  await entry.deleteOne();

  response.status(204).send();
});
