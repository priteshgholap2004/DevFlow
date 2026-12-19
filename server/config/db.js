import mongoose from "mongoose";
import { enableTransactions } from "../utils/writeConsistency.js";

mongoose.set("bufferCommands", false);

export default async function connectDB(uri, production = false) {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    const hello = await mongoose.connection.db.admin().command({ hello: 1 });
    if (hello.setName || hello.msg === "isdbgrid") {
        enableTransactions();
    } else if (production) {
        throw new Error("Production requires a MongoDB replica set or sharded cluster.");
    }
    return () => mongoose.connection.readyState === 1;
}
