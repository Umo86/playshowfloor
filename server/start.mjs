import { createApp } from "./app.mjs";
const port = Number(process.env.PORT || 4180);
const host = process.env.HOST || "127.0.0.1";
const server = createApp().listen(port, host, () =>
  console.log("Show Floor listening on http://" + host + ":" + port),
);
server.requestTimeout = 30000;
