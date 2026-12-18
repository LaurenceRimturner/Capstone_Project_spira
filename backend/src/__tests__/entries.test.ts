import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { app } from "../app";
import { auth } from "../auth";
import { entryModel } from "../models/Entry";

// Replace the real auth, so no real database or provider is needed
vi.mock("../auth", () => ({
  auth: { api: { getSession: vi.fn() } },
}));

let memoryServer: MongoMemoryServer;

beforeAll(async () => {
  memoryServer = await MongoMemoryServer.create();
  await mongoose.connect(memoryServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await memoryServer.stop();
});

beforeEach(async () => {
  await entryModel.deleteMany({});
});

function signInAs(userId: string) {
  vi.mocked(auth.api.getSession).mockResolvedValue({
    user: { id: userId },
  } as never);
}

test("returns 403 and no data when user A requests an entry of user B", async () => {
  const entryOfB = await entryModel.create({
    owner: "user-b",
    title: "Invented entry of B",
    text: "Invented text of B",
  });
  signInAs("user-a");

  const response = await request(app).get(`/api/entries/${entryOfB.id}`);

  expect(response.status).toBe(403);
  expect(JSON.stringify(response.body)).not.toContain("Invented entry of B");
});

test("returns the entry when the owner requests it", async () => {
  const entryOfA = await entryModel.create({
    owner: "user-a",
    title: "Invented entry of A",
    text: "Invented text of A",
  });
  signInAs("user-a");

  const response = await request(app).get(`/api/entries/${entryOfA.id}`);

  expect(response.status).toBe(200);
  expect(response.body.title).toBe("Invented entry of A");
});

test("the list only contains the entries of the signed in user", async () => {
  await entryModel.create({ owner: "user-a", title: "A1", text: "Text A1" });
  await entryModel.create({ owner: "user-b", title: "B1", text: "Text B1" });
  signInAs("user-a");

  const response = await request(app).get("/api/entries");

  expect(response.status).toBe(200);
  expect(response.body).toHaveLength(1);
  expect(response.body[0].title).toBe("A1");
});

test("returns 401 when nobody is signed in", async () => {
  vi.mocked(auth.api.getSession).mockResolvedValue(null as never);

  const response = await request(app).get("/api/entries");

  expect(response.status).toBe(401);
});

test("POST stores the entry for the signed in user", async () => {
  signInAs("user-a");

  const response = await request(app)
    .post("/api/entries")
    .send({ title: "Invented title", text: "Invented text", date: "2026-01-15" });

  expect(response.status).toBe(201);
  expect(response.body.title).toBe("Invented title");
  expect(response.body.text).toBe("Invented text");
  const stored = await entryModel.find({ owner: "user-a" });
  expect(stored).toHaveLength(1);
});

test("POST ignores an owner sent in the body", async () => {
  signInAs("user-a");

  await request(app)
    .post("/api/entries")
    .send({ title: "T", text: "X", owner: "user-b" });

  expect(await entryModel.countDocuments({ owner: "user-b" })).toBe(0);
  expect(await entryModel.countDocuments({ owner: "user-a" })).toBe(1);
});

test("POST uses today's date when no date is sent", async () => {
  signInAs("user-a");

  const response = await request(app)
    .post("/api/entries")
    .send({ title: "T", text: "X" });

  const today = new Date().toISOString().slice(0, 10);
  expect(response.status).toBe(201);
  expect(response.body.date.slice(0, 10)).toBe(today);
});

test.each([
  ["empty title", { title: "", text: "X" }],
  ["whitespace title", { title: "   ", text: "X" }],
  ["missing title", { text: "X" }],
  ["empty text", { title: "T", text: "" }],
  ["whitespace text", { title: "T", text: "   " }],
  ["missing text", { title: "T" }],
])("POST returns 400 and stores nothing for %s", async (_name, body) => {
  signInAs("user-a");

  const response = await request(app).post("/api/entries").send(body);

  expect(response.status).toBe(400);
  expect(await entryModel.countDocuments()).toBe(0);
});

test("POST returns 400 when the title is longer than 100 characters", async () => {
  signInAs("user-a");

  const response = await request(app)
    .post("/api/entries")
    .send({ title: "a".repeat(101), text: "X" });

  expect(response.status).toBe(400);
  expect(await entryModel.countDocuments()).toBe(0);
});

test("POST returns 400 when the text is longer than 1000 characters", async () => {
  signInAs("user-a");

  const response = await request(app)
    .post("/api/entries")
    .send({ title: "T", text: "a".repeat(1001) });

  expect(response.status).toBe(400);
  expect(await entryModel.countDocuments()).toBe(0);
});

test("POST returns 400 when the date is not valid", async () => {
  signInAs("user-a");

  const response = await request(app)
    .post("/api/entries")
    .send({ title: "T", text: "X", date: "not-a-date" });

  expect(response.status).toBe(400);
  expect(await entryModel.countDocuments()).toBe(0);
});

test("POST returns 401 when nobody is signed in", async () => {
  vi.mocked(auth.api.getSession).mockResolvedValue(null as never);

  const response = await request(app)
    .post("/api/entries")
    .send({ title: "T", text: "X" });

  expect(response.status).toBe(401);
  expect(await entryModel.countDocuments()).toBe(0);
});

test("lists the entries of the user newest first by their date", async () => {
  await entryModel.create({
    owner: "user-a",
    title: "Middle entry",
    text: "Invented text",
    date: new Date("2026-02-01"),
  });
  await entryModel.create({
    owner: "user-a",
    title: "Newest entry",
    text: "Invented text",
    date: new Date("2026-03-01"),
  });
  await entryModel.create({
    owner: "user-a",
    title: "Oldest entry",
    text: "Invented text",
    date: new Date("2026-01-01"),
  });
  signInAs("user-a");

  const response = await request(app).get("/api/entries");

  expect(response.status).toBe(200);
  expect(response.body.map((entry: { title: string }) => entry.title)).toEqual([
    "Newest entry",
    "Middle entry",
    "Oldest entry",
  ]);
});

test("PUT updates title, text and date of the owner's entry", async () => {
  const entryOfA = await entryModel.create({
    owner: "user-a",
    title: "Invented old title",
    text: "Invented old text",
    date: new Date("2026-01-01"),
  });
  signInAs("user-a");

  const response = await request(app)
    .put(`/api/entries/${entryOfA.id}`)
    .send({ title: "Invented new title", text: "Invented new text", date: "2026-02-02" });

  expect(response.status).toBe(200);
  expect(response.body.title).toBe("Invented new title");
  expect(response.body.text).toBe("Invented new text");
  expect(response.body.date.slice(0, 10)).toBe("2026-02-02");
  const stored = await entryModel.findById(entryOfA.id);
  expect(stored?.title).toBe("Invented new title");
});

test("PUT stores the date of the last change", async () => {
  const entryOfA = await entryModel.create({
    owner: "user-a",
    title: "Invented title",
    text: "Invented text",
  });
  const oldDate = new Date("2020-01-01");
  await entryModel.updateOne(
    { _id: entryOfA.id },
    { updatedAt: oldDate },
    { timestamps: false },
  );
  signInAs("user-a");

  await request(app)
    .put(`/api/entries/${entryOfA.id}`)
    .send({ title: "Invented new title", text: "Invented text" });

  const stored = await entryModel.findById(entryOfA.id);
  expect(stored!.updatedAt.getTime()).toBeGreaterThan(oldDate.getTime());
});

test("PUT returns 403 and changes nothing when user A edits an entry of user B", async () => {
  const entryOfB = await entryModel.create({
    owner: "user-b",
    title: "Invented entry of B",
    text: "Invented text of B",
  });
  signInAs("user-a");

  const response = await request(app)
    .put(`/api/entries/${entryOfB.id}`)
    .send({ title: "Changed by A", text: "Changed by A" });

  expect(response.status).toBe(403);
  const stored = await entryModel.findById(entryOfB.id);
  expect(stored?.title).toBe("Invented entry of B");
  expect(stored?.owner).toBe("user-b");
});

test("PUT ignores an owner sent in the body", async () => {
  const entryOfA = await entryModel.create({
    owner: "user-a",
    title: "Invented title",
    text: "Invented text",
  });
  signInAs("user-a");

  await request(app)
    .put(`/api/entries/${entryOfA.id}`)
    .send({ title: "T", text: "X", owner: "user-b" });

  const stored = await entryModel.findById(entryOfA.id);
  expect(stored?.owner).toBe("user-a");
});

test("PUT returns 404 when the id is not valid", async () => {
  signInAs("user-a");

  const response = await request(app)
    .put("/api/entries/not-an-id")
    .send({ title: "T", text: "X" });

  expect(response.status).toBe(404);
});

test("PUT returns 404 when the entry does not exist", async () => {
  signInAs("user-a");

  const response = await request(app)
    .put(`/api/entries/${new mongoose.Types.ObjectId().toString()}`)
    .send({ title: "T", text: "X" });

  expect(response.status).toBe(404);
});

test.each([
  ["empty title", { title: "", text: "X" }],
  ["whitespace title", { title: "   ", text: "X" }],
  ["missing title", { text: "X" }],
  ["empty text", { title: "T", text: "" }],
  ["whitespace text", { title: "T", text: "   " }],
  ["missing text", { title: "T" }],
  ["title longer than 100 characters", { title: "a".repeat(101), text: "X" }],
  ["text longer than 1000 characters", { title: "T", text: "a".repeat(1001) }],
  ["invalid date", { title: "T", text: "X", date: "not-a-date" }],
])("PUT returns 400 and keeps the entry unchanged for %s", async (_name, body) => {
  const entryOfA = await entryModel.create({
    owner: "user-a",
    title: "Invented title",
    text: "Invented text",
  });
  signInAs("user-a");

  const response = await request(app)
    .put(`/api/entries/${entryOfA.id}`)
    .send(body);

  expect(response.status).toBe(400);
  const stored = await entryModel.findById(entryOfA.id);
  expect(stored?.title).toBe("Invented title");
  expect(stored?.text).toBe("Invented text");
});

test("PUT returns 401 when nobody is signed in", async () => {
  const entryOfA = await entryModel.create({
    owner: "user-a",
    title: "Invented title",
    text: "Invented text",
  });
  vi.mocked(auth.api.getSession).mockResolvedValue(null as never);

  const response = await request(app)
    .put(`/api/entries/${entryOfA.id}`)
    .send({ title: "T", text: "X" });

  expect(response.status).toBe(401);
  const stored = await entryModel.findById(entryOfA.id);
  expect(stored?.title).toBe("Invented title");
});

test("DELETE removes the owner's entry", async () => {
  const entryOfA = await entryModel.create({
    owner: "user-a",
    title: "Invented title",
    text: "Invented text",
  });
  signInAs("user-a");

  const response = await request(app).delete(`/api/entries/${entryOfA.id}`);

  expect(response.status).toBe(204);
  expect(await entryModel.countDocuments()).toBe(0);
});

test("DELETE only removes the chosen entry", async () => {
  const first = await entryModel.create({
    owner: "user-a",
    title: "First",
    text: "Invented text",
  });
  await entryModel.create({
    owner: "user-a",
    title: "Second",
    text: "Invented text",
  });
  signInAs("user-a");

  await request(app).delete(`/api/entries/${first.id}`);

  const left = await entryModel.find({ owner: "user-a" });
  expect(left).toHaveLength(1);
  expect(left[0].title).toBe("Second");
});

test("DELETE returns 403 and keeps the entry when user A deletes an entry of user B", async () => {
  const entryOfB = await entryModel.create({
    owner: "user-b",
    title: "Invented entry of B",
    text: "Invented text of B",
  });
  signInAs("user-a");

  const response = await request(app).delete(`/api/entries/${entryOfB.id}`);

  expect(response.status).toBe(403);
  expect(await entryModel.countDocuments({ owner: "user-b" })).toBe(1);
});

test("DELETE returns 404 when the entry does not exist", async () => {
  signInAs("user-a");

  const response = await request(app).delete(
    `/api/entries/${new mongoose.Types.ObjectId().toString()}`,
  );

  expect(response.status).toBe(404);
});

test("DELETE returns 401 when nobody is signed in", async () => {
  const entryOfA = await entryModel.create({
    owner: "user-a",
    title: "Invented title",
    text: "Invented text",
  });
  vi.mocked(auth.api.getSession).mockResolvedValue(null as never);

  const response = await request(app).delete(`/api/entries/${entryOfA.id}`);

  expect(response.status).toBe(401);
  expect(await entryModel.countDocuments()).toBe(1);
});

test("POST stores an appointment with time and location", async () => {
  signInAs("user-a");

  const response = await request(app).post("/api/entries").send({
    type: "appointment",
    title: "Invented appointment",
    text: "Invented text",
    time: "14:30",
    location: "Invented place",
    date: "2026-01-15",
  });

  expect(response.status).toBe(201);
  expect(response.body.type).toBe("appointment");
  expect(response.body.time).toBe("14:30");
  expect(response.body.location).toBe("Invented place");
  const stored = await entryModel.find({ owner: "user-a" });
  expect(stored).toHaveLength(1);
});

test("POST stores an appointment without a location", async () => {
  signInAs("user-a");

  const response = await request(app).post("/api/entries").send({
    type: "appointment",
    title: "Invented appointment",
    text: "Invented text",
    time: "09:00",
  });

  expect(response.status).toBe(201);
  expect(response.body.type).toBe("appointment");
  expect(response.body.time).toBe("09:00");
});

test.each([
  ["missing time", { title: "T", text: "X" }],
  ["empty time", { title: "T", text: "X", time: "" }],
  ["invalid time", { title: "T", text: "X", time: "25:99" }],
  ["missing text", { title: "T", time: "14:30" }],
  ["missing title", { text: "X", time: "14:30" }],
])("POST returns 400 and stores nothing for an appointment with %s", async (_name, body) => {
  signInAs("user-a");

  const response = await request(app)
    .post("/api/entries")
    .send({ type: "appointment", ...body });

  expect(response.status).toBe(400);
  expect(await entryModel.countDocuments()).toBe(0);
});

test("POST stores an entry without a type as type entry", async () => {
  signInAs("user-a");

  const response = await request(app)
    .post("/api/entries")
    .send({ title: "Invented title", text: "Invented text" });

  expect(response.status).toBe(201);
  expect(response.body.type).toBe("entry");
});

test("POST returns 400 and stores nothing for an unknown type", async () => {
  signInAs("user-a");

  const response = await request(app)
    .post("/api/entries")
    .send({ type: "unknown", title: "T", text: "X" });

  expect(response.status).toBe(400);
  expect(await entryModel.countDocuments()).toBe(0);
});

test("an existing entry without a type is returned as type entry", async () => {
  await entryModel.collection.insertOne({
    owner: "user-a",
    title: "Invented old entry",
    text: "Invented text",
    date: new Date("2026-01-01"),
  });
  signInAs("user-a");

  const response = await request(app).get("/api/entries");

  expect(response.status).toBe(200);
  expect(response.body[0].type).toBe("entry");
});

test("PUT updates time and location of an appointment", async () => {
  const appointment = await entryModel.create({
    owner: "user-a",
    type: "appointment",
    title: "Invented appointment",
    text: "Invented text",
    time: "09:00",
    location: "Invented old place",
  });
  signInAs("user-a");

  const response = await request(app)
    .put(`/api/entries/${appointment.id}`)
    .send({
      title: "Invented appointment",
      text: "Invented text",
      time: "15:45",
      location: "Invented new place",
    });

  expect(response.status).toBe(200);
  expect(response.body.time).toBe("15:45");
  expect(response.body.location).toBe("Invented new place");
  const stored = await entryModel.findById(appointment.id);
  expect(stored?.time).toBe("15:45");
  expect(stored?.location).toBe("Invented new place");
});

test("PUT keeps the type of an appointment", async () => {
  const appointment = await entryModel.create({
    owner: "user-a",
    type: "appointment",
    title: "Invented appointment",
    text: "Invented text",
    time: "09:00",
  });
  signInAs("user-a");

  const response = await request(app)
    .put(`/api/entries/${appointment.id}`)
    .send({
      type: "entry",
      title: "Invented appointment",
      text: "Invented text",
      time: "10:00",
    });

  expect(response.status).toBe(200);
  expect(response.body.type).toBe("appointment");
});

test.each([
  ["missing time", { title: "T", text: "X" }],
  ["empty time", { title: "T", text: "X", time: "" }],
  ["invalid time", { title: "T", text: "X", time: "25:99" }],
  ["too long location", { title: "T", text: "X", time: "10:00", location: "a".repeat(101) }],
])("PUT returns 400 and keeps the appointment unchanged for %s", async (_name, body) => {
  const appointment = await entryModel.create({
    owner: "user-a",
    type: "appointment",
    title: "Invented title",
    text: "Invented text",
    time: "09:00",
    location: "Invented place",
  });
  signInAs("user-a");

  const response = await request(app)
    .put(`/api/entries/${appointment.id}`)
    .send(body);

  expect(response.status).toBe(400);
  const stored = await entryModel.findById(appointment.id);
  expect(stored?.title).toBe("Invented title");
  expect(stored?.time).toBe("09:00");
  expect(stored?.location).toBe("Invented place");
});

test("PUT ignores time and location for an entry that is not an appointment", async () => {
  const entryOfA = await entryModel.create({
    owner: "user-a",
    title: "Invented title",
    text: "Invented text",
  });
  signInAs("user-a");

  const response = await request(app)
    .put(`/api/entries/${entryOfA.id}`)
    .send({ title: "T", text: "X", time: "10:00", location: "Invented place" });

  expect(response.status).toBe(200);
  const stored = await entryModel.findById(entryOfA.id);
  expect(stored?.time).toBeUndefined();
  expect(stored?.location).toBeUndefined();
});

test("POST returns 400 and stores nothing for an appointment with a location longer than 100 characters", async () => {
  signInAs("user-a");

  const response = await request(app).post("/api/entries").send({
    type: "appointment",
    title: "T",
    text: "X",
    time: "10:00",
    location: "a".repeat(101),
  });

  expect(response.status).toBe(400);
  expect(await entryModel.countDocuments()).toBe(0);
});

test("POST ignores time and location for an entry", async () => {
  signInAs("user-a");

  const response = await request(app).post("/api/entries").send({
    type: "entry",
    title: "T",
    text: "X",
    time: "not a time",
    location: "Invented place",
  });

  expect(response.status).toBe(201);
  expect(response.body.time).toBeUndefined();
  expect(response.body.location).toBeUndefined();
  const stored = await entryModel.findOne({ owner: "user-a" });
  expect(stored?.time).toBeUndefined();
  expect(stored?.location).toBeUndefined();
});

test("PUT ignores a location longer than 100 characters for an entry", async () => {
  const entryOfA = await entryModel.create({
    owner: "user-a",
    title: "Invented title",
    text: "Invented text",
  });
  signInAs("user-a");

  const response = await request(app)
    .put(`/api/entries/${entryOfA.id}`)
    .send({ title: "T", text: "X", location: "a".repeat(101) });

  expect(response.status).toBe(200);
  const stored = await entryModel.findById(entryOfA.id);
  expect(stored?.location).toBeUndefined();
});

test("POST stores a milestone with title and text", async () => {
  signInAs("user-a");

  const response = await request(app).post("/api/entries").send({
    type: "milestone",
    title: "Invented milestone",
    text: "Invented text",
    date: "2026-01-15",
  });

  expect(response.status).toBe(201);
  expect(response.body.type).toBe("milestone");
  expect(response.body.title).toBe("Invented milestone");
  const stored = await entryModel.find({ owner: "user-a" });
  expect(stored).toHaveLength(1);
  expect(stored[0].type).toBe("milestone");
});

test.each([
  ["missing title", { text: "X" }],
  ["empty title", { title: "  ", text: "X" }],
])("POST returns 400 and stores nothing for a milestone with %s", async (_name, body) => {
  signInAs("user-a");

  const response = await request(app)
    .post("/api/entries")
    .send({ type: "milestone", ...body });

  expect(response.status).toBe(400);
  expect(await entryModel.countDocuments()).toBe(0);
});

test("POST stores no file data, time or location for a milestone", async () => {
  signInAs("user-a");

  const response = await request(app).post("/api/entries").send({
    type: "milestone",
    title: "Invented milestone",
    text: "Invented text",
    file: "data:image/png;base64,AAAA",
    upload: "data:application/pdf;base64,AAAA",
    time: "10:00",
    location: "Invented place",
  });

  expect(response.status).toBe(201);
  expect(JSON.stringify(response.body)).not.toContain("base64");
  expect(response.body.time).toBeUndefined();
  expect(response.body.location).toBeUndefined();
  const stored = await entryModel.collection.findOne({ owner: "user-a" });
  expect(stored).not.toHaveProperty("file");
  expect(stored).not.toHaveProperty("upload");
  expect(stored).not.toHaveProperty("time");
  expect(stored).not.toHaveProperty("location");
});

test("PUT keeps the type of a milestone and updates title and text", async () => {
  const milestone = await entryModel.create({
    owner: "user-a",
    type: "milestone",
    title: "Invented milestone",
    text: "Invented text",
  });
  signInAs("user-a");

  const response = await request(app)
    .put(`/api/entries/${milestone.id}`)
    .send({ title: "Invented new title", text: "Invented new text" });

  expect(response.status).toBe(200);
  expect(response.body.type).toBe("milestone");
  const stored = await entryModel.findById(milestone.id);
  expect(stored?.title).toBe("Invented new title");
  expect(stored?.text).toBe("Invented new text");
});

test.each([
  ["missing text", {}],
  ["empty text", { text: "" }],
  ["whitespace text", { text: "   " }],
])("POST stores a milestone with %s", async (_name, body) => {
  signInAs("user-a");

  const response = await request(app)
    .post("/api/entries")
    .send({ type: "milestone", title: "Invented milestone", ...body });

  expect(response.status).toBe(201);
  expect(response.body.type).toBe("milestone");
  expect(response.body.text).toBe("");
  expect(await entryModel.countDocuments()).toBe(1);
});

test("POST returns 400 for a milestone with a text longer than 1000 characters", async () => {
  signInAs("user-a");

  const response = await request(app).post("/api/entries").send({
    type: "milestone",
    title: "Invented milestone",
    text: "a".repeat(1001),
  });

  expect(response.status).toBe(400);
  expect(await entryModel.countDocuments()).toBe(0);
});

test.each([
  ["entry", {}],
  ["appointment", { time: "10:00" }],
])("POST still requires a text for an %s", async (type, extra) => {
  signInAs("user-a");

  const response = await request(app)
    .post("/api/entries")
    .send({ type, title: "Invented title", ...extra });

  expect(response.status).toBe(400);
  expect(await entryModel.countDocuments()).toBe(0);
});

test("a stored milestone without a text is returned with an empty text", async () => {
  const milestone = await entryModel.create({
    owner: "user-a",
    type: "milestone",
    title: "Invented milestone",
  });
  signInAs("user-a");

  const response = await request(app).get(`/api/entries/${milestone.id}`);

  expect(response.status).toBe(200);
  expect(response.body.text).toBe("");
});

test("PUT saves a milestone with an empty text", async () => {
  const milestone = await entryModel.create({
    owner: "user-a",
    type: "milestone",
    title: "Invented milestone",
    text: "Invented text",
  });
  signInAs("user-a");

  const response = await request(app)
    .put(`/api/entries/${milestone.id}`)
    .send({ title: "Invented milestone", text: "" });

  expect(response.status).toBe(200);
  expect(response.body.text).toBe("");
});

test("PUT still requires a text for an entry", async () => {
  const entryOfA = await entryModel.create({
    owner: "user-a",
    title: "Invented title",
    text: "Invented text",
  });
  signInAs("user-a");

  const response = await request(app)
    .put(`/api/entries/${entryOfA.id}`)
    .send({ title: "Invented title", text: "" });

  expect(response.status).toBe(400);
});

test("POST stores a mood with an emotion", async () => {
  signInAs("user-a");

  const response = await request(app)
    .post("/api/entries")
    .send({ type: "mood", emotion: "happy", date: "2026-01-15" });

  expect(response.status).toBe(201);
  expect(response.body.type).toBe("mood");
  expect(response.body.emotion).toBe("happy");
  expect(await entryModel.countDocuments({ owner: "user-a" })).toBe(1);
});

test.each([
  ["missing emotion", {}],
  ["unknown emotion", { emotion: "invented" }],
])("POST returns 400 and stores nothing for a mood with %s", async (_name, body) => {
  signInAs("user-a");

  const response = await request(app)
    .post("/api/entries")
    .send({ type: "mood", ...body });

  expect(response.status).toBe(400);
  expect(await entryModel.countDocuments()).toBe(0);
});

test("PUT changes the emotion of a mood", async () => {
  const mood = await entryModel.create({
    owner: "user-a",
    type: "mood",
    emotion: "happy",
  });
  signInAs("user-a");

  const response = await request(app)
    .put(`/api/entries/${mood.id}`)
    .send({ emotion: "sad" });

  expect(response.status).toBe(200);
  expect(response.body.emotion).toBe("sad");
  const stored = await entryModel.findById(mood.id);
  expect(stored?.emotion).toBe("sad");
});

test.each([
  ["missing emotion", {}],
  ["unknown emotion", { emotion: "invented" }],
])("PUT returns 400 and keeps a mood with %s", async (_name, body) => {
  const mood = await entryModel.create({
    owner: "user-a",
    type: "mood",
    emotion: "happy",
  });
  signInAs("user-a");

  const response = await request(app)
    .put(`/api/entries/${mood.id}`)
    .send(body);

  expect(response.status).toBe(400);
  const stored = await entryModel.findById(mood.id);
  expect(stored?.emotion).toBe("happy");
});

test("GET returns the emotion of a mood", async () => {
  const mood = await entryModel.create({
    owner: "user-a",
    type: "mood",
    emotion: "neutral",
  });
  signInAs("user-a");

  const response = await request(app).get(`/api/entries/${mood.id}`);

  expect(response.status).toBe(200);
  expect(response.body.type).toBe("mood");
  expect(response.body.emotion).toBe("neutral");
});

test("PUT on an entry that is not a mood ignores an emotion", async () => {
  const entry = await entryModel.create({
    owner: "user-a",
    title: "Invented title",
    text: "Invented text",
  });
  signInAs("user-a");

  const response = await request(app)
    .put(`/api/entries/${entry.id}`)
    .send({ title: "Invented title", text: "Invented text", emotion: "happy" });

  expect(response.status).toBe(200);
  expect(response.body.emotion).toBeUndefined();
});

test("POST on an entry that is not a mood does not store an emotion", async () => {
  signInAs("user-a");

  const response = await request(app)
    .post("/api/entries")
    .send({ title: "Invented title", text: "Invented text", emotion: "happy" });

  expect(response.status).toBe(201);
  expect(response.body.emotion).toBeUndefined();
});

const validIntake = {
  type: "intake",
  medication: "Invented medication",
  dose: { amount: 2, unit: "mg" },
  date: "2026-01-15",
};

test("POST stores an intake with medication and dose", async () => {
  signInAs("user-a");

  const response = await request(app).post("/api/entries").send(validIntake);

  expect(response.status).toBe(201);
  expect(response.body.type).toBe("intake");
  expect(response.body.medication).toBe("Invented medication");
  expect(response.body.dose).toEqual({ amount: 2, unit: "mg" });
  expect(await entryModel.countDocuments({ owner: "user-a" })).toBe(1);
});

test("POST does not store a time for an intake", async () => {
  signInAs("user-a");

  const response = await request(app)
    .post("/api/entries")
    .send({ ...validIntake, time: "08:30" });

  expect(response.status).toBe(201);
  expect(response.body.time).toBeUndefined();
});

test.each([
  ["missing medication", { medication: undefined }],
  ["empty medication", { medication: "   " }],
  ["medication that is not a text", { medication: 5 }],
  ["medication longer than 100 characters", { medication: "a".repeat(101) }],
  ["missing dose", { dose: undefined }],
  ["dose that is not an object", { dose: "2 mg" }],
  ["missing amount", { dose: { unit: "mg" } }],
  ["amount of 0", { dose: { amount: 0, unit: "mg" } }],
  ["negative amount", { dose: { amount: -1, unit: "mg" } }],
  ["amount that is not a number", { dose: { amount: "2", unit: "mg" } }],
  ["missing unit", { dose: { amount: 2 } }],
  ["unknown unit", { dose: { amount: 2, unit: "invented" } }],
])("POST returns 400 and stores nothing for an intake with %s", async (_name, change) => {
  signInAs("user-a");

  const response = await request(app)
    .post("/api/entries")
    .send({ ...validIntake, ...change });

  expect(response.status).toBe(400);
  expect(await entryModel.countDocuments()).toBe(0);
});

test.each(["mg", "µg", "ml", "Hub", "Tablette(n)", "Pflaster"])(
  "POST stores an intake with the unit %s",
  async (unit) => {
    signInAs("user-a");

    const response = await request(app)
      .post("/api/entries")
      .send({ ...validIntake, dose: { amount: 1.5, unit } });

    expect(response.status).toBe(201);
    expect(response.body.dose).toEqual({ amount: 1.5, unit });
  },
);

test("GET returns medication and dose of an intake", async () => {
  const intake = await entryModel.create({
    owner: "user-a",
    type: "intake",
    medication: "Invented medication",
    dose: { amount: 3, unit: "Hub" },
  });
  signInAs("user-a");

  const response = await request(app).get(`/api/entries/${intake.id}`);

  expect(response.status).toBe(200);
  expect(response.body.type).toBe("intake");
  expect(response.body.medication).toBe("Invented medication");
  expect(response.body.dose).toEqual({ amount: 3, unit: "Hub" });
});

test("POST on an entry that is not an intake does not store medication or dose", async () => {
  signInAs("user-a");

  const response = await request(app).post("/api/entries").send({
    title: "Invented title",
    text: "Invented text",
    medication: "Invented medication",
    dose: { amount: 2, unit: "mg" },
  });

  expect(response.status).toBe(201);
  expect(response.body.medication).toBeUndefined();
  expect(response.body.dose).toBeUndefined();
});

test("PUT updates medication, dose and date of an intake", async () => {
  const intake = await entryModel.create({
    owner: "user-a",
    type: "intake",
    medication: "Invented medication",
    dose: { amount: 2, unit: "mg" },
    date: new Date("2026-01-15"),
  });
  signInAs("user-a");

  const response = await request(app)
    .put(`/api/entries/${intake.id}`)
    .send({
      medication: "Another invented medication",
      dose: { amount: 1.5, unit: "ml" },
      date: "2026-02-01",
    });

  expect(response.status).toBe(200);
  expect(response.body.type).toBe("intake");
  expect(response.body.medication).toBe("Another invented medication");
  expect(response.body.dose).toEqual({ amount: 1.5, unit: "ml" });
  expect(response.body.date.slice(0, 10)).toBe("2026-02-01");
});

test.each([
  ["empty medication", { medication: "   " }],
  ["amount of 0", { dose: { amount: 0, unit: "mg" } }],
  ["unknown unit", { dose: { amount: 2, unit: "invented" } }],
])("PUT returns 400 and keeps the intake unchanged for %s", async (_name, change) => {
  const intake = await entryModel.create({
    owner: "user-a",
    type: "intake",
    medication: "Invented medication",
    dose: { amount: 2, unit: "mg" },
  });
  signInAs("user-a");

  const response = await request(app)
    .put(`/api/entries/${intake.id}`)
    .send({
      medication: "Invented medication",
      dose: { amount: 2, unit: "mg" },
      ...change,
    });

  const stored = await entryModel.findById(intake.id);
  expect(response.status).toBe(400);
  expect(stored?.medication).toBe("Invented medication");
  expect(stored?.dose?.amount).toBe(2);
});
