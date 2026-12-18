import { model, Schema } from "mongoose";
import type { HydratedDocument } from "mongoose";
import type { Entry, EntryDoc } from "../types";

export const entrySchema = new Schema<EntryDoc>(
  {
    owner: { type: String, required: true, index: true },
    title: {
      type: String,
      required: function (this: EntryDoc) {
        return this.type !== "mood" && this.type !== "intake";
      },
      trim: true,
      maxlength: 100,
    },
    text: {
      type: String,
      required: function (this: EntryDoc) {
        return (
          this.type !== "milestone" &&
          this.type !== "mood" &&
          this.type !== "intake"
        );
      },
      trim: true,
      maxlength: 1000,
    },
    date: { type: Date, default: Date.now },
    type: {
      type: String,
      enum: ["entry", "appointment", "milestone", "mood", "intake"],
      default: "entry",
    },
    time: { type: String },
    location: { type: String, trim: true, maxlength: 100 },
    emotion: { type: String },
    medication: { type: String, trim: true, maxlength: 100 },
    dose: {
      amount: { type: Number },
      unit: {
        type: String,
        enum: ["mg", "µg", "ml", "Hub", "Tablette(n)", "Pflaster"],
      },
    },
  },
  { timestamps: true },
);

export const entryModel = model("Entry", entrySchema);

export const toEntry = (entry: HydratedDocument<EntryDoc>): Entry => {
  return {
    id: entry._id.toString(),
    title: entry.title,
    text: entry.text ?? "",
    date: entry.date.toISOString(),
    type: entry.type ?? "entry",
    time: entry.time,
    location: entry.location,
    emotion: entry.emotion,
    medication: entry.medication,
    dose: entry.type === "intake" ? entry.dose : undefined,
  };
};
