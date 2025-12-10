import express from "express";
import analyticsRouter from "./routes/analytics";
import materialsRouter from "./routes/materials";
import tenantsRouter from "./routes/tenants";
import usersRouter from "./routes/users";
import { tenantLoader, userLoader } from "./middleware/tenantContext";
import { genericErrorHandler, notFoundHandler } from "./middleware/errorHandler";

const app = express();

app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/tenants", tenantsRouter);
app.use("/users", tenantLoader, userLoader, usersRouter);
app.use("/materials", tenantLoader, userLoader, materialsRouter);
app.use("/analytics", tenantLoader, userLoader, analyticsRouter);

app.use(notFoundHandler);
app.use(genericErrorHandler);

export default app;
