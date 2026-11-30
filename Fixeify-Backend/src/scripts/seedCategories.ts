import dotenv from "dotenv";
import mongoose from "mongoose";
import logger from "../config/logger";
import { CategoryModel } from "../models/categoryModel";

dotenv.config();

const categories = [
  { name: "Cleaning", image: "/images/categories/cleaning.webp" },
  { name: "Electrical", image: "/images/categories/electrical.webp" },
  { name: "Landscaping", image: "/images/categories/landscaping.webp" },
  { name: "Moving Help", image: "/images/categories/moving-help.webp" },
  { name: "Painting", image: "/images/categories/painting.webp" },
  { name: "Plumbing", image: "/images/categories/plumbing.webp" },
  { name: "Remodeling", image: "/images/categories/remodeling.webp" },
  { name: "Roofing", image: "/images/categories/roofing.webp" },
];

const seedCategories = async (): Promise<void> => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error("MONGO_URI is required to seed categories");
  }

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
  });

  for (const category of categories) {
    await CategoryModel.updateOne(
      { name: category.name },
      { $set: category },
      { upsert: true }
    );
  }

  const total = await CategoryModel.countDocuments();
  logger.info(`Seeded ${categories.length} categories. Total categories: ${total}`);
};

seedCategories()
  .catch((error) => {
    logger.error("Failed to seed categories:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
