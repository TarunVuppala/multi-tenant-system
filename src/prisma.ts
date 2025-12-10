import { PrismaClient } from "@prisma/client";
import { env } from "./config";

const prisma = new PrismaClient({});

export default prisma;
