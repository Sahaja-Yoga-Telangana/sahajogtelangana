import mongoose from "mongoose";

export function connect() {
  if (mongoose.connection.readyState >= 1) {
    return Promise.resolve(mongoose.connection);
  }

  const uri = process.env.MONGO_URL!;
  const isLocalNoTls =
    /^mongodb:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/i.test(uri) &&
    !/[?&](tls|ssl)=true/i.test(uri);

  return mongoose
    .connect(uri, isLocalNoTls ? {} : { tls: true, ssl: true })
    .then((connection) => {
      console.log("Database connected successfully");
      return connection;
    })
    .catch((err) => {
      console.log("The DB error is", err);
      throw err;
    });
}
