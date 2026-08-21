const express = require("express");
const path = require("path");
const app = express();
const port = process.env.PORT || 3000;

// resolve against the directory the command is run from, so the server works
// when ingen is installed as a dependency of another site
const sitePath = path.resolve(process.cwd(), "_site");

app.use(express.static(sitePath));

app.listen(port, () => {
  console.log(`InGen Site being served on port: ${port}`);
});
