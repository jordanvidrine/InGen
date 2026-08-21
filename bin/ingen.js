#!/usr/bin/env node
const cmd = process.argv[2] || "build";

switch (cmd) {
  case "build":
    require("../src/build")();
    break;
  case "serve":
    require("../src/server");
    break;
  case "watch": {
    const nodemon = require("nodemon");
    nodemon({
      script: require.resolve("../src/build.js"),
      ext: "md,html,js,css",
      watch: ["content", "templates"],
    });
    nodemon
      .on("quit", () => process.exit(0))
      .on("restart", (files) => console.log("Rebuilding due to:", files));
    break;
  }
  default:
    console.error(`Unknown command: ${cmd}\nUsage: ingen <build|serve|watch>`);
    process.exit(1);
}
