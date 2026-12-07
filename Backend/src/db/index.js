const mongoose = require("mongoose");
const User = require("../models/user.model");

async function connectDatabase() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is required");
  }
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });

  const collections = await mongoose.connection.db
    .listCollections({ name: User.collection.name }, { nameOnly: true })
    .toArray();
  if (collections.length > 0) {
    const indexes = await User.collection.indexes();
    const singleAdminIndex = indexes.find((index) =>
      index.unique &&
      index.key.role === 1 &&
      index.partialFilterExpression &&
      index.partialFilterExpression.role === "admin",
    );
    if (singleAdminIndex) await User.collection.dropIndex(singleAdminIndex.name);
  }

  return mongoose.connection;
}

module.exports = connectDatabase;
