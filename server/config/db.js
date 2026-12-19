import mongoose from "mongoose";

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGODB_URI, {
            serverSelectionTimeoutMS:
                process.env.NODE_ENV === "production" ? 10000 : 2500,
        });

        console.log(`MongoDB Connected: ${conn.connection.host}`);
        return true;
    } catch (error) {
        console.error("MongoDB Connection Failed:", error.message);

        if (process.env.NODE_ENV === "production") {
            process.exit(1);
        }

        return false;
    }
};

export default connectDB;
